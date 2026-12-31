import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Calendar, ChevronDown, MapPin } from 'lucide-react';
import type {
  AudioSettings,
  DeviceFrame,
  InvitationConfig,
} from '../../types/schema';
import { applyThemeCssVars } from '../../utils/contrast';
import { SceneBackdrop } from '../scene/SceneBackdrop';
import { AudioPlayer } from './AudioPlayer';
import { CountdownTimer } from './CountdownTimer';
import { EventCard } from './EventCard';
import { GallerySection } from './GallerySection';
import { RsvpSection } from './RsvpSection';
import './invitation.css';

export interface InvitationViewProps {
  config: InvitationConfig;
  deviceFrame: DeviceFrame;
  isPlaying: boolean;
  progress: number;
  standalone?: boolean;
  onAudioChange?: (partial: Partial<AudioSettings>) => void;
  onScrollProgress?: (p: number) => void;
}

function buildThemeStyle(theme: InvitationConfig['theme']): CSSProperties {
  return {
    '--inv-primary': theme.primaryAccent,
    '--inv-secondary': theme.secondaryAccent,
    '--inv-bg-top': theme.bgTop,
    '--inv-bg-bottom': theme.bgBottom,
    '--inv-sky-tint': theme.skyTint,
    '--inv-card-surface': theme.cardSurface,
    '--inv-card-border': theme.cardBorder,
    '--inv-text': theme.textPrimary,
    '--inv-text-muted': theme.textMuted,
    '--inv-font-heading': `'${theme.headingFont}', 'Cormorant Garamond', Georgia, serif`,
    '--inv-font-body': `'${theme.bodyFont}', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`,
    '--inv-font-scale': String(theme.fontScale || 1),
  } as CSSProperties;
}

export function InvitationView({
  config,
  deviceFrame,
  isPlaying,
  progress,
  standalone = false,
  onAudioChange,
  onScrollProgress,
}: InvitationViewProps) {
  const { theme, scene, couple, events, gallery, rsvp, audio } = config;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);
  const firstSectionRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  const themeStyle = useMemo(() => buildThemeStyle(theme), [theme]);

  // Also apply contrast.ts CSS vars for complete interop with shared styles
  useEffect(() => {
    applyThemeCssVars(rootRef.current, theme);
  }, [theme]);

  // Track internal or window scroll progress (0..1) for smooth scroll-linked depth blur
  useEffect(() => {
    if (standalone) {
      const handleWindowScroll = () => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const p = Math.min(1, Math.max(0, window.scrollY / max));
        setScrollProgress(p);
        onScrollProgress?.(p);
      };
      handleWindowScroll();
      window.addEventListener('scroll', handleWindowScroll, { passive: true });
      window.addEventListener('resize', handleWindowScroll);
      return () => {
        window.removeEventListener('scroll', handleWindowScroll);
        window.removeEventListener('resize', handleWindowScroll);
      };
    }

    const scroller = scrollRef.current;
    if (!scroller) return undefined;

    const handleElementScroll = () => {
      const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      const p = Math.min(1, Math.max(0, scroller.scrollTop / max));
      setScrollProgress(p);
      onScrollProgress?.(p);
    };
    handleElementScroll();
    scroller.addEventListener('scroll', handleElementScroll, { passive: true });
    const ro = new ResizeObserver(handleElementScroll);
    ro.observe(scroller);
    return () => {
      scroller.removeEventListener('scroll', handleElementScroll);
      ro.disconnect();
    };
  }, [standalone, onScrollProgress, events.length, gallery.length, couple.showStory]);

  const handleScrollDown = () => {
    firstSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const monogramText =
    couple.monogram?.trim() ||
    [couple.groomName, couple.brideName]
      .filter((n) => n?.trim())
      .map((n) => n.trim()[0]?.toUpperCase())
      .join(' & ') ||
    'A & B';

  const isScriptHeading = theme.headingFont === 'Great Vibes';
  const showLanguageLabel =
    couple.language && couple.language.toLowerCase() !== 'english';

  return (
    <div
      ref={rootRef}
      className="inv-root"
      style={themeStyle}
      data-card-style={theme.cardStyle}
      data-device={deviceFrame}
      data-standalone={standalone ? 'true' : 'false'}
    >
      {/* Fixed / Sticky Atmospheric Archway & Butterfly Backdrop */}
      <div className="inv-backdrop-layer" aria-hidden="true">
        <SceneBackdrop
          scene={scene}
          theme={theme}
          deviceFrame={deviceFrame}
          isPlaying={isPlaying}
          progress={progress}
          scrollProgress={scrollProgress}
          className="inv-backdrop-component"
        />
        <div className="inv-legibility-veil" />
      </div>

      {/* Scrollable Semantic Wedding Invitation Content */}
      <main
        ref={scrollRef}
        className="inv-scroll"
        aria-label={`Wedding invitation for ${couple.groomName || 'Groom'} and ${couple.brideName || 'Bride'}`}
      >
        {/* HERO */}
        <header className="inv-hero">
          <div className="inv-hero-crest-wrap" aria-hidden="true">
            <svg
              className="inv-hero-crest-svg"
              viewBox="0 0 140 140"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="70"
                cy="70"
                r="64"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeOpacity="0.65"
              />
              <circle
                cx="70"
                cy="70"
                r="57"
                stroke="currentColor"
                strokeWidth="0.7"
                strokeDasharray="2 3.5"
                strokeOpacity="0.75"
              />
              <polygon
                points="70,12 128,70 70,128 12,70"
                stroke="currentColor"
                strokeWidth="0.7"
                strokeOpacity="0.34"
              />
              <path
                d="M70 3 L73 9 L70 15 L67 9 Z M70 125 L73 131 L70 137 L67 131 Z M3 70 L9 67 L15 70 L9 73 Z M125 70 L131 67 L137 70 L131 73 Z"
                fill="currentColor"
                fillOpacity="0.88"
              />
            </svg>
            <span className="inv-hero-monogram">{monogramText}</span>
          </div>

          {couple.greetingBadge?.trim() && (
            <div className="inv-hero-greeting">
              <span className="inv-hero-greeting-line" aria-hidden="true" />
              <span>{couple.greetingBadge}</span>
              <span className="inv-hero-greeting-line" aria-hidden="true" />
            </div>
          )}

          {couple.blessingsLine?.trim() && (
            <p className="inv-hero-blessings">{couple.blessingsLine}</p>
          )}

          {couple.hostLine?.trim() && (
            <p className="inv-hero-host">{couple.hostLine}</p>
          )}

          <h1
            className="inv-hero-names"
            data-script={isScriptHeading ? 'true' : 'false'}
          >
            <span>{couple.groomName?.trim() || 'Groom Name'}</span>
            <span className="inv-hero-amp" aria-label="and">
              &amp;
            </span>
            <span>{couple.brideName?.trim() || 'Bride Name'}</span>
          </h1>

          <div className="inv-divider" aria-hidden="true">
            <span className="inv-divider-diamond" />
          </div>

          {(couple.weddingDateLabel?.trim() || couple.weddingLocationLabel?.trim()) && (
            <div className="inv-hero-meta">
              {couple.weddingDateLabel?.trim() && (
                <span className="inv-hero-meta-item">
                  <Calendar size={14} className="inv-hero-meta-icon" aria-hidden="true" />
                  <span>{couple.weddingDateLabel}</span>
                </span>
              )}
              {couple.weddingDateLabel?.trim() && couple.weddingLocationLabel?.trim() && (
                <span className="inv-hero-meta-sep" aria-hidden="true" />
              )}
              {couple.weddingLocationLabel?.trim() && (
                <span className="inv-hero-meta-item">
                  <MapPin size={14} className="inv-hero-meta-icon" aria-hidden="true" />
                  <span>{couple.weddingLocationLabel}</span>
                </span>
              )}
            </div>
          )}

          {showLanguageLabel && (
            <span className="inv-hero-language">{couple.language} Edition</span>
          )}

          <button
            type="button"
            className="inv-scroll-cue"
            onClick={handleScrollDown}
            aria-label="Scroll to invitation details"
          >
            <span>Scroll</span>
            <ChevronDown size={18} className="inv-scroll-cue-icon" aria-hidden="true" />
          </button>
        </header>

        <div className="inv-inner" ref={firstSectionRef}>
          {/* COUPLE STORY */}
          {couple.showStory && couple.coupleStory?.trim() && (
            <section className="inv-section" aria-label="Our Story">
              <div className="inv-surface-card inv-ornament-card inv-story-card">
                <p className="inv-eyebrow">Our Story</p>
                <h2 className="inv-section-title" style={{ marginTop: '0.3rem' }}>
                  A Journey Written in Gold
                </h2>
                <div className="inv-divider" aria-hidden="true" style={{ marginTop: '0.85rem' }}>
                  <span className="inv-divider-diamond" />
                </div>
                <p className="inv-story-text">{couple.coupleStory}</p>
              </div>
            </section>
          )}

          {/* COUNTDOWN */}
          {couple.countdownEnabled && couple.countdownTargetIso && (
            <CountdownTimer targetIso={couple.countdownTargetIso} />
          )}

          {/* EVENTS TIMELINE */}
          <section className="inv-section" aria-label="Wedding Events">
            <div className="inv-section-header">
              <p className="inv-eyebrow">The Festivities</p>
              <h2 className="inv-section-title">Celebration Schedule</h2>
              <div className="inv-divider" aria-hidden="true">
                <span className="inv-divider-diamond" />
              </div>
            </div>

            {events.length > 0 ? (
              <div className="inv-events-grid">
                {events.map((ev, idx) => (
                  <EventCard key={ev.id || `${ev.name}-${idx}`} event={ev} index={idx} />
                ))}
              </div>
            ) : (
              <div className="inv-surface-card inv-events-empty">
                Add your wedding functions from the Events tab to build your schedule.
              </div>
            )}
          </section>

          {/* PHOTO GALLERY */}
          <GallerySection items={gallery} themeStyle={themeStyle} />

          {/* RSVP & QUICK ACTIONS */}
          <RsvpSection rsvp={rsvp} events={events} couple={couple} />

          {/* FOOTER */}
          <footer className="inv-footer">
            <div className="inv-divider" aria-hidden="true">
              <span className="inv-divider-diamond" />
            </div>
            <div className="inv-footer-monogram">{monogramText}</div>
            <p className="inv-footer-names">
              {couple.groomName?.trim() || 'Groom Name'} &amp;{' '}
              {couple.brideName?.trim() || 'Bride Name'}
            </p>
            {couple.weddingDateLabel?.trim() && (
              <p className="inv-footer-date">{couple.weddingDateLabel}</p>
            )}
            <p className="inv-footer-note">
              Your presence and blessings are the greatest gift as we begin this new chapter together.
            </p>
          </footer>
        </div>
      </main>

      {/* FLOATING AUDIO PLAYER */}
      <AudioPlayer audio={audio} onAudioChange={onAudioChange} />
    </div>
  );
}

export default InvitationView;
