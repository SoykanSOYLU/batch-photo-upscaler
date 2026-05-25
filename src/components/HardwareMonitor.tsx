/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useRef } from 'react';
import { Terminal, Cpu, Zap, Database, BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import { ProcessingLog, HardwareConfig, UpscaleSettings } from '../types';

interface HardwareMonitorProps {
  logs: ProcessingLog[];
  isProcessing: boolean;
  activeItemName: string | null;
  hardware: HardwareConfig;
  settings: UpscaleSettings;
}

export default function HardwareMonitor({
  logs,
  isProcessing,
  activeItemName,
  hardware,
  settings,
}: HardwareMonitorProps) {
  const [cpuLoad, setCpuLoad] = useState<number[]>([]);
  const [gpuLoad, setGpuLoad] = useState(2);
  const [vramUsage, setVramUsage] = useState(0.08); // GB
  const [throughput, setThroughput] = useState(0); // MP/s
  const [isMinimized, setIsMinimized] = useState(false);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Initialize/Update CPU threads values
  useEffect(() => {
    const threadCount = hardware.coreCount;
    setCpuLoad(Array(threadCount).fill(1).map(() => Math.floor(Math.random() * 4) + 1));
  }, [hardware.coreCount]);

  // Telemetry fluctuation during processing
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isProcessing) {
      interval = setInterval(() => {
        // Fluctuate CPU threads active loads
        setCpuLoad(prev => prev.map(() => Math.floor(Math.random() * 25) + 70));
        
        // Fluctuate GPU engine activities
        if (hardware.engineMode === 'gpu') {
          setGpuLoad(Math.floor(Math.random() * 20) + 75);
          setVramUsage(prev => {
            const maxVal = settings.resolutionKey === '8k' ? 2.85 : settings.resolutionKey === '4k' ? 1.04 : 0.42;
            const variation = (Math.random() - 0.5) * 0.05;
            return Math.min(hardware.vramLimitGb, Math.max(0.2, maxVal + variation));
          });
        } else {
          setGpuLoad(Math.floor(Math.random() * 8) + 10);
          setVramUsage(Math.max(0.08, 0.12 + Math.random() * 0.04));
        }

        // Fluctuate processing speed (megapixels per sec)
        const baseSpeed = settings.resolutionKey === '2k' ? 42.5 : settings.resolutionKey === '4k' ? 24.8 : 12.1;
        const multiplier = hardware.engineMode === 'gpu' ? 1.8 : 0.8 + (hardware.coreCount * 0.12);
        setThroughput(parseFloat((baseSpeed * multiplier + (Math.random() - 0.5) * 2).toFixed(1)));

      }, 350);
    } else {
      // Idle state
      interval = setInterval(() => {
        setCpuLoad(prev => prev.map(() => Math.floor(Math.random() * 3) + 1));
        setGpuLoad(Math.floor(Math.random() * 2) + 1);
        setVramUsage(0.08);
        setThroughput(0);
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isProcessing, hardware.engineMode, hardware.coreCount, settings.resolutionKey, hardware.vramLimitGb]);

  // Auto-scroll logs terminal
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  return (
    <div className="bg-black border-t border-white/10 transition-all duration-300 flex flex-col font-mono text-[11px] text-zinc-400" id="studio-hardware-monitor">
      {/* Title Bar / Header */}
      <div 
        className="px-5 py-3.5 bg-black border-b border-white/10 flex items-center justify-between cursor-pointer select-none"
        onClick={() => setIsMinimized(!isMinimized)}
        id="hm-header"
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-zinc-400" />
          <h3 className="font-sans font-black tracking-tight text-white uppercase text-xs italic">
            HARDWARE & PIPELINE TELEMETRY
          </h3>
          {isProcessing && (
            <span className="flex items-center gap-2 bg-white text-black px-2 py-0.5 rounded-none font-sans font-black text-[9px] tracking-widest animate-pulse">
              ACTIVE ({throughput} MP/S)
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-zinc-500">
          <div className="flex items-center gap-3 text-[9px] uppercase font-bold tracking-widest">
            <span className="flex items-center gap-1 text-zinc-400"><Cpu className="w-3 h-3" /> CPU: {isProcessing ? 'UTILIZED' : 'IDLE'}</span>
            <span className="flex items-center gap-1 text-zinc-400"><Zap className="w-3 h-3" /> GPU: {isProcessing && hardware.engineMode === 'gpu' ? 'ACCEL' : 'STANDBY'}</span>
          </div>
          <button className="text-zinc-400 hover:text-white" id="btn-toggle-hm">
            {isMinimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Panel Content */}
      {!isMinimized && (
        <div className="grid grid-cols-1 md:grid-cols-12 h-60 divide-y md:divide-y-0 md:divide-x divide-white/10" id="hm-main-panel">
          
          {/* Diagnostic Stats (Left 5 Columns) */}
          <div className="md:col-span-5 p-5 flex flex-col justify-between overflow-y-auto space-y-4" id="hm-metrics-column">
            {/* Title */}
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2">
              <BarChart3 className="w-3.5 h-3.5" /> SANDBOX METRIC COORDINATOR
            </div>

            {/* Logical cores active visualizer */}
            <div className="space-y-2" id="cores-grid-container">
              <div className="flex justify-between text-[9px] tracking-wider uppercase text-zinc-500 font-bold">
                <span>CPU CORES:</span>
                <span className="text-zinc-300">
                  {isProcessing ? 'HEAVY ACCELERATION' : 'STANDBY'} ({hardware.coreCount} UNITS)
                </span>
              </div>
              <div className="grid grid-cols-8 gap-1.5" id="cores-grid">
                {cpuLoad.map((load, idx) => (
                  <div key={idx} className="bg-[#050505] p-1.5 border border-white/10 flex flex-col items-center justify-between h-11" id={`core-item-${idx}`}>
                    <span className="text-[8px] text-zinc-655 font-black">C{idx+1}</span>
                    <div className="w-full bg-black h-3 border border-white/5 overflow-hidden relative">
                      <div 
                        className={`absolute bottom-0 w-full transition-all duration-300 ${
                          load > 80 ? 'bg-red-500' : load > 50 ? 'bg-zinc-400' : 'bg-white'
                        }`}
                        style={{ height: `${load}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* GPU Core Load & VRAM Meters */}
            <div className="grid grid-cols-2 gap-3" id="gpu-vram-meters-grid">
              {/* GPU Load meter */}
              <div className="bg-[#050505] border border-white/10 p-3 space-y-2" id="gpu-load-subpanel">
                <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                  <span>GPU ENGINE</span>
                  <span className="text-white font-mono">{gpuLoad}%</span>
                </div>
                <div className="w-full bg-black border border-white/5 h-2 overflow-hidden">
                  <div 
                    className="bg-white h-full transition-all duration-300"
                    style={{ width: `${gpuLoad}%` }}
                  />
                </div>
              </div>

              {/* VRAM memory meter */}
              <div className="bg-[#050505] border border-white/10 p-3 space-y-2" id="vram-load-subpanel">
                <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                  <span>VRAM MASS</span>
                  <span className="text-white font-mono">{vramUsage.toFixed(2)} GB</span>
                </div>
                <div className="w-full bg-black border border-white/5 h-2 overflow-hidden">
                  <div 
                    className="bg-white h-full transition-all duration-300"
                    style={{ width: `${(vramUsage / hardware.vramLimitGb) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Active processing element tracker summary */}
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-zinc-500 flex justify-between items-center bg-[#050505] px-3 py-2 border border-white/10" id="pipeline-resource-banner">
              <span>PIPELINE DISPATCH:</span>
              <span className="text-white max-w-[180px] font-bold truncate">
                {isProcessing && activeItemName ? activeItemName : 'STANDBY IDLE'}
              </span>
            </div>
          </div>

          {/* Scrolling Terminal Code Output (Right 7 columns) */}
          <div className="md:col-span-7 p-5 flex flex-col h-full overflow-hidden bg-black" id="hm-terminal-column">
            {/* Terminal Title */}
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 border-b border-white/10 pb-2.5 flex justify-between items-center" id="terminal-title-container">
              <span>DEBUG DISPATCH RASTER LOGS</span>
              <span className="text-[8px] font-black text-black bg-white px-1.5 py-0.5 uppercase tracking-wider">AUTO-SYNC</span>
            </div>
            
            {/* Logs Area */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[10.5px] leading-normal scrollbar-thin scrollbar-thumb-zinc-800" id="terminal-logs-scroll">
              {logs.length === 0 ? (
                <div className="text-zinc-650 italic py-6 text-center uppercase tracking-wide">
                  COORDINATOR ONLINE. AWAITING TARGET IMAGES TO INIT FLUID METADATA...
                </div>
              ) : (
                logs.map((log) => (
                  <div 
                    key={log.id} 
                    className={`flex items-start gap-2.5 ${
                      log.type === 'error' ? 'text-red-400' :
                      log.type === 'warning' ? 'text-amber-400' :
                      log.type === 'success' ? 'text-emerald-400' :
                      'text-zinc-400'
                    }`}
                    id={`log-${log.id}`}
                  >
                    <span className="text-zinc-600 shrink-0 font-bold">[{log.timestamp}]</span>
                    <span className="break-all">{log.message}</span>
                  </div>
                ))
              )}
              <div ref={terminalEndRef} />
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
