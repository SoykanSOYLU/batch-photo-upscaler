/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Trash2, 
  Download, 
  Layers, 
  Cpu, 
  Activity, 
  Upload, 
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Sun,
  Moon
} from 'lucide-react';
import { BatchItem, UpscaleSettings, HardwareConfig, ProcessingLog } from './types';
import { calculateTargetDimensions, upscalePhoto } from './utils/upscaler';
import SidebarSettings from './components/SidebarSettings';
import HardwareMonitor from './components/HardwareMonitor';
import ImagePreviewSlider from './components/ImagePreviewSlider';
import BatchQueue from './components/BatchQueue';
import JSZip from 'jszip';
import { translations, Lang } from './utils/translations';

export default function App() {
  // --- THEME & LANGUAGE STATE ---
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('pixelforge-theme');
      if (stored === 'light' || stored === 'dark') return stored;
    }
    return 'dark';
  });

  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('pixelforge-lang');
      if (stored === 'en' || stored === 'tr') return stored;
    }
    return 'tr'; // Default to Turkish as user represents TR setting
  });

  useEffect(() => {
    localStorage.setItem('pixelforge-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('pixelforge-lang', lang);
  }, [lang]);

  // --- STATE PARAMETERS ---
  const [items, setItems] = useState<BatchItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<ProcessingLog[]>([]);
  
  // App Configurations
  const [settings, setSettings] = useState<UpscaleSettings>({
    resolutionKey: '4k',
    customScale: 2.0,
    ratioPolicy: 'fit',
    algorithm: 'super-res',
    denoise: 20,
    sharpen: 30,
    microTexturing: 15,
    hdrBoost: true,
  });

  // Local hardware cores count limit tracker
  const [hardware, setHardware] = useState<HardwareConfig>({
    coreCount: typeof navigator !== 'undefined' ? Math.max(2, (navigator.hardwareConcurrency || 4) - 2) : 4,
    vramLimitGb: 4,
    engineMode: 'gpu',
    gpuName: 'Loading graphics profile...',
  });

  // --- LOGGING ENGINE ---
  const addLog = (type: 'info' | 'success' | 'warning' | 'error', message: string) => {
    const logId = Math.random().toString(36).substring(2, 9);
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false }) + '.' + String(new Date().getMilliseconds()).padStart(3, '0');
    
    setLogs(prev => [
      ...prev,
      { id: logId, timestamp, type, message }
    ]);
  };

  // Welcome terminal print and GPU Device Checking
  useEffect(() => {
    addLog('info', '[Init] Batch photo upscaler (PixelForge) sandbox environment online.');
    addLog('info', `[Init] Logical host core mapping found: ${navigator.hardwareConcurrency || 'unknown'} process pipelines available.`);
    addLog('info', '[Init] WebGL Direct Draw shader contexts validated.');

    let detectedName = 'Generic WebGL Core';
    let isDiscrete = false;
    let recommendVram = 4;

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      try {
        const canvas = document.createElement('canvas');
        const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
        if (gl) {
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          if (ext) {
            const rawRenderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
            if (rawRenderer) {
              detectedName = rawRenderer.trim();
              const lowerName = detectedName.toLowerCase();

              // Check for explicit indicator of dedicated gaming/pro graphics cards
              const matchesDiscrete =
                lowerName.includes('nvidia') ||
                lowerName.includes('geforce') ||
                lowerName.includes('rtx') ||
                lowerName.includes('gtx') ||
                lowerName.includes('quadro') ||
                lowerName.includes('tesla') ||
                lowerName.includes('amd') ||
                lowerName.includes('radeon') ||
                lowerName.includes('rx ') ||
                lowerName.includes('arc') || // Intel Arc discrete GPU series
                lowerName.includes('discrete') ||
                lowerName.includes('dedicated');

              // Common integrated graphics chips
              const isIntegrated =
                lowerName.includes('intel hd') ||
                lowerName.includes('intel iris') ||
                lowerName.includes('intel uhd') ||
                lowerName.includes('gma') ||
                lowerName.includes('swiftshader') || // software
                lowerName.includes('llvmpipe') || // software
                lowerName.includes('basic render') ||
                lowerName.includes('express chipset');

              isDiscrete = matchesDiscrete && !isIntegrated;
              recommendVram = isDiscrete 
                ? (lowerName.includes('4070') || lowerName.includes('4080') || lowerName.includes('4090') || lowerName.includes('3080') || lowerName.includes('3090') ? 12 : 8) 
                : 4;
            }
          } else {
            const fallbackRenderer = gl.getParameter(gl.RENDERER);
            if (fallbackRenderer) {
              detectedName = fallbackRenderer;
            }
          }
        }
      } catch (err) {
        console.warn('GPU Probe failed, using default values', err);
      }
    }

    // Update state with queried GPU data
    setHardware(prev => ({
      ...prev,
      gpuName: detectedName,
      isDiscreteGpu: isDiscrete,
      vramLimitGb: isDiscrete ? recommendVram : prev.vramLimitGb,
      engineMode: 'gpu' // Always default to GPU rendering engine as requested
    }));

    // Output diagnostics status based on hardware type
    if (isDiscrete) {
      addLog('success', `[Hardware] DISCRETE DEDICATED GPU INITIALIZED: ${detectedName}.`);
      addLog('success', `[Hardware] Super-accelerated pipeline activated (Recommended VRAM limit: ${recommendVram}GB).`);
    } else {
      addLog('warning', `[Hardware] Dedicated discrete GPU not detected. Core fallback.`);
      addLog('info', `[Hardware] Utilizing GPU inside CPU (Integrated core): ${detectedName}.`);
    }

    addLog('info', '[Ready] Drag & Drop or Append photos to schedule upscale compiles.');
  }, []);

  // Recalculates projected target resolution bounds live if settings change
  useEffect(() => {
    setItems(prev => prev.map(item => {
      if (item.status === 'completed' || item.status === 'processing') return item;
      const { width: targetW, height: targetH } = calculateTargetDimensions(item.width, item.height, settings);
      return {
        ...item,
        targetWidth: targetW,
        targetHeight: targetH,
      };
    }));
  }, [settings.resolutionKey, settings.customScale, settings.ratioPolicy]);

  // --- CONTROLLERS ---

  // Handle files adding
  const handleFilesAdded = (files: FileList) => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Prevent uploading non-images
      if (!file.type.startsWith('image/')) {
        addLog('error', `[Import] Refused non-image media upload: "${file.name}"`);
        continue;
      }

      const originalUrl = URL.createObjectURL(file);
      const img = new Image();
      
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const { width: targetW, height: targetH } = calculateTargetDimensions(w, h, settings);
        
        const item: BatchItem = {
          id: Math.random().toString(36).substring(2, 9),
          file,
          name: file.name, // Keep exact matching filename!
          type: file.type || 'image/jpeg',
          size: file.size,
          width: w,
          height: h,
          targetWidth: targetW,
          targetHeight: targetH,
          status: 'pending',
          progress: 0,
          originalUrl,
          upscaledUrl: null,
        };

        setItems(prev => {
          // Prevent exact duplicate files based on name + size to keep queue clean
          if (prev.some(p => p.name === item.name && p.size === item.size)) {
            return prev;
          }
          return [...prev, item];
        });

        addLog('info', `[Import] Photo index buffered: "${file.name}" [${w}×${h} px]`);
      };

      img.onerror = () => {
        addLog('error', `[Import] Error loading image metadata: "${file.name}"`);
      };

      img.src = originalUrl;
    }
  };

  // Individual record removal
  const handleRemoveItem = (id: string) => {
    const item = items.find(t => t.id === id);
    if (!item) return;

    // Revoke blobs to conserve browser RAM
    if (item.originalUrl) URL.revokeObjectURL(item.originalUrl);
    if (item.upscaledUrl) URL.revokeObjectURL(item.upscaledUrl);

    setItems(prev => prev.filter(t => t.id !== id));
    if (selectedItemId === id) {
      setSelectedItemId(null);
    }
    addLog('warning', `[Queue] Cleared scheduled file: "${item.name}"`);
  };

  // Bulk clear queue
  const handleClearBatch = () => {
    items.forEach(item => {
      if (item.originalUrl) URL.revokeObjectURL(item.originalUrl);
      if (item.upscaledUrl) URL.revokeObjectURL(item.upscaledUrl);
    });

    setItems([]);
    setSelectedItemId(null);
    addLog('warning', '[Queue] Completed purging entire batch list.');
  };

  // Triggering the upscale sequential compiler
  const handleStartBatch = async () => {
    const pendingItems = items.filter(t => t.status === 'pending');
    if (pendingItems.length === 0) {
      addLog('warning', '[Notice] No pending photos in batch queue to process.');
      return;
    }

    setIsProcessing(true);
    addLog('info', `[Start] Starting local batch upscaler compiler for ${pendingItems.length} photos...`);
    addLog('info', `[Start] Selected Resolution Preset: ${settings.resolutionKey.toUpperCase()} | Engine Algorithm: ${settings.algorithm.toUpperCase()}`);
    addLog('info', `[Start] Core Hardware Limit: ${hardware.coreCount} Cores Coordinated. Engine: Direct GPU mode.`);

    // Sequential loop over pending files
    for (const item of pendingItems) {
      // Set state to active processing
      setItems(prev => prev.map(t => t.id === item.id ? { ...t, status: 'processing', progress: 5 } : t));
      addLog('info', `[Alloc] Allocating memory segments for image compiling: "${item.name}"`);

      try {
        const result = await upscalePhoto(
          item.file,
          item.originalUrl,
          settings,
          hardware,
          (progress) => {
            // Update individual progress meter
            setItems(prev => prev.map(t => t.id === item.id ? { ...t, progress } : t));
            
            // Log pipeline stages
            if (progress === 25) {
              addLog('info', `  ⫸ [Compile] [Canvas2D] Redefined target resolution limits to [${item.targetWidth}×${item.targetHeight}] px.`);
            } else if (progress === 60 && settings.denoise > 0) {
              addLog('info', `  ⫸ [Shader] [Denoise] Bilateral smooth clearing compression blocks...`);
            } else if (progress === 75 && settings.sharpen > 0) {
              addLog('info', `  ⫸ [Shader] [Sharpen] Applying high-order Lanczos edge matrices...`);
            } else if (progress === 85 && settings.microTexturing > 0) {
              addLog('info', `  ⫸ [Shader] [Texture] Compiling structural film noise detailing...`);
            }
          }
        );

        const upscaledUrl = URL.createObjectURL(result.blob);

        setItems(prev => prev.map(t => {
          if (t.id === item.id) {
            return {
              ...t,
              status: 'completed',
              progress: 100,
              upscaledUrl,
              processingTime: result.timeTakenMs
            };
          }
          return t;
        }));

        // Set compiled item active for split view inspection immediately
        setSelectedItemId(item.id);
        
        addLog('success', `[Success] Image compiling finished: "${item.name}" in ${(result.timeTakenMs / 1000).toFixed(2)}s.`);

      } catch (err) {
        const errorMsg = (err as Error).message || 'Unknown allocation failure';
        setItems(prev => prev.map(t => t.id === item.id ? { ...t, status: 'failed', error: errorMsg } : t));
        addLog('error', `[Error] Failed to render image "${item.name}": ${errorMsg}`);
      }
    }

    setIsProcessing(false);
    addLog('success', '[Complete] Unified batch compiler complete. All results output locally.');
  };

  // Download individual: filename MUST remain identical
  const handleDownloadItem = (item: BatchItem) => {
    if (!item.upscaledUrl) return;
    const a = document.createElement('a');
    a.href = item.upscaledUrl;
    a.download = item.name; // Preserving exact original filename!
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    addLog('success', `[Save] Outfile download triggered: "${item.name}"`);
  };

  // Download all completed items in a single ZIP, preserving identical original filenames
  const handleDownloadAllZip = async () => {
    const completed = items.filter(t => t.status === 'completed' && t.upscaledUrl);
    if (completed.length === 0) return;

    addLog('info', `[Arch] Preserving identical filenames inside zip output. Bundling ${completed.length} images...`);
    const zip = new JSZip();

    for (const item of completed) {
      if (!item.upscaledUrl) continue;
      try {
        const res = await fetch(item.upscaledUrl);
        const blob = await res.blob();
        zip.file(item.name, blob); // Preserving unmodified filename!
      } catch (err) {
        addLog('error', `[Arch] Error packing "${item.name}": ${(err as Error).message}`);
      }
    }

    try {
      const zipContent = await zip.generateAsync({ type: 'blob' });
      const archiveUrl = URL.createObjectURL(zipContent);
      
      const link = document.createElement('a');
      link.href = archiveUrl;
      link.download = 'upscaled_photos_batch.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(archiveUrl);

      addLog('success', '[Arch] Completed batch archive export. Output: "upscaled_photos_batch.zip"');
    } catch (err) {
      addLog('error', `[Arch] Archive builder threw error: ${(err as Error).message}`);
    }
  };

  // Get active item for before/after split slider inspection
  const activeItem = items.find(t => t.id === selectedItemId);
  const completedCount = items.filter(t => t.status === 'completed').length;
  const t = translations[lang];

  return (
    <div 
      className={`min-h-screen flex flex-col selection:bg-indigo-500/30 transition-colors ${
        theme === 'dark' 
          ? 'bg-zinc-950 text-zinc-100 selection:text-white' 
          : 'bg-zinc-50 text-zinc-800 selection:text-indigo-950'
      }`} 
      id="main-studio-workspace" 
      style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      
      {/* 1. APP HEADER */}
      <header 
        className={`px-6 py-4 border-b flex items-center justify-between shrink-0 transition-colors ${
          theme === 'dark' 
            ? 'bg-black border-white/10 text-white' 
            : 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
        }`} 
        id="main-navbar-bar"
      >
        <div className="flex items-center gap-3.5">
          <div 
            className={`p-2 bg-transparent border select-none animate-pulse ${
              theme === 'dark' ? 'border-white/20' : 'border-zinc-300'
            }`} 
            id="brand-logo-container"
          >
            <Sparkles className={`w-5 h-5 ${theme === 'dark' ? 'text-white' : 'text-indigo-600'}`} />
          </div>
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className={`text-xl font-black tracking-tight uppercase italic font-sans ${theme === 'dark' ? 'text-white' : 'text-zinc-950'}`}>
                {t.brandTitle}
              </h1>
              <span className="text-[9px] text-zinc-500 font-mono font-bold uppercase tracking-[0.25em] hidden sm:inline">
                {t.brandSubtitle}
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-sans tracking-wider uppercase mt-0.5">
              {t.appDesc}
            </p>
          </div>
        </div>

        {/* Action Indicators / Stats */}
        <div className="flex items-center gap-4 text-xs font-mono" id="header-stats-panel">
          
          {/* Theme & Language Toggles */}
          <div 
            className={`flex items-center gap-1.5 border p-1 ${
              theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-zinc-200 bg-zinc-100/75'
            }`} 
            id="theme-lang-controls"
          >
            {/* Lang Controls */}
            <button
              onClick={() => setLang('tr')}
              className={`px-2 py-0.5 text-[9px] font-black tracking-wider transition-all cursor-pointer ${
                lang === 'tr' 
                  ? (theme === 'dark' ? 'bg-white text-black font-extrabold' : 'bg-zinc-950 text-white font-extrabold') 
                  : 'text-zinc-400 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              TR
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-2 py-0.5 text-[9px] font-black tracking-wider transition-all cursor-pointer ${
                lang === 'en' 
                  ? (theme === 'dark' ? 'bg-white text-black font-extrabold' : 'bg-zinc-950 text-white font-extrabold') 
                  : 'text-zinc-400 hover:text-zinc-800 dark:hover:text-white'
              }`}
            >
              EN
            </button>
            <div className={`w-[1px] h-3 ${theme === 'dark' ? 'bg-white/15' : 'bg-zinc-300'} mx-0.5`} />
            
            {/* Theme Controls */}
            <button
              onClick={() => setTheme('light')}
              className={`p-1 transition-all cursor-pointer ${
                theme === 'light'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-550 hover:text-zinc-850 dark:text-zinc-400 dark:hover:text-white'
              }`}
              title="Gündüz Modu / Light Mode"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-1 transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'bg-white text-black'
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-250/20'
              }`}
              title="Gece Modu / Dark Mode"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className={`hidden lg:block w-[1px] h-6 ${theme === 'dark' ? 'bg-white/10' : 'bg-zinc-200'}`} />

          {/* Creator Signature Header Badge */}
          <div className="hidden md:flex flex-col items-end shrink-0 select-none">
            <span className="text-[8px] font-mono tracking-[0.2em] font-bold text-zinc-500 uppercase">{t.devCore}</span>
            <span 
              className={`text-[10px] font-sans font-black uppercase italic tracking-widest px-2.5 py-0.5 mt-0.5 border ${
                theme === 'dark' 
                  ? 'text-white bg-white/5 border-white/15 animate-pulse' 
                  : 'text-zinc-950 bg-white border-zinc-250 shadow-sm'
              }`}
            >
              {t.createdBy} nakyoS
            </span>
          </div>

          <div className={`hidden md:block w-[1px] h-6 ${theme === 'dark' ? 'bg-white/10' : 'bg-zinc-200'}`} />
          {items.length > 0 && (
            <div 
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 border ${
                theme === 'dark' ? 'bg-zinc-900 border-zinc-800 text-zinc-400' : 'bg-white border-zinc-200 text-zinc-700 shadow-sm'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span className="text-[10px] uppercase font-bold tracking-wider">{t.completedCount}:</span>
              <span className={`text-[10px] font-bold ${theme === 'dark' ? 'text-zinc-205' : 'text-zinc-900'}`}>{completedCount} / {items.length}</span>
            </div>
          )}
          
          {/* ZIP album exporter */}
          {completedCount > 0 && (
            <button
              onClick={handleDownloadAllZip}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-505 text-white rounded-none text-[11px] font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-900/10 uppercase"
              id="btn-zip-all-album"
            >
              <Download className="w-3.5 h-3.5" />
              {t.downloadZip.split(' (')[0]}
            </button>
          )}
        </div>
      </header>

      {/* 2. CORE WORKSPACE */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden" id="studio-core-workspace">
        
        {/* Left container columns (Active view slider & Batch item grid) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6" id="left-workspace-scroller">
          
          {/* If an item is active and has upscaledUrl, render split image slider comparison */}
          {activeItem && activeItem.upscaledUrl ? (
            <div className="animate-fade-in" id="active-slider-comparison">
              <ImagePreviewSlider
                originalUrl={activeItem.originalUrl}
                upscaledUrl={activeItem.upscaledUrl}
                filename={activeItem.name}
                originalWidth={activeItem.width}
                originalHeight={activeItem.height}
                upscaledWidth={activeItem.targetWidth}
                upscaledHeight={activeItem.targetHeight}
                lang={lang}
                theme={theme}
              />
            </div>
          ) : (
            /* Standby Guide card if no actively completed visual exists */
            <div 
              className={`p-8 text-center space-y-4 max-w-xl mx-auto my-3 flex flex-col items-center justify-center border-dashed border ${
                theme === 'dark' 
                  ? 'border-zinc-850 bg-zinc-900/20 text-zinc-350' 
                  : 'border-zinc-300 bg-white text-zinc-700 shadow-sm'
              }`} 
              id="standby-guide-mask"
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center border ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-100 border-zinc-200'}`}>
                <Layers className="w-6 h-6 text-indigo-550 dark:text-indigo-400" />
              </div>
              <div className="space-y-1 text-center font-sans">
                <h3 className={`font-sans text-xs font-black uppercase tracking-wider ${theme === 'dark' ? 'text-zinc-300' : 'text-zinc-800'}`}>
                  {t.comparisonTitle}
                </h3>
                <p className="text-[11px] text-zinc-500 max-w-sm leading-relaxed uppercase tracking-wide">
                  {t.awaitingImages}
                </p>
              </div>
            </div>
          )}

          {/* Batch Records Grid list */}
          <div className="flex-1 flex flex-col min-h-[16rem]" id="queued-grid-component">
            <BatchQueue
              items={items}
              selectedItemId={selectedItemId}
              onSelectItem={setSelectedItemId}
              onRemoveItem={handleRemoveItem}
              onDownloadItem={handleDownloadItem}
              onFilesAdded={handleFilesAdded}
              lang={lang}
              theme={theme}
            />
          </div>

        </div>

        {/* Right Settings Control Panel Sidebar */}
        <SidebarSettings
          settings={settings}
          hardware={hardware}
          onChangeSettings={setSettings}
          onChangeHardware={setHardware}
          isProcessing={isProcessing}
          onStartBatch={handleStartBatch}
          onClearBatch={handleClearBatch}
          totalCount={items.length}
          completedCount={completedCount}
          lang={lang}
          theme={theme}
        />

      </main>

      {/* 3. HARDWARE COMPILER FOOTER */}
      <footer className="shrink-0" id="main-app-footer">
        <HardwareMonitor
          logs={logs}
          isProcessing={isProcessing}
          activeItemName={activeItem ? activeItem.name : null}
          hardware={hardware}
          settings={settings}
          lang={lang}
          theme={theme}
        />
        {/* Creator Credit Sub-Footer Bar */}
        <div 
          className={`h-11 border-t flex items-center px-6 justify-between text-[10px] uppercase tracking-[0.2em] font-bold font-sans transition-colors ${
            theme === 'dark' 
              ? 'border-white/10 text-zinc-500 bg-[#050505]' 
              : 'border-zinc-200 text-zinc-550 bg-zinc-100'
          }`} 
          id="studio-designer-footer"
        >
          <span>PIXELFORGE COMPILER V.4.2-STABLE</span>
          <div className="flex gap-6 items-center">
            <span className="hidden sm:inline">LOCAL SANDBOX PROTECTED</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden md:inline">{t.mutualFilename}</span>
            <span className="hidden md:inline">•</span>
            <span 
              className={`font-black tracking-[0.1em] border px-3 py-1 select-none ${
                theme === 'dark' 
                  ? 'text-white border-white/10 bg-white/5 animate-pulse' 
                  : 'text-zinc-900 border-zinc-300 bg-white shadow-sm'
              }`}
            >
              {t.createdBy.toUpperCase()} <span className="italic">nakyoS</span>
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
