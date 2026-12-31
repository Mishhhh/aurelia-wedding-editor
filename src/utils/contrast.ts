import type { ThemeTokens } from '../types/schema';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface WcagRating {
  level: 'AAA' | 'AA' | 'AA Large' | 'Low';
  ok: boolean;
  label: string;
}

export function hexToRgb(hex: string): RgbColor | null {
  if (!hex || typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');

  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return { r, g, b };
  }

  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return { r, g, b };
  }

  const rgbMatch = cleaned.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i
  );
  if (rgbMatch) {
    return {
      r: Math.min(255, Math.max(0, Number(rgbMatch[1]))),
      g: Math.min(255, Math.max(0, Number(rgbMatch[2]))),
      b: Math.min(255, Math.max(0, Number(rgbMatch[3]))),
    };
  }

  return null;
}

export function getRelativeLuminance(color: RgbColor): number {
  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return 1;
  const lum1 = getRelativeLuminance(fg);
  const lum2 = getRelativeLuminance(bg);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

export function getWcagRating(ratio: number): WcagRating {
  if (ratio >= 7) {
    return { level: 'AAA', ok: true, label: 'AAA · Excellent' };
  }
  if (ratio >= 4.5) {
    return { level: 'AA', ok: true, label: 'AA · Readable' };
  }
  if (ratio >= 3) {
    return { level: 'AA Large', ok: true, label: 'AA Large · Headlines only' };
  }
  return { level: 'Low', ok: false, label: 'Low Contrast · Hard to read' };
}

function toRgba(hex: string, alpha: number, fallback: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return fallback;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function applyThemeCssVars(
  el: HTMLElement | null,
  theme: ThemeTokens
): void {
  if (!el) return;
  const s = el.style;
  s.setProperty('--inv-primary-accent', theme.primaryAccent);
  s.setProperty('--inv-secondary-accent', theme.secondaryAccent);
  s.setProperty('--inv-bg-top', theme.bgTop);
  s.setProperty('--inv-bg-bottom', theme.bgBottom);
  s.setProperty('--inv-sky-tint', theme.skyTint);
  s.setProperty('--inv-card-surface', theme.cardSurface);
  s.setProperty('--inv-card-surface-rgb', (() => {
    const rgb = hexToRgb(theme.cardSurface);
    return rgb ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : '18, 28, 66';
  })());
  s.setProperty(
    '--inv-card-surface-frosted',
    toRgba(theme.cardSurface, 0.56, 'rgba(18, 28, 66, 0.56)')
  );
  s.setProperty(
    '--inv-card-surface-solid',
    toRgba(theme.cardSurface, 0.94, 'rgba(18, 28, 66, 0.94)')
  );
  s.setProperty('--inv-card-border', theme.cardBorder);
  s.setProperty(
    '--inv-card-border-soft',
    toRgba(theme.cardBorder, 0.34, 'rgba(230, 194, 122, 0.34)')
  );
  s.setProperty(
    '--inv-accent-glow',
    toRgba(theme.primaryAccent, 0.28, 'rgba(230, 194, 122, 0.28)')
  );
  s.setProperty(
    '--inv-secondary-glow',
    toRgba(theme.secondaryAccent, 0.32, 'rgba(89, 195, 255, 0.32)')
  );
  s.setProperty('--inv-text-primary', theme.textPrimary);
  s.setProperty('--inv-text-muted', theme.textMuted);
  s.setProperty(
    '--inv-heading-font',
    `'${theme.headingFont}', 'Cormorant Garamond', Georgia, serif`
  );
  s.setProperty(
    '--inv-body-font',
    `'${theme.bodyFont}', 'Plus Jakarta Sans', system-ui, sans-serif`
  );
  s.setProperty('--inv-font-scale', String(theme.fontScale));
  s.setProperty('--inv-brightness', `${theme.brightness}%`);
  s.setProperty('--inv-contrast', `${theme.contrast}%`);
  s.setProperty('--inv-saturation', `${theme.saturation}%`);
  s.setProperty('--inv-vignette', String(theme.vignetteOpacity / 100));
  s.setProperty('--inv-scroll-blur', `${theme.scrollBlur}px`);
  el.dataset.cardStyle = theme.cardStyle;
  el.dataset.presetId = theme.presetId;
}
