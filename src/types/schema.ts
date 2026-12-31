export type DeviceFrame = 'desktop' | 'tablet' | 'mobile';

export type CardStyle = 'frosted' | 'dark-gradient' | 'minimal' | 'solid';

export type SceneSource =
  | 'generated'
  | 'video'
  | 'custom-image'
  | 'custom-video'
  | 'fallback-svg';

export type TransitionType = 'fade' | 'zoom-through' | 'slide';

export type InspectorTab =
  | 'theme'
  | 'background'
  | 'couple'
  | 'events'
  | 'media'
  | 'export';

export type ScriptLanguage =
  | 'English'
  | 'Hindi'
  | 'Gujarati'
  | 'Sanskrit'
  | 'Marathi'
  | 'Punjabi'
  | 'Tamil'
  | 'Bengali'
  | 'Urdu';

export type HeadingFont =
  | 'Cormorant Garamond'
  | 'Great Vibes'
  | 'Playfair Display'
  | 'Cinzel'
  | 'Noto Serif Devanagari'
  | 'Noto Serif Gujarati';

export type BodyFont =
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'DM Sans'
  | 'Lora'
  | 'Noto Serif Devanagari'
  | 'Noto Serif Gujarati';

export interface ThemeTokens {
  presetId: string;
  primaryAccent: string;
  secondaryAccent: string;
  bgTop: string;
  bgBottom: string;
  skyTint: string;
  cardSurface: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  headingFont: HeadingFont;
  bodyFont: BodyFont;
  fontScale: number;
  cardStyle: CardStyle;
  brightness: number;
  contrast: number;
  saturation: number;
  vignetteOpacity: number;
  scrollBlur: number;
}

export interface SceneSettings {
  source: SceneSource;
  videoUrl: string;
  customMediaUrl: string;
  customMediaName: string;
  focalX: number;
  focalY: number;
  mobileFocalX: number;
  mobileFocalY: number;
  showButterflies: boolean;
  butterflyCount: number;
  butterflySpeed: number;
  butterflyGlow: number;
  showPetals: boolean;
  showSparkles: boolean;
  ambientGlow: number;
  durationSec: number;
  transition: TransitionType;
  autoLoop: boolean;
}

export interface CoupleInfo {
  blessingsLine: string;
  hostLine: string;
  groomName: string;
  brideName: string;
  monogram: string;
  weddingDateLabel: string;
  weddingLocationLabel: string;
  language: ScriptLanguage;
  greetingBadge: string;
  coupleStory: string;
  showStory: boolean;
  countdownEnabled: boolean;
  countdownTargetIso: string;
}

export interface WeddingEvent {
  id: string;
  name: string;
  dateDay: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  dressCode: string;
  badgeColor: string;
  description: string;
}

export interface GalleryItem {
  id: string;
  url: string;
  caption: string;
  type: 'image';
}

export interface RsvpSettings {
  enabled: boolean;
  deadline: string;
  phone: string;
  whatsapp: string;
  email: string;
  note: string;
}

export interface AudioSettings {
  url: string;
  trackName: string;
  enabled: boolean;
  volume: number;
  muted: boolean;
}

export interface InvitationConfig {
  version: string;
  updatedAt: string;
  theme: ThemeTokens;
  scene: SceneSettings;
  couple: CoupleInfo;
  events: WeddingEvent[];
  gallery: GalleryItem[];
  rsvp: RsvpSettings;
  audio: AudioSettings;
}

export interface ThemePreset {
  id: string;
  name: string;
  subtitle: string;
  swatch: [string, string, string];
  theme: ThemeTokens;
}
