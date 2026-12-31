import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Minus, Square, X } from 'lucide-react';
import type { AudioSettings, DeviceFrame, InvitationConfig } from '../../types/schema';
import { hexToRgb } from '../../utils/contrast';
import { InvitationView } from '../invitation/InvitationView';
import { TimelineBar } from '../scene/TimelineBar';
import './studio.css';

export type ZoomMode = 'fit' | '75' | '100';

export interface DeviceStageProps {
  config: InvitationConfig;
  deviceFrame: DeviceFrame;
  isPlaying: boolean;
  currentTime: number;
  durationSec: number;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onRestart: () => void;
  onAudioChange?: (partial: Partial<AudioSettings>) => void;
}

interface DeviceSpec {
  label: string;
  ratioLabel: string;
  screenW: number;
  screenH: number;
  chromeW: number;
  chromeH: number;
}

const DEVICE_SPECS: Record<DeviceFrame, DeviceSpec> = {
  desktop: {
    label: 'Windows Desktop',
    ratioLabel: '16:9',
    screenW: 1152,
    screenH: 648,
    chromeW: 16,
    chromeH: 40,
  },
  tablet: {
    label: 'iPad',
    ratioLabel: '4:3',
    screenW: 864,
    screenH: 648,
    chromeW: 36,
    chromeH: 36,
  },
  mobile: {
    label: 'Mobile',
    ratioLabel: '9:16',
    screenW: 387,
    screenH: 688,
    chromeW: 22,
    chromeH: 22,
  },
};

const ZOOM_OPTIONS: { id: ZoomMode; label: string }[] = [
  { id: 'fit', label: 'Fit' },
  { id: '75', label: '75%' },
  { id: '100', label: '100%' },
];

function slugifyCouple(groom: string, bride: string): string {
  const clean = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const g = clean(groom) || 'groom';
  const b = clean(bride) || 'bride';
  return `${g}-and-${b}`;
}

function toStageGlow(hex: string, alpha: number, fallback: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return fallback;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export const DeviceStage: React.FC<DeviceStageProps> = ({
  config,
  deviceFrame,
  isPlaying,
  currentTime,
  durationSec,
  onTogglePlay,
  onSeek,
  onRestart,
  onAudioChange,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 620,
  });
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    const update = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        setViewportSize({ width, height });
      }
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const spec = DEVICE_SPECS[deviceFrame];
  const outerW = spec.screenW + spec.chromeW;
  const outerH = spec.screenH + spec.chromeH;

  const scale = useMemo(() => {
    if (zoomMode === '100') return 1;
    if (zoomMode === '75') return 0.75;

    const padX = viewportSize.width < 520 ? 18 : 40;
    const padY = viewportSize.width < 520 ? 16 : 24;
    const availW = Math.max(180, viewportSize.width - padX);
    const availH = Math.max(180, viewportSize.height - padY);
    const fitted = Math.min(availW / outerW, availH / outerH, 1.04);
    return Math.max(0.24, Number(fitted.toFixed(4)));
  }, [zoomMode, viewportSize.width, viewportSize.height, outerW, outerH]);

  const scaledW = Math.round(outerW * scale);
  const scaledH = Math.round(outerH * scale);
  const zoomPct = Math.round(scale * 100);
  const safeDuration = Math.max(1, durationSec);
  const progress = Math.max(0, Math.min(1, currentTime / safeDuration));
  const compactTimeline = viewportSize.width < 540;

  const stageStyle = useMemo(
    () =>
      ({
        ['--stage-accent' as string]: toStageGlow(
          config.theme.primaryAccent,
          0.14,
          'rgba(230, 194, 122, 0.14)'
        ),
        ['--stage-sky' as string]: toStageGlow(
          config.theme.skyTint,
          0.3,
          'rgba(37, 57, 122, 0.3)'
        ),
      }) as React.CSSProperties,
    [config.theme.primaryAccent, config.theme.skyTint]
  );

  const previewAddress = useMemo(
    () => `aurelia.invite/${slugifyCouple(config.couple.groomName, config.couple.brideName)}`,
    [config.couple.groomName, config.couple.brideName]
  );

  const isManualZoom = zoomMode !== 'fit' && (scaledW > viewportSize.width || scaledH > viewportSize.height);

  return (
    <section
      className="device-stage"
      style={stageStyle}
      aria-label="Live invitation device preview stage"
    >
      {/* Top stage HUD */}
      <div className="device-stage-hud">
        <div className="device-stage-meta">
          <span className="device-stage-meta-name">{spec.label}</span>
          <span className="device-stage-meta-dim">
            {spec.ratioLabel} · {spec.screenW}×{spec.screenH}
          </span>
          <span aria-hidden="true">·</span>
          <span className="device-stage-meta-dim">{zoomPct}%</span>
        </div>

        <div className="device-zoom-pill" role="group" aria-label="Preview zoom level">
          {ZOOM_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`device-zoom-btn ${
                zoomMode === opt.id ? 'device-zoom-btn--active' : ''
              }`}
              onClick={() => setZoomMode(opt.id)}
              aria-pressed={zoomMode === opt.id}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Centered device bezel frame */}
      <div
        ref={viewportRef}
        className={`device-stage-viewport ${
          isManualZoom ? 'device-stage-viewport--zoomed' : ''
        }`}
      >
        <div
          className="device-scale-box"
          style={{ width: scaledW, height: scaledH }}
        >
          <div
            className="device-scale-inner"
            style={{
              width: outerW,
              height: outerH,
              transform: `scale(${scale})`,
            }}
          >
            <div className={`device-bezel device-bezel--${deviceFrame}`}>
              {deviceFrame === 'desktop' && (
                <div className="device-desktop-bar" aria-hidden="true">
                  <div className="device-desktop-dots">
                    <span className="device-desktop-dot device-desktop-dot--close" />
                    <span className="device-desktop-dot device-desktop-dot--min" />
                    <span className="device-desktop-dot device-desktop-dot--max" />
                  </div>
                  <div className="device-desktop-url">
                    <Lock size={10} />
                    <span>{previewAddress}</span>
                  </div>
                  <div className="device-desktop-winbtns">
                    <Minus size={11} />
                    <Square size={9} />
                    <X size={11} />
                  </div>
                </div>
              )}

              {deviceFrame === 'tablet' && (
                <span className="device-tablet-camera" aria-hidden="true" />
              )}

              {deviceFrame === 'mobile' && (
                <span className="device-mobile-island" aria-hidden="true">
                  <span className="device-mobile-lens" />
                </span>
              )}

              <div
                className="device-screen"
                style={{ width: spec.screenW, height: spec.screenH }}
              >
                <InvitationView
                  config={config}
                  deviceFrame={deviceFrame}
                  isPlaying={isPlaying}
                  progress={progress}
                  standalone={false}
                  onAudioChange={onAudioChange}
                />
              </div>

              {deviceFrame === 'mobile' && (
                <span className="device-mobile-home" aria-hidden="true" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating video scene timeline bar */}
      <div className="device-stage-timeline">
        <div className="device-stage-timeline-inner">
          <TimelineBar
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            currentTime={currentTime}
            durationSec={safeDuration}
            onSeek={onSeek}
            onRestart={onRestart}
            compact={compactTimeline}
          />
        </div>
      </div>
    </section>
  );
};

export default DeviceStage;
