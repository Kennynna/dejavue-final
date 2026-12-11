import type { CSSProperties } from 'react';
import measuredFrames from '@/data/product-image-framing.json';

interface StudioFrame { width: number; height: number; x: number; y: number; w: number; h: number }
const frames: Record<string, StudioFrame> = measuredFrames;

/** Display-only framing for the original bundled studio photos. Uploaded photos
 * retain the default contain fit. No product IDs or administrator choices change. */
export function getProductImageFraming(source?: string): CSSProperties | undefined {
  const filename = source?.match(/^(?:\/(?:uploads\/products|parfume))?\/(\d+\.(?:jpg|webp|png))$/i)?.[1];
  const frame = filename ? frames[filename] : undefined;
  if (!frame) return undefined;
  // The card's photo stage is 4:5. Fit the measured bottle into its inner
  // 76% × 72% area, rather than fitting the source file's empty margins.
  const stageRatio = 4 / 5;
  const sourceRatio = frame.height / frame.width;
  const width = Math.min(.76 / frame.w, .72 / (sourceRatio * stageRatio * frame.h));
  const height = width * sourceRatio * stageRatio;
  return {
    width: `${width * 100}%`, height: `${height * 100}%`,
    left: `${(.5 - (frame.x + frame.w / 2) * width) * 100}%`,
    top: `${(.5 - (frame.y + frame.h / 2) * height) * 100}%`,
  };
}
