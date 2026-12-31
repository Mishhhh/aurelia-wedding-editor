import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Type,
  Layers,
} from 'lucide-react';
import type {
  BodyFont,
  CardStyle,
  HeadingFont,
  ThemeTokens,
} from '../../types/schema';
import { FONT_OPTIONS, THEME_PRESETS } from '../../data/presets';
import {
  getContrastRatio,
  getRelativeLuminance,
  getWcagRating,
  hexToRgb,
} from '../../utils/contrast';

export interface ThemeColorsTabProps {
  theme: ThemeTokens;
  onUpdateTheme: (partial: Partial<ThemeTokens>) => void;
  onApplyPreset: (presetId: string) => void;
}

const CARD_STYLE_OPTIONS: { value: CardStyle; label: string }[] = [
  { value: 'frosted', label: 'Frosted Glass' },
  { value: 'dark-gradient', label: 'Soft Dark Gradient' },
  { value: 'minimal', label: 'Minimal Bordered' },
  { value: 'solid', label: 'Solid Elevated' },
];

const COLOR_FIELDS: { key: keyof ThemeTokens; label: string }[] = [
  { key: 'primaryAccent', label: 'Primary Accent' },
  { key: 'secondaryAccent', label: 'Secondary Accent' },
  { key: 'bgTop', label: 'Background Top' },
  { key: 'bgBottom', label: 'Background Bottom' },
  { key: 'skyTint', label: 'Sky Tint' },
  { key: 'cardSurface', label: 'Card Surface' },
  { key: 'cardBorder', label: 'Card Border' },
  { key: 'textPrimary', label: 'Text Primary' },
  { key: 'textMuted', label: 'Text Muted' },
];

function normalizeHexInput(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const safeNativeHex = normalizeHexInput(value) ?? '#121c42';

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft(next);
    const parsed = normalizeHexInput(next);
    if (parsed) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    const parsed = normalizeHexInput(draft);
    if (parsed) {
      setDraft(parsed);
      onChange(parsed);
    } else {
      setDraft(value);
    }
  };

  return (
    <div className="ins-color-item">
      <label className="ins-label" htmlFor={`${id}-hex`}>
        <span>{label}</span>
      </label>
      <div className="ins-color-control">
        <input
          id={id}
          type="color"
          className="ins-color-native"
          value={safeNativeHex}
          aria-label={`${label} color picker`}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(e.target.value);
          }}
        />
        <input
          id={`${id}-hex`}
          type="text"
          className="ins-color-hex"
          value={draft}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} hex value`}
          onChange={handleHexChange}
          onBlur={handleBlur}
        />
      </div>
    </div>
  );
}

function rangeBg(value: number, min: number, max: number): React.CSSProperties {
  const pct = ((value - min) / (max - min)) * 100;
  return { '--range-pct': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties;
}

function pillClass(ratio: number): string {
  if (ratio >= 4.5) return 'ins-pill ins-pill--ok';
  if (ratio >= 3) return 'ins-pill ins-pill--warn';
  return 'ins-pill ins-pill--low';
}

export const ThemeColorsTab: React.FC<ThemeColorsTabProps> = ({
  theme,
  onUpdateTheme,
  onApplyPreset,
}) => {
  const textRatio = getContrastRatio(theme.textPrimary, theme.cardSurface);
  const textRating = getWcagRating(textRatio);
  const accentRatio = getContrastRatio(theme.primaryAccent, theme.cardSurface);
  const accentRating = getWcagRating(accentRatio);
  const hasContrastWarning = textRatio < 4.5 || accentRatio < 4.5;

  const handleAutoFixReadability = () => {
    const surfaceRgb = hexToRgb(theme.cardSurface);
    const isLightSurface = surfaceRgb
      ? getRelativeLuminance(surfaceRgb) > 0.35
      : false;

    const patch: Partial<ThemeTokens> = {};
    if (textRatio < 4.5) {
      patch.textPrimary = isLightSurface ? '#141926' : '#f8f4ea';
      patch.textMuted = isLightSurface ? '#3b445c' : '#cbd3e8';
    }
    if (accentRatio < 4.5) {
      patch.primaryAccent = isLightSurface ? '#7a5414' : '#f2cf84';
    }
    onUpdateTheme(patch);
  };

  const handleResetOverlays = () => {
    onUpdateTheme({
      brightness: 100,
      contrast: 104,
      saturation: 112,
      vignetteOpacity: 44,
      scrollBlur: 6,
    });
  };

  return (
    <div className="ins-pane">
      {/* Preset Themes */}
      <section className="ins-section" aria-labelledby="ins-presets-heading">
        <div className="ins-section-head">
          <h3 id="ins-presets-heading" className="ins-section-title">
            <Sparkles size={14} aria-hidden="true" />
            Preset Themes
          </h3>
          <span className="ins-value-badge">5 curated</span>
        </div>
        <div className="ins-preset-grid">
          {THEME_PRESETS.map((preset) => {
            const active = theme.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className="ins-preset-card"
                aria-pressed={active}
                onClick={() => onApplyPreset(preset.id)}
              >
                <span className="ins-swatch-stack" aria-hidden="true">
                  {preset.swatch.map((color, idx) => (
                    <span
                      key={idx}
                      className="ins-swatch-dot"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </span>
                <span className="ins-preset-meta">
                  <span className="ins-preset-name">{preset.name}</span>
                  <span className="ins-preset-sub">{preset.subtitle}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Contrast Health Check */}
      <section className="ins-section" aria-labelledby="ins-contrast-heading">
        <div className="ins-section-head">
          <h3 id="ins-contrast-heading" className="ins-section-title">
            {hasContrastWarning ? (
              <AlertTriangle size={14} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={14} aria-hidden="true" />
            )}
            Readability &amp; Contrast
          </h3>
        </div>
        <div className="ins-contrast-list">
          <div className="ins-contrast-row">
            <span className="ins-contrast-pair">
              <span
                className="ins-contrast-chip"
                style={{
                  color: theme.textPrimary,
                  backgroundColor: theme.cardSurface,
                }}
                aria-hidden="true"
              >
                Aa
              </span>
              <span>Text vs Card Surface</span>
            </span>
            <span className={pillClass(textRatio)} title={textRating.label}>
              {textRatio.toFixed(2)}:1 · {textRating.level}
            </span>
          </div>
          <div className="ins-contrast-row">
            <span className="ins-contrast-pair">
              <span
                className="ins-contrast-chip"
                style={{
                  color: theme.primaryAccent,
                  backgroundColor: theme.cardSurface,
                }}
                aria-hidden="true"
              >
                Aa
              </span>
              <span>Accent vs Card Surface</span>
            </span>
            <span className={pillClass(accentRatio)} title={accentRating.label}>
              {accentRatio.toFixed(2)}:1 · {accentRating.level}
            </span>
          </div>
        </div>

        {hasContrastWarning ? (
          <div
            className={`ins-alert ${
              textRatio < 3 || accentRatio < 3
                ? 'ins-alert--error'
                : 'ins-alert--warn'
            }`}
            role="status"
          >
            <AlertTriangle size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            <div className="ins-alert-content">
              <span>
                Contrast below 4.5:1 may reduce legibility for guests on mobile screens.
              </span>
              <button
                type="button"
                className="ins-btn ins-btn--sm"
                onClick={handleAutoFixReadability}
              >
                <Sparkles size={13} aria-hidden="true" />
                Auto-fix readability
              </button>
            </div>
          </div>
        ) : (
          <p className="ins-hint">
            All primary pairs meet WCAG AA (4.5:1+) for crisp legibility across devices.
          </p>
        )}
      </section>

      {/* Color Tokens */}
      <section className="ins-section" aria-labelledby="ins-colors-heading">
        <div className="ins-section-head">
          <h3 id="ins-colors-heading" className="ins-section-title">
            <Palette size={14} aria-hidden="true" />
            Color Palette
          </h3>
        </div>
        <div className="ins-color-grid">
          {COLOR_FIELDS.map(({ key, label }) => (
            <ColorField
              key={key}
              id={`ins-color-${key}`}
              label={label}
              value={String(theme[key])}
              onChange={(hex) => onUpdateTheme({ [key]: hex } as Partial<ThemeTokens>)}
            />
          ))}
        </div>
      </section>

      {/* Typography */}
      <section className="ins-section" aria-labelledby="ins-type-heading">
        <div className="ins-section-head">
          <h3 id="ins-type-heading" className="ins-section-title">
            <Type size={14} aria-hidden="true" />
            Typography
          </h3>
        </div>
        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-heading-font">
            <span>Heading Font</span>
          </label>
          <select
            id="ins-heading-font"
            className="ins-select"
            value={theme.headingFont}
            onChange={(e) =>
              onUpdateTheme({ headingFont: e.target.value as HeadingFont })
            }
          >
            {FONT_OPTIONS.heading.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} — {opt.sample}
              </option>
            ))}
          </select>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-body-font">
            <span>Body Font</span>
          </label>
          <select
            id="ins-body-font"
            className="ins-select"
            value={theme.bodyFont}
            onChange={(e) =>
              onUpdateTheme({ bodyFont: e.target.value as BodyFont })
            }
          >
            {FONT_OPTIONS.body.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} — {opt.sample}
              </option>
            ))}
          </select>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-font-scale">
            <span>Font Scale</span>
            <span className="ins-value-badge">
              {Math.round(theme.fontScale * 100)}%
            </span>
          </label>
          <input
            id="ins-font-scale"
            type="range"
            className="ins-range"
            min={0.8}
            max={1.25}
            step={0.01}
            value={theme.fontScale}
            style={rangeBg(theme.fontScale, 0.8, 1.25)}
            onChange={(e) =>
              onUpdateTheme({ fontScale: Number(e.target.value) })
            }
          />
        </div>
      </section>

      {/* Card Style */}
      <section className="ins-section" aria-labelledby="ins-card-style-heading">
        <div className="ins-section-head">
          <h3 id="ins-card-style-heading" className="ins-section-title">
            <Layers size={14} aria-hidden="true" />
            Card Style
          </h3>
        </div>
        <div className="ins-segmented" role="group" aria-label="Card Style">
          {CARD_STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="ins-seg-btn"
              aria-pressed={theme.cardStyle === opt.value}
              onClick={() => onUpdateTheme({ cardStyle: opt.value })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Backdrop Overlays & Color Grading */}
      <section className="ins-section" aria-labelledby="ins-overlays-heading">
        <div className="ins-section-head">
          <h3 id="ins-overlays-heading" className="ins-section-title">
            <Sliders size={14} aria-hidden="true" />
            Backdrop Grading &amp; Scrim
          </h3>
          <button
            type="button"
            className="ins-btn ins-btn--ghost"
            onClick={handleResetOverlays}
          >
            <RotateCcw size={12} aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-brightness">
            <span>Brightness</span>
            <span className="ins-value-badge">{theme.brightness}%</span>
          </label>
          <input
            id="ins-brightness"
            type="range"
            className="ins-range"
            min={50}
            max={150}
            step={1}
            value={theme.brightness}
            style={rangeBg(theme.brightness, 50, 150)}
            onChange={(e) =>
              onUpdateTheme({ brightness: Number(e.target.value) })
            }
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-contrast">
            <span>Contrast</span>
            <span className="ins-value-badge">{theme.contrast}%</span>
          </label>
          <input
            id="ins-contrast"
            type="range"
            className="ins-range"
            min={60}
            max={150}
            step={1}
            value={theme.contrast}
            style={rangeBg(theme.contrast, 60, 150)}
            onChange={(e) =>
              onUpdateTheme({ contrast: Number(e.target.value) })
            }
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-saturation">
            <span>Saturation</span>
            <span className="ins-value-badge">{theme.saturation}%</span>
          </label>
          <input
            id="ins-saturation"
            type="range"
            className="ins-range"
            min={40}
            max={180}
            step={1}
            value={theme.saturation}
            style={rangeBg(theme.saturation, 40, 180)}
            onChange={(e) =>
              onUpdateTheme({ saturation: Number(e.target.value) })
            }
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-vignette">
            <span>Vignette / Scrim Opacity</span>
            <span className="ins-value-badge">{theme.vignetteOpacity}%</span>
          </label>
          <input
            id="ins-vignette"
            type="range"
            className="ins-range"
            min={0}
            max={90}
            step={1}
            value={theme.vignetteOpacity}
            style={rangeBg(theme.vignetteOpacity, 0, 90)}
            onChange={(e) =>
              onUpdateTheme({ vignetteOpacity: Number(e.target.value) })
            }
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-scroll-blur">
            <span>Scroll-Linked Depth Blur</span>
            <span className="ins-value-badge">{theme.scrollBlur}px</span>
          </label>
          <input
            id="ins-scroll-blur"
            type="range"
            className="ins-range"
            min={0}
            max={20}
            step={1}
            value={theme.scrollBlur}
            style={rangeBg(theme.scrollBlur, 0, 20)}
            onChange={(e) =>
              onUpdateTheme({ scrollBlur: Number(e.target.value) })
            }
          />
        </div>
      </section>
    </div>
  );
};

export default ThemeColorsTab;
