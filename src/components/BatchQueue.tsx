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
  CheckCircle2, 
  Loader2, 
  XCircle, 
  AlertCircle 
} from 'lucide-react';
import { BatchItem } from '../types';

interface BatchQueueProps {
  items: BatchItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onDownloadItem: (item: BatchItem) => void;
  onFilesAdded: (files: FileList) => void;
}

export default function BatchQueue({
  items,
  selectedItemId,
  onSelectItem,
  onRemoveItem,
  onDownloadItem,
  onFilesAdded,
}: BatchQueueProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Helper to format file bounds in KB/MB
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalItems = items.length;
  const processedItems = items.filter(t => t.status === 'completed').length;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-black border border-white/10 rounded-none overflow-hidden" id="batch-queue-card">
      {/* Title bar / counts */}
      <div className="p-5 bg-[#050505] border-b border-white/10 flex items-center justify-between" id="queue-header">
        <div className="flex items-center gap-2">
          <FileImage className="w-4 h-4 text-zinc-400" />
          <h2 className="text-lg font-black italic uppercase text-white tracking-tight">
            BATCH QUEUE <span className="text-zinc-500 ml-2 font-mono not-italic text-sm">({totalItems} FILE{totalItems !== 1 ? 'S' : ''})</span>
          </h2>
        </div>
        {totalItems > 0 && (
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider font-bold text-zinc-400" id="queue-counters">
            <span>COMPLETED: <strong className="text-emerald-400">{processedItems} / {totalItems}</strong></span>
          </div>
        )}
      </div>

      {/* Main Body: Dropzone or Records table */}
      <div className="flex-1 overflow-y-auto flex flex-col bg-zinc-950/20" id="queue-body-container">
        {totalItems === 0 ? (
          /* EMPTY STATE DROPZONE */
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileSelect}
            className={`flex-1 m-5 border border-dashed rounded-none flex flex-col items-center justify-center p-8 text-center cursor-pointer transition-all ${
              isDragOver 
                ? 'border-white bg-white/5 text-white' 
                : 'border-white/10 bg-[#0A0A0A]/30 hover:bg-white/5 hover:border-white/20 text-zinc-500'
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
            
            <div className={`p-4 rounded-none mb-4 transition-transform ${isDragOver ? 'scale-110 bg-white/5 text-white' : 'bg-transparent border border-white/10 text-zinc-500'}`}>
              <Upload className="w-7 h-7" />
            </div>
            
            <h3 className="font-sans text-[11px] font-black uppercase tracking-[0.2em] text-zinc-300">
              DRAG & DROP IMAGES
            </h3>
            <p className="text-[10px] text-zinc-500 max-w-xs mt-2 uppercase leading-normal tracking-wide">
              Supports JPEG, PNG, WEBP, and AVIF for 100% secure offline pixel resampling.
            </p>
            <span className="mt-5 px-4 py-2 bg-white hover:bg-zinc-200 text-black font-sans text-[10px] font-black uppercase tracking-widest transition-colors">
              BROWSE STORAGE
            </span>
          </div>
        ) : (
          /* RECORDS LIST TABLE */
          <div className="flex-1 flex flex-col min-h-0" id="queue-records-wrapper">
            {/* Table Header row */}
            <div className="grid grid-cols-12 gap-1.5 px-5 py-3.5 border-b border-white/15 bg-black text-[9px] font-sans font-bold uppercase tracking-[0.15em] text-zinc-500 shrink-0" id="records-header-row">
              <span className="col-span-4">Source Photo Properties</span>
              <span className="col-span-3 text-center">Output Target Preset</span>
              <span className="col-span-2 text-center">MB Weight</span>
              <span className="col-span-3 text-right">Process Status</span>
            </div>

            {/* List entries */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/5 min-h-[14rem]" id="records-items-list">
              {items.map((item) => {
                const isSelected = selectedItemId === item.id;
                
                return (
                  <div 
                    key={item.id}
                    className={`grid grid-cols-12 gap-1.5 px-5 py-3 items-center group transition-colors cursor-pointer border-l-2 ${
                      isSelected 
                        ? 'bg-white/5 border-white' 
                        : 'hover:bg-white/2 border-transparent'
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
                      <div className="p-1.5 rounded-none bg-zinc-900 border border-white/10 text-zinc-400 shrink-0">
                        <FileImage className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-zinc-200 text-[11px] font-bold uppercase tracking-tight truncate block group-hover:text-white" title={item.name}>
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
                      <span className="text-zinc-300 font-mono text-xs font-medium">
                        {item.targetWidth} × {item.targetHeight}
                      </span>
                      <span className="text-[9px] text-white font-mono bg-zinc-900 border border-white/20 px-1 py-0.5">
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
                          <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-zinc-500 border border-white/5 bg-transparent px-1.5 py-0.5">
                            QUEUED
                          </span>
                        )}
                        {item.status === 'processing' && (
                          <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-blue-400 border border-blue-500/20 bg-blue-500/5 px-1.5 py-0.5 flex items-center gap-1">
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            {item.progress}%
                          </span>
                        )}
                        {item.status === 'completed' && (
                          <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-[#3ba55d] border border-emerald-950 px-1.5 py-0.5 flex items-center gap-1">
                            READY
                          </span>
                        )}
                        {item.status === 'failed' && (
                          <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-red-400 border border-red-950 px-1.5 py-0.5 flex items-center gap-1 animate-pulse">
                            FAILED
                          </span>
                        )}
                      </div>

                      {/* Utility Action row */}
                      <div className="flex items-center gap-1" id={`actions-row-${item.id}`} onClick={(e) => e.stopPropagation()}>
                        {/* Inspect action / splitter launcher */}
                        {item.status === 'completed' && item.upscaledUrl && (
                          <button
                            onClick={() => onSelectItem(item.id)}
                            className={`p-1.5 rounded-none text-zinc-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer ${
                              isSelected ? 'text-white bg-white/10 border border-white/30' : ''
                            }`}
                            title="Split lens comparison"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        
                        {/* Download matching original filename */}
                        {item.status === 'completed' && item.upscaledUrl && (
                          <button
                            onClick={() => onDownloadItem(item)}
                            className="p-1.5 rounded-none text-zinc-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
                            title="Save output file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete entry */}
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1.5 rounded-none text-zinc-500 hover:text-red-400 hover:bg-red-950/25 transition-all cursor-pointer"
                          title="Remove file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress indicator sub bar (under processing element cards) */}
                    {item.status === 'processing' && (
                      <div className="col-span-12 mt-2 bg-zinc-900 border border-white/5 h-1 overflow-hidden" id={`progress-bar-sub-${item.id}`}>
                        <div 
                          className="bg-blue-500 h-full transition-all duration-300"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {/* Error diagnostics banner */}
                    {item.status === 'failed' && item.error && (
                      <div className="col-span-12 mt-2 px-3 py-1.5 bg-red-950/15 border border-red-900/30 rounded-none text-[9.5px] text-red-400 font-mono flex items-center gap-1.5" id={`error-diagnostics-${item.id}`}>
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>FAIL REASON: {item.error}</span>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>

            {/* Addition Dropzone row (footer) */}
            <div 
              onClick={triggerFileSelect}
              className="px-5 py-3.5 border-t border-white/15 bg-black text-[10px] text-zinc-400 hover:text-white cursor-pointer flex items-center justify-center gap-2 font-bold uppercase tracking-[0.1em] transition-colors"
              id="add-more-area"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Upload className="w-3.5 h-3.5 text-zinc-400" />
              <span>APPEND MORE PHOTOS TO CURRENT COMPILATION QUEUE</span>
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
