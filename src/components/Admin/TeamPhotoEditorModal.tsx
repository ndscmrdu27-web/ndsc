import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '../Buttons/Button';
import { ProfileCard } from '../Cards/ProfileCard';
import './TeamPhotoEditorModal.css';

export interface TeamCardPreviewMeta {
  fullName: string;
  position: string;
  department?: string;
  phoneNumber?: string;
  rollNumber?: string;
  bio?: string;
}

interface TeamPhotoEditorModalProps {
  open: boolean;
  sourceUrl: string;
  originalUrl?: string;
  isCutout: boolean;
  cardMeta: TeamCardPreviewMeta;
  onClose: () => void;
  onApply: (editedDataUrl: string, usedCutout: boolean) => void;
  onToggleSourceCutout?: (useCutout: boolean) => void;
}

type AspectPreset = 'card' | 'square' | 'portrait';

const ASPECT_RATIO_MAP: Record<AspectPreset, number> = {
  card: 4 / 3,
  square: 1,
  portrait: 3 / 4,
};

interface AdjustState {
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  straighten: number;
  flipX: boolean;
  brightness: number;
  contrast: number;
  saturate: number;
}

const DEFAULT_ADJUST: AdjustState = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  straighten: 0,
  flipX: false,
  brightness: 100,
  contrast: 100,
  saturate: 100,
};

function isTransparentFormat(url: string): boolean {
  return (
    url.startsWith('data:image/webp') ||
    url.startsWith('data:image/png') ||
    /\.webp($|\?|#)|\.png($|\?|#)|#cutout/i.test(url)
  );
}

export function TeamPhotoEditorModal({
  open,
  sourceUrl,
  originalUrl,
  isCutout,
  cardMeta,
  onClose,
  onApply,
  onToggleSourceCutout,
}: TeamPhotoEditorModalProps) {
  const [aspect, setAspect] = useState<AspectPreset>('card');
  const [adj, setAdj] = useState<AdjustState>(DEFAULT_ADJUST);
  const [livePreviewUrl, setLivePreviewUrl] = useState(sourceUrl);
  const [loadError, setLoadError] = useState('');
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({ active: false, startX: 0, startY: 0, origOffsetX: 0, origOffsetY: 0 });

  useEffect(() => {
    if (!open) return;
    setAdj(DEFAULT_ADJUST);
    setLoadError('');
  }, [open]);

  useEffect(() => {
    if (!open || !sourceUrl) {
      setLoadedImage(null);
      return;
    }

    let cancelled = false;
    setLoadError('');
    const img = new Image();
    if (/^https?:/i.test(sourceUrl)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (!cancelled) {
        setLoadedImage(img);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImage(null);
        setLoadError(
          'Could not load this image for canvas editing. Try uploading the image file directly from your device.'
        );
      }
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [open, sourceUrl]);

  const drawIntoCanvas = useCallback(
    (
      canvas: HTMLCanvasElement,
      img: HTMLImageElement,
      targetWidth: number,
      targetHeight: number,
      transparentBg: boolean
    ) => {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, targetWidth, targetHeight);
      if (!transparentBg) {
        ctx.fillStyle = '#07102f';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      const totalRad = ((adj.rotation + adj.straighten) * Math.PI) / 180;
      const quarterTurns = Math.abs(adj.rotation % 180) === 90;
      const naturalW = quarterTurns ? img.naturalHeight : img.naturalWidth;
      const naturalH = quarterTurns ? img.naturalWidth : img.naturalHeight;

      const baseScale = transparentBg
        ? Math.min(targetWidth / naturalW, targetHeight / naturalH)
        : Math.max(targetWidth / naturalW, targetHeight / naturalH);

      const scale = baseScale * adj.zoom;

      ctx.save();
      ctx.filter = `brightness(${adj.brightness}%) contrast(${adj.contrast}%) saturate(${adj.saturate}%)`;
      ctx.translate(
        targetWidth / 2 + (adj.offsetX / 100) * targetWidth,
        targetHeight / 2 + (adj.offsetY / 100) * targetHeight
      );
      ctx.rotate(totalRad);
      if (adj.flipX) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(
        img,
        (-img.naturalWidth * scale) / 2,
        (-img.naturalHeight * scale) / 2,
        img.naturalWidth * scale,
        img.naturalHeight * scale
      );
      ctx.restore();
    },
    [adj]
  );

  useEffect(() => {
    if (!open || !loadedImage || !stageCanvasRef.current) return;

    const ratio = ASPECT_RATIO_MAP[aspect];
    const stageW = 480;
    const stageH = Math.round(stageW / ratio);
    const transparent = isCutout || isTransparentFormat(sourceUrl);

    drawIntoCanvas(stageCanvasRef.current, loadedImage, stageW, stageH, transparent);

    try {
      const encoded = transparent
        ? (() => {
            const webp = stageCanvasRef.current.toDataURL('image/webp', 0.9);
            return webp.startsWith('data:image/webp')
              ? webp
              : stageCanvasRef.current.toDataURL('image/png');
          })()
        : stageCanvasRef.current.toDataURL('image/jpeg', 0.9);
      setLivePreviewUrl(encoded);
    } catch {
      setLoadError(
        'This external image blocks browser editing (CORS). Upload the image file directly to crop and adjust it.'
      );
    }
  }, [open, loadedImage, aspect, isCutout, sourceUrl, drawIntoCanvas]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: adj.offsetX,
      origOffsetY: adj.offsetY,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dxPct = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragRef.current.startY) / rect.height) * 100;
    setAdj((prev) => ({
      ...prev,
      offsetX: Math.max(-75, Math.min(75, Math.round(dragRef.current.origOffsetX + dxPct))),
      offsetY: Math.max(-75, Math.min(75, Math.round(dragRef.current.origOffsetY + dyPct))),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleApply = () => {
    if (!loadedImage) {
      onClose();
      return;
    }
    const exportCanvas = document.createElement('canvas');
    const ratio = ASPECT_RATIO_MAP[aspect];
    const exportW = 560;
    const exportH = Math.round(exportW / ratio);
    const transparent = isCutout || isTransparentFormat(sourceUrl);
    drawIntoCanvas(exportCanvas, loadedImage, exportW, exportH, transparent);

    try {
      const encoded = transparent
        ? (() => {
            const webp = exportCanvas.toDataURL('image/webp', 0.9);
            return webp.startsWith('data:image/webp')
              ? webp
              : exportCanvas.toDataURL('image/png');
          })()
        : exportCanvas.toDataURL('image/jpeg', 0.9);
      onApply(encoded, transparent);
    } catch {
      setLoadError(
        'Cannot export this external image because of cross-origin restrictions. Upload the photo file from your device.'
      );
    }
  };

  const hasOriginalOption = Boolean(originalUrl && onToggleSourceCutout);

  return (
    <div
      className="ndsc-photo-editor-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Team Photo & Public Card Preview"
      onClick={onClose}
    >
      <div
        className="ndsc-photo-editor-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ndsc-photo-editor-modal__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <SlidersHorizontal size={18} style={{ color: 'var(--text-accent)' }} />
            <h2 className="ndsc-photo-editor-modal__title">
              Crop, Adjust &amp; Preview on Public Card
            </h2>
          </div>
          <button
            type="button"
            className="ndsc-photo-editor-modal__close"
            onClick={onClose}
            aria-label="Close photo editor"
          >
            <X size={18} />
          </button>
        </div>

        <div className="ndsc-photo-editor-modal__body">
          {/* Left: Crop Canvas & Adjustment Sliders */}
          <div className="ndsc-photo-editor-workspace">
            <div className="ndsc-photo-editor-stage-wrap">
              <div
                className="ndsc-photo-editor-stage"
                style={{ aspectRatio: String(ASPECT_RATIO_MAP[aspect]) }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                <canvas
                  ref={stageCanvasRef}
                  className="ndsc-photo-editor-stage__canvas"
                />
                <div className="ndsc-photo-editor-stage__grid" />
              </div>
              <span className="ndsc-photo-editor-hint">
                Drag photo inside the frame to reposition crop &middot; Adjust sliders below
              </span>
            </div>

            {loadError && (
              <div className="ndsc-alert ndsc-alert--error" role="alert">
                {loadError}
              </div>
            )}

            <div className="ndsc-photo-editor-controls">
              <div className="ndsc-photo-editor-toolbar">
                <Button
                  size="sm"
                  variant={aspect === 'card' ? 'primary' : 'secondary'}
                  onClick={() => setAspect('card')}
                >
                  Card Frame (4:3)
                </Button>
                <Button
                  size="sm"
                  variant={aspect === 'square' ? 'primary' : 'secondary'}
                  onClick={() => setAspect('square')}
                >
                  Square (1:1)
                </Button>
                <Button
                  size="sm"
                  variant={aspect === 'portrait' ? 'primary' : 'secondary'}
                  onClick={() => setAspect('portrait')}
                >
                  Portrait (3:4)
                </Button>
                {hasOriginalOption && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Scissors size={14} />}
                    onClick={() => onToggleSourceCutout?.(!isCutout)}
                  >
                    {isCutout ? 'Switch to Original Photo' : 'Switch to Cutout'}
                  </Button>
                )}
              </div>

              <div className="ndsc-photo-editor-toolbar">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RotateCcw size={14} />}
                  onClick={() =>
                    setAdj((prev) => ({ ...prev, rotation: prev.rotation - 90 }))
                  }
                >
                  Rotate -90°
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RotateCw size={14} />}
                  onClick={() =>
                    setAdj((prev) => ({ ...prev, rotation: prev.rotation + 90 }))
                  }
                >
                  Rotate +90°
                </Button>
                <Button
                  size="sm"
                  variant={adj.flipX ? 'primary' : 'secondary'}
                  icon={<FlipHorizontal2 size={14} />}
                  onClick={() =>
                    setAdj((prev) => ({ ...prev, flipX: !prev.flipX }))
                  }
                >
                  Flip Horizontal
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setAdj(DEFAULT_ADJUST)}
                >
                  Reset All
                </Button>
              </div>

              <div className="ndsc-photo-editor-sliders">
                <label className="ndsc-photo-editor-slider">
                  <span className="ndsc-photo-editor-slider__top">
                    <span>Zoom</span>
                    <span>{adj.zoom.toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.6}
                    step={0.02}
                    value={adj.zoom}
                    onChange={(e) =>
                      setAdj((prev) => ({ ...prev, zoom: Number(e.target.value) }))
                    }
                  />
                </label>

                <label className="ndsc-photo-editor-slider">
                  <span className="ndsc-photo-editor-slider__top">
                    <span>Straighten</span>
                    <span>{adj.straighten}°</span>
                  </span>
                  <input
                    type="range"
                    min={-20}
                    max={20}
                    step={1}
                    value={adj.straighten}
                    onChange={(e) =>
                      setAdj((prev) => ({ ...prev, straighten: Number(e.target.value) }))
                    }
                  />
                </label>

                <label className="ndsc-photo-editor-slider">
                  <span className="ndsc-photo-editor-slider__top">
                    <span>Brightness</span>
                    <span>{adj.brightness}%</span>
                  </span>
                  <input
                    type="range"
                    min={65}
                    max={145}
                    step={1}
                    value={adj.brightness}
                    onChange={(e) =>
                      setAdj((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                    }
                  />
                </label>

                <label className="ndsc-photo-editor-slider">
                  <span className="ndsc-photo-editor-slider__top">
                    <span>Contrast</span>
                    <span>{adj.contrast}%</span>
                  </span>
                  <input
                    type="range"
                    min={65}
                    max={145}
                    step={1}
                    value={adj.contrast}
                    onChange={(e) =>
                      setAdj((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                    }
                  />
                </label>

                <label className="ndsc-photo-editor-slider">
                  <span className="ndsc-photo-editor-slider__top">
                    <span>Saturation</span>
                    <span>{adj.saturate}%</span>
                  </span>
                  <input
                    type="range"
                    min={40}
                    max={160}
                    step={1}
                    value={adj.saturate}
                    onChange={(e) =>
                      setAdj((prev) => ({ ...prev, saturate: Number(e.target.value) }))
                    }
                  />
                </label>

                <label className="ndsc-photo-editor-slider">
                  <span className="ndsc-photo-editor-slider__top">
                    <span>Vertical Position</span>
                    <span>{adj.offsetY}%</span>
                  </span>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    step={1}
                    value={adj.offsetY}
                    onChange={(e) =>
                      setAdj((prev) => ({ ...prev, offsetY: Number(e.target.value) }))
                    }
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right: Live Public Website Card Demo */}
          <div className="ndsc-photo-editor-preview-pane">
            <div className="ndsc-photo-editor-preview-box">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <span className="ndsc-badge">Live Public Website Demo</span>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  OUR TEAM Card
                </span>
              </div>

              <div className="ndsc-photo-editor-preview-card-wrap">
                <ProfileCard
                  fullName={cardMeta.fullName.trim() || 'Member Name'}
                  position={cardMeta.position.trim() || 'Official Designation'}
                  department={cardMeta.department}
                  phoneNumber={cardMeta.phoneNumber}
                  rollNumber={cardMeta.rollNumber}
                  bio={cardMeta.bio}
                  photoUrl={livePreviewUrl || sourceUrl}
                  showRollNumberSlot
                />
              </div>

              <p className="ndsc-photo-editor-hint">
                This exact card layout appears in the public OUR TEAM carousel. Adjust zoom, crop position, and brightness until it looks balanced.
              </p>
            </div>
          </div>
        </div>

        <div className="ndsc-photo-editor-modal__footer">
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Remember to click <strong>Save &amp; Sync Team Record</strong> after applying the photo.
          </span>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!loadedImage || Boolean(loadError)}
              onClick={handleApply}
            >
              Apply Edited Photo
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
