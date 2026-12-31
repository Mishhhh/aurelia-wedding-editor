import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_CONFIG, THEME_PRESETS } from '../data/presets';
import type {
  AudioSettings,
  CoupleInfo,
  GalleryItem,
  InvitationConfig,
  RsvpSettings,
  SceneSettings,
  ThemeTokens,
  WeddingEvent,
} from '../types/schema';
import { loadConfig, loadConfigFromHash, saveConfig } from '../utils/storage';

const MAX_HISTORY = 50;
const SAVE_DEBOUNCE_MS = 350;
const COALESCE_WINDOW_MS = 450;

export interface InvitationStore {
  config: InvitationConfig;
  updateConfig: (updater: (prev: InvitationConfig) => InvitationConfig) => void;
  updateTheme: (patch: Partial<ThemeTokens>) => void;
  updateScene: (patch: Partial<SceneSettings>) => void;
  updateCouple: (patch: Partial<CoupleInfo>) => void;
  updateRsvp: (patch: Partial<RsvpSettings>) => void;
  updateAudio: (patch: Partial<AudioSettings>) => void;
  setEvents: (events: WeddingEvent[]) => void;
  setGallery: (gallery: GalleryItem[]) => void;
  applyPreset: (presetId: string) => void;
  resetToPreset: (presetId?: string) => void;
  importConfig: (next: InvitationConfig) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  lastSavedAt: string | null;
}

function getInitialConfig(): InvitationConfig {
  if (typeof window === 'undefined') {
    return structuredClone(DEFAULT_CONFIG);
  }
  return loadConfigFromHash() ?? loadConfig();
}

export function useInvitationStore(): InvitationStore {
  const [config, setConfig] = useState<InvitationConfig>(getInitialConfig);
  const [past, setPast] = useState<InvitationConfig[]>([]);
  const [future, setFuture] = useState<InvitationConfig[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const lastPushTimeRef = useRef<number>(0);
  const saveTimerRef = useRef<number | null>(null);
  const isFirstRenderRef = useRef<boolean>(true);
  const configRef = useRef<InvitationConfig>(config);
  configRef.current = config;

  // Debounced localStorage persistence
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveConfig(config);
      setLastSavedAt(new Date().toISOString());
      saveTimerRef.current = null;
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [config]);

  const commitChange = useCallback(
    (
      updater: (prev: InvitationConfig) => InvitationConfig,
      options?: { coalesce?: boolean }
    ) => {
      const now = Date.now();
      const shouldCoalesce =
        Boolean(options?.coalesce) &&
        now - lastPushTimeRef.current < COALESCE_WINDOW_MS;

      setConfig((prev) => {
        const nextRaw = updater(prev);
        const next: InvitationConfig = {
          ...nextRaw,
          updatedAt: new Date(now).toISOString(),
        };

        if (!shouldCoalesce) {
          setPast((p) => {
            const nextPast = [...p, prev];
            return nextPast.length > MAX_HISTORY
              ? nextPast.slice(nextPast.length - MAX_HISTORY)
              : nextPast;
          });
        }
        setFuture([]);
        lastPushTimeRef.current = now;
        return next;
      });
    },
    []
  );

  const updateConfig = useCallback(
    (updater: (prev: InvitationConfig) => InvitationConfig) => {
      commitChange(updater, { coalesce: false });
    },
    [commitChange]
  );

  const updateTheme = useCallback(
    (patch: Partial<ThemeTokens>) => {
      commitChange(
        (prev) => ({
          ...prev,
          theme: { ...prev.theme, ...patch },
        }),
        { coalesce: true }
      );
    },
    [commitChange]
  );

  const updateScene = useCallback(
    (patch: Partial<SceneSettings>) => {
      commitChange(
        (prev) => ({
          ...prev,
          scene: { ...prev.scene, ...patch },
        }),
        { coalesce: true }
      );
    },
    [commitChange]
  );

  const updateCouple = useCallback(
    (patch: Partial<CoupleInfo>) => {
      commitChange(
        (prev) => ({
          ...prev,
          couple: { ...prev.couple, ...patch },
        }),
        { coalesce: true }
      );
    },
    [commitChange]
  );

  const updateRsvp = useCallback(
    (patch: Partial<RsvpSettings>) => {
      commitChange(
        (prev) => ({
          ...prev,
          rsvp: { ...prev.rsvp, ...patch },
        }),
        { coalesce: true }
      );
    },
    [commitChange]
  );

  const updateAudio = useCallback(
    (patch: Partial<AudioSettings>) => {
      commitChange(
        (prev) => ({
          ...prev,
          audio: { ...prev.audio, ...patch },
        }),
        { coalesce: true }
      );
    },
    [commitChange]
  );

  const setEvents = useCallback(
    (events: WeddingEvent[]) => {
      commitChange((prev) => ({ ...prev, events }), { coalesce: false });
    },
    [commitChange]
  );

  const setGallery = useCallback(
    (gallery: GalleryItem[]) => {
      commitChange((prev) => ({ ...prev, gallery }), { coalesce: false });
    },
    [commitChange]
  );

  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = THEME_PRESETS.find((item) => item.id === presetId);
      if (!preset) return;
      commitChange(
        (prev) => ({
          ...prev,
          theme: { ...preset.theme },
        }),
        { coalesce: false }
      );
    },
    [commitChange]
  );

  const resetToPreset = useCallback(
    (presetId?: string) => {
      const targetId = presetId ?? configRef.current.theme.presetId;
      const preset =
        THEME_PRESETS.find((item) => item.id === targetId) ?? THEME_PRESETS[0];
      commitChange(
        (prev) => ({
          ...prev,
          theme: { ...preset.theme },
          scene: {
            ...DEFAULT_CONFIG.scene,
            customMediaUrl: prev.scene.customMediaUrl,
            customMediaName: prev.scene.customMediaName,
          },
        }),
        { coalesce: false }
      );
    },
    [commitChange]
  );

  const importConfig = useCallback(
    (next: InvitationConfig) => {
      commitChange(() => structuredClone(next), { coalesce: false });
    },
    [commitChange]
  );

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      const remaining = prevPast.slice(0, -1);
      setFuture((prevFuture) => [configRef.current, ...prevFuture].slice(0, MAX_HISTORY));
      setConfig(previous);
      lastPushTimeRef.current = 0;
      return remaining;
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      const remaining = prevFuture.slice(1);
      setPast((prevPast) => [...prevPast, configRef.current].slice(-MAX_HISTORY));
      setConfig(next);
      lastPushTimeRef.current = 0;
      return remaining;
    });
  }, []);

  return {
    config,
    updateConfig,
    updateTheme,
    updateScene,
    updateCouple,
    updateRsvp,
    updateAudio,
    setEvents,
    setGallery,
    applyPreset,
    resetToPreset,
    importConfig,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    lastSavedAt,
  };
}
