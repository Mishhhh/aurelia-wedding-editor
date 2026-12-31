import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  Maximize2,
  Minimize2,
  Monitor,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Undo2,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { DeviceFrame } from '../../types/schema';
import './studio.css';

export type FullscreenMode = 'full' | DeviceFrame;

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface StudioShellProps {
  deviceFrame: DeviceFrame;
  onDeviceFrameChange: (frame: DeviceFrame) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  fullscreenMode: FullscreenMode;
  onFullscreenModeChange: (mode: FullscreenMode) => void;
  isInspectorCollapsed: boolean;
  onToggleInspectorCollapse: () => void;
  mobileView: 'canvas' | 'customize';
  onMobileViewChange: (view: 'canvas' | 'customize') => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onTogglePlay: () => void;
  lastSavedAt: string | null;
  activePresetName: string;
  toasts: ToastItem[];
  onDismissToast: (id: string) => void;
  inspector: React.ReactNode;
  stage: React.ReactNode;
  fullscreenContent: React.ReactNode;
}

const DEVICE_OPTIONS: {
  id: DeviceFrame;
  fullLabel: string;
  shortLabel: string;
  ratio: string;
  Icon: LucideIcon;
}[] = [
  {
    id: 'desktop',
    fullLabel: 'Windows Desktop',
    shortLabel: 'Desktop',
    ratio: '16:9',
    Icon: Monitor,
  },
  {
    id: 'tablet',
    fullLabel: 'iPad',
    shortLabel: 'iPad',
    ratio: '4:3',
    Icon: Tablet,
  },
  {
    id: 'mobile',
    fullLabel: 'Mobile',
    shortLabel: 'Mobile',
    ratio: '9:16',
    Icon: Smartphone,
  },
];

function formatSavedTime(iso: string | null): string {
  if (!iso) return 'Ready';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Saved';
    return `Saved ${date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })}`;
  } catch {
    return 'Saved';
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return target.isContentEditable;
}

function ToastIcon({ tone }: { tone: ToastItem['tone'] }) {
  if (tone === 'success') return <CheckCircle2 size={16} className="studio-toast-icon" />;
  if (tone === 'warning') return <AlertTriangle size={16} className="studio-toast-icon" />;
  if (tone === 'error') return <AlertCircle size={16} className="studio-toast-icon" />;
  return <Info size={16} className="studio-toast-icon" />;
}

export const StudioShell: React.FC<StudioShellProps> = ({
  deviceFrame,
  onDeviceFrameChange,
  isFullscreen,
  onToggleFullscreen,
  fullscreenMode,
  onFullscreenModeChange,
  isInspectorCollapsed,
  onToggleInspectorCollapse,
  mobileView,
  onMobileViewChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onTogglePlay,
  lastSavedAt,
  activePresetName,
  toasts,
  onDismissToast,
  inspector,
  stage,
  fullscreenContent,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  // Auto-cancel inline reset confirm after 4 seconds
  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  // Global keyboard shortcuts (Undo/Redo, Esc exits fullscreen, Space plays/pauses)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (confirmReset) {
          setConfirmReset(false);
          return;
        }
        if (isFullscreen) {
          event.preventDefault();
          onToggleFullscreen();
        }
        return;
      }

      if (isEditableTarget(event.target)) return;

      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          if (canRedo) onRedo();
        } else if (canUndo) {
          onUndo();
        }
        return;
      }

      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        if (canRedo) onRedo();
        return;
      }

      if (event.key === ' ' && !mod && !event.altKey) {
        const active = document.activeElement;
        const tag = active?.tagName.toLowerCase();
        if (tag === 'button' || tag === 'a' || tag === 'summary') return;
        event.preventDefault();
        onTogglePlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, onUndo, onRedo, onTogglePlay, isFullscreen, onToggleFullscreen, confirmReset]);

  const savedLabel = useMemo(() => formatSavedTime(lastSavedAt), [lastSavedAt]);

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    onReset();
  };

  return (
    <div className="studio-root">
      {/* ---------- Top Studio Chrome Header ---------- */}
      <header className="studio-header">
        {/* Left: Brand mark + live saved indicator */}
        <div className="studio-header-left">
          <div className="studio-brand" title={`Aurelia Studio — ${activePresetName}`}>
            <span className="studio-brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2.5L21.5 12L12 21.5L2.5 12L12 2.5Z"
                  stroke="#e6c27a"
                  strokeWidth="1.6"
                />
                <path
                  d="M12 6.8L17.2 12L12 17.2L6.8 12L12 6.8Z"
                  fill="rgba(230, 194, 122, 0.24)"
                  stroke="#f0d396"
                  strokeWidth="1.1"
                />
                <circle cx="12" cy="12" r="1.6" fill="#e6c27a" />
              </svg>
            </span>
            <span className="studio-brand-copy">
              <span className="studio-brand-name">Aurelia</span>
              <span className="studio-brand-sub">Invitation Studio</span>
            </span>
          </div>

          <div
            className="studio-save-status"
            title={lastSavedAt ? `Auto-saved locally at ${lastSavedAt}` : 'Auto-saves locally as you edit'}
          >
            <span
              className={`studio-save-dot ${lastSavedAt ? '' : 'studio-save-dot--idle'}`}
              aria-hidden="true"
            />
            <span>{savedLabel}</span>
          </div>
        </div>

        {/* Center: Device frame segmented switcher */}
        <div className="studio-header-center">
          <nav
            className="studio-device-switch"
            aria-label="Preview device frame"
          >
            {DEVICE_OPTIONS.map(({ id, fullLabel, shortLabel, ratio, Icon }) => {
              const active = deviceFrame === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`studio-device-btn ${
                    active ? 'studio-device-btn--active' : ''
                  }`}
                  onClick={() => onDeviceFrameChange(id)}
                  aria-pressed={active}
                  title={`${fullLabel} (${ratio})`}
                >
                  <Icon size={14} strokeWidth={1.9} />
                  <span className="studio-device-label-full">{fullLabel}</span>
                  <span className="studio-device-label-short">{shortLabel}</span>
                  <span className="studio-device-ratio">{ratio}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Undo, Redo, Reset, Preview Fullscreen */}
        <div className="studio-header-right">
          <div className="studio-action-group" role="group" aria-label="History controls">
            <button
              type="button"
              className="studio-icon-btn"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo (Ctrl/Cmd+Z)"
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              className="studio-icon-btn"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo (Ctrl/Cmd+Shift+Z)"
            >
              <Redo2 size={15} />
            </button>
          </div>

          {confirmReset ? (
            <div className="studio-reset-confirm" role="group" aria-label="Confirm reset">
              <button
                type="button"
                className="studio-btn studio-btn--danger"
                onClick={handleResetClick}
                title="Click again to reset theme and scene to preset defaults"
              >
                <RotateCcw size={13} />
                <span>Confirm</span>
              </button>
              <button
                type="button"
                className="studio-icon-btn"
                onClick={() => setConfirmReset(false)}
                aria-label="Cancel reset"
                title="Cancel"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="studio-btn"
              onClick={handleResetClick}
              aria-label="Reset to preset"
              title={`Reset "${activePresetName}" colors & scene defaults`}
            >
              <RotateCcw size={14} />
              <span className="studio-btn-label">Reset</span>
            </button>
          )}

          <button
            type="button"
            className="studio-btn studio-btn--primary"
            onClick={onToggleFullscreen}
            aria-label="Preview Fullscreen"
            title="Preview Fullscreen"
          >
            <Maximize2 size={14} />
            <span className="studio-btn-label">Preview</span>
          </button>
        </div>
      </header>

      {/* ---------- Mobile & Tablet View Switcher (< 1024px) ---------- */}
      <div className="studio-mobile-tabs" role="tablist" aria-label="Studio workspace view">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'canvas'}
          className={`studio-mobile-tab ${
            mobileView === 'canvas' ? 'studio-mobile-tab--active' : ''
          }`}
          onClick={() => onMobileViewChange('canvas')}
        >
          <Eye size={15} />
          <span>Canvas Preview</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'customize'}
          className={`studio-mobile-tab ${
            mobileView === 'customize' ? 'studio-mobile-tab--active' : ''
          }`}
          onClick={() => onMobileViewChange('customize')}
        >
          <SlidersHorizontal size={15} />
          <span>Customize</span>
        </button>
      </div>

      {/* ---------- Split-Panel Studio Body ---------- */}
      <div
        className={`studio-body ${
          mobileView === 'canvas'
            ? 'studio-body--mobile-canvas'
            : 'studio-body--mobile-customize'
        }`}
      >
        <aside
          className={`studio-inspector-pane ${
            isInspectorCollapsed ? 'studio-inspector-pane--collapsed' : ''
          }`}
          aria-label="Invitation customization inspector"
          aria-hidden={isInspectorCollapsed || undefined}
        >
          <div className="studio-inspector-scroll">{inspector}</div>
        </aside>

        <button
          type="button"
          className={`studio-collapse-handle ${
            isInspectorCollapsed ? 'studio-collapse-handle--collapsed' : ''
          }`}
          onClick={onToggleInspectorCollapse}
          aria-label={isInspectorCollapsed ? 'Expand inspector panel' : 'Collapse inspector panel'}
          aria-expanded={!isInspectorCollapsed}
          title={isInspectorCollapsed ? 'Expand inspector' : 'Collapse inspector'}
        >
          {isInspectorCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>

        <main className="studio-stage-pane">{stage}</main>
      </div>

      {/* ---------- Fullscreen Preview Overlay ---------- */}
      {isFullscreen && (
        <div
          className="studio-fullscreen"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen invitation preview"
        >
          <div className="studio-fullscreen-bar">
            <div className="studio-device-switch" role="group" aria-label="Fullscreen frame mode">
              <button
                type="button"
                className={`studio-device-btn ${
                  fullscreenMode === 'full' ? 'studio-device-btn--active' : ''
                }`}
                onClick={() => onFullscreenModeChange('full')}
                aria-pressed={fullscreenMode === 'full'}
              >
                <Maximize2 size={13} />
                <span className="studio-device-label-full">Full Viewport</span>
                <span className="studio-device-label-short">Full</span>
              </button>
              {DEVICE_OPTIONS.map(({ id, shortLabel, ratio, Icon }) => {
                const active = fullscreenMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`studio-device-btn ${
                      active ? 'studio-device-btn--active' : ''
                    }`}
                    onClick={() => {
                      onFullscreenModeChange(id);
                      onDeviceFrameChange(id);
                    }}
                    aria-pressed={active}
                    title={`${shortLabel} (${ratio})`}
                  >
                    <Icon size={13} />
                    <span className="studio-device-label-short">{shortLabel}</span>
                    <span className="studio-device-ratio">{ratio}</span>
                  </button>
                );
              })}
            </div>

            <span className="studio-fullscreen-divider" aria-hidden="true" />

            <button
              type="button"
              className="studio-exit-btn"
              onClick={onToggleFullscreen}
              aria-label="Exit Preview"
              title="Exit Fullscreen Preview (Esc)"
            >
              <Minimize2 size={14} />
              <span>Exit Preview</span>
            </button>
          </div>

          {fullscreenContent}
        </div>
      )}

      {/* ---------- Toast Notification Stack ---------- */}
      {toasts.length > 0 && (
        <div className="studio-toasts" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`studio-toast studio-toast--${toast.tone}`}
            >
              <ToastIcon tone={toast.tone} />
              <span>{toast.message}</span>
              <button
                type="button"
                className="studio-toast-close"
                onClick={() => onDismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioShell;
