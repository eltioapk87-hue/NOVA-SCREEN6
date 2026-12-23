import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { CustomRegion, LanguageCode } from '../types';

interface CustomRegionModalProps {
  open: boolean;
  onClose: () => void;
  region: CustomRegion;
  onApply: (region: CustomRegion) => void;
  screenWidth: number;
  screenHeight: number;
  lang: LanguageCode;
}

type DragHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

const PRESETS = [
  { label: '16:9 HD', w: 1280, h: 720 },
  { label: '16:9 FHD', w: 1920, h: 1080 },
  { label: '1:1', w: 1080, h: 1080 },
  { label: '9:16', w: 720, h: 1280 },
  { label: '4:3', w: 1024, h: 768 },
];

const BORDER_COLORS = [
  { value: '#22FF88', label: 'Neón' },
  { value: '#00D4C8', label: 'Turquesa' },
  { value: '#FFFFFF', label: 'Blanco' },
  { value: '#FF3B47', label: 'Rojo' },
];

const BORDER_WIDTHS = [2, 3, 4] as const;
const MIN_W = 240;
const MIN_H = 160;

export function CustomRegionModal({
  open,
  onClose,
  region,
  onApply,
  screenWidth,
  screenHeight,
  lang,
}: CustomRegionModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<CustomRegion>(region);
  const [borderColor, setBorderColor] = useState<string>(region.borderColor || '#22FF88');
  const [borderWidth, setBorderWidth] = useState<number>(region.borderWidth || 3);
  const [dragging, setDragging] = useState<DragHandle | null>(null);
  const dragOrigin = useRef({ mx: 0, my: 0, x: 0, y: 0, w: 0, h: 0 });

  useEffect(() => {
    if (open) {
      setDraft(region);
      setBorderColor(region.borderColor || '#22FF88');
      setBorderWidth(region.borderWidth || 3);
    }
  }, [open, region]);

  if (!open) return null;

  const isEs = lang === 'es';
  const maxW = Math.max(1280, screenWidth);
  const maxH = Math.max(720, screenHeight);

  const clampedX = Math.max(0, Math.min(maxW - MIN_W, draft.x));
  const clampedY = Math.max(0, Math.min(maxH - MIN_H, draft.y));
  const clampedW = Math.max(MIN_W, Math.min(maxW - clampedX, draft.width));
  const clampedH = Math.max(MIN_H, Math.min(maxH - clampedY, draft.height));

  const pctX = (clampedX / maxW) * 100;
  const pctY = (clampedY / maxH) * 100;
  const pctW = (clampedW / maxW) * 100;
  const pctH = (clampedH / maxH) * 100;

  const handlePointerDown = (mode: DragHandle, e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(mode);
    dragOrigin.current = {
      mx: e.clientX,
      my: e.clientY,
      x: clampedX,
      y: clampedY,
      w: clampedW,
      h: clampedH,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragOrigin.current.mx) / rect.width) * maxW;
    const dy = ((e.clientY - dragOrigin.current.my) / rect.height) * maxH;

    const orig = dragOrigin.current;
    let nx = orig.x;
    let ny = orig.y;
    let nw = orig.w;
    let nh = orig.h;

    if (dragging === 'move') {
      nx = Math.max(0, Math.min(maxW - orig.w, Math.round(orig.x + dx)));
      ny = Math.max(0, Math.min(maxH - orig.h, Math.round(orig.y + dy)));
    } else {
      if (dragging.includes('e')) {
        nw = Math.max(MIN_W, Math.min(maxW - orig.x, Math.round(orig.w + dx)));
      }
      if (dragging.includes('s')) {
        nh = Math.max(MIN_H, Math.min(maxH - orig.y, Math.round(orig.h + dy)));
      }
      if (dragging.includes('w')) {
        const rightEdge = orig.x + orig.w;
        const proposedX = Math.max(0, Math.min(rightEdge - MIN_W, Math.round(orig.x + dx)));
        nx = proposedX;
        nw = rightEdge - proposedX;
      }
      if (dragging.includes('n')) {
        const bottomEdge = orig.y + orig.h;
        const proposedY = Math.max(0, Math.min(bottomEdge - MIN_H, Math.round(orig.y + dy)));
        ny = proposedY;
        nh = bottomEdge - proposedY;
      }
    }

    setDraft({ x: nx, y: ny, width: nw, height: nh, borderColor, borderWidth });
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const applyPreset = (w: number, h: number) => {
    const cw = Math.min(w, maxW);
    const ch = Math.min(h, maxH);
    setDraft({
      x: Math.round((maxW - cw) / 2),
      y: Math.round((maxH - ch) / 2),
      width: cw,
      height: ch,
      borderColor,
      borderWidth,
    });
  };

  const cornerSize = 'h-3.5 w-3.5';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--nova-border-strong)] bg-[var(--nova-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--nova-border)] px-5 py-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--nova-text)]">
              {isEs ? 'Marco de grabación personalizada' : 'Custom capture frame'}
            </h2>
            <p className="text-xs text-[var(--nova-text-muted)]">
              {isEs
                ? 'Mueve el marco o ajusta las 4 esquinas y los 4 bordes (arriba, abajo, izquierda y derecha).'
                : 'Drag the frame or adjust all 4 corners and 4 edges (top, bottom, left, right).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--nova-text-muted)] transition-colors hover:bg-[var(--nova-panel)] hover:text-[var(--nova-text)]"
            aria-label={isEs ? 'Cerrar' : 'Close'}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Interactive screen canvas preview with transparent interior inside the frame */}
          <div
            ref={boxRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative aspect-video w-full select-none overflow-hidden rounded-xl border border-[var(--nova-border-strong)] bg-[#0C141C]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          >
            {/* Subtle outer dim strictly outside the selected area using outline shadow; interior stays 100% clear */}
            <div
              onPointerDown={(e) => handlePointerDown('move', e)}
              className="absolute cursor-move bg-transparent"
              style={{
                left: `${pctX}%`,
                top: `${pctY}%`,
                width: `${pctW}%`,
                height: `${pctH}%`,
                border: `${borderWidth}px solid ${borderColor}`,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.32)',
              }}
            >
              {/* Small floating readout badge aligned to top-left so center content remains unobstructed */}
              <div
                className="pointer-events-none absolute top-2 left-2 rounded-md bg-black/75 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-white"
              >
                {clampedW} × {clampedH} px
              </div>

              {/* 4 Corner Handles */}
              <button
                type="button"
                aria-label={isEs ? 'Esquina superior izquierda' : 'Top-left handle'}
                onPointerDown={(e) => handlePointerDown('nw', e)}
                style={{ backgroundColor: borderColor }}
                className={`absolute -top-2 -left-2 ${cornerSize} cursor-nwse-resize rounded-sm shadow`}
              />
              <button
                type="button"
                aria-label={isEs ? 'Esquina superior derecha' : 'Top-right handle'}
                onPointerDown={(e) => handlePointerDown('ne', e)}
                style={{ backgroundColor: borderColor }}
                className={`absolute -top-2 -right-2 ${cornerSize} cursor-nesw-resize rounded-sm shadow`}
              />
              <button
                type="button"
                aria-label={isEs ? 'Esquina inferior izquierda' : 'Bottom-left handle'}
                onPointerDown={(e) => handlePointerDown('sw', e)}
                style={{ backgroundColor: borderColor }}
                className={`absolute -bottom-2 -left-2 ${cornerSize} cursor-nesw-resize rounded-sm shadow`}
              />
              <button
                type="button"
                aria-label={isEs ? 'Esquina inferior derecha' : 'Bottom-right handle'}
                onPointerDown={(e) => handlePointerDown('se', e)}
                style={{ backgroundColor: borderColor }}
                className={`absolute -right-2 -bottom-2 ${cornerSize} cursor-nwse-resize rounded-sm shadow`}
              />

              {/* 4 Edge Handles (top, bottom, left, right) */}
              <button
                type="button"
                aria-label={isEs ? 'Borde superior' : 'Top edge handle'}
                onPointerDown={(e) => handlePointerDown('n', e)}
                style={{ backgroundColor: borderColor }}
                className="absolute -top-1.5 left-1/2 h-2.5 w-10 -translate-x-1/2 cursor-ns-resize rounded-sm shadow"
              />
              <button
                type="button"
                aria-label={isEs ? 'Borde inferior' : 'Bottom edge handle'}
                onPointerDown={(e) => handlePointerDown('s', e)}
                style={{ backgroundColor: borderColor }}
                className="absolute -bottom-1.5 left-1/2 h-2.5 w-10 -translate-x-1/2 cursor-ns-resize rounded-sm shadow"
              />
              <button
                type="button"
                aria-label={isEs ? 'Borde izquierdo' : 'Left edge handle'}
                onPointerDown={(e) => handlePointerDown('w', e)}
                style={{ backgroundColor: borderColor }}
                className="absolute top-1/2 -left-1.5 h-10 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-sm shadow"
              />
              <button
                type="button"
                aria-label={isEs ? 'Borde derecho' : 'Right edge handle'}
                onPointerDown={(e) => handlePointerDown('e', e)}
                style={{ backgroundColor: borderColor }}
                className="absolute top-1/2 -right-1.5 h-10 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-sm shadow"
              />
            </div>
          </div>

          {/* Presets and exact inputs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p.w, p.h)}
                  className="cursor-pointer rounded-lg border border-[var(--nova-border)] bg-[var(--nova-panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--nova-text)] transition-colors hover:border-[var(--nova-accent)] whitespace-nowrap shrink-0"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 font-mono-tabular text-xs">
              <label className="flex items-center gap-1.5 text-[var(--nova-text-muted)]">
                W
                <input
                  type="number"
                  min={MIN_W}
                  max={maxW}
                  value={clampedW}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      width: Math.max(MIN_W, Math.min(maxW - d.x, Number(e.target.value) || MIN_W)),
                    }))
                  }
                  className="w-20 rounded-md border border-[var(--nova-border-strong)] bg-[var(--nova-panel)] px-2 py-1 text-[var(--nova-text)] focus:border-[var(--nova-accent)] focus:outline-none"
                />
              </label>
              <span className="text-[var(--nova-text-muted)]">×</span>
              <label className="flex items-center gap-1.5 text-[var(--nova-text-muted)]">
                H
                <input
                  type="number"
                  min={MIN_H}
                  max={maxH}
                  value={clampedH}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      height: Math.max(MIN_H, Math.min(maxH - d.y, Number(e.target.value) || MIN_H)),
                    }))
                  }
                  className="w-20 rounded-md border border-[var(--nova-border-strong)] bg-[var(--nova-panel)] px-2 py-1 text-[var(--nova-text)] focus:border-[var(--nova-accent)] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Configurable visible frame border color & thickness */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nova-border)] pt-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--nova-text-muted)]">
                {isEs ? 'Color del borde:' : 'Border color:'}
              </span>
              {BORDER_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setBorderColor(c.value)}
                  title={c.label}
                  aria-label={c.label}
                  className={`h-6 w-6 cursor-pointer rounded-md border-2 transition-transform hover:scale-110 ${
                    borderColor === c.value ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--nova-text-muted)]">
                {isEs ? 'Grosor:' : 'Thickness:'}
              </span>
              {BORDER_WIDTHS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setBorderWidth(w)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono-tabular text-xs font-semibold ${
                    borderWidth === w
                      ? 'border-[var(--nova-accent)] bg-[var(--nova-accent)] text-[var(--nova-accent-ink)]'
                      : 'border-[var(--nova-border)] bg-[var(--nova-panel)] text-[var(--nova-text-muted)]'
                  }`}
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--nova-border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[var(--nova-border)] px-4 py-2 text-xs font-medium text-[var(--nova-text)] transition-colors hover:bg-[var(--nova-panel)] whitespace-nowrap shrink-0"
          >
            {isEs ? 'Cancelar' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({
                x: clampedX,
                y: clampedY,
                width: clampedW,
                height: clampedH,
                borderColor,
                borderWidth,
              });
              onClose();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--nova-accent)] px-4 py-2 text-xs font-semibold text-[var(--nova-accent-ink)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <Check className="h-3.5 w-3.5" />
            {isEs ? 'Aplicar marco' : 'Apply frame'}
          </button>
        </div>
      </div>
    </div>
  );
}
