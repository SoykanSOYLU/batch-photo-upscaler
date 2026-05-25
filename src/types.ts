/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  type: string;
  size: number;
  width: number;
  height: number;
  targetWidth: number;
  targetHeight: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  originalUrl: string;
  upscaledUrl: string | null;
  error?: string;
  processingTime?: number; // in milliseconds
}

export type ResolutionKey = '2k' | '4k' | '8k' | 'custom';
export type UpscaleAlgorithm = 'bilinear' | 'lanczos' | 'super-res';

export interface UpscaleSettings {
  resolutionKey: ResolutionKey;
  customScale: number;
  ratioPolicy: 'fit' | 'stretch';
  algorithm: UpscaleAlgorithm;
  denoise: number; // 0 to 100
  sharpen: number; // 0 to 100
  microTexturing: number; // 0 to 100
  hdrBoost: boolean;
}

export interface HardwareConfig {
  coreCount: number;
  vramLimitGb: number;
  engineMode: 'gpu' | 'cpu';
  gpuName?: string;
  isDiscreteGpu?: boolean;
}

export interface ProcessingLog {
  id: string;
  timestamp: string; // HH:MM:SS.l
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}
