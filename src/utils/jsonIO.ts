import { DEFAULT_CONFIG } from '../data/presets';
import type {
  AudioSettings,
  BodyFont,
  CardStyle,
  CoupleInfo,
  GalleryItem,
  HeadingFont,
  InvitationConfig,
  RsvpSettings,
  SceneSettings,
  SceneSource,
  ScriptLanguage,
  ThemeTokens,
  TransitionType,
  WeddingEvent,
} from '../types/schema';

const MAX_IMPORT_BYTES = 25 * 1024 * 1024;

const CARD_STYLES: readonly CardStyle[] = ['frosted', 'dark-gradient', 'minimal', 'solid'];
const SCENE_SOURCES: readonly SceneSource[] = [
  'generated',
  'video',
  'custom-image',
  'custom-video',
  'fallback-svg',
];
const TRANSITION_TYPES: readonly TransitionType[] = ['fade', 'zoom-through', 'slide'];
const SCRIPT_LANGUAGES: readonly ScriptLanguage[] = [
  'English',
  'Hindi',
  'Gujarati',
  'Sanskrit',
  'Marathi',
  'Punjabi',
  'Tamil',
  'Bengali',
  'Urdu',
];
const HEADING_FONTS: readonly HeadingFont[] = [
  'Cormorant Garamond',
  'Great Vibes',
  'Playfair Display',
  'Cinzel',
  'Noto Serif Devanagari',
  'Noto Serif Gujarati',
];
const BODY_FONTS: readonly BodyFont[] = [
  'Plus Jakarta Sans',
  'Inter',
  'DM Sans',
  'Lora',
  'Noto Serif Devanagari',
  'Noto Serif Gujarati',
];

const RECOGNIZED_TOP_KEYS = [
  'version',
  'updatedAt',
  'theme',
  'scene',
  'couple',
  'events',
  'gallery',
  'rsvp',
  'audio',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function asNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asClampedNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function asEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function slugifyFilenamePart(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function buildDefaultFilename(config: InvitationConfig, extension: string): string {
  const groom = slugifyFilenamePart(config.couple.groomName || '');
  const bride = slugifyFilenamePart(config.couple.brideName || '');
  const base =
    groom && bride && !(groom === 'groom-name' && bride === 'bride-name')
      ? `${groom}-${bride}-invitation`
      : 'aurelia-wedding-invitation';
  const ext = extension.startsWith('.') ? extension.slice(1) : extension;
  return `${base}.${ext}`;
}

export function downloadJsonConfig(config: InvitationConfig, filename?: string): void {
  const payload: InvitationConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename || buildDefaultFilename(payload, 'json');
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalizeTheme(raw: unknown): ThemeTokens {
  const d = DEFAULT_CONFIG.theme;
  if (!isRecord(raw)) return { ...d };
  return {
    presetId: asNonEmptyString(raw.presetId, d.presetId),
    primaryAccent: asNonEmptyString(raw.primaryAccent, d.primaryAccent),
    secondaryAccent: asNonEmptyString(raw.secondaryAccent, d.secondaryAccent),
    bgTop: asNonEmptyString(raw.bgTop, d.bgTop),
    bgBottom: asNonEmptyString(raw.bgBottom, d.bgBottom),
    skyTint: asNonEmptyString(raw.skyTint, d.skyTint),
    cardSurface: asNonEmptyString(raw.cardSurface, d.cardSurface),
    cardBorder: asNonEmptyString(raw.cardBorder, d.cardBorder),
    textPrimary: asNonEmptyString(raw.textPrimary, d.textPrimary),
    textMuted: asNonEmptyString(raw.textMuted, d.textMuted),
    headingFont: asEnum(raw.headingFont, HEADING_FONTS, d.headingFont),
    bodyFont: asEnum(raw.bodyFont, BODY_FONTS, d.bodyFont),
    fontScale: asClampedNumber(raw.fontScale, d.fontScale, 0.75, 1.5),
    cardStyle: asEnum(raw.cardStyle, CARD_STYLES, d.cardStyle),
    brightness: asClampedNumber(raw.brightness, d.brightness, 30, 180),
    contrast: asClampedNumber(raw.contrast, d.contrast, 50, 180),
    saturation: asClampedNumber(raw.saturation, d.saturation, 0, 220),
    vignetteOpacity: asClampedNumber(raw.vignetteOpacity, d.vignetteOpacity, 0, 100),
    scrollBlur: asClampedNumber(raw.scrollBlur, d.scrollBlur, 0, 24),
  };
}

function normalizeScene(raw: unknown): SceneSettings {
  const d = DEFAULT_CONFIG.scene;
  if (!isRecord(raw)) return { ...d };
  return {
    source: asEnum(raw.source, SCENE_SOURCES, d.source),
    videoUrl: asString(raw.videoUrl, d.videoUrl),
    customMediaUrl: asString(raw.customMediaUrl, d.customMediaUrl),
    customMediaName: asString(raw.customMediaName, d.customMediaName),
    focalX: asClampedNumber(raw.focalX, d.focalX, 0, 100),
    focalY: asClampedNumber(raw.focalY, d.focalY, 0, 100),
    mobileFocalX: asClampedNumber(raw.mobileFocalX, d.mobileFocalX, 0, 100),
    mobileFocalY: asClampedNumber(raw.mobileFocalY, d.mobileFocalY, 0, 100),
    showButterflies: asBoolean(raw.showButterflies, d.showButterflies),
    butterflyCount: Math.round(asClampedNumber(raw.butterflyCount, d.butterflyCount, 0, 30)),
    butterflySpeed: asClampedNumber(raw.butterflySpeed, d.butterflySpeed, 0.2, 3),
    butterflyGlow: asClampedNumber(raw.butterflyGlow, d.butterflyGlow, 0, 100),
    showPetals: asBoolean(raw.showPetals, d.showPetals),
    showSparkles: asBoolean(raw.showSparkles, d.showSparkles),
    ambientGlow: asClampedNumber(raw.ambientGlow, d.ambientGlow, 0, 100),
    durationSec: asClampedNumber(raw.durationSec, d.durationSec, 4, 120),
    transition: asEnum(raw.transition, TRANSITION_TYPES, d.transition),
    autoLoop: asBoolean(raw.autoLoop, d.autoLoop),
  };
}

function normalizeCouple(raw: unknown): CoupleInfo {
  const d = DEFAULT_CONFIG.couple;
  if (!isRecord(raw)) return { ...d };
  return {
    blessingsLine: asString(raw.blessingsLine, d.blessingsLine),
    hostLine: asString(raw.hostLine, d.hostLine),
    groomName: asString(raw.groomName, d.groomName),
    brideName: asString(raw.brideName, d.brideName),
    monogram: asString(raw.monogram, d.monogram),
    weddingDateLabel: asString(raw.weddingDateLabel, d.weddingDateLabel),
    weddingLocationLabel: asString(raw.weddingLocationLabel, d.weddingLocationLabel),
    language: asEnum(raw.language, SCRIPT_LANGUAGES, d.language),
    greetingBadge: asString(raw.greetingBadge, d.greetingBadge),
    coupleStory: asString(raw.coupleStory, d.coupleStory),
    showStory: asBoolean(raw.showStory, d.showStory),
    countdownEnabled: asBoolean(raw.countdownEnabled, d.countdownEnabled),
    countdownTargetIso: asString(raw.countdownTargetIso, d.countdownTargetIso),
  };
}

function normalizeEvent(raw: unknown, index: number): WeddingEvent | null {
  if (!isRecord(raw)) return null;
  const fallback = DEFAULT_CONFIG.events[index % DEFAULT_CONFIG.events.length];
  return {
    id: asNonEmptyString(raw.id, `evt-imported-${index + 1}`),
    name: asNonEmptyString(raw.name, fallback?.name ?? `Event ${index + 1}`),
    dateDay: asString(raw.dateDay, fallback?.dateDay ?? 'Event Date & Time'),
    startTime: asString(raw.startTime, ''),
    endTime: asString(raw.endTime, ''),
    venueName: asString(raw.venueName, ''),
    venueAddress: asString(raw.venueAddress, ''),
    mapsUrl: asString(raw.mapsUrl, ''),
    dressCode: asString(raw.dressCode, ''),
    badgeColor: asNonEmptyString(raw.badgeColor, fallback?.badgeColor ?? '#e6c27a'),
    description: asString(raw.description, ''),
  };
}

function normalizeGalleryItem(raw: unknown, index: number): GalleryItem | null {
  if (!isRecord(raw)) return null;
  const url = asString(raw.url, '').trim();
  if (!url) return null;
  return {
    id: asNonEmptyString(raw.id, `gal-imported-${index + 1}`),
    url,
    caption: asString(raw.caption, ''),
    type: 'image',
  };
}

function normalizeRsvp(raw: unknown): RsvpSettings {
  const d = DEFAULT_CONFIG.rsvp;
  if (!isRecord(raw)) return { ...d };
  return {
    enabled: asBoolean(raw.enabled, d.enabled),
    deadline: asString(raw.deadline, d.deadline),
    phone: asString(raw.phone, d.phone),
    whatsapp: asString(raw.whatsapp, d.whatsapp),
    email: asString(raw.email, d.email),
    note: asString(raw.note, d.note),
  };
}

function normalizeAudio(raw: unknown): AudioSettings {
  const d = DEFAULT_CONFIG.audio;
  if (!isRecord(raw)) return { ...d };
  return {
    url: asString(raw.url, d.url),
    trackName: asString(raw.trackName, d.trackName),
    enabled: asBoolean(raw.enabled, d.enabled),
    volume: asClampedNumber(raw.volume, d.volume, 0, 100),
    muted: asBoolean(raw.muted, d.muted),
  };
}

export function validateAndNormalizeConfig(
  raw: unknown
): { ok: true; config: InvitationConfig } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return {
      ok: false,
      error: 'Invalid invitation file: expected a JSON object at the top level.',
    };
  }

  const hasRecognizedSection = RECOGNIZED_TOP_KEYS.some((key) => key in raw);
  if (!hasRecognizedSection) {
    return {
      ok: false,
      error:
        'This JSON file does not look like an Aurelia wedding invitation configuration (missing theme, scene, couple, or events sections).',
    };
  }

  const sectionObjectKeys = ['theme', 'scene', 'couple', 'rsvp', 'audio'] as const;
  for (const key of sectionObjectKeys) {
    if (key in raw && raw[key] !== undefined && raw[key] !== null && !isRecord(raw[key])) {
      return {
        ok: false,
        error: `Invalid "${key}" section: expected an object.`,
      };
    }
  }

  if ('events' in raw && raw.events !== undefined && !Array.isArray(raw.events)) {
    return {
      ok: false,
      error: 'Invalid "events" field: expected an array of event objects.',
    };
  }

  if ('gallery' in raw && raw.gallery !== undefined && !Array.isArray(raw.gallery)) {
    return {
      ok: false,
      error: 'Invalid "gallery" field: expected an array of gallery image objects.',
    };
  }

  const events = Array.isArray(raw.events)
    ? raw.events
        .map((item, idx) => normalizeEvent(item, idx))
        .filter((item): item is WeddingEvent => item !== null)
    : DEFAULT_CONFIG.events.map((evt) => ({ ...evt }));

  const gallery = Array.isArray(raw.gallery)
    ? raw.gallery
        .map((item, idx) => normalizeGalleryItem(item, idx))
        .filter((item): item is GalleryItem => item !== null)
    : DEFAULT_CONFIG.gallery.map((item) => ({ ...item }));

  const config: InvitationConfig = {
    version: asNonEmptyString(raw.version, DEFAULT_CONFIG.version),
    updatedAt: asNonEmptyString(raw.updatedAt, new Date().toISOString()),
    theme: normalizeTheme(raw.theme),
    scene: normalizeScene(raw.scene),
    couple: normalizeCouple(raw.couple),
    events,
    gallery,
    rsvp: normalizeRsvp(raw.rsvp),
    audio: normalizeAudio(raw.audio),
  };

  return { ok: true, config };
}

export async function readJsonConfigFile(
  file: File
): Promise<{ ok: true; config: InvitationConfig } | { ok: false; error: string }> {
  if (!file) {
    return { ok: false, error: 'No file was selected.' };
  }

  if (file.size > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      error: 'File is too large to import (maximum allowed size is 25 MB).',
    };
  }

  let text: string;
  try {
    text = await file.text();
  } catch {
    return {
      ok: false,
      error: 'Unable to read the selected file. Please try again.',
    };
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'The selected JSON file is empty.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      error: `Malformed JSON file: ${detail}.`,
    };
  }

  return validateAndNormalizeConfig(parsed);
}
