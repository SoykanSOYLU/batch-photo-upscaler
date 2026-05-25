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
}: SidebarSettingsProps) {
  const [activeTab, setActiveTab] = useState<'scaling' | 'filters' | 'hardware'>('scaling');
  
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

  return (
    <div className="w-full lg:w-96 bg-[#0A0A0A] border-l border-white/10 flex flex-col h-full text-zinc-300 font-sans" id="studio-sidebar-panel">
      {/* Header */}
      <div className="p-6 border-b border-white/10 flex items-center justify-between" id="sidebar-header">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-zinc-400" />
          <h2 className="text-[11px] font-black tracking-[0.2em] text-white uppercase font-sans">
            Configuration
          </h2>
        </div>
        <div className="flex items-center gap-1.5 bg-zinc-900 border border-white/10 px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider text-zinc-400">
          <Activity className="w-3 h-3 animate-pulse text-blue-500" />
          Local Pipeline Stable
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-white/10 bg-black" id="sidebar-tabs">
        <button
          onClick={() => setActiveTab('scaling')}
          className={`py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 ${
            activeTab === 'scaling'
              ? 'border-white text-white bg-white/5'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
          id="tab-scaling"
        >
          <Layers className="w-3.5 h-3.5" />
          Scaling
        </button>
        <button
          onClick={() => setActiveTab('filters')}
          className={`py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 ${
            activeTab === 'filters'
              ? 'border-white text-white bg-white/5'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
          id="tab-filters"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Shaders
        </button>
        <button
          onClick={() => setActiveTab('hardware')}
          className={`py-3.5 text-[10px] font-sans font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 ${
            activeTab === 'hardware'
              ? 'border-white text-white bg-white/5'
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
          id="tab-hardware"
        >
          <Cpu className="w-3.5 h-3.5" />
          Threads
        </button>
      </div>

      {/* Settings Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6" id="sidebar-content-scroll">
        
        {/* TAB 1: SCALING BOUNDS */}
        {activeTab === 'scaling' && (
          <div className="space-y-6" id="scaling-panel">
            {/* Target Resolutions */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-4 block">
                Target Resolution Presets
              </label>
              <div className="grid grid-cols-1 gap-2" id="resolution-buttons-grid">
                {(['2k', '4k', '8k', 'custom'] as ResolutionKey[]).map((key) => {
                  const isSelected = settings.resolutionKey === key;
                  return (
                    <button
                      key={key}
                      onClick={() => handleResolutionChange(key)}
                      className={`p-4 text-left border rounded-none transition-all ${
                        isSelected
                          ? 'border-white bg-white text-black'
                          : 'border-white/10 text-white hover:bg-white/5 group bg-transparent'
                      }`}
                      id={`btn-res-${key}`}
                    >
                      <div className="flex items-end justify-between">
                        <span className="block text-4xl font-black italic uppercase tracking-tighter">
                          {key}
                        </span>
                        {key === '8k' && (
                          <span className={`text-[9px] font-mono px-1 py-0.5 rounded ${isSelected ? 'bg-black text-white border border-black/20' : 'bg-zinc-900 text-zinc-400 border border-white/10'}`}>
                            ULTRA HD+
                          </span>
                        )}
                        {key === '4k' && (
                          <span className={`text-[9px] font-mono px-1 py-0.5 rounded ${isSelected ? 'bg-black text-white border border-black/20' : 'bg-zinc-900 text-zinc-400 border border-white/10'}`}>
                            ULTRA HD
                          </span>
                        )}
                      </div>
                      <div className={`text-[9.5px] uppercase mt-1.5 tracking-wide ${isSelected ? 'opacity-80 font-bold' : 'text-zinc-500'}`}>
                        {key === '2k' && '2560 × 1440 • WEB STANDARD'}
                        {key === '4k' && '3840 × 2160 • RESOLUTION PRO'}
                        {key === '8k' && '7680 × 4320 • CINEMA GRADE'}
                        {key === 'custom' && 'DYNAMIC MULTIPLIER SCALE'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Scale Factor Slider */}
            {settings.resolutionKey === 'custom' && (
              <div className="space-y-3 p-4 bg-zinc-900/30 rounded-none border border-white/10 animate-fade-in" id="custom-scale-slider-container">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                  <span className="text-zinc-400">Custom Scale Factor</span>
                  <span className="text-white font-mono">{settings.customScale.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="1.1"
                  max="8.0"
                  step="0.1"
                  value={settings.customScale}
                  onChange={(e) => onChangeSettings({ ...settings, customScale: parseFloat(e.target.value) })}
                  className="w-full accent-white cursor-pointer h-1 bg-zinc-800 appearance-none"
                  id="range-custom-scale"
                />
                <p className="text-[10px] text-zinc-500 uppercase tracking-tight">
                  Resizes the photos proportionally based on their original width and height dimensions.
                </p>
              </div>
            )}

            {/* Ratio Policy Choice */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-3 block">
                Preserved Ratio Policy
              </label>
              <div className="grid grid-cols-2 gap-2" id="ratio-policy-grid">
                <button
                  onClick={() => onChangeSettings({ ...settings, ratioPolicy: 'fit' })}
                  className={`py-3 px-3 text-[10px] font-bold uppercase tracking-wider rounded-none border transition-all ${
                    settings.ratioPolicy === 'fit'
                      ? 'border-white bg-white text-black'
                      : 'border-white/10 bg-transparent text-zinc-400 hover:text-white'
                  }`}
                  id="btn-policy-fit"
                >
                  Fit Ratio
                </button>
                <button
                  onClick={() => onChangeSettings({ ...settings, ratioPolicy: 'stretch' })}
                  className={`py-3 px-3 text-[10px] font-bold uppercase tracking-wider rounded-none border transition-all ${
                    settings.ratioPolicy === 'stretch'
                      ? 'border-white bg-white text-black'
                      : 'border-white/10 bg-transparent text-zinc-400 hover:text-white'
                  }`}
                  id="btn-policy-stretch"
                >
                  Stretch
                </button>
              </div>
              <p className="text-[10px] uppercase text-zinc-500 mt-2.5 leading-relaxed">
                {settings.ratioPolicy === 'fit' 
                  ? 'Recommended. Scales the photo proportionally inside bounds without skewing.' 
                  : 'Warning. Stretches exact width and height of source to box standard.'}
              </p>
            </div>

            {/* Upscaling Algorithm Choose */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-3 block">
                Resampling Engine Algorithm
              </label>
              <div className="space-y-2" id="algorithm-list">
                {(['bilinear', 'lanczos', 'super-res'] as UpscaleAlgorithm[]).map((alg) => {
                  const isSelected = settings.algorithm === alg;
                  return (
                    <button
                      key={alg}
                      onClick={() => handleAlgorithmChange(alg)}
                      className={`w-full p-4 rounded-none border text-left transition-all flex items-start gap-3.5 ${
                        isSelected
                          ? 'border-white bg-white/5 text-white'
                          : 'border-white/10 bg-transparent text-zinc-400 hover:border-white/30'
                      }`}
                      id={`btn-alg-${alg}`}
                    >
                      <div className={`p-1.5 mt-0.5 rounded-none ${isSelected ? 'bg-white text-black font-extrabold' : 'bg-zinc-900 border border-white/10 text-zinc-500'}`}>
                        {alg === 'bilinear' && <Zap className="w-3.5 h-3.5" />}
                        {alg === 'lanczos' && <Sliders className="w-3.5 h-3.5" />}
                        {alg === 'super-res' && <Sparkles className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <div className="font-sans text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                          {alg === 'bilinear' && 'Bilinear (Fast Accel)'}
                          {alg === 'lanczos' && 'Lanczos-3 (Geometric Precision)'}
                          {alg === 'super-res' && 'AI Detail Reconstruction'}
                        </div>
                        <div className="text-[10px] text-zinc-550 mt-1 leading-normal uppercase">
                          {alg === 'bilinear' && 'Basic hardware linear interpolation. Extreme speeds.'}
                          {alg === 'lanczos' && 'Advanced multi-pass sinc convolutions.'}
                          {alg === 'super-res' && 'Simulates depth mapping & unsharp pixel arrays. Best detail.'}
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
            <div className="p-4 bg-zinc-900/30 border border-white/10 text-[10px] uppercase text-zinc-400 flex items-start gap-3 tracking-wide leading-relaxed">
              <Sparkles className="w-4 h-4 text-white shrink-0 mt-0.5" />
              <span>
                These filter shaders run directly on the local canvas object, executing pixel-by-pixel mathematical operations during compilation.
              </span>
            </div>

            {/* Slider 1: Bilateral Denoising */}
            <div className="space-y-2.5" id="slider-denoise">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-400">JPEG Denoise Strength</span>
                <span className={`font-mono ${settings.denoise > 0 ? 'text-white font-bold' : 'text-zinc-600'}`}>{settings.denoise}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.denoise}
                onChange={(e) => onChangeSettings({ ...settings, denoise: parseInt(e.target.value) })}
                className="w-full accent-white cursor-pointer h-1 bg-zinc-800 appearance-none"
                id="range-denoise"
              />
              <p className="text-[10px] uppercase text-zinc-550">
                Smooths block boundaries but preserves high contrast lines.
              </p>
            </div>

            {/* Slider 2: Lanczos Edge Sharpening */}
            <div className="space-y-2.5" id="slider-sharpen">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-400">Lanczos Edge Sharpen</span>
                <span className={`font-mono ${settings.sharpen > 0 ? 'text-white font-bold' : 'text-zinc-600'}`}>{settings.sharpen}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.sharpen}
                disabled={settings.algorithm === 'super-res'}
                onChange={(e) => onChangeSettings({ ...settings, sharpen: parseInt(e.target.value) })}
                className="w-full accent-white cursor-pointer h-1 bg-zinc-800 appearance-none disabled:opacity-30"
                id="range-sharpen"
              />
              <p className="text-[10px] uppercase text-zinc-550">
                {settings.algorithm === 'super-res' 
                  ? 'Locked. AI Ultra-Detail manages optimal edge sharpness natively.' 
                  : 'Applies unsharp-mask convolution vector sharpening to image borders.'}
              </p>
            </div>

            {/* Slider 3: AI Micro-Texturing */}
            <div className="space-y-2.5" id="slider-micro-texturing">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-400">Micro-Grain Texturing</span>
                <span className={`font-mono ${settings.microTexturing > 0 ? 'text-white font-bold' : 'text-zinc-600'}`}>{settings.microTexturing}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.microTexturing}
                disabled={settings.algorithm === 'super-res'}
                onChange={(e) => onChangeSettings({ ...settings, microTexturing: parseInt(e.target.value) })}
                className="w-full accent-white cursor-pointer h-1 bg-zinc-800 appearance-none disabled:opacity-30"
                id="range-micro-texturing"
              />
              <p className="text-[10px] uppercase text-zinc-550">
                {settings.algorithm === 'super-res'
                  ? 'Locked. AI Ultra-Detail manages optimal texture scales natively.'
                  : 'Infuses high frequency noise spectrums into smooth resolution plates.'}
              </p>
            </div>

            {/* Toggle 4: HDR Tone Boost */}
            <div className="flex items-center justify-between p-4 bg-zinc-900/30 border border-white/10 rounded-none" id="hdr-boost-toggle-container">
              <div className="space-y-1 pr-4">
                <div className="text-[10px] font-bold text-white uppercase tracking-wider">Adaptive HDR Tone Boost</div>
                <div className="text-[9.5px] uppercase text-zinc-500 leading-normal">
                  Extends range of color scales for high visual impact.
                </div>
              </div>
              <button
                onClick={() => onChangeSettings({ ...settings, hdrBoost: !settings.hdrBoost })}
                className={`w-11 h-6 transition-colors flex items-center p-1 cursor-pointer rounded-none border ${
                  settings.hdrBoost ? 'bg-white border-white justify-end' : 'bg-black border-white/20 justify-start'
                }`}
                id="btn-hdr-boost"
              >
                <span className={`w-4 h-4 block ${settings.hdrBoost ? 'bg-black' : 'bg-zinc-600'}`} />
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: HARDWARE DESIGN */}
        {activeTab === 'hardware' && (
          <div className="space-y-6" id="hardware-panel">
            {/* Engine Selection */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-3 block">
                Hardware Device
              </label>
              <div className="grid grid-cols-2 gap-2" id="engine-mode-grid">
                <button
                  onClick={() => onChangeHardware({ ...hardware, engineMode: 'gpu' })}
                  className={`p-4 border rounded-none text-left transition-all ${
                    hardware.engineMode === 'gpu'
                      ? 'border-white bg-white text-black'
                      : 'border-white/10 bg-transparent text-zinc-400 hover:text-white'
                  }`}
                  id="btn-engine-gpu"
                >
                  <div className="font-sans text-[11px] font-black uppercase tracking-wider flex items-center justify-between">
                    <span>GPU Direct</span>
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  <div className="text-[9px] uppercase mt-1 opacity-70">
                    WebGL subsystem
                  </div>
                </button>
                <button
                  onClick={() => onChangeHardware({ ...hardware, engineMode: 'cpu' })}
                  className={`p-4 border rounded-none text-left transition-all ${
                    hardware.engineMode === 'cpu'
                      ? 'border-white bg-white text-black'
                      : 'border-white/10 bg-transparent text-zinc-400 hover:text-white'
                  }`}
                  id="btn-engine-cpu"
                >
                  <div className="font-sans text-[11px] font-black uppercase tracking-wider flex items-center justify-between">
                    <span>Multi-CPU</span>
                    <Cpu className="w-3.5 h-3.5 text-sky-500" />
                  </div>
                  <div className="text-[9px] uppercase mt-1 opacity-70">
                    Thread parallel pool
                  </div>
                </button>
              </div>
            </div>

            {/* Core threads Allocation Slider */}
            <div className="space-y-2.5 p-4 bg-zinc-900/30 border border-white/10" id="cpu-allocation-container">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-400">CPU Thread Limit</span>
                <span className="text-white font-mono">{hardware.coreCount} / {maxCores} Cores</span>
              </div>
              <input
                type="range"
                min="1"
                max={maxCores}
                value={hardware.coreCount}
                onChange={(e) => onChangeHardware({ ...hardware, coreCount: parseInt(e.target.value) })}
                className="w-full accent-white cursor-pointer h-1 bg-zinc-800 appearance-none"
                id="range-cpu-cores"
              />
              <div className="text-[9.5px] uppercase text-zinc-550">
                Coordinates Logical simultaneous CPU threads for math segments.
              </div>
            </div>

            {/* VRAM Limit Allocation Slider */}
            <div className="space-y-2.5 p-4 bg-zinc-900/30 border border-white/10" id="vram-allocation-container">
              <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                <span className="text-zinc-400">Allocated VRAM Limit</span>
                <span className="text-white font-mono">{hardware.vramLimitGb} GB</span>
              </div>
              <input
                type="range"
                min="1"
                max="16"
                step="1"
                value={hardware.vramLimitGb}
                onChange={(e) => onChangeHardware({ ...hardware, vramLimitGb: parseInt(e.target.value) })}
                className="w-full accent-white cursor-pointer h-1 bg-zinc-800 appearance-none"
                id="range-vram-gb"
              />
              <div className="text-[9.5px] uppercase text-zinc-550">
                Establishes memory bounds limits. Current peak memory cache: <span className="text-white font-bold">{estimateRamMb()}MB</span>.
              </div>
            </div>

            {/* Local Engine Diagnostics */}
            <div className="p-4 bg-zinc-900/10 border border-white/10 space-y-3 font-mono" id="engine-diagnostics">
              <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2">
                <Monitor className="w-3.5 h-3.5" /> DIAGNOSTICS LOG
              </div>
              <div className="space-y-2 text-[10.5px] text-zinc-400">
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span className="uppercase text-zinc-500">Host:</span>
                  <span className="text-white">Sandboxed Web UI</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span className="uppercase text-zinc-500">WebGL Acceleration:</span>
                  <span className="text-[#3ba55d] uppercase font-bold flex items-center gap-1 text-[9.5px]">
                    <span className="w-1.5 h-1.5 bg-[#3ba55d] rounded-full animate-pulse"></span> ACTIVE (100% LOCAL)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="uppercase text-zinc-500">Max System Cores:</span>
                  <span className="text-white">{maxCores} PHYSICAL</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action panel */}
      <div className="p-6 border-t border-white/10 bg-black space-y-3" id="sidebar-actions-panel">
        <button
          onClick={onStartBatch}
          disabled={totalCount === 0 || isProcessing}
          className={`w-full py-5 px-4 rounded-none text-lg font-black font-sans tracking-tight uppercase flex items-center justify-center gap-3 transition-all cursor-pointer select-none active:translate-y-[1.5px] ${
            totalCount === 0
              ? 'bg-zinc-900 text-zinc-650 border border-white/5 cursor-not-allowed'
              : isProcessing
              ? 'bg-blue-900/50 text-blue-300 border border-blue-500/20 cursor-wait animate-pulse'
              : 'bg-blue-600 hover:bg-blue-500 text-white italic shadow-[0_4px_24px_rgba(37,99,235,0.2)]'
          }`}
          id="btn-trigger-upscale"
        >
          <span className="uppercase font-black text-xl italic">{isProcessing ? 'COMPILING...' : 'EXECUTE BATCH'}</span>
          <svg className={`w-5 h-5 transition-transform ${isProcessing ? 'animate-spin' : 'group-hover:translate-x-1'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </button>

        <button
          onClick={onClearBatch}
          disabled={totalCount === 0 || isProcessing}
          className={`w-full py-2.5 text-[10px] uppercase font-bold tracking-widest text-zinc-500 hover:text-red-400 hover:bg-red-950/20 border border-transparent hover:border-red-900/30 transition-all flex items-center justify-center gap-1.5 ${
            totalCount === 0 || isProcessing ? 'opacity-20 cursor-not-allowed' : 'cursor-pointer'
          }`}
          id="btn-clear-batch"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Configuration Queue
        </button>
      </div>
    </div>
  );
}
