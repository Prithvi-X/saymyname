'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { Button } from './Button';

const TARGET_WIDTH = 1080;
const TARGET_HEIGHT = 1350;
const TARGET_MAX_BYTES = 500 * 1024;
const MIN_WIDTH = 480;
const MIN_HEIGHT = 600;

export interface PhotoCropModalProps {
  file: File | null;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image.'));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

async function renderCroppedWebp(imageUrl: string, area: Area, originalName: string): Promise<File> {
  const image = await loadImage(imageUrl);

  const outWidth = Math.min(TARGET_WIDTH, Math.max(MIN_WIDTH, Math.round(area.width)));
  const outHeight = Math.round((outWidth * 5) / 4);

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    outWidth,
    outHeight,
  );

  // Smart size compression without noticeable quality loss
  let blob = await canvasToBlob(canvas, 'image/webp', 0.85);
  let mime = 'image/webp';
  let ext = 'webp';

  if (blob && blob.size > TARGET_MAX_BYTES) {
    const smaller = await canvasToBlob(canvas, 'image/webp', 0.76);
    if (smaller && smaller.size < blob.size) {
      blob = smaller;
    }
  }

  // Fallback to JPEG if browser cannot encode WebP
  if (!blob || blob.type !== 'image/webp') {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.86);
    mime = 'image/jpeg';
    ext = 'jpg';
  }

  if (!blob) {
    throw new Error('Could not compress the cropped photo.');
  }

  const baseName = originalName.replace(/\.[^/.]+$/, '') || 'portrait';
  return new File([blob], `${baseName}.${ext}`, {
    type: mime,
    lastModified: Date.now(),
  });
}

/**
 * Pixel Signal 4:5 Portrait Crop & Zoom modal used on both /onboarding and /profile.
 * Ensures every uploaded photo matches the 4:5 Discover card frame and compresses
 * smartly to WebP (<= ~500 KB) before leaving the browser.
 */
export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({
  file,
  onCancel,
  onConfirm,
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setError(null);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    if (!file) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [file, processing, onCancel]);

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  if (!file || !imageUrl) return null;

  const handleSave = async () => {
    if (!croppedAreaPixels) {
      setError('Adjust the crop frame before saving.');
      return;
    }
    if (croppedAreaPixels.width < MIN_WIDTH * 0.65 || croppedAreaPixels.height < MIN_HEIGHT * 0.65) {
      setError('Selected area is too small. Zoom out slightly so your photo stays sharp.');
      return;
    }

    setProcessing(true);
    setError(null);
    try {
      const croppedFile = await renderCroppedWebp(imageUrl, croppedAreaPixels, file.name);
      onConfirm(croppedFile);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to crop this photo.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A15]/85 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-crop-title"
    >
      <div className="w-full max-w-[460px] rounded-[14px] border border-[#2C6EC4]/45 bg-[#0C152B]/95 shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-[#2B4266]/70 flex items-center justify-between gap-3">
          <div>
            <h2 id="photo-crop-title" className="text-[15px] font-semibold text-[#F1F5FB]">
              Crop &amp; Position Photo
            </h2>
            <p className="text-[11.5px] text-[#8797B0]">
              4:5 portrait frame — exactly how it appears on Discover
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            aria-label="Close crop dialog"
            className="min-w-[32px] min-h-[32px] rounded-[6px] text-[#8797B0] hover:text-[#F1F5FB] hover:bg-[#14213A] transition-colors ps-focus-ring"
          >
            ✕
          </button>
        </div>

        <div className="relative w-full h-[360px] sm:h-[400px] bg-[#060A15]">
          <Cropper
            image={imageUrl}
            crop={crop}
            zoom={zoom}
            aspect={4 / 5}
            minZoom={1}
            maxZoom={3}
            showGrid
            objectFit="contain"
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            style={{
              containerStyle: { background: '#060A15' },
              cropAreaStyle: {
                border: '1.5px solid #5CB8FF',
                boxShadow: '0 0 0 9999px rgba(6, 10, 21, 0.72)',
              },
            }}
          />
        </div>

        <div className="px-5 py-4 space-y-3.5 border-t border-[#2B4266]/70 bg-[#0A1123]">
          <div className="flex items-center gap-3">
            <label htmlFor="photo-zoom-range" className="text-[12px] font-medium text-[#B6C3D6] shrink-0">
              Zoom
            </label>
            <input
              id="photo-zoom-range"
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#2C6EC4] cursor-pointer"
            />
            <span className="text-[11.5px] text-[#8797B0] tabular-nums w-9 text-right">
              {zoom.toFixed(1)}×
            </span>
          </div>

          <p className="text-[11px] text-[#8797B0]">
            Drag to frame your face. Saved as optimized WebP (up to {TARGET_WIDTH}×{TARGET_HEIGHT}) with EXIF stripped.
          </p>

          {error ? (
            <p role="alert" className="text-[12px] text-[#F07878]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button
              theme="pixel-signal"
              variant="secondary"
              size="sm"
              onClick={onCancel}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              theme="pixel-signal"
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={processing}
            >
              {processing ? 'Saving...' : 'Save Photo'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhotoCropModal;
