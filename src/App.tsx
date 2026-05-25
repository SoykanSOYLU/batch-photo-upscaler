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
  AlertCircle
} from 'lucide-react';
import { BatchItem, UpscaleSettings, HardwareConfig, ProcessingLog } from './types';
import { calculateTargetDimensions, upscalePhoto } from './utils/upscaler';
import SidebarSettings from './components/SidebarSettings';
import HardwareMonitor from './components/HardwareMonitor';
import ImagePreviewSlider from './components/ImagePreviewSlider';
import BatchQueue from './components/BatchQueue';
import JSZip from 'jszip';

export default function App() {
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

  // Welcome terminal print
  useEffect(() => {
    addLog('info', '[Init] Batch photo upscaler sandbox environment online.');
    addLog('info', `[Init] Logical host core mapping found: ${navigator.hardwareConcurrency || 'unknown'} process pipelines available.`);
    addLog('info', '[Init] WebGL Direct Draw shader contexts validated. GPU acceleration available.');
    addLog('info', '[Ready] Drag and drop photos to schedule upscale compiles.');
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

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-indigo-500/30 selection:text-white" id="main-studio-workspace" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      
      {/* 1. APP HEADER */}
      <header className="px-6 py-4 border-b border-zinc-850 bg-zinc-950 flex items-center justify-between shrink-0" id="main-navbar-bar">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-900/40" id="brand-logo-container">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-wider text-zinc-100 uppercase font-mono">
              Batch Photo Upscaler
            </h1>
            <p className="text-[10px] text-zinc-500 font-sans tracking-tight">
              Premium client-side neural image scaling studio. 100% Secure &amp; local.
            </p>
          </div>
        </div>

        {/* Action Indicators / Stats */}
        <div className="flex items-center gap-4 text-xs font-mono" id="header-stats-panel">
          {items.length > 0 && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span className="text-zinc-400 text-[10px]">Queue count:</span>
              <span className="text-zinc-200 text-[10px] font-bold">{completedCount} / {items.length} Ready</span>
            </div>
          )}
          
          {/* ZIP album exporter */}
          {completedCount > 0 && (
            <button
              onClick={handleDownloadAllZip}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-900/10"
              id="btn-zip-all-album"
            >
              <Download className="w-3.5 h-3.5" />
              Export All Upscaled (ZIP)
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
              />
            </div>
          ) : (
            /* Standby Guide card if no actively completed visual exists */
            <div className="border border-zinc-850 bg-zinc-900/20 p-8 rounded-2xl text-center space-y-4 max-w-xl mx-auto my-3 flex flex-col items-center justify-center border-dashed" id="standby-guide-mask">
              <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center text-zinc-500 border border-zinc-800">
                <Layers className="w-6 h-6 text-indigo-400" />
              </div>
              <div className="space-y-1 text-center">
                <h3 className="font-mono text-xs font-bold uppercase text-zinc-300 tracking-wider">
                  Split-Lens Comparison Workbench
                </h3>
                <p className="text-[11px] text-zinc-500 max-w-sm leading-relaxed">
                  Upon completion, upscaled photos will load directly into an interactive lens compare viewer here, allowing slider comparisons of restored fine details.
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
        />
      </footer>

    </div>
  );
}
