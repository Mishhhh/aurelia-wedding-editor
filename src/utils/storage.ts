import { DEFAULT_CONFIG } from '../data/presets';
import type { InvitationConfig } from '../types/schema';

export const STORAGE_KEY = 'aurelia_wedding_editor_v1';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeConfig(raw: unknown): InvitationConfig {
  if (!isPlainObject(raw)) {
    return structuredClone(DEFAULT_CONFIG);
  }

  return {
    version: typeof raw.version === 'string' ? raw.version : DEFAULT_CONFIG.version,
    updatedAt:
      typeof raw.updatedAt === 'string' ? raw.updatedAt : DEFAULT_CONFIG.updatedAt,
    theme: {
      ...DEFAULT_CONFIG.theme,
      ...(isPlainObject(raw.theme) ? raw.theme : {}),
    },
    scene: {
      ...DEFAULT_CONFIG.scene,
      ...(isPlainObject(raw.scene) ? raw.scene : {}),
    },
    couple: {
      ...DEFAULT_CONFIG.couple,
      ...(isPlainObject(raw.couple) ? raw.couple : {}),
    },
    events: Array.isArray(raw.events)
      ? raw.events.map((item, idx) => {
          const fallback = DEFAULT_CONFIG.events[idx % DEFAULT_CONFIG.events.length];
          return {
            ...fallback,
            ...(isPlainObject(item) ? item : {}),
            id:
              isPlainObject(item) && typeof item.id === 'string' && item.id.trim()
                ? item.id
                : `evt-${idx + 1}`,
          };
        })
      : structuredClone(DEFAULT_CONFIG.events),
    gallery: Array.isArray(raw.gallery)
      ? raw.gallery
          .filter((item): item is Record<string, unknown> => isPlainObject(item))
          .map((item, idx) => ({
            id:
              typeof item.id === 'string' && item.id.trim()
                ? item.id
                : `gal-${idx + 1}`,
            url: typeof item.url === 'string' ? item.url : '',
            caption: typeof item.caption === 'string' ? item.caption : '',
            type: 'image' as const,
          }))
          .filter((item) => item.url.length > 0)
      : structuredClone(DEFAULT_CONFIG.gallery),
    rsvp: {
      ...DEFAULT_CONFIG.rsvp,
      ...(isPlainObject(raw.rsvp) ? raw.rsvp : {}),
    },
    audio: {
      ...DEFAULT_CONFIG.audio,
      ...(isPlainObject(raw.audio) ? raw.audio : {}),
    },
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function loadConfig(): InvitationConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    const parsed: unknown = JSON.parse(raw);
    return mergeConfig(parsed);
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export function saveConfig(cfg: InvitationConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Gracefully ignore storage quota or private-mode restrictions
  }
}

export function clearConfig(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function configToShareHash(cfg: InvitationConfig): string {
  const sanitized: InvitationConfig = {
    ...cfg,
    scene: {
      ...cfg.scene,
      // Avoid cramming massive blob/data URLs into the URL hash
      customMediaUrl:
        cfg.scene.customMediaUrl.startsWith('blob:') ||
        cfg.scene.customMediaUrl.length > 16000
          ? ''
          : cfg.scene.customMediaUrl,
    },
    audio: {
      ...cfg.audio,
      url:
        cfg.audio.url.startsWith('blob:') || cfg.audio.url.length > 16000
          ? ''
          : cfg.audio.url,
    },
    gallery: cfg.gallery.map((g) => ({
      ...g,
      url: g.url.startsWith('blob:') || g.url.length > 16000 ? '' : g.url,
    })).filter((g) => g.url.length > 0),
  };

  const json = JSON.stringify(sanitized);
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  return `#invite=${encoded}`;
}

export function loadConfigFromHash(): InvitationConfig | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.includes('invite=')) return null;
    const match = hash.match(/invite=([A-Za-z0-9_-]+)/);
    if (!match || !match[1]) return null;
    const bytes = base64UrlToBytes(match[1]);
    const decoded = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(decoded);
    if (!isPlainObject(parsed)) return null;
    return mergeConfig(parsed);
  } catch {
    return null;
  }
}
