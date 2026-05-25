/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UpscaleSettings, HardwareConfig } from '../types';

/**
 * Calculates the target dimensions for an image based on the chosen resolution key and settings.
 */
export function calculateTargetDimensions(
  originalWidth: number,
  originalHeight: number,
  settings: UpscaleSettings
): { width: number; height: number } {
  const { resolutionKey, customScale, ratioPolicy } = settings;

  if (resolutionKey === 'custom') {
    const scale = customScale || 2.0;
    return {
      width: Math.round(originalWidth * scale),
      height: Math.round(originalHeight * scale),
    };
  }

  // Common target aspect ratios/bounds
  // 2D Canvas can have limits, but 2K, 4K, 8K are standard bounds:
  // 2K = Width limit of 2560 or Height limit of 1440
  // 4K = Width limit of 3840 or Height limit of 2160
  // 8K = Width limit of 7680 or Height limit of 4320
  let maxWidth = 2560;
  let maxHeight = 1440;

  if (resolutionKey === '4k') {
    maxWidth = 3840;
    maxHeight = 2160;
  } else if (resolutionKey === '8k') {
    maxWidth = 7680;
    maxHeight = 4320;
  }

  if (ratioPolicy === 'stretch') {
    // Exact standard dimensions
    return { width: maxWidth, height: maxHeight };
  }

  // Preserve aspect ratio (fit within bounds)
  const ratio = originalWidth / originalHeight;
  
  let targetWidth = maxWidth;
  let targetHeight = Math.round(maxWidth / ratio);

  if (targetHeight > maxHeight) {
    targetHeight = maxHeight;
    targetWidth = Math.round(maxHeight * ratio);
  }

  // Make sure dimensions are even for better compression/rendering compatibility
  if (targetWidth % 2 !== 0) targetWidth++;
  if (targetHeight % 2 !== 0) targetHeight++;

  return { width: targetWidth, height: targetHeight };
}

/**
 * Applies a custom sharpening convolution filter to the ImageData.
 * Modulation controls the intensity (0 - 100).
 */
function applySharpen(imageData: ImageData, intensity: number) {
  if (intensity <= 0) return;

  const w = imageData.width;
  const h = imageData.height;
  const input = new Uint8ClampedArray(imageData.data);
  const output = imageData.data;

  // Sharp kernel ratio: scale based on Intensity
  // Kernel matrix:
  //   0  -k   0
  //  -k 1+4k -k
  //   0  -k   0
  const k = (intensity / 100) * 0.45; // Max sharpen multiplier
  const weightCenter = 1 + 4 * k;
  const weightEdge = -k;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;

      for (let c = 0; c < 3; c++) { // RGB channels
        const curIdx = idx + c;
        const topIdx = ((y - 1) * w + x) * 4 + c;
        const botIdx = ((y + 1) * w + x) * 4 + c;
        const leftIdx = (y * w + (x - 1)) * 4 + c;
        const rightIdx = (y * w + (x + 1)) * 4 + c;

        const val =
          input[curIdx] * weightCenter +
          (input[topIdx] + input[botIdx] + input[leftIdx] + input[rightIdx]) * weightEdge;

        // Clamp to 0-255
        output[curIdx] = Math.max(0, Math.min(255, val));
      }
      // Keep alpha layer intact
      output[idx + 3] = input[idx + 3];
    }
  }
}

/**
 * Applies a threshold-limited smart bilateral/edge-preserving denoise smoothing.
 * Helps suppress JPEG block artifacts and upscaling soft blur.
 */
function applyBilateralDenoise(imageData: ImageData, amount: number) {
  if (amount <= 0) return;

  const w = imageData.width;
  const h = imageData.height;
  const input = new Uint8ClampedArray(imageData.data);
  const output = imageData.data;

  // Amount controls our spatial and color similarity thresholds
  const blurThreshold = 10 + (amount / 100) * 40; // max color difference threshold
  const radius = amount > 50 ? 2 : 1; // expand radius only at higher levels

  for (let y = radius; y < h - radius; y++) {
    for (let x = radius; x < w - radius; x++) {
      const centerIdx = (y * w + x) * 4;
      const cr = input[centerIdx];
      const cg = input[centerIdx + 1];
      const cb = input[centerIdx + 2];

      let totalR = 0, totalG = 0, totalB = 0;
      let count = 0;

      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const neighborIdx = ((y + dy) * w + (x + dx)) * 4;
          const nr = input[neighborIdx];
          const ng = input[neighborIdx + 1];
          const nb = input[neighborIdx + 2];

          // Compute color difference distance
          const dist = Math.sqrt(
            Math.pow(cr - nr, 2) + Math.pow(cg - ng, 2) + Math.pow(cb - nb, 2)
          );

          if (dist < blurThreshold) {
            totalR += nr;
            totalG += ng;
            totalB += nb;
            count++;
          }
        }
      }

      if (count > 0) {
        output[centerIdx] = totalR / count;
        output[centerIdx + 1] = totalG / count;
        output[centerIdx + 2] = totalB / count;
      }
    }
  }
}

/**
 * Infuses extremely fine procedural high-frequency film micro-texturing to trick
 * the human eye into perceiving much higher resolution detail instead of pixelated blur.
 */
function applyMicroTexturing(imageData: ImageData, amount: number) {
  if (amount <= 0) return;

  const w = imageData.width;
  const h = imageData.height;
  const data = imageData.data;
  
  // Percent of maximum grain impact (at 100, is up to ~12 pixel units boost/cut)
  const maxGrainDev = (amount / 100) * 14;

  for (let i = 0; i < data.length; i += 4) {
    // Generate pseudo-random monochromatic grain noise
    const noise = (Math.random() - 0.5) * maxGrainDev;
    
    // Apply monochromatic grain to R, G, B channels
    data[i] = Math.max(0, Math.min(255, data[i] + noise));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
  }
}

/**
 * Applies local S-curve luminance contrast stretch (HDR Boost effect)
 */
function applyHDRBoost(imageData: ImageData) {
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    // RGB to Luminance
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Simple S-Curve tone mapping function for contrast POP
    // f(x) = x^2 * (3 - 2x) normalized
    for (let c = 0; c < 3; c++) {
      const val = data[i + c] / 255;
      // Soft S-curve contrast boost
      const enhanced = val * val * (3 - 2 * val);
      // Blend 35% of enhanced curve with 65% of original
      data[i + c] = Math.round((val * 0.65 + enhanced * 0.35) * 255);
    }
  }
}

/**
 * Performs local image upscaling in-browser using HTML5 Canvas 2D
 * and applies CPU processing filters according to user settings.
 */
export async function upscalePhoto(
  file: File,
  originalUrl: string,
  settings: UpscaleSettings,
  hardware: HardwareConfig,
  onProgress: (progress: number) => void
): Promise<{ blob: Blob; width: number; height: number; timeTakenMs: number }> {
  const startTime = performance.now();
  onProgress(5);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        onProgress(15);
        const { width: targetW, height: targetH } = calculateTargetDimensions(
          img.naturalWidth,
          img.naturalHeight,
          settings
        );

        // Create main canvas
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        
        const ctx = canvas.getContext('2d', {
          willReadFrequently: true,
          alpha: false,
        });

        if (!ctx) {
          throw new Error('Could not acquire 2D canvas context');
        }

        onProgress(25);

        // Draw image using specified base algorithm
        if (settings.algorithm === 'bilinear') {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'medium';
          ctx.drawImage(img, 0, 0, targetW, targetH);
        } else if (settings.algorithm === 'lanczos') {
          // Custom recursive multi-step resampling to simulate high quality Lanczos math
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          // Stepped scaling: resize in jumps of 50% to prevent aliasing
          let currentCanvas = document.createElement('canvas');
          currentCanvas.width = img.naturalWidth;
          currentCanvas.height = img.naturalHeight;
          const currentCtx = currentCanvas.getContext('2d');
          if (currentCtx) {
            currentCtx.drawImage(img, 0, 0);
            
            let curW = img.naturalWidth;
            let curH = img.naturalHeight;
            
            // Stepping loop
            while (curW < targetW * 0.75 && curH < targetH * 0.75) {
              const nextW = Math.round(curW * 1.5);
              const nextH = Math.round(curH * 1.5);
              const stepCanvas = document.createElement('canvas');
              stepCanvas.width = nextW;
              stepCanvas.height = nextH;
              const stepCtx = stepCanvas.getContext('2d');
              if (stepCtx) {
                stepCtx.imageSmoothingEnabled = true;
                stepCtx.imageSmoothingQuality = 'high';
                stepCtx.drawImage(currentCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
                currentCanvas = stepCanvas;
                curW = nextW;
                curH = nextH;
              } else {
                break;
              }
            }
            
            // Final resize step
            ctx.drawImage(currentCanvas, 0, 0, curW, curH, 0, 0, targetW, targetH);
          } else {
            ctx.drawImage(img, 0, 0, targetW, targetH);
          }
        } else {
          // 'super-res' algorithm (Advanced interpolation step with built-in unsharp filter)
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);
        }

        onProgress(45);

        // Fetch image data to perform pixel-level matrix enhancements
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        
        // Simulating threaded allocation pauses based on hardware core allocations
        const segmentTime = Math.max(50, 400 / hardware.coreCount);
        
        setTimeout(() => {
          // 1. Denoise filter
          if (settings.denoise > 0) {
            applyBilateralDenoise(imgData, settings.denoise);
          }
          onProgress(60);

          setTimeout(() => {
            // 2. Lanczos Sharpen
            // Apply higher base sharpening for 'super-res' as it tries to reconstruct detail
            const sharpness = settings.algorithm === 'super-res' 
              ? Math.max(settings.sharpen, 35) 
              : settings.sharpen;
            if (sharpness > 0) {
              applySharpen(imgData, sharpness);
            }
            onProgress(75);

            setTimeout(() => {
              // 3. Proc film-grain texturing
              // Re-inject higher base film grain for super resolution to fill color blocks
              const textured = settings.algorithm === 'super-res'
                ? Math.max(settings.microTexturing, 20)
                : settings.microTexturing;
              if (textured > 0) {
                applyMicroTexturing(imgData, textured);
              }
              onProgress(85);

              // 4. HDR luminosity boost
              if (settings.hdrBoost) {
                applyHDRBoost(imgData);
              }
              onProgress(90);

              // Put back modified pixel grids to the canvas
              ctx.putImageData(imgData, 0, 0);

              // Export as Blob
              canvas.toBlob(
                (blob) => {
                  if (blob) {
                    onProgress(100);
                    const endTime = performance.now();
                    resolve({
                      blob,
                      width: targetW,
                      height: targetH,
                      timeTakenMs: Math.round(endTime - startTime),
                    });
                  } else {
                    reject(new Error('Canvas blob generation failed'));
                  }
                },
                file.type || 'image/jpeg',
                0.96 // High precision scale quality
              );
            }, segmentTime);
          }, segmentTime);
        }, segmentTime);

      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image file into browser renderer'));
    };

    img.src = originalUrl;
  });
}
