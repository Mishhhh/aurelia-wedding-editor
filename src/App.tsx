import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { InspectorPanel } from './components/inspector/InspectorPanel';
import { InvitationView } from './components/invitation/InvitationView';
import { DeviceStage } from './components/studio/DeviceStage';
import {
  StudioShell,
  type FullscreenMode,
  type ToastItem,
} from './components/studio/StudioShell';
import { THEME_PRESETS } from './data/presets';
import { useInvitationStore } from './state/useInvitationStore';
import type {
  DeviceFrame,
  InspectorTab,
  InvitationConfig,
} from './types/schema';
import { configToShareHash, loadConfigFromHash } from './utils/storage';

function detectViewportDevice(): DeviceFrame {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth < 640) return 'mobile';
  if (window.innerWidth < 1024) return 'tablet';
  return 'desktop';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getInitialStandaloneFlags(): {
  isStrictStandalone: boolean;
  initialStandalone: boolean;
} {
  if (typeof window === 'undefined') {
    return { isStrictStandalone: false, initialStandalone: false };
  }
  const params = new URLSearchParams(window.location.search);
  const isStrictStandalone = params.get('standalone') === '1';
  const hasShareHash = loadConfigFromHash() !== null;
  return {
    isStrictStandalone,
    initialStandalone: isStrictStandalone || hasShareHash,
  };
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function App(): React.ReactElement {
  const store = useInvitationStore();
  const { config } = store;

  const [{ isStrictStandalone, initialStandalone }] = useState(getInitialStandaloneFlags);
  const [standaloneMode, setStandaloneMode] = useState<boolean>(initialStandalone);
  const [viewportDevice, setViewportDevice] = useState<DeviceFrame>(detectViewportDevice);

  const [activeTab, setActiveTab] = useState<InspectorTab>('theme');
  const [deviceFrame, setDeviceFrame] = useState<DeviceFrame>('desktop');
  const [mobileView, setMobileView] = useState<'canvas' | 'customize'>('canvas');
  const [isInspectorCollapsed, setIsInspectorCollapsed] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fullscreenMode, setFullscreenMode] = useState<FullscreenMode>('full');

  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion());
  const [currentTime, setCurrentTime] = useState<number>(0);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const durationSec = Math.max(1, config.scene.durationSec || 20);
  const autoLoop = config.scene.autoLoop;
  const durationRef = useRef(durationSec);
  const autoLoopRef = useRef(autoLoop);
  durationRef.current = durationSec;
  autoLoopRef.current = autoLoop;

  // Push toast notification with automatic cleanup
  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info', ttlMs = 3400) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
        toastTimersRef.current.delete(id);
      }, ttlMs);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Track viewport size for standalone & fullscreen edge-to-edge responsiveness
  useEffect(() => {
    const handleResize = () => setViewportDevice(detectViewportDevice());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // React to OS reduced-motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setIsPlaying(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Keep document title crisp in standalone mode vs studio editor
  useEffect(() => {
    if (standaloneMode) {
      const g = config.couple.groomName.trim() || 'Groom';
      const b = config.couple.brideName.trim() || 'Bride';
      document.title = `${g} & ${b} — Wedding Invitation`;
    } else {
      document.title = 'Aurelia — Wedding Invitation & Video Scene Editor';
    }
  }, [standaloneMode, config.couple.groomName, config.couple.brideName]);

  // Clamp playback head when scene duration shrinks
  useEffect(() => {
    setCurrentTime((prev) => (prev > durationSec ? durationSec : prev));
  }, [durationSec]);

  // requestAnimationFrame video-preview playback clock
  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      setCurrentTime((prev) => {
        const dur = durationRef.current;
        const next = prev + dt;
        if (next >= dur) {
          if (autoLoopRef.current) {
            return next % dur;
          }
          setIsPlaying(false);
          return dur;
        }
        return next;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const progress = useMemo(
    () => Math.max(0, Math.min(1, currentTime / durationSec)),
    [currentTime, durationSec]
  );

  const activePresetName = useMemo(() => {
    return (
      THEME_PRESETS.find((preset) => preset.id === config.theme.presetId)?.name ??
      THEME_PRESETS[0].name
    );
  }, [config.theme.presetId]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && currentTime >= durationRef.current - 0.05) {
        setCurrentTime(0);
      }
      return !prev;
    });
  }, [currentTime]);

  const handleSeek = useCallback((timeSec: number) => {
    const clamped = Math.max(0, Math.min(durationRef.current, timeSec));
    setCurrentTime(clamped);
  }, []);

  const handleRestart = useCallback(() => {
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      store.applyPreset(presetId);
      const preset = THEME_PRESETS.find((p) => p.id === presetId);
      if (preset) {
        pushToast(`Applied "${preset.name}" preset`, 'info', 2600);
      }
    },
    [store, pushToast]
  );

  const handleReset = useCallback(() => {
    store.resetToPreset();
    pushToast('Reset theme & scene to preset defaults', 'warning');
  }, [store, pushToast]);

  const handleImportConfig = useCallback(
    (next: InvitationConfig) => {
      store.importConfig(next);
      setCurrentTime(0);
      pushToast('Project configuration imported', 'success');
    },
    [store, pushToast]
  );

  const handleCopyShareLink = useCallback(async (): Promise<boolean> => {
    try {
      const hash = configToShareHash(config);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      const ok = await copyTextToClipboard(url);
      if (ok) {
        pushToast('Shareable invitation link copied to clipboard', 'success');
      } else {
        pushToast('Could not copy link automatically', 'warning');
      }
      return ok;
    } catch {
      pushToast('Failed to generate share link', 'error');
      return false;
    }
  }, [config, pushToast]);

  const handleOpenStandalone = useCallback(() => {
    try {
      const hash = configToShareHash(config);
      const url = `${window.location.origin}${window.location.pathname}?standalone=1${hash}`;
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (opened) {
        pushToast('Opened live standalone preview in a new tab', 'info');
      } else {
        setStandaloneMode(true);
        pushToast('Opened live standalone preview', 'info');
      }
    } catch {
      setStandaloneMode(true);
    }
  }, [config, pushToast]);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      if (!prev) {
        setFullscreenMode('full');
      }
      return !prev;
    });
  }, []);

  // Standalone / shared invitation view (zero editor chrome)
  if (standaloneMode) {
    return (
      <div className="studio-standalone-root">
        <InvitationView
          config={config}
          deviceFrame={viewportDevice}
          isPlaying={isPlaying}
          progress={progress}
          standalone
          onAudioChange={store.updateAudio}
        />

        {!isStrictStandalone && (
          <button
            type="button"
            className="studio-edit-link"
            onClick={() => setStandaloneMode(false)}
            aria-label="Edit this invitation in Aurelia Studio"
          >
            <Pencil size={13} />
            <span>Edit in Studio</span>
          </button>
        )}
      </div>
    );
  }

  const inspectorNode = (
    <InspectorPanel
      activeTab={activeTab}
      onTabChange={setActiveTab}
      config={config}
      deviceFrame={deviceFrame}
      onUpdateTheme={store.updateTheme}
      onApplyPreset={handleApplyPreset}
      onUpdateScene={store.updateScene}
      onUpdateCouple={store.updateCouple}
      onSetEvents={store.setEvents}
      onSetGallery={store.setGallery}
      onUpdateRsvp={store.updateRsvp}
      onUpdateAudio={store.updateAudio}
      onImportConfig={handleImportConfig}
      onResetToPreset={handleReset}
      onOpenStandalone={handleOpenStandalone}
      onCopyShareLink={handleCopyShareLink}
      isPlaying={isPlaying}
      onTogglePlay={handleTogglePlay}
      currentTime={currentTime}
      onSeek={handleSeek}
      onRestart={handleRestart}
    />
  );

  const stageNode = (
    <DeviceStage
      config={config}
      deviceFrame={deviceFrame}
      isPlaying={isPlaying}
      currentTime={currentTime}
      durationSec={durationSec}
      onTogglePlay={handleTogglePlay}
      onSeek={handleSeek}
      onRestart={handleRestart}
      onAudioChange={store.updateAudio}
    />
  );

  const fullscreenContent =
    fullscreenMode === 'full' ? (
      <InvitationView
        config={config}
        deviceFrame={viewportDevice}
        isPlaying={isPlaying}
        progress={progress}
        standalone
        onAudioChange={store.updateAudio}
      />
    ) : (
      <div className="studio-fullscreen-framed">
        <DeviceStage
          config={config}
          deviceFrame={fullscreenMode}
          isPlaying={isPlaying}
          currentTime={currentTime}
          durationSec={durationSec}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onRestart={handleRestart}
          onAudioChange={store.updateAudio}
        />
      </div>
    );

  return (
    <StudioShell
      deviceFrame={deviceFrame}
      onDeviceFrameChange={setDeviceFrame}
      isFullscreen={isFullscreen}
      onToggleFullscreen={handleToggleFullscreen}
      fullscreenMode={fullscreenMode}
      onFullscreenModeChange={setFullscreenMode}
      isInspectorCollapsed={isInspectorCollapsed}
      onToggleInspectorCollapse={() => setIsInspectorCollapsed((prev) => !prev)}
      mobileView={mobileView}
      onMobileViewChange={setMobileView}
      canUndo={store.canUndo}
      canRedo={store.canRedo}
      onUndo={store.undo}
      onRedo={store.redo}
      onReset={handleReset}
      onTogglePlay={handleTogglePlay}
      lastSavedAt={store.lastSavedAt}
      activePresetName={activePresetName}
      toasts={toasts}
      onDismissToast={dismissToast}
      inspector={inspectorNode}
      stage={stageNode}
      fullscreenContent={fullscreenContent}
    />
  );
}

export default App;
