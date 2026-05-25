/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  ChevronUp, 
  ChevronDown, 
  Activity, 
  Terminal, 
  Cpu, 
  Zap, 
  Layers,
  Thermometer
} from 'lucide-react';
import { ProcessingLog, HardwareConfig, UpscaleSettings } from '../types';
import { translations, Lang } from '../utils/translations';

interface HardwareMonitorProps {
  logs: ProcessingLog[];
  isProcessing: boolean;
  activeItemName: string | null;
  hardware: HardwareConfig;
  settings: UpscaleSettings;
  lang: Lang;
  theme: 'light' | 'dark';
}

export default function HardwareMonitor({
  logs,
  isProcessing,
  activeItemName,
  hardware,
  settings,
  lang,
  theme,
}: HardwareMonitorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cpuUsage, setCpuUsage] = useState(0);
  const [temp, setTemp] = useState(42);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const t = translations[lang];

  // Auto-scroll logic for compilation logs
  useEffect(() => {
    if (isOpen && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isOpen]);

  // Simulate hardware fluctuation telemetry when processing
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isProcessing) {
      interval = setInterval(() => {
        const usageBase = hardware.engineMode === 'gpu' ? 12 : 65;
        const randomness = Math.floor(Math.random() * 25);
        setCpuUsage(Math.min(99, usageBase + randomness));
        
        const tempBase = hardware.engineMode === 'gpu' ? 62 : 55;
        const tempRand = Math.floor(Math.random() * 8);
        setTemp(Math.min(95, tempBase + tempRand));
      }, 1000);
    } else {
      interval = setInterval(() => {
        setCpuUsage(Math.max(2, Math.floor(Math.random() * 8)));
        setTemp(Math.max(38, 38 + Math.floor(Math.random() * 4)));
      }, 3000);
    }

    return () => clearInterval(interval);
  }, [isProcessing, hardware.engineMode]);

  const maxCores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  const isDark = theme === 'dark';

  return (
    <div 
      className={`border-t flex flex-col transition-all duration-300 ${
        isDark 
          ? 'bg-black border-white/10 text-zinc-350' 
          : 'bg-white border-zinc-200 text-zinc-805 shadow-[0_-4px_16px_rgba(0,0,0,0.03)]'
      }`} 
      id="hardware-telemetry-shelf"
    >
      
      {/* 1. MINIMIZED SUMMARY TELEMETRY STRIP */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-6 py-2.5 flex flex-wrap items-center justify-between text-[11px] font-mono select-none transition-colors border-b ${
          isDark 
            ? 'hover:bg-zinc-950 border-white/5 text-zinc-400' 
            : 'hover:bg-zinc-50 border-zinc-100 text-zinc-650'
        }`}
        id="telemetry-summary"
      >
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Activity className={`w-4 h-4 text-sky-502 ${isProcessing ? 'animate-pulse text-emerald-500' : 'text-zinc-500'}`} />
            <span className={`font-sans font-black uppercase tracking-wider text-[10px] ${isDark ? 'text-zinc-300' : 'text-zinc-900'}`}>
              {t.systemBoard}
            </span>
          </div>
          
          <div className="hidden sm:block w-[1px] h-3 bg-zinc-800" />

          {/* Core Usage */}
          <div className="flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-zinc-505 shrink-0" />
            <span className="uppercase tracking-tight text-zinc-500 text-[9.5px]">{t.cpuUtility}:</span>
            <span className={`font-bold font-mono text-[10.5px] ${isProcessing ? 'text-amber-500 font-extrabold' : (isDark ? 'text-zinc-300' : 'text-zinc-900')}`}>
              {cpuUsage}%
            </span>
          </div>

          <div className="hidden md:block w-[1px] h-3 bg-zinc-800" />

          {/* Engine Type */}
          <div className="flex items-center gap-2">
            <Zap className={`w-3.5 h-3.5 shrink-0 ${hardware.engineMode === 'gpu' ? 'text-yellow-500' : 'text-sky-500'}`} />
            <span className="uppercase tracking-tight text-zinc-500 text-[9.5px]">{t.coreEng}:</span>
            <span className={`font-bold text-[10px] ${isDark ? 'text-zinc-350' : 'text-zinc-850'}`}>
              {hardware.engineMode === 'gpu' ? 'WebGL GPU acceleration' : `Local Pool Thread (${hardware.coreCount} Cores)`}
            </span>
          </div>

          {/* Temperature sensor */}
          <div className="hidden md:flex items-center gap-1.5">
            <Thermometer className="w-3.5 h-3.5 text-red-500 shrink-0" />
            <span className="uppercase text-zinc-505 text-[9.5px]">{lang === 'tr' ? 'SICAKLIK:' : 'TEMP:'}</span>
            <span className={`font-mono font-bold text-[10px] ${temp > 70 ? 'text-red-550 animate-pulse' : (isDark ? 'text-zinc-300' : 'text-zinc-900')}`}>
              {temp}°C
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Active processing element marquee indicator */}
          {isProcessing && activeItemName && (
            <div className="hidden md:flex items-center gap-2 px-2.5 py-0.5 border border-blue-500/20 bg-blue-500/5 animate-pulse text-[10px] text-blue-400">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              <span className="uppercase font-bold tracking-wider">{t.compilerWorking}: {activeItemName}</span>
            </div>
          )}

          <div className="flex items-center gap-1 cursor-pointer">
            <span className="uppercase font-bold tracking-widest text-[9.5px]">{isOpen ? t.hideLogs : t.showLogs}</span>
            {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </div>
        </div>
      </button>

      {/* 2. EXPANDED LOGS TERMINAL BOARD */}
      {isOpen && (
        <div 
          className={`p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 transition-all animate-fade-in text-xs font-sans ${
            isDark ? 'bg-zinc-950/95' : 'bg-zinc-50/95'
          }`} 
          id="hardware-expanded-board"
        >
          {/* Telemetry charts column */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className={`text-[10px] tracking-[0.25em] font-extrabold uppercase ${isDark ? 'text-zinc-500' : 'text-zinc-700'}`}>
              {lang === 'tr' ? 'DONANIM PERFORMANS RAYI' : 'RESOURCE METRICS PORT'}
            </h3>
            
            <div className={`p-4 border space-y-4 ${isDark ? 'bg-black border-white/5' : 'bg-white border-zinc-200 shadow-sm'}`} id="expanded-telemetry-panels">
              {/* CPU Meter */}
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-[9.5px] text-zinc-500 uppercase">
                  <span>{t.cpuLimit}</span>
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-zinc-950'}`}>{cpuUsage}%</span>
                </div>
                {/* Meter graphic bar */}
                <div className={`h-1.5 w-full overflow-hidden border ${isDark ? 'bg-zinc-900 border-white/5' : 'bg-zinc-100 border-zinc-250'}`}>
                  <div 
                    className={`h-full transition-all duration-300 ${cpuUsage > 80 ? 'bg-amber-500' : 'bg-blue-600'}`}
                    style={{ width: `${cpuUsage}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-zinc-550 uppercase">
                  <span>{hardware.coreCount} / {maxCores} PHYSICAL THREADS INTUITION ACTIVE</span>
                </div>
              </div>

              {/* Memory allocations */}
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-[9.5px] text-zinc-500 uppercase">
                  <span>{lang === 'tr' ? 'Kullanılan Bellek Limiti:' : 'Committed Memory Bounds:'}</span>
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-zinc-950'}`}>{hardware.engineMode === 'gpu' ? 'VRAM LIMIT' : 'RAM ALLOCATOR'}</span>
                </div>
                {/* Meter graphic bar */}
                <div className={`h-1.5 w-full overflow-hidden border ${isDark ? 'bg-zinc-900 border-white/5' : 'bg-zinc-100 border-zinc-250'}`}>
                  <div 
                    className="bg-purple-600 h-full transition-all duration-300"
                    style={{ width: `${(hardware.vramLimitGb / 16) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-zinc-550 uppercase">
                  <span>{hardware.vramLimitGb} GB LIMIT CAPTURE BOUNDS</span>
                </div>
              </div>

              {/* Diagnostics system adapter metadata info */}
              <div className={`text-[9.5px] font-mono p-3 space-y-1 rounded-none uppercase ${isDark ? 'bg-zinc-900/50 text-zinc-400' : 'bg-zinc-50 text-zinc-700'}`}>
                <div>Adapter: <strong className={isDark ? 'text-zinc-300' : 'text-zinc-950'}>{hardware.gpuName}</strong></div>
                <div>Discrete Core: <strong className={hardware.isDiscreteGpu ? 'text-emerald-500' : 'text-amber-600'}>
                  {hardware.isDiscreteGpu ? (lang === 'tr' ? 'EVET (GÜÇLÜ)' : 'YES (Dedicated)') : (lang === 'tr' ? 'HAYIR (DAHİLİ)' : 'NO (Integrated)')}
                </strong></div>
                <div>Render Target: <strong className={isDark ? 'text-zinc-300' : 'text-zinc-950'}>{settings.resolutionKey.toUpperCase()} UHD</strong></div>
                <div>Denoise: <strong className={isDark ? 'text-zinc-300' : 'text-zinc-950'}>{settings.denoise}% Bilateral</strong></div>
              </div>
            </div>
          </div>

          {/* Scrolling output console column */}
          <div className="lg:col-span-8 flex flex-col space-y-4">
            <div className="flex items-center justify-between text-[10px] tracking-[0.25em] font-extrabold uppercase">
              <span className={isDark ? 'text-zinc-500' : 'text-zinc-700'}>{t.pipelineLogs}</span>
              <span className="font-mono text-[9px] uppercase tracking-normal p-0.5 border border-green-500/20 bg-green-500/5 text-green-500">
                {lang === 'tr' ? '● BAĞLANTI SAKİN' : '● PIPELINE IDLE'}
              </span>
            </div>

            {/* Scrolling console box */}
            <div 
              className={`flex-1 h-44 rounded-none border p-4 font-mono text-[10px] overflow-y-auto space-y-2 select-text ${
                isDark 
                  ? 'bg-[#030303] border-white/10 text-zinc-400' 
                  : 'bg-white border-zinc-250 text-zinc-800 shadow-inner'
              }`} 
              id="logs-console"
            >
              {logs.length === 0 ? (
                <div className="text-zinc-500 italic p-2 text-center select-none uppercase tracking-wide mt-5">
                  {lang === 'tr' ? 'Henüz hiçbir log sinyali üretilmedi. Toplu işlem başlattığınızda donanım ve işleme logları burada akacaktır.' : 'Pipeline idle. Trigger execute batch to stream diagnostic hardware compiler logs here.'}
                </div>
              ) : (
                logs.map((log) => {
                  let badgeColor = isDark ? 'text-zinc-500' : 'text-zinc-650';
                  let termBorder = 'border-transparent';
                  
                  if (log.type === 'error') {
                    badgeColor = 'text-red-500 font-bold';
                    termBorder = isDark ? 'border-red-950/50 bg-red-950/10' : 'border-red-200 bg-red-50';
                  } else if (log.type === 'success') {
                    badgeColor = 'text-emerald-500 font-bold';
                  } else if (log.type === 'warning') {
                    badgeColor = 'text-amber-500 font-bold';
                  }

                  return (
                    <div 
                      key={log.id} 
                      className={`text-[10px] px-2 py-1 flex items-start gap-2.5 transition-colors border leading-relaxed ${termBorder}`}
                      id={`log-row-${log.id}`}
                    >
                      <span className="text-zinc-600 select-none font-sans mt-0.5 text-[8.5px]">{log.timestamp.split('T')[1]?.substring(0, 8) || '00:00:00'}</span>
                      <span className={`${badgeColor} uppercase shrink-0 font-extrabold tracking-wide`}>[{log.type.toUpperCase()}]</span>
                      <span className="break-all whitespace-pre-wrap select-all">{log.message}</span>
                    </div>
                  );
                })
              )}
              <div ref={logsEndRef} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
