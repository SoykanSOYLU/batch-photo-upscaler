/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  Cpu, 
  Layers, 
  Settings, 
  Zap, 
  Sliders, 
  Play, 
  Trash2, 
  Sparkles, 
  SlidersHorizontal,
  Monitor,
  Activity
} from 'lucide-react';
import { UpscaleSettings, HardwareConfig, ResolutionKey, UpscaleAlgorithm } from '../types';
import { translations, Lang } from '../utils/translations';

interface SidebarSettingsProps {
  settings: UpscaleSettings;
  hardware: HardwareConfig;
  onChangeSettings: (settings: UpscaleSettings) => void;
  onChangeHardware: (hardware: HardwareConfig) => void;
  isProcessing: boolean;
  onStartBatch: () => void;
  onClearBatch: () => void;
  totalCount: number;
  completedCount: number;
  lang: Lang;
  theme: 'light' | 'dark';
}

export default function SidebarSettings({
  settings,
  hardware,
  onChangeSettings,
  onChangeHardware,
  isProcessing,
  onStartBatch,
  onClearBatch,
  totalCount,
  completedCount,
  lang,
  theme,
}: SidebarSettingsProps) {
  const [activeTab, setActiveTab] = useState<'scaling' | 'filters' | 'hardware'>('scaling');
  const t = translations[lang];
  
  const handleResolutionChange = (key: ResolutionKey) => {
    onChangeSettings({ ...settings, resolutionKey: key });
  };

  const handleAlgorithmChange = (alg: UpscaleAlgorithm) => {
    onChangeSettings({ ...settings, algorithm: alg });
  };

  const maxCores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;

  // Estimates RAM consumption dynamically based on target scaling and filters active
  const estimateRamMb = () => {
    let baseRam = 120; // minimal loading allocation
    const resFactor = settings.resolutionKey === '8k' ? 1200 : settings.resolutionKey === '4k' ? 400 : 150;
    const filterFactor = (settings.denoise > 0 ? 50 : 0) + (settings.sharpen > 0 ? 30 : 0);
    const workerFactor = hardware.engineMode === 'cpu' ? hardware.coreCount * 45 : 80;
    
    return baseRam + resFactor + filterFactor + workerFactor;
  };

  const isDark = theme === 'dark';

  return (
    <div 
      className={`w-full lg:w-96 border-l flex flex-col h-full transition-colors ${
        isDark 
          ? 'bg-[#0A0A0A] border-white/10 text-zinc-300' 
          : 'bg-white border-zinc-200 text-zinc-800 shadow-sm'
      }`} 
      id="studio-sidebar-panel"
    >
      {/* Header */}
      <div 
        className={`p-6 border-b flex items-center justify-between transition-colors ${
          isDark ? 'border-white/10' : 'border-zinc-200 bg-zinc-50/50'
        }`} 
        id="sidebar-header"
      >
        <div className="flex items-center gap-2">
          <Settings className={`w-4 h-4 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`} />
          <h2 className={`text-[11px] font-black tracking-[0.2em] uppercase font-sans ${isDark ? 'text-white' : 'text-zinc-950'}`}>
            {t.controlsTitle}
          </h2>
        </div>
        <div 
          className={`flex items-center gap-1.5 border px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider ${
            isDark 
              ? 'bg-zinc-900 border-white/10 text-zinc-400' 
              : 'bg-white border-zinc-200 text-zinc-600 shadow-sm'
          }`}
        >
          <Activity className="w-3 h-3 animate-pulse text-blue-500" />
          PIPELINE SECURE
        </div>
      </div>

      {/* Tabs */}
      <div 
        className={`grid grid-cols-3 border-b transition-colors ${
          isDark ? 'border-white/10 bg-black' : 'border-zinc-200 bg-zinc-150/70'
        }`} 
        id="sidebar-tabs"
      >
        <button
          onClick={() => setActiveTab('scaling')}
          className={`py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 cursor-pointer ${
            activeTab === 'scaling'
              ? (isDark ? 'border-white text-white bg-white/5' : 'border-zinc-950 text-zinc-950 bg-white')
              : (isDark ? 'border-transparent text-zinc-500 hover:text-zinc-300' : 'border-transparent text-zinc-400 hover:text-zinc-700')
          }`}
          id="tab-scaling"
        >
          <Layers className="w-3.5 h-3.5" />
          {lang === 'tr' ? 'ÖLÇEKLER' : 'SCALING'}
        </button>
        <button
          onClick={() => setActiveTab('filters')}
          className={`py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 cursor-pointer ${
            activeTab === 'filters'
              ? (isDark ? 'border-white text-white bg-white/5' : 'border-zinc-950 text-zinc-950 bg-white')
              : (isDark ? 'border-transparent text-zinc-500 hover:text-zinc-300' : 'border-transparent text-zinc-400 hover:text-zinc-700')
          }`}
          id="tab-filters"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {lang === 'tr' ? 'FİLTRELER' : 'SHADERS'}
        </button>
        <button
          onClick={() => setActiveTab('hardware')}
          className={`py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 cursor-pointer ${
            activeTab === 'hardware'
              ? (isDark ? 'border-white text-white bg-white/5' : 'border-zinc-950 text-zinc-950 bg-white')
              : (isDark ? 'border-transparent text-zinc-500 hover:text-zinc-300' : 'border-transparent text-zinc-400 hover:text-zinc-700')
          }`}
          id="tab-hardware"
        >
          <Cpu className="w-3.5 h-3.5" />
          {lang === 'tr' ? 'DONANIM' : 'THREADS'}
        </button>
      </div>

      {/* Settings Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 animate-fade-in" id="sidebar-content-scroll">
        
        {/* TAB 1: SCALING BOUNDS */}
        {activeTab === 'scaling' && (
          <div className="space-y-6" id="scaling-panel">
            {/* Target Resolutions */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-extrabold mb-4 block">
                {t.dimensionPreset}
              </label>
              <div className="grid grid-cols-1 gap-2" id="resolution-buttons-grid">
                {(['2k', '4k', '8k', 'custom'] as ResolutionKey[]).map((key) => {
                  const isSelected = settings.resolutionKey === key;
                  return (
                    <button
                      key={key}
                      onClick={() => handleResolutionChange(key)}
                      className={`p-4 text-left border rounded-none transition-all cursor-pointer ${
                        isSelected
                          ? (isDark ? 'border-white bg-white text-black font-extrabold' : 'border-zinc-950 bg-zinc-950 text-white font-extrabold')
                          : (isDark ? 'border-white/10 text-white hover:bg-white/5 bg-transparent' : 'border-zinc-200 text-zinc-805 hover:bg-zinc-50 bg-white')
                      }`}
                      id={`btn-res-${key}`}
                    >
                      <div className="flex items-end justify-between">
                        <span className="block text-4xl font-black italic uppercase tracking-tighter">
                          {key}
                        </span>
                        {key === '8k' && (
                          <span className={`text-[9px] font-mono px-1 py-0.5 rounded ${
                            isSelected 
                              ? (isDark ? 'bg-black text-white border border-black/20' : 'bg-white text-black border border-zinc-200') 
                              : (isDark ? 'bg-zinc-900 text-zinc-400 border border-white/10' : 'bg-zinc-100 text-zinc-600 border border-zinc-200')
                          }`}>
                            ULTRA HD+
                          </span>
                        )}
                        {key === '4k' && (
                          <span className={`text-[9px] font-mono px-1 py-0.5 rounded ${
                            isSelected 
                              ? (isDark ? 'bg-black text-white border border-black/20' : 'bg-white text-black border border-zinc-200') 
                              : (isDark ? 'bg-zinc-900 text-zinc-400 border border-white/10' : 'bg-zinc-100 text-zinc-600 border border-zinc-200')
                          }`}>
                            ULTRA HD
                          </span>
                        )}
                      </div>
                      <div className={`text-[9.5px] uppercase mt-1.5 tracking-wide ${isSelected ? 'opacity-80 font-bold' : 'text-zinc-500'}`}>
                        {key === '2k' && '2560 × 1440 • WEB STANDARD'}
                        {key === '4k' && '3840 × 2160 • RESOLUTION PRO'}
                        {key === '8k' && '7680 × 4320 • CINEMA GRADE'}
                        {key === 'custom' && (lang === 'tr' ? 'DİNAMİK ÖLÇEK ÇARPANI' : 'DYNAMIC MULTIPLIER SCALE')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Scale Factor Slider */}
            {settings.resolutionKey === 'custom' && (
              <div 
                className={`space-y-3 p-4 rounded-none border animate-fade-in ${
                  isDark ? 'bg-zinc-900/30 border-white/10' : 'bg-zinc-100 border-zinc-200 shadow-sm'
                }`} 
                id="custom-scale-slider-container"
              >
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                  <span className="text-zinc-500">{lang === 'tr' ? 'Özel Ölçekleme Çarpanı' : 'Custom Scale Factor'}</span>
                  <span className={`font-mono ${isDark ? 'text-white' : 'text-zinc-905 font-black'}`}>{settings.customScale.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="1.1"
                  max="8.0"
                  step="0.1"
                  value={settings.customScale}
                  onChange={(e) => onChangeSettings({ ...settings, customScale: parseFloat(e.target.value) })}
                  className={`w-full cursor-pointer h-1 appearance-none ${isDark ? 'accent-white bg-zinc-800' : 'accent-zinc-950 bg-zinc-200'}`}
                  id="range-custom-scale"
                />
                <p className="text-[10px] text-zinc-500 uppercase tracking-tight">
                  {lang === 'tr' ? 'Fotoğrafları orijinal boyutlarına göre en-boy oranını koruyarak çarpar.' : 'Resizes the photos proportionally based on their original width and height dimensions.'}
                </p>
              </div>
            )}

            {/* Ratio Policy Choice */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-extrabold mb-3 block">
                {t.ratioPolicy}
              </label>
              <div className="grid grid-cols-2 gap-2" id="ratio-policy-grid">
                <button
                  onClick={() => onChangeSettings({ ...settings, ratioPolicy: 'fit' })}
                  className={`py-3 px-3 text-[10px] font-bold uppercase tracking-wider rounded-none border transition-all cursor-pointer ${
                    settings.ratioPolicy === 'fit'
                      ? (isDark ? 'border-white bg-white text-black' : 'border-zinc-950 bg-zinc-950 text-white')
                      : (isDark ? 'border-white/10 bg-transparent text-zinc-400 hover:text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50')
                  }`}
                  id="btn-policy-fit"
                >
                  {lang === 'tr' ? 'Sabit Oran' : 'Fit Ratio'}
                </button>
                <button
                  onClick={() => onChangeSettings({ ...settings, ratioPolicy: 'stretch' })}
                  className={`py-3 px-3 text-[10px] font-bold uppercase tracking-wider rounded-none border transition-all cursor-pointer ${
                    settings.ratioPolicy === 'stretch'
                      ? (isDark ? 'border-white bg-white text-black' : 'border-zinc-950 bg-zinc-950 text-white')
                      : (isDark ? 'border-white/10 bg-transparent text-zinc-400 hover:text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50')
                  }`}
                  id="btn-policy-stretch"
                >
                  {lang === 'tr' ? 'Tuvale Sığdır' : 'Stretch'}
                </button>
              </div>
              <p className="text-[10px] uppercase text-zinc-500 mt-2.5 leading-relaxed">
                {settings.ratioPolicy === 'fit' ? t.arFit : t.arStretch}
              </p>
            </div>

            {/* Upscaling Algorithm Choose */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-extrabold mb-3 block">
                {t.upscaleAlgorithm}
              </label>
              <div className="space-y-2" id="algorithm-list">
                {(['bilinear', 'lanczos', 'super-res'] as UpscaleAlgorithm[]).map((alg) => {
                  const isSelected = settings.algorithm === alg;
                  return (
                    <button
                      key={alg}
                      onClick={() => handleAlgorithmChange(alg)}
                      className={`w-full p-4 rounded-none border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                        isSelected
                          ? (isDark ? 'border-white bg-white/5 text-white' : 'border-zinc-950 bg-zinc-50 text-zinc-950 shadow-sm')
                          : (isDark ? 'border-white/10 bg-transparent text-zinc-400 hover:border-white/30' : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50')
                      }`}
                      id={`btn-alg-${alg}`}
                    >
                      <div className={`p-1.5 mt-0.5 rounded-none ${
                        isSelected 
                          ? (isDark ? 'bg-white text-black font-extrabold' : 'bg-zinc-950 text-white font-extrabold') 
                          : (isDark ? 'bg-zinc-900 border border-white/10 text-zinc-550' : 'bg-zinc-100 border border-zinc-200 text-zinc-450')
                      }`}>
                        {alg === 'bilinear' && <Zap className="w-3.5 h-3.5" />}
                        {alg === 'lanczos' && <Sliders className="w-3.5 h-3.5" />}
                        {alg === 'super-res' && <Sparkles className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <div className="font-sans text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                          {alg === 'bilinear' && (lang === 'tr' ? 'Bilineer Filtre' : 'Bilinear')}
                          {alg === 'lanczos' && (lang === 'tr' ? 'Lanczos-3' : 'Lanczos-3 (Precise)')}
                          {alg === 'super-res' && (lang === 'tr' ? 'Yapay Zeka Rekonstrüksiyon' : 'Neural Super-Res')}
                        </div>
                        <div className="text-[10px] mt-1 leading-normal uppercase">
                          {alg === 'bilinear' && (lang === 'tr' ? 'Hızlı donanım ekran kartı interpolasyonu.' : 'Basic hardware linear interpolation. Extreme speeds.')}
                          {alg === 'lanczos' && (lang === 'tr' ? 'Kenar yumuşatma konvolüsyon filtreleri.' : 'Advanced multi-pass sinc convolutions.')}
                          {alg === 'super-res' && (lang === 'tr' ? 'Doku sentezi ve pikselleri matris simülasyonu.' : 'Simulates depth mapping & unsharp pixel arrays.')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DETAIL SHADERS / FILTERS */}
        {activeTab === 'filters' && (
          <div className="space-y-6" id="filters-panel">
            <div 
              className={`p-4 border text-[10px] uppercase flex items-start gap-3 tracking-wide leading-relaxed ${
                isDark ? 'bg-zinc-900/30 border-white/10 text-zinc-400' : 'bg-zinc-100 border-zinc-200 text-zinc-700'
              }`}
            >
              <Sparkles className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-white' : 'text-indigo-600'}`} />
              <span>
                {lang === 'tr' 
                  ? 'Matematiksel olarak her bir piksel, tarayıcı arka plan shader motorunda doğrudan yerel olarak işlenir.' 
                  : 'These filter shaders run directly on the local canvas object, executing pixel-by-pixel mathematical operations.'}
              </span>
            </div>

            {/* Slider 1: Bilateral Denoising */}
            <div className="space-y-2.5" id="slider-denoise">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-500">{lang === 'tr' ? 'Gürültü Azaltma (Denoise)' : 'JPEG Denoise Strength'}</span>
                <span className={`font-mono ${settings.denoise > 0 ? (isDark ? 'text-white font-black' : 'text-zinc-950 font-black') : 'text-zinc-600'}`}>{settings.denoise}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.denoise}
                onChange={(e) => onChangeSettings({ ...settings, denoise: parseInt(e.target.value) })}
                className={`w-full cursor-pointer h-1 appearance-none ${isDark ? 'accent-white bg-zinc-800' : 'accent-zinc-950 bg-zinc-200'}`}
                id="range-denoise"
              />
              <p className="text-[10px] uppercase text-zinc-500">
                {lang === 'tr' ? 'Yumuşak renk geçişlerini koruyarak blok pikselleşmeleri giderir.' : 'Smooths block boundaries but preserves high contrast lines.'}
              </p>
            </div>

            {/* Slider 2: Lanczos Edge Sharpening */}
            <div className="space-y-2.5" id="slider-sharpen">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-500">{lang === 'tr' ? 'Kenar Netleştirme' : 'Lanczos Edge Sharpen'}</span>
                <span className={`font-mono ${settings.sharpen > 0 ? (isDark ? 'text-white font-black' : 'text-zinc-950 font-black') : 'text-zinc-600'}`}>{settings.sharpen}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.sharpen}
                disabled={settings.algorithm === 'super-res'}
                onChange={(e) => onChangeSettings({ ...settings, sharpen: parseInt(e.target.value) })}
                className={`w-full cursor-pointer h-1 appearance-none disabled:opacity-30 ${isDark ? 'accent-white bg-zinc-800' : 'accent-zinc-950 bg-zinc-200'}`}
                id="range-sharpen"
              />
              <p className="text-[10px] uppercase text-zinc-500">
                {settings.algorithm === 'super-res' 
                  ? (lang === 'tr' ? 'Kilitli. Yapay Zeka kenar netliğini otomatik ölçekler.' : 'Locked. AI Ultra-Detail manages optimal edge sharpness natively.') 
                  : (lang === 'tr' ? 'Resim kenar çizgilerine dinamik unsharp matrisi uygular.' : 'Applies unsharp-mask convolution vector sharpening to image borders.')}
              </p>
            </div>

            {/* Slider 3: AI Micro-Texturing */}
            <div className="space-y-2.5" id="slider-micro-texturing">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-500">{lang === 'tr' ? 'Gren Dokusu (Grain)' : 'Micro-Grain Texturing'}</span>
                <span className={`font-mono ${settings.microTexturing > 0 ? (isDark ? 'text-white font-black' : 'text-zinc-950 font-black') : 'text-zinc-600'}`}>{settings.microTexturing}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.microTexturing}
                disabled={settings.algorithm === 'super-res'}
                onChange={(e) => onChangeSettings({ ...settings, microTexturing: parseInt(e.target.value) })}
                className={`w-full cursor-pointer h-1 appearance-none disabled:opacity-30 ${isDark ? 'accent-white bg-zinc-800' : 'accent-zinc-950 bg-zinc-200'}`}
                id="range-micro-texturing"
              />
              <p className="text-[10px] uppercase text-zinc-500">
                {settings.algorithm === 'super-res'
                  ? (lang === 'tr' ? 'Kilitli. Yapay zeka doku detaylarını kendisi üretir.' : 'Locked. AI Ultra-Detail manages optimal texture scales natively.')
                  : (lang === 'tr' ? 'Düz tabaka pürüzlerini yüksek dereceli gürültü spektrumuyla süsler.' : 'Infuses high frequency noise spectrums into smooth resolution plates.')}
              </p>
            </div>

            {/* Toggle 4: HDR Tone Boost */}
            <div 
              className={`flex items-center justify-between p-4 border rounded-none ${
                isDark ? 'bg-zinc-900/30 border-white/10' : 'bg-zinc-105 border-zinc-200 shadow-sm bg-zinc-50'
              }`} 
              id="hdr-boost-toggle-container"
            >
              <div className="space-y-1 pr-4">
                <div className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                  {lang === 'tr' ? 'Adaptif HDR Renk Artışı' : 'Adaptive HDR Tone Boost'}
                </div>
                <div className="text-[9.5px] uppercase text-zinc-550 leading-normal">
                  {lang === 'tr' ? 'Görsel etkiyi artırmak için kontrast ve renk sınırlarını genişletir.' : 'Extends range of color scales for high visual impact.'}
                </div>
              </div>
              <button
                onClick={() => onChangeSettings({ ...settings, hdrBoost: !settings.hdrBoost })}
                className={`w-11 h-6 transition-colors flex items-center p-1 cursor-pointer rounded-none border ${
                  settings.hdrBoost 
                    ? (isDark ? 'bg-white border-white justify-end' : 'bg-zinc-950 border-zinc-950 justify-end') 
                    : (isDark ? 'bg-black border-white/20 justify-start' : 'bg-white border-zinc-250 justify-start')
                }`}
                id="btn-hdr-boost"
              >
                <span className={`w-4 h-4 block ${settings.hdrBoost ? (isDark ? 'bg-black' : 'bg-white') : 'bg-zinc-400'}`} />
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: HARDWARE DESIGN */}
        {activeTab === 'hardware' && (
          <div className="space-y-6" id="hardware-panel">
            {/* Engine Selection */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-extrabold mb-3 block">
                {lang === 'tr' ? 'Donanım Hızlandırıcı Tipi' : 'Hardware Accelerator Device'}
              </label>
              <div className="grid grid-cols-2 gap-2" id="engine-mode-grid">
                <button
                  onClick={() => onChangeHardware({ ...hardware, engineMode: 'gpu' })}
                  className={`p-4 border rounded-none text-left transition-all cursor-pointer ${
                    hardware.engineMode === 'gpu'
                      ? (isDark ? 'border-white bg-white text-black font-extrabold' : 'border-zinc-950 bg-zinc-950 text-white font-extrabold')
                      : (isDark ? 'border-white/10 bg-transparent text-zinc-400 hover:text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50')
                  }`}
                  id="btn-engine-gpu"
                >
                  <div className="font-sans text-[11px] font-black uppercase tracking-wider flex items-center justify-between">
                    <span>GPU Direct</span>
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  <div className="text-[9px] uppercase mt-1 opacity-70">
                    WebGL CORE
                  </div>
                </button>
                <button
                  onClick={() => onChangeHardware({ ...hardware, engineMode: 'cpu' })}
                  className={`p-4 border rounded-none text-left transition-all cursor-pointer ${
                    hardware.engineMode === 'cpu'
                      ? (isDark ? 'border-white bg-white text-black font-extrabold' : 'border-zinc-950 bg-zinc-950 text-white font-extrabold')
                      : (isDark ? 'border-white/10 bg-transparent text-zinc-400 hover:text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50')
                  }`}
                  id="btn-engine-cpu"
                >
                  <div className="font-sans text-[11px] font-black uppercase tracking-wider flex items-center justify-between">
                    <span>Multi-CPU</span>
                    <Cpu className="w-3.5 h-3.5 text-sky-500" />
                  </div>
                  <div className="text-[9px] uppercase mt-1 opacity-70">
                    CPU POOL
                  </div>
                </button>
              </div>
            </div>

            {/* Core threads Allocation Slider */}
            <div 
              className={`space-y-2.5 p-4 border ${
                isDark ? 'bg-zinc-900/30 border-white/10' : 'bg-zinc-100 border-zinc-200 shadow-sm'
              }`} 
              id="cpu-allocation-container"
            >
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-500">{lang === 'tr' ? 'CPU İşlem Hat Limit' : 'CPU Thread Limit'}</span>
                <span className={`font-mono ${isDark ? 'text-white' : 'text-zinc-950 font-black'}`}>{hardware.coreCount} / {maxCores} {lang === 'tr' ? 'Çekirdek' : 'Cores'}</span>
              </div>
              <input
                type="range"
                min="1"
                max={maxCores}
                value={hardware.coreCount}
                onChange={(e) => onChangeHardware({ ...hardware, coreCount: parseInt(e.target.value) })}
                className={`w-full cursor-pointer h-1 appearance-none ${isDark ? 'accent-white bg-zinc-800' : 'accent-zinc-950 bg-zinc-200'}`}
                id="range-cpu-cores"
              />
              <div className="text-[9.5px] uppercase text-zinc-500">
                {lang === 'tr' ? 'Eşzamanlı gerçekleştirilen piksel segmentlerinin paralel hesaplama sayısını sınırlar.' : 'Coordinates Logical simultaneous CPU threads for math segments.'}
              </div>
            </div>

            {/* VRAM Limit Allocation Slider */}
            <div 
              className={`space-y-2.5 p-4 border ${
                isDark ? 'bg-zinc-900/30 border-white/10' : 'bg-zinc-100 border-zinc-200 shadow-sm'
              }`} 
              id="vram-allocation-container"
            >
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-500">{lang === 'tr' ? 'VRAM Tahsis Sınırı' : 'Allocated VRAM Limit'}</span>
                <span className={`font-mono ${isDark ? 'text-white' : 'text-zinc-950 font-black'}`}>{hardware.vramLimitGb} GB</span>
              </div>
              <input
                type="range"
                min="1"
                max="16"
                step="1"
                value={hardware.vramLimitGb}
                onChange={(e) => onChangeHardware({ ...hardware, vramLimitGb: parseInt(e.target.value) })}
                className={`w-full cursor-pointer h-1 appearance-none ${isDark ? 'accent-white bg-zinc-800' : 'accent-zinc-950 bg-zinc-200'}`}
                id="range-vram-gb"
              />
              <div className="text-[9.5px] uppercase text-zinc-500">
                {lang === 'tr' ? 'Tahmini bellek limiti.' : 'Establishes GPU memory bounds calculation.'} {lang === 'tr' ? 'Mevcut tepe önbelleği:' : 'Current peak cached memory estimate:'} <span className={isDark ? 'text-white font-bold' : 'text-zinc-950 font-bold'}>{estimateRamMb()}MB</span>.
              </div>
            </div>

            {/* Local Engine Diagnostics */}
            <div 
              className={`p-4 border space-y-3 font-mono ${
                isDark ? 'bg-zinc-900/10 border-white/10' : 'bg-zinc-50 border-zinc-200 shadow-inner'
              }`} 
              id="engine-diagnostics"
            >
              <div className={`text-[9px] font-bold uppercase tracking-widest flex items-center gap-1.5 border-b pb-2 ${
                isDark ? 'border-white/5 text-zinc-500' : 'border-zinc-200 text-zinc-600'
              }`}>
                <Monitor className="w-3.5 h-3.5" /> {lang === 'tr' ? 'SİSTEM BİLGİ PLAKASI' : 'DIAGNOSTICS BOARD'}
              </div>
              <div className={`space-y-2 text-[10.5px] ${isDark ? 'text-zinc-400' : 'text-zinc-700'}`}>
                <div className={`flex justify-between border-b pb-1 ${isDark ? 'border-white/5' : 'border-zinc-100'}`}>
                  <span className="uppercase text-zinc-500">{lang === 'tr' ? 'Yerel Host:' : 'Host:'}</span>
                  <span className={isDark ? 'text-white' : 'text-zinc-950 font-bold'}>Local Sandbox</span>
                </div>
                <div className={`flex flex-col gap-1 border-b pb-1.5 pt-0.5 ${isDark ? 'border-white/5' : 'border-zinc-105'}`}>
                  <span className="uppercase text-zinc-505 text-[9.5px] font-bold">{lang === 'tr' ? 'Grafik Donanım Bağdaştırıcı:' : 'Graphics Hardware Adapter:'}</span>
                  <span className={`${isDark ? 'text-white' : 'text-zinc-900'} select-all text-[10px] break-words uppercase font-semibold`}>
                    {hardware.gpuName || 'Scanning Environment...'}
                  </span>
                  <span className="text-[9px] font-bold uppercase mt-0.5">
                    {hardware.isDiscreteGpu ? (
                      <span className="text-emerald-500">{lang === 'tr' ? '✓ Harici Özel Ekran Kartı Aktif' : '✓ Dedicated Discrete GPU Active'}</span>
                    ) : (
                      <span className="text-amber-600">{lang === 'tr' ? '⚠ İşlemci İçi Grafik Bağdaştırıcı' : '⚠ Integrated GPU Core Fallback'}</span>
                    )}
                  </span>
                </div>
                <div className={`flex justify-between border-b pb-1 ${isDark ? 'border-white/5' : 'border-zinc-100'}`}>
                  <span className="uppercase text-zinc-500">{lang === 'tr' ? 'WebGL Hızlandırıcı:' : 'WebGL Acceleration:'}</span>
                  <span className="text-emerald-600 uppercase font-bold flex items-center gap-1 text-[9.5px]">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span> {lang === 'tr' ? 'AKTİF (YEREL)' : 'ACTIVE (LOCAL)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="uppercase text-zinc-500">{lang === 'tr' ? 'Maksimum Donanım Çekirdeği:' : 'Max System Cores:'}</span>
                  <span className={isDark ? 'text-white' : 'text-zinc-950 font-semibold'}>{maxCores} PHYSICAL</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action panel */}
      <div 
        className={`p-6 border-t flex flex-col gap-3 transition-colors ${
          isDark ? 'border-white/10 bg-black' : 'border-zinc-200 bg-zinc-100'
        }`} 
        id="sidebar-actions-panel"
      >
        <button
          onClick={onStartBatch}
          disabled={totalCount === 0 || isProcessing}
          className={`w-full py-5 px-4 rounded-none text-lg font-black font-sans tracking-tight uppercase flex items-center justify-center gap-3 transition-all cursor-pointer select-none active:translate-y-[1.5px] ${
            totalCount === 0
              ? 'bg-zinc-300 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-650 cursor-not-allowed border border-transparent'
              : isProcessing
              ? 'bg-blue-900/50 text-blue-300 border border-blue-500/20 cursor-wait animate-pulse'
              : 'bg-blue-600 hover:bg-blue-500 text-white italic shadow-[0_4px_24px_rgba(37,99,235,0.25)]'
          }`}
          id="btn-trigger-upscale"
        >
          <span className="uppercase font-black text-xl italic">
            {isProcessing 
              ? (lang === 'tr' ? 'İŞLENİYOR...' : 'COMPILING...') 
              : (lang === 'tr' ? 'TOPLU ÖLÇEKLENDİR' : 'EXECUTE BATCH')}
          </span>
          <svg className={`w-5 h-5 transition-transform ${isProcessing ? 'animate-spin' : 'group-hover:translate-x-1'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </button>

        <button
          onClick={onClearBatch}
          disabled={totalCount === 0 || isProcessing}
          className={`w-full py-2.5 text-[10px] uppercase font-semibold tracking-widest transition-all flex items-center justify-center gap-1.5 ${
            totalCount === 0 || isProcessing 
              ? 'opacity-20 cursor-not-allowed text-zinc-500' 
              : 'cursor-pointer text-zinc-500 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/20 border border-transparent hover:border-red-200 dark:hover:border-red-900/30'
          }`}
          id="btn-clear-batch"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t.clearAll}
        </button>
      </div>
    </div>
  );
}
