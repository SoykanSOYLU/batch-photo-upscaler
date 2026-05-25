/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { Sparkles, Image as ImageIcon, Maximize2, ArrowLeftRight } from 'lucide-react';

interface ImagePreviewSliderProps {
  originalUrl: string;
  upscaledUrl: string;
  filename: string;
  originalWidth: number;
  originalHeight: number;
  upscaledWidth: number;
  upscaledHeight: number;
}

export default function ImagePreviewSlider({
  originalUrl,
  upscaledUrl,
  filename,
  originalWidth,
  originalHeight,
  upscaledWidth,
  upscaledHeight,
}: ImagePreviewSliderProps) {
  const [sliderPos, setSliderPos] = useState(50); // 0 to 100 percentage
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(percentage);
  };

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleTouchStart = () => {
    isDragging.current = true;
  };

  useEffect(() => {
    const handleMouseUp = () => {
      isDragging.current = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      handleMove(e.clientX);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging.current) return;
      if (e.touches[0]) {
        handleMove(e.touches[0].clientX);
      }
    };

    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchend', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove);

    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  return (
    <div className="flex flex-col bg-black border border-white/10 rounded-none overflow-hidden shadow-2xl" id="image-preview-slider-card">
      {/* Title block */}
      <div className="p-5 bg-[#050505] border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3" id="preview-header">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-white animate-pulse" />
          <div>
            <h3 className="text-zinc-100 text-sm font-black italic uppercase tracking-tight">DIAGNOSTIC SPLIT WORKBENCH</h3>
            <span className="text-[9.5px] text-zinc-500 font-mono truncate max-w-[280px] block uppercase tracking-wide mt-0.5">{filename}</span>
          </div>
        </div>
        
        {/* Dimensions tags */}
        <div className="flex gap-2 text-[10px] font-mono tracking-wider uppercase font-bold" id="dimensions-badge-row">
          <div className="bg-transparent border border-white/10 px-3 py-1.5 text-zinc-400">
            SOURCE: <span className="text-white font-mono">{originalWidth} × {originalHeight}</span>
          </div>
          <div className="bg-white text-black px-3.5 py-1.5 font-sans font-black flex items-center gap-1 shadow-md">
            UPSCALED: <span className="font-mono">{upscaledWidth} × {upscaledHeight}</span>
          </div>
        </div>
      </div>

      {/* Main interactive sliding area */}
      <div 
        ref={containerRef}
        className="relative h-[28rem] sm:h-[32rem] md:h-[35rem] bg-[#0A0A0A] select-none overflow-hidden cursor-ew-resize"
        onMouseMove={(e) => { if (isDragging.current) handleMove(e.clientX); }}
        onTouchMove={(e) => { if (isDragging.current && e.touches[0]) handleMove(e.touches[0].clientX); }}
        id="slider-container-inner"
      >
        {/* Base Layer: THE UPSCALED IMAGE */}
        <img 
          src={upscaledUrl} 
          alt="Upscaled UHD output"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          referrerPolicy="no-referrer"
          id="img-upscaled-base"
        />

        {/* Overlay Layer: THE ORIGINAL IMAGE (Clipped dynamically based on slider position) */}
        <div 
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ width: `${sliderPos}%` }}
          id="img-original-wrapper"
        >
          <img 
            src={originalUrl} 
            alt="Original input"
            className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
            style={{ width: containerRef.current?.getBoundingClientRect().width || '100%' }}
            referrerPolicy="no-referrer"
            id="img-original-overlay"
          />
        </div>

        {/* Split separator bar handle */}
        <div 
          className="absolute top-0 bottom-0 w-[1.5px] bg-white cursor-ew-resize flex items-center justify-center pointer-events-none"
          style={{ left: `${sliderPos}%` }}
          id="split-bar-handle"
        >
          <div 
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            className="w-8 h-8 rounded-none bg-black border border-white shadow-lg flex items-center justify-center font-bold text-white pointer-events-auto hover:bg-white hover:text-black transition-all -ml-[15px] focus:outline-none cursor-pointer"
            id="drag-dot-control"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </div>
        </div>

        {/* Overlay Badge Left: ORIGINAL */}
        <div className="absolute bottom-4 left-4 bg-black/85 border border-white/20 py-2 px-3.5 rounded-none flex items-center gap-1.5 text-[10px] font-bold text-zinc-300 tracking-widest uppercase italic pointer-events-none select-none" id="badge-left">
          <ImageIcon className="w-3.5 h-3.5" />
          ORIGINAL LOW-RES
        </div>

        {/* Overlay Badge Right: UPSCALED */}
        <div className="absolute bottom-4 right-4 bg-white border border-white py-2 px-3.5 rounded-none flex items-center gap-1.5 text-[10px] font-black text-black tracking-widest uppercase italic pointer-events-none select-none" id="badge-right">
          <Sparkles className="w-3.5 h-3.5" />
          UPSCALED UHD
        </div>
      </div>

      {/* Action tips bar */}
      <div className="bg-[#050505] p-4.5 border-t border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[10px] text-zinc-500 font-sans uppercase tracking-wider" id="preview-footer-tips">
        <span className="flex items-center gap-2">
          <Maximize2 className="w-3.5 h-3.5 text-white" /> Drag the center slide line left or right to compare pixel clarity.
        </span>
        <span className="font-mono text-zinc-650 tracking-widest font-bold">MUTUAL FILENAME PRESERVING ACTIVE</span>
      </div>
    </div>
  );
}
