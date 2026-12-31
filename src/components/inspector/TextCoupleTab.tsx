import React from 'react';
import {
  Clock,
  Globe,
  Heart,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type { CoupleInfo, ScriptLanguage } from '../../types/schema';
import { LANGUAGE_OPTIONS } from '../../data/presets';

export interface TextCoupleTabProps {
  couple: CoupleInfo;
  onUpdateCouple: (partial: Partial<CoupleInfo>) => void;
}

function isoToDatetimeLocal(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function datetimeLocalToIso(localVal: string): string {
  if (!localVal) return '';
  const date = new Date(localVal);
  if (Number.isNaN(date.getTime())) return localVal;
  return date.toISOString();
}

function buildMonogram(groom: string, bride: string): string {
  const g = groom.trim().charAt(0).toUpperCase();
  const b = bride.trim().charAt(0).toUpperCase();
  if (g && b) return `${g} & ${b}`;
  return g || b || 'A & B';
}

export const TextCoupleTab: React.FC<TextCoupleTabProps> = ({
  couple,
  onUpdateCouple,
}) => {
  const activeLanguage =
    LANGUAGE_OPTIONS.find((l) => l.value === couple.language) ??
    LANGUAGE_OPTIONS[0];

  const handleLanguageChange = (lang: ScriptLanguage) => {
    onUpdateCouple({ language: lang });
  };

  const applyLanguageGreetingPreset = () => {
    onUpdateCouple({
      blessingsLine: activeLanguage.suggestedBlessing,
      greetingBadge: activeLanguage.suggestedGreeting,
    });
  };

  return (
    <div className="ins-pane">
      {/* Language / Script */}
      <section className="ins-section" aria-labelledby="ins-lang-heading">
        <div className="ins-section-head">
          <h3 id="ins-lang-heading" className="ins-section-title">
            <Globe size={14} aria-hidden="true" />
            Language &amp; Script
          </h3>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-language">
            <span>Invitation Language</span>
          </label>
          <select
            id="ins-language"
            className="ins-select"
            value={couple.language}
            onChange={(e) =>
              handleLanguageChange(e.target.value as ScriptLanguage)
            }
          >
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label} ({lang.nativeLabel})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="ins-btn ins-btn--sm ins-btn--block"
          onClick={applyLanguageGreetingPreset}
        >
          <Sparkles size={13} aria-hidden="true" />
          Apply {activeLanguage.label} Greeting Preset
        </button>

        <p className="ins-hint">
          Suggested: &ldquo;{activeLanguage.suggestedBlessing}&rdquo; ·{' '}
          &ldquo;{activeLanguage.suggestedGreeting}&rdquo;
        </p>
      </section>

      {/* Couple Names & Wording */}
      <section className="ins-section" aria-labelledby="ins-couple-heading">
        <div className="ins-section-head">
          <h3 id="ins-couple-heading" className="ins-section-title">
            <UserRound size={14} aria-hidden="true" />
            Couple &amp; Family Text
          </h3>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-greeting-badge">
            <span>Greeting Eyebrow Badge</span>
          </label>
          <input
            id="ins-greeting-badge"
            type="text"
            className="ins-input"
            value={couple.greetingBadge}
            placeholder="Royal Celebration"
            onChange={(e) => onUpdateCouple({ greetingBadge: e.target.value })}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-blessings">
            <span>Blessings Line</span>
          </label>
          <input
            id="ins-blessings"
            type="text"
            className="ins-input"
            value={couple.blessingsLine}
            placeholder="With the blessings of our elders"
            onChange={(e) => onUpdateCouple({ blessingsLine: e.target.value })}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-host">
            <span>Host / Family Line</span>
          </label>
          <textarea
            id="ins-host"
            className="ins-textarea"
            rows={2}
            value={couple.hostLine}
            placeholder="Together with their families..."
            onChange={(e) => onUpdateCouple({ hostLine: e.target.value })}
          />
        </div>

        <div className="ins-field-row">
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-groom">
              <span>Groom Name</span>
            </label>
            <input
              id="ins-groom"
              type="text"
              className="ins-input"
              value={couple.groomName}
              placeholder="Groom Name"
              onChange={(e) => onUpdateCouple({ groomName: e.target.value })}
            />
          </div>
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-bride">
              <span>Bride Name</span>
            </label>
            <input
              id="ins-bride"
              type="text"
              className="ins-input"
              value={couple.brideName}
              placeholder="Bride Name"
              onChange={(e) => onUpdateCouple({ brideName: e.target.value })}
            />
          </div>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-monogram">
            <span>Monogram Crest</span>
            <button
              type="button"
              className="ins-btn ins-btn--ghost"
              onClick={() =>
                onUpdateCouple({
                  monogram: buildMonogram(couple.groomName, couple.brideName),
                })
              }
            >
              Auto-suggest
            </button>
          </label>
          <input
            id="ins-monogram"
            type="text"
            className="ins-input"
            maxLength={10}
            value={couple.monogram}
            placeholder="G & B"
            onChange={(e) => onUpdateCouple({ monogram: e.target.value })}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-date-label">
            <span>Wedding Date Label</span>
          </label>
          <input
            id="ins-date-label"
            type="text"
            className="ins-input"
            value={couple.weddingDateLabel}
            placeholder="February 14, 2027 · 6:00 PM"
            onChange={(e) =>
              onUpdateCouple({ weddingDateLabel: e.target.value })
            }
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-location-label">
            <span>Wedding Location Label</span>
          </label>
          <input
            id="ins-location-label"
            type="text"
            className="ins-input"
            value={couple.weddingLocationLabel}
            placeholder="City Palace Courtyard, Udaipur"
            onChange={(e) =>
              onUpdateCouple({ weddingLocationLabel: e.target.value })
            }
          />
        </div>
      </section>

      {/* Couple Story */}
      <section className="ins-section" aria-labelledby="ins-story-heading">
        <div className="ins-section-head">
          <h3 id="ins-story-heading" className="ins-section-title">
            <Heart size={14} aria-hidden="true" />
            Couple Story
          </h3>
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Show Story Section</span>
            <span className="ins-toggle-sub">Include a romantic note below the hero</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={couple.showStory}
            aria-label="Toggle couple story section"
            className="ins-switch"
            onClick={() => onUpdateCouple({ showStory: !couple.showStory })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        {couple.showStory && (
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-story-text">
              <span>Story Copy</span>
            </label>
            <textarea
              id="ins-story-text"
              className="ins-textarea"
              rows={4}
              value={couple.coupleStory}
              placeholder="Share a short story of your journey together..."
              onChange={(e) => onUpdateCouple({ coupleStory: e.target.value })}
            />
          </div>
        )}
      </section>

      {/* Countdown Timer */}
      <section className="ins-section" aria-labelledby="ins-countdown-heading">
        <div className="ins-section-head">
          <h3 id="ins-countdown-heading" className="ins-section-title">
            <Clock size={14} aria-hidden="true" />
            Countdown Timer
          </h3>
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Enable Live Countdown</span>
            <span className="ins-toggle-sub">Ticks down days, hours, minutes &amp; seconds</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={couple.countdownEnabled}
            aria-label="Toggle countdown timer"
            className="ins-switch"
            onClick={() =>
              onUpdateCouple({ countdownEnabled: !couple.countdownEnabled })
            }
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        {couple.countdownEnabled && (
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-countdown-date">
              <span>Ceremony Date &amp; Time</span>
            </label>
            <input
              id="ins-countdown-date"
              type="datetime-local"
              className="ins-input"
              value={isoToDatetimeLocal(couple.countdownTargetIso)}
              onChange={(e) =>
                onUpdateCouple({
                  countdownTargetIso: datetimeLocalToIso(e.target.value),
                })
              }
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default TextCoupleTab;
