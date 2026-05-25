/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  MoveHorizontal, 
  Sparkles, 
  HelpCircle,
  Maximize2
} from 'lucide-react';
import { translations, Lang } from '../utils/translations';

interface ImagePreviewSliderProps {
  originalUrl: string;
  upscaledUrl: string;
  filename: string;
  originalWidth: number;
  originalHeight: number;
  upscaledWidth: number;
  upscaledHeight: number;
  lang: Lang;
  theme: 'light' | 'dark';
}

export default function ImagePreviewSlider({
  originalUrl,
  upscaledUrl,
  filename,
  originalWidth,
  originalHeight,
  upscaledWidth,
  upscaledHeight,
  lang,
  theme,
}: ImagePreviewSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50); // percentage (0-100)
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const t = translations[lang];

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const position = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(position);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    handleMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    if (e.touches[0]) {
      handleMove(e.touches[0].clientX);
    }
  };

  useEffect(() => {
    const handleMouseUp = () => setIsDragging(false);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, []);

  const isDark = theme === 'dark';

  return (
    <div 
      className={`border rounded-none p-4 flex flex-col space-y-4 animate-fade-in ${
        isDark 
          ? 'border-white/10 bg-zinc-900/30' 
          : 'border-zinc-200 bg-white shadow-sm'
      }`} 
      id="preview-slider-card"
    >
      {/* 1. Header with details */}
      <div 
        className={`px-4 py-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-sans rounded-none transition-colors ${
          isDark 
            ? 'border-white/5 text-zinc-400 bg-black/40' 
            : 'border-zinc-200 text-zinc-800 bg-zinc-50'
        }`} 
        id="preview-slider-header"
      >
        <div className="flex items-center gap-2">
          <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />
          <span className="font-bold tracking-wider uppercase truncate max-w-xs">{filename}</span>
        </div>
        
        <div className="flex items-center gap-4 text-[10.5px] uppercase font-mono tracking-tight shrink-0">
          <div>
            <span className="text-zinc-500">{t.original}:</span> <strong className={isDark ? 'text-zinc-300' : 'text-zinc-950 font-black'}>{originalWidth} × {originalHeight}</strong>
          </div>
          <span className="text-zinc-650">•</span>
          <div>
            <span className="text-indigo-500 font-bold">{t.upscaled}:</span> <strong className="text-emerald-500 font-black">{upscaledWidth} × {upscaledHeight}</strong>
          </div>
        </div>
      </div>

      {/* 2. Interactive comparative slider canvas frame */}
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        className={`relative aspect-[16/10] sm:aspect-[16/9] w-full select-none overflow-hidden cursor-ew-resize border touch-none bg-zinc-900 ${
          isDark ? 'border-white/10' : 'border-zinc-250 shadow-inner'
        }`}
        id="comparative-canvas-box"
      >
        {/* Underlay canvas: ORIGINAL PHOTO */}
        <img 
          src={originalUrl} 
          alt="Original source" 
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          id="img-original-underlay"
          referrerPolicy="no-referrer"
        />
        
        {/* Clipping Overlay panel: UPSCALED PHOTO */}
        <div 
          className="absolute inset-y-0 right-0 overflow-hidden"
          style={{ left: `${sliderPosition}%` }}
          id="img-upscaled-clipbox"
        >
          {/* We position the upscaled image shifted negatively so it matches coordinates with the underlay original */}
          <div 
            className="absolute inset-y-0 right-0 w-full h-full"
            style={{ 
              width: containerRef.current?.getBoundingClientRect().width || '100vw',
              transform: `translateX(-${sliderPosition}%)`
            }}
          >
            <img 
              src={upscaledUrl} 
              alt="Upscaled ultra hd result" 
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              id="img-upscaled-overlay"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Vertical dividing rod handle bar line */}
        <div 
          className={`absolute inset-y-0 w-[2px] cursor-ew-resize -ml-[1px] ${
            isDark ? 'bg-white' : 'bg-zinc-950'
          }`}
          style={{ left: `${sliderPosition}%` }}
          id="slider-split-divider"
        >
          {/* Slider trigger drag button handle */}
          <div 
            onMouseDown={(e) => { e.preventDefault(); setIsDragging(true); }}
            onTouchStart={(e) => { setIsDragging(true); }}
            className={`absolute top-1/2 -translate-y-1/2 -left-4 w-8 h-8 rounded-full border flex items-center justify-center cursor-ew-resize select-none active:scale-95 transition-transform ${
              isDark 
                ? 'bg-black border-white text-white' 
                : 'bg-white border-zinc-950 text-zinc-950 shadow-md'
            }`}
            id="slider-drag-trigger"
          >
            <MoveHorizontal className="w-4 h-4" />
          </div>
        </div>

        {/* Static badges left and right */}
        {/* ORIGINAL ID label badge */}
        <span 
          className={`absolute bottom-3 left-3 text-[9px] font-sans font-extrabold uppercase tracking-widest px-2.5 py-1 border select-none ${
            isDark 
              ? 'bg-black/85 text-zinc-400 border-white/10' 
              : 'bg-white/85 text-zinc-550 border-zinc-200 shadow-sm'
          }`}
          id="badge-original-side"
        >
          {t.original}
        </span>

        {/* UPSCALED ID label badge */}
        <span 
          className={`absolute bottom-3 right-3 text-[9px] font-sans font-black uppercase tracking-widest px-2.5 py-1 border select-none ${
            isDark 
              ? 'bg-black/90 text-emerald-400 border-emerald-900/40' 
              : 'bg-white/90 text-emerald-700 border-emerald-300 shadow-sm'
          }`}
          id="badge-upscaled-side"
        >
          {t.upscaled} ULTRA-HD
        </span>
      </div>

      {/* Helper zoom guidance footer card */}
      <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wide px-1 text-zinc-500" id="preview-slider-footer">
        <span className="flex items-center gap-1">
          <HelpCircle className="w-3.5 h-3.5" />
          {t.dragSlideTip}
        </span>
        <span className="hidden sm:inline font-mono">
          SPLIT RATIO: {sliderPosition.toFixed(0)}% / {(100 - sliderPosition).toFixed(0)}%
        </span>
      </div>

    </div>
  );
}
