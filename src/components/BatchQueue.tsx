/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileImage, 
  Trash2, 
  Download, 
  Eye, 
  Loader2, 
  AlertCircle 
} from 'lucide-react';
import { BatchItem } from '../types';
import { translations, Lang } from '../utils/translations';

interface BatchQueueProps {
  items: BatchItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onDownloadItem: (item: BatchItem) => void;
  onFilesAdded: (files: FileList) => void;
  lang: Lang;
  theme: 'light' | 'dark';
}

export default function BatchQueue({
  items,
  selectedItemId,
  onSelectItem,
  onRemoveItem,
  onDownloadItem,
  onFilesAdded,
  lang,
  theme,
}: BatchQueueProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = translations[lang];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesAdded(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesAdded(e.target.files);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalItems = items.length;
  const processedItems = items.filter(t => t.status === 'completed').length;
  const isDark = theme === 'dark';

  return (
    <div 
      className={`flex-1 flex flex-col min-h-0 border transition-all ${
        isDark 
          ? 'bg-black border-white/10 text-zinc-305' 
          : 'bg-white border-zinc-200 text-zinc-800 shadow-sm'
      }`} 
      id="batch-queue-card"
    >
      {/* Title bar / counts */}
      <div 
        className={`p-5 border-b flex items-center justify-between transition-colors ${
          isDark ? 'bg-[#050505] border-white/10' : 'bg-zinc-50 border-zinc-200'
        }`} 
        id="queue-header"
      >
        <div className="flex items-center gap-2">
          <FileImage className={`w-4 h-4 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`} />
          <h2 className={`text-lg font-black italic uppercase tracking-tight ${isDark ? 'text-white' : 'text-zinc-950'}`}>
            {t.batchTitle} <span className="text-zinc-500 ml-2 font-mono not-italic text-sm">({totalItems} {t.filesCount})</span>
          </h2>
        </div>
        {totalItems > 0 && (
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider font-bold text-zinc-500" id="queue-counters">
            <span>{t.completedCount.toUpperCase()}: <strong className="text-emerald-500 font-extrabold">{processedItems} / {totalItems}</strong></span>
          </div>
        )}
      </div>

      {/* Main Body: Dropzone or Records table */}
      <div className={`flex-1 overflow-y-auto flex flex-col ${isDark ? 'bg-zinc-950/20' : 'bg-zinc-50/10'}`} id="queue-body-container">
        {totalItems === 0 ? (
          /* EMPTY STATE DROPZONE */
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileSelect}
            className={`flex-1 m-5 border border-dashed rounded-none flex flex-col items-center justify-center p-8 text-center cursor-pointer transition-all ${
              isDragOver 
                ? (isDark ? 'border-white bg-white/5 text-white' : 'border-zinc-950 bg-zinc-100 text-black font-semibold') 
                : (isDark ? 'border-white/10 bg-[#0A0A0A]/30 hover:bg-white/5 hover:border-white/20 text-zinc-500' : 'border-zinc-300 bg-zinc-50 hover:bg-zinc-100/50 text-zinc-550')
            }`}
            id="dropzone-area"
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              multiple 
              accept="image/*"
              className="hidden" 
              id="file-input-element"
            />
            
            <div className={`p-4 rounded-none mb-4 transition-transform ${isDragOver ? 'scale-110 bg-white/5 text-white' : (isDark ? 'bg-transparent border border-white/10 text-zinc-500' : 'bg-transparent border border-zinc-200 text-zinc-600')}`}>
              <Upload className="w-7 h-7" />
            </div>
            
            <h3 className={`font-sans text-[11px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-zinc-300' : 'text-zinc-800'}`}>
              {t.dragDropTitle}
            </h3>
            <p className="text-[10px] text-zinc-550 max-w-xs mt-2 uppercase leading-normal tracking-wide">
              {t.dragDropDesc}
            </p>
            <span className={`mt-5 px-4 py-2 font-sans text-[10px] font-black uppercase tracking-widest transition-colors border ${isDark ? 'bg-white hover:bg-zinc-200 text-black border-transparent' : 'bg-zinc-950 text-white hover:bg-zinc-805 border-zinc-900 shadow-md'}`}>
              {t.browseStorage}
            </span>
          </div>
        ) : (
          /* RECORDS LIST TABLE */
          <div className="flex-1 flex flex-col min-h-0" id="queue-records-wrapper">
            {/* Table Header row */}
            <div 
              className={`grid grid-cols-12 gap-1.5 px-5 py-3.5 border-b text-[9px] font-sans font-bold uppercase tracking-[0.15em] shrink-0 transition-colors ${
                isDark ? 'bg-black border-white/15 text-zinc-500' : 'bg-zinc-100 border-zinc-200 text-zinc-600'
              }`} 
              id="records-header-row"
            >
              <span className="col-span-4">{t.sourceProps}</span>
              <span className="col-span-3 text-center">{t.outputPreset}</span>
              <span className="col-span-2 text-center">{t.fileWeight}</span>
              <span className="col-span-3 text-right">{t.processStatus}</span>
            </div>

            {/* List entries */}
            <div className={`flex-1 overflow-y-auto divide-y min-h-[14rem] ${isDark ? 'divide-white/5' : 'divide-zinc-200'}`} id="records-items-list">
              {items.map((item) => {
                const isSelected = selectedItemId === item.id;
                
                return (
                  <div 
                    key={item.id}
                    className={`grid grid-cols-12 gap-1.5 px-5 py-3 items-center group transition-colors cursor-pointer border-l-2 ${
                      isSelected 
                        ? (isDark ? 'bg-white/5 border-white' : 'bg-zinc-150/50 border-zinc-950') 
                        : (isDark ? 'hover:bg-white/2 border-transparent' : 'hover:bg-zinc-50 border-transparent')
                    }`}
                    onClick={() => {
                      if (item.status === 'completed') {
                        onSelectItem(item.id);
                      }
                    }}
                    id={`queue-item-${item.id}`}
                  >
                    
                    {/* Col 1: Name, Type, Original dimensions */}
                    <div className="col-span-4 flex items-center gap-3 min-w-0">
                      <div className={`p-1.5 rounded-none border shrink-0 ${isDark ? 'bg-zinc-900 border-white/10 text-zinc-400' : 'bg-zinc-50 border-zinc-200 text-zinc-600'}`}>
                        <FileImage className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className={`text-[11px] font-bold uppercase tracking-tight truncate block ${isDark ? 'text-zinc-200 group-hover:text-white' : 'text-zinc-800 group-hover:text-black'}`} title={item.name}>
                          {item.name}
                        </span>
                        <span className="text-[9.5px] font-mono text-zinc-500 uppercase flex items-center gap-1.5 mt-0.5">
                          <span>{item.type.split('/')[1]?.toUpperCase() || 'IMG'}</span>
                          <span>•</span>
                          <span>{item.width} × {item.height}</span>
                        </span>
                      </div>
                    </div>

                    {/* Col 2: Targets dimensions preset */}
                    <div className="col-span-3 text-center flex items-center justify-center gap-2">
                      <span className={`font-mono text-xs font-semibold ${isDark ? 'text-zinc-300' : 'text-zinc-900'}`}>
                        {item.targetWidth} × {item.targetHeight}
                      </span>
                      <span className={`text-[9px] font-mono px-1 py-0.5 border ${isDark ? 'text-white bg-zinc-900 border-white/20' : 'text-zinc-900 bg-zinc-100 border-zinc-300'}`}>
                        {item.targetWidth >= 7680 ? '8K' : item.targetWidth >= 3840 ? '4K' : '2K'}
                      </span>
                    </div>

                    {/* Col 3: File size Weight */}
                    <div className="col-span-2 text-center text-zinc-500 font-mono text-[10px] uppercase">
                      {formatSize(item.size)}
                    </div>

                    {/* Col 4: Progress / actions */}
                    <div className="col-span-3 flex items-center justify-end gap-2 text-right">
                      {/* Status Badges */}
                      <div className="mr-1" id={`status-badge-container-${item.id}`}>
                        {item.status === 'pending' && (
                          <span className={`text-[9px] font-sans font-bold uppercase tracking-wider px-1.5 py-0.5 border ${isDark ? 'text-zinc-500 border-white/5 bg-transparent' : 'text-zinc-500 border-zinc-205 bg-zinc-100/50'}`}>
                            {t.statusQueued}
                          </span>
                        )}
                        {item.status === 'processing' && (
                          <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-blue-500 border border-blue-200 bg-blue-50 px-1.5 py-0.5 flex items-center gap-1 dark:text-blue-400 dark:border-blue-500/20 dark:bg-blue-500/5">
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            {item.progress}%
                          </span>
                        )}
                        {item.status === 'completed' && (
                          <span className={`text-[9px] font-sans font-bold uppercase tracking-wider px-1.5 py-0.5 flex items-center gap-1 border ${isDark ? 'text-[#3ba55d] border-emerald-950/60 bg-transparent' : 'text-emerald-700 border-emerald-200 bg-emerald-50'}`}>
                            {t.statusReady}
                          </span>
                        )}
                        {item.status === 'failed' && (
                          <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-red-500 border border-red-200 bg-red-50 px-1.5 py-0.5 flex items-center gap-1 animate-pulse dark:text-red-400 dark:border-red-950 dark:bg-transparent">
                            {t.statusFailed}
                          </span>
                        )}
                      </div>

                      {/* Utility Action row */}
                      <div className="flex items-center gap-1" id={`actions-row-${item.id}`} onClick={(e) => e.stopPropagation()}>
                        {/* Inspect action / splitter launcher */}
                        {item.status === 'completed' && item.upscaledUrl && (
                          <button
                            onClick={() => onSelectItem(item.id)}
                            className={`p-1.5 rounded-none text-zinc-500 hover:text-indigo-600 hover:bg-zinc-100 transition-all cursor-pointer dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/5 ${
                              isSelected ? 'text-indigo-600 bg-zinc-100 border border-zinc-300 dark:text-white dark:bg-white/10 dark:border-white/30' : ''
                            }`}
                            title={t.splitLensTitle}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        
                        {/* Download matching original filename */}
                        {item.status === 'completed' && item.upscaledUrl && (
                          <button
                            onClick={() => onDownloadItem(item)}
                            className="p-1.5 rounded-none text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all cursor-pointer dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/5"
                            title={t.saveOutputFile}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete entry */}
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1.5 rounded-none text-zinc-450 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer dark:text-zinc-500 dark:hover:text-red-400 dark:hover:bg-red-950/25"
                          title={t.removeFile}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress indicator sub bar (under processing element cards) */}
                    {item.status === 'processing' && (
                      <div className={`col-span-12 mt-2 border h-1 overflow-hidden ${isDark ? 'bg-zinc-900 border-white/5' : 'bg-zinc-100 border-zinc-300'}`} id={`progress-bar-sub-${item.id}`}>
                        <div 
                          className="bg-blue-600 h-full transition-all duration-300"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {/* Error diagnostics banner */}
                    {item.status === 'failed' && item.error && (
                      <div className="col-span-12 mt-2 px-3 py-1.5 bg-red-50 border border-red-200 rounded-none text-[9.5px] text-red-700 font-mono flex items-center gap-1.5 dark:bg-red-950/15 dark:border-red-900/30 dark:text-red-405" id={`error-diagnostics-${item.id}`}>
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.failReason}: {item.error}</span>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>

            {/* Addition Dropzone row (footer) */}
            <div 
              onClick={triggerFileSelect}
              className={`px-5 py-3.5 border-t text-[10px] cursor-pointer flex items-center justify-center gap-2 font-black uppercase tracking-[0.1em] transition-colors ${
                isDark 
                  ? 'border-white/10 bg-black text-zinc-400 hover:text-white hover:bg-zinc-900/45' 
                  : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-black hover:bg-zinc-100/50'
              }`}
              id="add-more-area"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Upload className="w-3.5 h-3.5 text-zinc-500" />
              <span>{t.appendMore}</span>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                multiple 
                accept="image/*"
                className="hidden" 
                id="file-input-element-footer"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
