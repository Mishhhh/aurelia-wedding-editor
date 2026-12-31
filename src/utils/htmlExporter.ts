import type { InvitationConfig } from '../types/schema';
import { buildDefaultFilename } from './jsonIO';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeCssValue(value: string, fallback: string): string {
  const cleaned = (value || '').trim();
  if (!cleaned || /[;{}<>]/.test(cleaned)) return fallback;
  return cleaned;
}

function sanitizeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('data:audio/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

function resolveAssetUrl(url: string): string {
  const safe = sanitizeUrl(url);
  if (!safe) return '';
  if (
    safe.startsWith('/') &&
    !safe.startsWith('//') &&
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
  ) {
    return `${window.location.origin}${safe}`;
  }
  return safe;
}

function safeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  let r = 18;
  let g = 28;
  let b = 66;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16) || r;
    g = parseInt(clean[1] + clean[1], 16) || g;
    b = parseInt(clean[2] + clean[2], 16) || b;
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r)) r = 18;
    if (Number.isNaN(g)) g = 28;
    if (Number.isNaN(b)) b = 66;
  }
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`;
}

function deriveMonogram(config: InvitationConfig): string {
  const custom = config.couple.monogram.trim();
  if (custom) return custom;
  const g = config.couple.groomName.trim().charAt(0).toUpperCase() || 'G';
  const b = config.couple.brideName.trim().charAt(0).toUpperCase() || 'B';
  return `${g} & ${b}`;
}

function buildArchwaySvgFallback(config: InvitationConfig): string {
  const t = config.theme;
  const bgTop = escapeHtml(sanitizeCssValue(t.bgTop, '#0e1738'));
  const skyTint = escapeHtml(sanitizeCssValue(t.skyTint, '#25397a'));
  const bgBottom = escapeHtml(sanitizeCssValue(t.bgBottom, '#1b285c'));
  const accent = escapeHtml(sanitizeCssValue(t.primaryAccent, '#e6c27a'));
  const accent2 = escapeHtml(sanitizeCssValue(t.secondaryAccent, '#59c3ff'));

  return `<svg class="arch-fallback" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgTop}" />
        <stop offset="56%" stop-color="${skyTint}" />
        <stop offset="100%" stop-color="${bgBottom}" />
      </linearGradient>
      <radialGradient id="pavGlow" cx="50%" cy="56%" r="44%">
        <stop offset="0%" stop-color="#ffe8ab" stop-opacity="0.72" />
        <stop offset="32%" stop-color="${accent}" stop-opacity="0.34" />
        <stop offset="100%" stop-color="${bgTop}" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff4d1" stop-opacity="0.95" />
        <stop offset="45%" stop-color="${accent}" stop-opacity="0.38" />
        <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="walkGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.48" />
        <stop offset="55%" stop-color="#dfd0b8" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#0b1024" stop-opacity="0.72" />
      </linearGradient>
    </defs>
    <rect width="1440" height="900" fill="url(#skyGrad)" />
    <ellipse cx="720" cy="520" rx="580" ry="380" fill="url(#pavGlow)" />
    <g fill="#fff8e8" opacity="0.65">
      <circle cx="190" cy="120" r="1.8" /><circle cx="380" cy="84" r="1.4" />
      <circle cx="540" cy="148" r="1.6" /><circle cx="910" cy="96" r="1.8" />
      <circle cx="1090" cy="150" r="1.4" /><circle cx="1260" cy="112" r="2.1" />
      <circle cx="720" cy="70" r="1.5" /><circle cx="620" cy="210" r="1.2" />
      <circle cx="830" cy="220" r="1.3" /><circle cx="460" cy="260" r="1.2" />
    </g>
    <path d="M0 600 L0 490 L180 490 L230 430 L280 490 L1160 490 L1210 430 L1260 490 L1440 490 L1440 600 Z" fill="${bgTop}" opacity="0.82" />
    <path d="M620 490 Q610 385 720 330 Q830 385 820 490 Z" fill="${accent}" opacity="0.28" stroke="${accent}" stroke-width="2" />
    <path d="M668 600 L668 515 A52 52 0 0 1 772 515 L772 600 Z" fill="#ffefc2" opacity="0.78" />
    <rect x="0" y="600" width="1440" height="300" fill="${bgBottom}" opacity="0.95" />
    <polygon points="650,600 790,600 1070,900 370,900" fill="url(#walkGrad)" />
    <g>
      <circle cx="615" cy="650" r="26" fill="url(#lanternGlow)" /><circle cx="825" cy="650" r="26" fill="url(#lanternGlow)" />
      <circle cx="545" cy="730" r="38" fill="url(#lanternGlow)" /><circle cx="895" cy="730" r="38" fill="url(#lanternGlow)" />
      <circle cx="455" cy="830" r="52" fill="url(#lanternGlow)" /><circle cx="985" cy="830" r="52" fill="url(#lanternGlow)" />
    </g>
    <path fill-rule="evenodd" fill="${bgTop}" fill-opacity="0.9" d="M0 0 H1440 V900 H0 Z M720 96 C545 182 315 268 315 470 V900 H1125 V470 C1125 268 895 182 720 96 Z" />
    <path fill="none" stroke="${accent}" stroke-opacity="0.62" stroke-width="3" d="M720 96 C545 182 315 268 315 470 V900 M720 96 C895 182 1125 268 1125 470 V900" />
    <path fill="none" stroke="${accent2}" stroke-opacity="0.22" stroke-width="1.5" d="M720 116 C560 198 338 282 338 475 V900 M720 116 C880 198 1102 282 1102 475 V900" />
    <g opacity="0.72">
      <line x1="455" y1="210" x2="455" y2="310" stroke="${accent}" stroke-width="2" />
      <circle cx="455" cy="326" r="52" fill="url(#lanternGlow)" />
      <rect x="442" y="308" width="26" height="36" rx="10" fill="#ffe8a8" />
      <line x1="985" y1="210" x2="985" y2="310" stroke="${accent}" stroke-width="2" />
      <circle cx="985" cy="326" r="52" fill="url(#lanternGlow)" />
      <rect x="972" y="308" width="26" height="36" rx="10" fill="#ffe8a8" />
    </g>
  </svg>`;
}

export function buildStandaloneHtml(config: InvitationConfig): string {
  const { theme, scene, couple, events, gallery, rsvp, audio } = config;
  const monogram = deriveMonogram(config);
  const title = `${couple.groomName || 'Groom'} & ${couple.brideName || 'Bride'} — Wedding Invitation`;

  const bgWideUrl = resolveAssetUrl('/assets/archway_wide.jpg');
  const bgTallUrl = resolveAssetUrl('/assets/archway_tall.jpg');
  const customMedia = resolveAssetUrl(scene.customMediaUrl);
  const videoSrc = resolveAssetUrl(scene.videoUrl);
  const audioSrc = resolveAssetUrl(audio.url);

  const primaryAccent = sanitizeCssValue(theme.primaryAccent, '#e6c27a');
  const secondaryAccent = sanitizeCssValue(theme.secondaryAccent, '#59c3ff');
  const bgTop = sanitizeCssValue(theme.bgTop, '#0e1738');
  const bgBottom = sanitizeCssValue(theme.bgBottom, '#1b285c');
  const skyTint = sanitizeCssValue(theme.skyTint, '#25397a');
  const cardSurface = sanitizeCssValue(theme.cardSurface, '#121c42');
  const cardBorder = sanitizeCssValue(theme.cardBorder, '#e6c27a');
  const textPrimary = sanitizeCssValue(theme.textPrimary, '#f8f4ea');
  const textMuted = sanitizeCssValue(theme.textMuted, '#cbd3e8');
  const headingFont = sanitizeCssValue(theme.headingFont, 'Cormorant Garamond');
  const bodyFont = sanitizeCssValue(theme.bodyFont, 'Plus Jakarta Sans');

  let cardBgRule = `background: linear-gradient(155deg, ${hexToRgba(cardSurface, 0.7)}, ${hexToRgba(bgBottom, 0.56)}); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid ${hexToRgba(cardBorder, 0.34)}; box-shadow: 0 24px 60px rgba(3, 6, 18, 0.45);`;
  if (theme.cardStyle === 'solid') {
    cardBgRule = `background: ${hexToRgba(cardSurface, 0.94)}; border: 1px solid ${hexToRgba(cardBorder, 0.4)}; box-shadow: 0 24px 56px rgba(3, 6, 18, 0.5);`;
  } else if (theme.cardStyle === 'dark-gradient') {
    cardBgRule = `background: linear-gradient(180deg, ${hexToRgba(bgTop, 0.88)}, ${hexToRgba(cardSurface, 0.94)}); border: 1px solid ${hexToRgba(cardBorder, 0.32)}; box-shadow: 0 26px 64px rgba(2, 4, 14, 0.55);`;
  } else if (theme.cardStyle === 'minimal') {
    cardBgRule = `background: ${hexToRgba(bgTop, 0.24)}; border: 1px solid ${hexToRgba(cardBorder, 0.18)}; box-shadow: none;`;
  }

  let backdropMediaHtml = '';
  if (scene.source === 'custom-video' && customMedia) {
    backdropMediaHtml = `<video class="bg-media" autoplay muted loop playsinline onerror="this.style.display='none'"><source src="${escapeHtml(customMedia)}" /></video>`;
  } else if (scene.source === 'video' && videoSrc) {
    backdropMediaHtml = `<video class="bg-media" autoplay muted loop playsinline onerror="this.style.display='none'"><source src="${escapeHtml(videoSrc)}" type="video/mp4" /></video>`;
  } else if (scene.source === 'custom-image' && customMedia) {
    backdropMediaHtml = `<img class="bg-media" src="${escapeHtml(customMedia)}" alt="" onerror="this.style.display='none'" />`;
  } else if (scene.source === 'generated') {
    backdropMediaHtml = `<picture>
      <source media="(max-width: 720px)" srcset="${escapeHtml(bgTallUrl)}" />
      <img class="bg-media" src="${escapeHtml(bgWideUrl)}" alt="" onerror="this.style.display='none'" />
    </picture>`;
  }

  const eventsHtml = events
    .map((evt) => {
      const badge = sanitizeCssValue(evt.badgeColor, primaryAccent);
      const timeRange = [evt.startTime, evt.endTime].filter(Boolean).join(' – ');
      const mapLink = sanitizeUrl(evt.mapsUrl);
      return `<article class="card event-card reveal">
        <div class="event-top">
          <span class="event-dot" style="background:${escapeHtml(badge)};box-shadow:0 0 14px ${escapeHtml(hexToRgba(badge, 0.65))};"></span>
          <span class="event-day">${escapeHtml(evt.dateDay)}</span>
        </div>
        <h3 class="event-name">${escapeHtml(evt.name)}</h3>
        ${timeRange ? `<p class="event-time" style="color:${escapeHtml(badge)};">${escapeHtml(timeRange)}</p>` : ''}
        ${evt.venueName ? `<p class="event-venue">${escapeHtml(evt.venueName)}</p>` : ''}
        ${evt.venueAddress ? `<p class="event-address">${escapeHtml(evt.venueAddress)}</p>` : ''}
        ${evt.description ? `<p class="event-desc">${escapeHtml(evt.description)}</p>` : ''}
        <div class="event-footer">
          ${evt.dressCode ? `<span class="pill-tag" style="border-color:${escapeHtml(hexToRgba(badge, 0.45))};">${escapeHtml(evt.dressCode)}</span>` : ''}
          ${mapLink ? `<a class="map-link" href="${escapeHtml(mapLink)}" target="_blank" rel="noopener noreferrer">View Map &rarr;</a>` : ''}
        </div>
      </article>`;
    })
    .join('\n');

  const galleryItems = gallery.map((item) => ({
    url: resolveAssetUrl(item.url),
    caption: item.caption || '',
  })).filter((g) => Boolean(g.url));

  const galleryHtml = galleryItems.length
    ? `<section class="section" id="gallery">
        <div class="section-head reveal">
          <span class="eyebrow">Moments</span>
          <h2 class="section-title">Celebration Gallery</h2>
          <div class="divider"><span class="diamond"></span></div>
        </div>
        <div class="gallery-grid">
          ${galleryItems
            .map(
              (item, idx) => `<button type="button" class="gallery-item reveal" data-gallery-idx="${idx}" aria-label="View photo: ${escapeHtml(item.caption || `Photo ${idx + 1}`)}">
              <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || `Wedding gallery photo ${idx + 1}`)}" loading="lazy" />
              ${item.caption ? `<span class="gallery-caption">${escapeHtml(item.caption)}</span>` : ''}
            </button>`
            )
            .join('\n')}
        </div>
      </section>`
    : '';

  const storyHtml =
    couple.showStory && couple.coupleStory.trim()
      ? `<section class="section" id="story">
          <div class="card story-card reveal">
            <span class="eyebrow">Our Story</span>
            <h2 class="section-title">A Journey Together</h2>
            <div class="divider"><span class="diamond"></span></div>
            <p class="story-copy">${escapeHtml(couple.coupleStory)}</p>
          </div>
        </section>`
      : '';

  const countdownHtml =
    couple.countdownEnabled && couple.countdownTargetIso
      ? `<section class="section" id="countdown">
          <div class="card countdown-card reveal">
            <span class="eyebrow">Counting Down</span>
            <div class="countdown-grid" id="countdown-grid" role="timer" aria-live="polite">
              <div class="cd-unit"><span class="cd-num" id="cd-days">--</span><span class="cd-lbl">Days</span></div>
              <div class="cd-unit"><span class="cd-num" id="cd-hours">--</span><span class="cd-lbl">Hours</span></div>
              <div class="cd-unit"><span class="cd-num" id="cd-mins">--</span><span class="cd-lbl">Minutes</span></div>
              <div class="cd-unit"><span class="cd-num" id="cd-secs">--</span><span class="cd-lbl">Seconds</span></div>
            </div>
            <p class="countdown-note" id="countdown-note">${escapeHtml(couple.weddingDateLabel || '')}</p>
          </div>
        </section>`
      : '';

  const phoneClean = (rsvp.phone || '').replace(/[^\d+]/g, '');
  const waClean = (rsvp.whatsapp || '').replace(/[^\d]/g, '');
  const emailClean = (rsvp.email || '').trim();

  const rsvpHtml = rsvp.enabled
    ? `<section class="section" id="rsvp">
        <div class="card rsvp-card reveal">
          <span class="eyebrow">RSVP</span>
          <h2 class="section-title">Join Our Celebration</h2>
          <div class="divider"><span class="diamond"></span></div>
          ${rsvp.deadline ? `<p class="rsvp-deadline">${escapeHtml(rsvp.deadline)}</p>` : ''}
          ${rsvp.note ? `<p class="rsvp-note">${escapeHtml(rsvp.note)}</p>` : ''}
          <form class="rsvp-form" id="rsvp-form">
            <div class="form-row">
              <label>Full Name
                <input type="text" name="guestName" required placeholder="Your name" />
              </label>
              <label>Number of Guests
                <input type="number" name="guests" min="1" max="12" value="2" required />
              </label>
            </div>
            <div class="form-row">
              <label>Attendance
                <select name="attendance">
                  <option value="Joyfully Attending">Joyfully Attending</option>
                  <option value="Regretfully Unable to Attend">Regretfully Unable to Attend</option>
                </select>
              </label>
              <label>Note / Dietary Preference
                <input type="text" name="message" placeholder="Optional note for the couple" />
              </label>
            </div>
            <button type="submit" class="btn-primary">Confirm RSVP</button>
          </form>
          <div class="rsvp-confirmation" id="rsvp-confirmation" hidden>
            <div class="crest mini"><span>${escapeHtml(monogram)}</span></div>
            <h3 id="rsvp-confirm-title">Thank you for your response!</h3>
            <p id="rsvp-confirm-body"></p>
            <button type="button" class="btn-ghost" id="rsvp-reset-btn">Update Response</button>
          </div>
          ${
            phoneClean || waClean || emailClean
              ? `<div class="contact-links">
                  ${phoneClean ? `<a class="btn-ghost" href="tel:${escapeHtml(phoneClean)}">Call Host</a>` : ''}
                  ${waClean ? `<a class="btn-ghost" href="https://wa.me/${escapeHtml(waClean)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}
                  ${emailClean ? `<a class="btn-ghost" href="mailto:${escapeHtml(emailClean)}">Email</a>` : ''}
                </div>`
              : ''
          }
        </div>
      </section>`
    : '';

  const audioHtml =
    audio.enabled && audioSrc
      ? `<audio id="bg-audio" loop preload="none" src="${escapeHtml(audioSrc)}"></audio>
         <button type="button" class="audio-fab" id="audio-toggle" aria-label="Toggle music" aria-pressed="false">
           <span class="audio-dot"></span>
           <span id="audio-label">Play Music</span>
         </button>`
      : '';

  const embeddedData = safeJsonForScript({
    countdownTargetIso: couple.countdownEnabled ? couple.countdownTargetIso : '',
    primaryAccent,
    secondaryAccent,
    showButterflies: scene.showButterflies,
    butterflyCount: scene.butterflyCount,
    butterflySpeed: scene.butterflySpeed,
    butterflyGlow: scene.butterflyGlow,
    showPetals: scene.showPetals,
    showSparkles: scene.showSparkles,
    ambientGlow: scene.ambientGlow,
    scrollBlur: theme.scrollBlur,
    audioVolume: Math.min(1, Math.max(0, audio.volume / 100)),
    audioMuted: audio.muted,
    gallery: galleryItems,
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(`${couple.groomName} & ${couple.brideName} — ${couple.weddingDateLabel}. ${couple.greetingBadge}`)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=DM+Sans:wght@400;500;700&family=Great+Vibes&family=Inter:wght@400;500;600&family=Lora:ital,wght@0,400;0,600;1,400&family=Noto+Serif+Devanagari:wght@400;600;700&family=Noto+Serif+Gujarati:wght@400;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --accent: ${primaryAccent};
      --accent-2: ${secondaryAccent};
      --bg-top: ${bgTop};
      --bg-bottom: ${bgBottom};
      --sky-tint: ${skyTint};
      --card-surface: ${cardSurface};
      --card-border: ${cardBorder};
      --text-primary: ${textPrimary};
      --text-muted: ${textMuted};
      --font-heading: "${headingFont}", "Cormorant Garamond", Georgia, serif;
      --font-body: "${bodyFont}", "Plus Jakarta Sans", system-ui, sans-serif;
      --font-scale: ${Math.min(1.5, Math.max(0.75, theme.fontScale))};
      --brightness: ${theme.brightness}%;
      --contrast: ${theme.contrast}%;
      --saturation: ${theme.saturation}%;
      --vignette: ${(Math.min(100, Math.max(0, theme.vignetteOpacity)) / 100).toFixed(2)};
      --scroll-blur: ${theme.scrollBlur}px;
      --focal-x: ${scene.focalX}%;
      --focal-y: ${scene.focalY}%;
      --mobile-focal-x: ${scene.mobileFocalX}%;
      --mobile-focal-y: ${scene.mobileFocalY}%;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; overflow-x: hidden; }
    body {
      margin: 0;
      min-height: 100vh;
      overflow-x: hidden;
      background: linear-gradient(180deg, var(--bg-top), var(--bg-bottom));
      color: var(--text-primary);
      font-family: var(--font-body);
      font-size: calc(16px * var(--font-scale));
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      background: linear-gradient(180deg, var(--bg-top), var(--sky-tint) 58%, var(--bg-bottom));
      pointer-events: none;
    }
    .backdrop-visual {
      position: absolute;
      inset: -16px;
      filter: brightness(var(--brightness)) contrast(var(--contrast)) saturate(var(--saturation)) blur(var(--dynamic-blur, 0px));
      transform: scale(1.04);
      transition: filter 0.16s ease-out;
    }
    .arch-fallback, .bg-media {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: var(--focal-x) var(--focal-y);
    }
    .backdrop-tint {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(180deg, ${hexToRgba(bgTop, 0.44)} 0%, ${hexToRgba(skyTint, 0.16)} 46%, ${hexToRgba(bgBottom, 0.68)} 100%),
        radial-gradient(circle at 50% 52%, transparent 28%, rgba(4, 7, 18, calc(var(--vignette) * 0.9)) 100%);
    }
    #fx-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      pointer-events: none;
    }
    main {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 1040px;
      margin: 0 auto;
      padding: 0 clamp(16px, 4vw, 32px) 96px;
    }
    .hero {
      min-height: 100svh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 64px 0 48px;
      gap: 18px;
    }
    .card {
      border-radius: 24px;
      padding: clamp(24px, 4.5vw, 44px);
      ${cardBgRule}
    }
    .hero-card {
      width: min(100%, 720px);
      padding: clamp(32px, 5vw, 58px) clamp(22px, 5vw, 54px);
    }
    .crest {
      width: 78px;
      height: 78px;
      margin: 0 auto 24px;
      position: relative;
      display: grid;
      place-items: center;
    }
    .crest::before {
      content: "";
      position: absolute;
      inset: 8px;
      transform: rotate(45deg);
      border: 1.5px solid var(--accent);
      background: ${hexToRgba(cardSurface, 0.68)};
      box-shadow: 0 0 28px ${hexToRgba(primaryAccent, 0.35)};
    }
    .crest span {
      position: relative;
      z-index: 1;
      font-family: var(--font-heading);
      color: var(--accent);
      font-size: 1.1rem;
      font-weight: 600;
      letter-spacing: 0.06em;
    }
    .crest.mini { width: 58px; height: 58px; margin-bottom: 14px; }
    .crest.mini span { font-size: 0.9rem; }
    .eyebrow, .badge-pill {
      display: inline-block;
      font-size: 0.72rem;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      font-weight: 600;
      color: var(--accent);
    }
    .badge-pill {
      padding: 6px 16px;
      border-radius: 999px;
      border: 1px solid ${hexToRgba(primaryAccent, 0.45)};
      background: ${hexToRgba(primaryAccent, 0.12)};
      margin-bottom: 12px;
    }
    .blessings {
      font-family: var(--font-heading);
      font-style: italic;
      font-size: clamp(1rem, 2vw, 1.25rem);
      color: var(--accent);
      margin: 4px 0 8px;
    }
    .host-line {
      font-size: clamp(0.88rem, 1.6vw, 0.98rem);
      color: var(--text-muted);
      max-width: 50ch;
      margin: 0 auto 14px;
    }
    .couple-names {
      font-family: var(--font-heading);
      font-size: clamp(2.5rem, 8vw, 5rem);
      font-weight: 600;
      line-height: 1.06;
      margin: 8px 0;
      text-shadow: 0 6px 32px ${hexToRgba(primaryAccent, 0.28)};
      overflow-wrap: break-word;
    }
    .amp {
      display: block;
      font-style: italic;
      font-size: 0.56em;
      color: var(--accent);
      margin: 4px 0;
    }
    .divider {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      margin: 18px auto;
      max-width: 240px;
    }
    .divider::before, .divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--accent));
    }
    .divider::after { background: linear-gradient(90deg, var(--accent), transparent); }
    .diamond {
      width: 8px;
      height: 8px;
      transform: rotate(45deg);
      background: var(--accent);
    }
    .hero-meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px 18px;
      margin-top: 12px;
      font-size: 0.95rem;
    }
    .hero-date { color: var(--accent); font-weight: 600; }
    .hero-loc { color: var(--text-muted); }
    .scroll-cue {
      margin-top: 10px;
      color: var(--accent);
      text-decoration: none;
      font-size: 0.78rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      opacity: 0.85;
    }
    .section { margin-top: clamp(48px, 7vw, 88px); }
    .section-head { text-align: center; margin-bottom: 28px; }
    .section-title {
      font-family: var(--font-heading);
      font-size: clamp(1.9rem, 4.5vw, 2.9rem);
      font-weight: 600;
      margin: 6px 0 0;
      line-height: 1.15;
    }
    .story-card, .countdown-card, .rsvp-card { text-align: center; }
    .story-copy {
      max-width: 62ch;
      margin: 0 auto;
      color: var(--text-muted);
      font-size: clamp(0.98rem, 1.8vw, 1.1rem);
      line-height: 1.8;
    }
    .countdown-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: clamp(10px, 2.5vw, 22px);
      max-width: 580px;
      margin: 20px auto 14px;
    }
    .cd-unit {
      padding: 16px 8px;
      border-radius: 16px;
      background: ${hexToRgba(bgTop, 0.42)};
      border: 1px solid ${hexToRgba(cardBorder, 0.24)};
    }
    .cd-num {
      display: block;
      font-family: var(--font-heading);
      font-size: clamp(1.8rem, 5vw, 2.7rem);
      font-weight: 600;
      color: var(--accent);
      line-height: 1.1;
    }
    .cd-lbl {
      display: block;
      font-size: 0.7rem;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--text-muted);
      margin-top: 6px;
    }
    .countdown-note { color: var(--text-muted); font-size: 0.9rem; margin: 6px 0 0; }
    .events-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
      gap: 20px;
    }
    .event-card { display: flex; flex-direction: column; gap: 8px; }
    .event-top { display: flex; align-items: center; gap: 10px; }
    .event-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .event-day { font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.14em; color: var(--text-muted); }
    .event-name { font-family: var(--font-heading); font-size: 1.8rem; margin: 2px 0; font-weight: 600; }
    .event-time { font-weight: 600; font-size: 0.94rem; margin: 0; }
    .event-venue { font-weight: 600; margin: 2px 0 0; }
    .event-address { font-size: 0.88rem; color: var(--text-muted); margin: 0; }
    .event-desc { font-size: 0.9rem; color: var(--text-muted); margin: 4px 0 8px; line-height: 1.65; }
    .event-footer {
      margin-top: auto;
      padding-top: 10px;
      border-top: 1px solid ${hexToRgba(cardBorder, 0.18)};
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .pill-tag {
      font-size: 0.74rem;
      padding: 4px 12px;
      border-radius: 999px;
      border: 1px solid;
      color: var(--text-primary);
    }
    .map-link {
      font-size: 0.82rem;
      color: var(--accent);
      text-decoration: none;
      font-weight: 600;
    }
    .map-link:hover { text-decoration: underline; }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
      gap: 18px;
    }
    .gallery-item {
      appearance: none;
      border: 1px solid ${hexToRgba(cardBorder, 0.28)};
      padding: 0;
      margin: 0;
      border-radius: 18px;
      overflow: hidden;
      background: ${hexToRgba(bgTop, 0.5)};
      position: relative;
      cursor: pointer;
      aspect-ratio: 4 / 3;
      text-align: left;
    }
    .gallery-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.5s ease;
    }
    .gallery-item:hover img { transform: scale(1.06); }
    .gallery-caption {
      position: absolute;
      inset: auto 0 0 0;
      padding: 28px 14px 12px;
      background: linear-gradient(transparent, rgba(4, 7, 18, 0.86));
      color: #f8f4ea;
      font-size: 0.82rem;
    }
    .rsvp-deadline { color: var(--accent); font-weight: 600; margin: 0 0 8px; }
    .rsvp-note { color: var(--text-muted); max-width: 58ch; margin: 0 auto 22px; font-size: 0.94rem; }
    .rsvp-form { display: grid; gap: 14px; max-width: 620px; margin: 0 auto; text-align: left; }
    .form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .rsvp-form label { display: grid; gap: 6px; font-size: 0.82rem; color: var(--text-muted); font-weight: 500; }
    .rsvp-form input, .rsvp-form select {
      width: 100%;
      padding: 11px 14px;
      border-radius: 12px;
      border: 1px solid ${hexToRgba(cardBorder, 0.34)};
      background: ${hexToRgba(bgTop, 0.62)};
      color: var(--text-primary);
      font: inherit;
    }
    .btn-primary {
      appearance: none;
      border: none;
      cursor: pointer;
      padding: 13px 28px;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--accent), ${hexToRgba(primaryAccent, 0.78)});
      color: #14121b;
      font: inherit;
      font-weight: 700;
      letter-spacing: 0.04em;
      justify-self: center;
      margin-top: 6px;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 10px 26px ${hexToRgba(primaryAccent, 0.32)}; }
    .btn-ghost {
      appearance: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 9px 18px;
      border-radius: 999px;
      border: 1px solid ${hexToRgba(cardBorder, 0.42)};
      background: transparent;
      color: var(--text-primary);
      text-decoration: none;
      font: inherit;
      font-size: 0.86rem;
    }
    .btn-ghost:hover { background: ${hexToRgba(primaryAccent, 0.14)}; }
    .contact-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 22px; }
    .rsvp-confirmation { padding: 14px 0 4px; }
    .site-footer {
      text-align: center;
      margin-top: 72px;
      padding: 28px 16px;
      color: var(--text-muted);
      font-size: 0.86rem;
    }
    .site-footer .footer-names {
      font-family: var(--font-heading);
      font-size: 1.5rem;
      color: var(--accent);
      margin: 6px 0 2px;
    }
    .audio-fab {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 30;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 10px 16px;
      border-radius: 999px;
      border: 1px solid ${hexToRgba(primaryAccent, 0.5)};
      background: ${hexToRgba(bgTop, 0.82)};
      backdrop-filter: blur(12px);
      color: var(--text-primary);
      font: inherit;
      font-size: 0.82rem;
      cursor: pointer;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
    }
    .audio-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--text-muted);
    }
    .audio-fab[aria-pressed="true"] .audio-dot {
      background: var(--accent);
      box-shadow: 0 0 10px var(--accent);
    }
    .lightbox {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(4, 7, 16, 0.92);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      gap: 14px;
    }
    .lightbox[hidden] { display: none; }
    .lightbox img { max-width: min(92vw, 1080px); max-height: 76vh; border-radius: 14px; border: 1px solid ${hexToRgba(cardBorder, 0.32)}; }
    .lightbox-cap { color: var(--text-muted); font-size: 0.92rem; text-align: center; }
    .lightbox-controls { display: flex; gap: 12px; }
    .reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.65s ease, transform 0.65s ease; }
    .reveal.in-view { opacity: 1; transform: translateY(0); }
    @media (max-width: 720px) {
      .arch-fallback, .bg-media { object-position: var(--mobile-focal-x) var(--mobile-focal-y); }
      .form-row { grid-template-columns: 1fr; }
      .countdown-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .reveal { opacity: 1; transform: none; transition: none; }
      .gallery-item img { transition: none; }
    }
  </style>
</head>
<body>
  <div class="backdrop" aria-hidden="true">
    <div class="backdrop-visual" id="backdrop-visual">
      ${buildArchwaySvgFallback(config)}
      ${backdropMediaHtml}
    </div>
    <div class="backdrop-tint"></div>
  </div>
  <canvas id="fx-canvas" aria-hidden="true"></canvas>

  <main>
    <header class="hero">
      <div class="card hero-card">
        <div class="crest"><span>${escapeHtml(monogram)}</span></div>
        ${couple.greetingBadge ? `<div class="badge-pill">${escapeHtml(couple.greetingBadge)}</div>` : ''}
        ${couple.blessingsLine ? `<p class="blessings">${escapeHtml(couple.blessingsLine)}</p>` : ''}
        ${couple.hostLine ? `<p class="host-line">${escapeHtml(couple.hostLine)}</p>` : ''}
        <h1 class="couple-names">${escapeHtml(couple.groomName || 'Groom Name')}<span class="amp">&amp;</span>${escapeHtml(couple.brideName || 'Bride Name')}</h1>
        <div class="divider"><span class="diamond"></span></div>
        <div class="hero-meta">
          ${couple.weddingDateLabel ? `<span class="hero-date">${escapeHtml(couple.weddingDateLabel)}</span>` : ''}
          ${couple.weddingLocationLabel ? `<span class="hero-loc">${escapeHtml(couple.weddingLocationLabel)}</span>` : ''}
        </div>
      </div>
      <a class="scroll-cue" href="${events.length ? '#events' : '#rsvp'}">Scroll to explore &darr;</a>
    </header>

    ${countdownHtml}
    ${storyHtml}

    ${
      events.length
        ? `<section class="section" id="events">
            <div class="section-head reveal">
              <span class="eyebrow">The Celebrations</span>
              <h2 class="section-title">Wedding Events</h2>
              <div class="divider"><span class="diamond"></span></div>
            </div>
            <div class="events-grid">
              ${eventsHtml}
            </div>
          </section>`
        : ''
    }

    ${galleryHtml}
    ${rsvpHtml}

    <footer class="site-footer">
      <div class="crest mini"><span>${escapeHtml(monogram)}</span></div>
      <p class="footer-names">${escapeHtml(couple.groomName || 'Groom Name')} &amp; ${escapeHtml(couple.brideName || 'Bride Name')}</p>
      <p>${escapeHtml(couple.weddingDateLabel || '')}</p>
    </footer>
  </main>

  ${audioHtml}

  <div class="lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Gallery photo viewer">
    <img id="lightbox-img" src="" alt="" />
    <p class="lightbox-cap" id="lightbox-cap"></p>
    <div class="lightbox-controls">
      <button type="button" class="btn-ghost" id="lb-prev">&larr; Previous</button>
      <button type="button" class="btn-ghost" id="lb-close">Close</button>
      <button type="button" class="btn-ghost" id="lb-next">Next &rarr;</button>
    </div>
  </div>

  <script>
    (function () {
      var DATA = ${embeddedData};
      var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Scroll-linked depth blur
      var bgVisual = document.getElementById('backdrop-visual');
      function updateScrollBlur() {
        if (!bgVisual || !DATA.scrollBlur) return;
        var ratio = Math.min(1, window.scrollY / Math.max(window.innerHeight * 0.9, 480));
        bgVisual.style.setProperty('--dynamic-blur', (ratio * DATA.scrollBlur).toFixed(2) + 'px');
      }
      window.addEventListener('scroll', updateScrollBlur, { passive: true });
      updateScrollBlur();

      // Scroll reveal animations
      var reveals = document.querySelectorAll('.reveal');
      if ('IntersectionObserver' in window && !reducedMotion) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('in-view');
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12 });
        reveals.forEach(function (el) { io.observe(el); });
      } else {
        reveals.forEach(function (el) { el.classList.add('in-view'); });
      }

      // Live Countdown Timer
      if (DATA.countdownTargetIso) {
        var target = new Date(DATA.countdownTargetIso).getTime();
        var dEl = document.getElementById('cd-days');
        var hEl = document.getElementById('cd-hours');
        var mEl = document.getElementById('cd-mins');
        var sEl = document.getElementById('cd-secs');
        var noteEl = document.getElementById('countdown-note');
        function pad(n) { return String(Math.max(0, n)).padStart(2, '0'); }
        function tickCountdown() {
          if (!dEl || isNaN(target)) return;
          var diff = target - Date.now();
          if (diff <= 0) {
            dEl.textContent = '00';
            hEl.textContent = '00';
            mEl.textContent = '00';
            sEl.textContent = '00';
            if (noteEl) noteEl.textContent = 'Celebrating Together Today!';
            return;
          }
          dEl.textContent = pad(Math.floor(diff / 86400000));
          hEl.textContent = pad(Math.floor((diff % 86400000) / 3600000));
          mEl.textContent = pad(Math.floor((diff % 3600000) / 60000));
          sEl.textContent = pad(Math.floor((diff % 60000) / 1000));
        }
        tickCountdown();
        setInterval(tickCountdown, 1000);
      }

      // Gallery Lightbox
      var lb = document.getElementById('lightbox');
      var lbImg = document.getElementById('lightbox-img');
      var lbCap = document.getElementById('lightbox-cap');
      var lbIdx = 0;
      function showLightbox(idx) {
        if (!lb || !DATA.gallery.length) return;
        lbIdx = (idx + DATA.gallery.length) % DATA.gallery.length;
        var item = DATA.gallery[lbIdx];
        lbImg.src = item.url;
        lbImg.alt = item.caption || '';
        lbCap.textContent = item.caption || '';
        lb.hidden = false;
      }
      function hideLightbox() { if (lb) lb.hidden = true; }
      document.querySelectorAll('[data-gallery-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          showLightbox(Number(btn.getAttribute('data-gallery-idx') || 0));
        });
      });
      var prevBtn = document.getElementById('lb-prev');
      var nextBtn = document.getElementById('lb-next');
      var closeBtn = document.getElementById('lb-close');
      if (prevBtn) prevBtn.addEventListener('click', function () { showLightbox(lbIdx - 1); });
      if (nextBtn) nextBtn.addEventListener('click', function () { showLightbox(lbIdx + 1); });
      if (closeBtn) closeBtn.addEventListener('click', hideLightbox);
      if (lb) {
        lb.addEventListener('click', function (e) { if (e.target === lb) hideLightbox(); });
      }
      window.addEventListener('keydown', function (e) {
        if (!lb || lb.hidden) return;
        if (e.key === 'Escape') hideLightbox();
        if (e.key === 'ArrowLeft') showLightbox(lbIdx - 1);
        if (e.key === 'ArrowRight') showLightbox(lbIdx + 1);
      });

      // Audio Toggle
      var audioEl = document.getElementById('bg-audio');
      var audioBtn = document.getElementById('audio-toggle');
      var audioLbl = document.getElementById('audio-label');
      if (audioEl && audioBtn) {
        audioEl.volume = DATA.audioVolume;
        audioEl.muted = Boolean(DATA.audioMuted);
        audioBtn.addEventListener('click', function () {
          if (audioEl.paused) {
            audioEl.muted = false;
            audioEl.play().then(function () {
              audioBtn.setAttribute('aria-pressed', 'true');
              if (audioLbl) audioLbl.textContent = 'Pause Music';
            }).catch(function () {});
          } else {
            audioEl.pause();
            audioBtn.setAttribute('aria-pressed', 'false');
            if (audioLbl) audioLbl.textContent = 'Play Music';
          }
        });
      }

      // RSVP Confirmation
      var rsvpForm = document.getElementById('rsvp-form');
      var rsvpConfirm = document.getElementById('rsvp-confirmation');
      var confirmTitle = document.getElementById('rsvp-confirm-title');
      var confirmBody = document.getElementById('rsvp-confirm-body');
      var resetBtn = document.getElementById('rsvp-reset-btn');
      if (rsvpForm && rsvpConfirm) {
        rsvpForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(rsvpForm);
          var name = String(fd.get('guestName') || 'Guest');
          var guests = String(fd.get('guests') || '1');
          var att = String(fd.get('attendance') || 'Joyfully Attending');
          rsvpForm.hidden = true;
          rsvpConfirm.hidden = false;
          if (confirmTitle) confirmTitle.textContent = 'Thank you, ' + name + '!';
          if (confirmBody) confirmBody.textContent = att + ' · Party of ' + guests + '. We have noted your response.';
        });
      }
      if (resetBtn && rsvpForm && rsvpConfirm) {
        resetBtn.addEventListener('click', function () {
          rsvpConfirm.hidden = true;
          rsvpForm.hidden = false;
        });
      }

      // Animated Butterflies, Petals & Sparkles Canvas
      var canvas = document.getElementById('fx-canvas');
      if (canvas && canvas.getContext && !reducedMotion) {
        var ctx = canvas.getContext('2d');
        var cw = 0, ch = 0;
        function resize() {
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          cw = window.innerWidth;
          ch = window.innerHeight;
          canvas.width = Math.floor(cw * dpr);
          canvas.height = Math.floor(ch * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resize();
        window.addEventListener('resize', resize, { passive: true });

        var butterflies = [];
        if (DATA.showButterflies) {
          for (var i = 0; i < Math.min(30, DATA.butterflyCount || 0); i++) {
            butterflies.push({
              bx: 0.1 + Math.random() * 0.8,
              by: 0.1 + Math.random() * 0.78,
              ax: 0.05 + Math.random() * 0.08,
              ay: 0.03 + Math.random() * 0.06,
              fx: 0.22 + Math.random() * 0.4,
              fy: 0.4 + Math.random() * 0.5,
              wf: 5.5 + Math.random() * 4,
              ph: Math.random() * Math.PI * 2,
              sc: 0.65 + Math.random() * 0.7
            });
          }
        }
        var petals = [];
        if (DATA.showPetals) {
          for (var p = 0; p < 24; p++) {
            petals.push({
              x: Math.random(),
              sy: 0.035 + Math.random() * 0.05,
              amp: 0.015 + Math.random() * 0.03,
              fr: 0.5 + Math.random(),
              ph: Math.random() * Math.PI * 2,
              sz: 3.5 + Math.random() * 4.5,
              rs: (Math.random() - 0.5) * 2
            });
          }
        }
        var sparkles = [];
        if (DATA.showSparkles) {
          for (var s = 0; s < 32; s++) {
            sparkles.push({
              x: Math.random(),
              y: Math.random(),
              sz: 1.5 + Math.random() * 2.5,
              tf: 1.4 + Math.random() * 2.8,
              ds: 0.01 + Math.random() * 0.02,
              ph: Math.random() * Math.PI * 2
            });
          }
        }

        function toRgba(col, a) {
          if (!col || typeof col !== 'string') return 'rgba(89,195,255,' + a + ')';
          var c = col.trim();
          if (c.charAt(0) === '#') {
            var h = c.slice(1);
            if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
            if (h.length >= 6) {
              var r = parseInt(h.slice(0,2), 16) || 89;
              var g = parseInt(h.slice(2,4), 16) || 195;
              var bl = parseInt(h.slice(4,6), 16) || 255;
              return 'rgba(' + r + ',' + g + ',' + bl + ',' + a + ')';
            }
          }
          return col;
        }
        function drawFrame(now) {
          if (document.hidden) { requestAnimationFrame(drawFrame); return; }
          var t = now / 1000;
          ctx.clearRect(0, 0, cw, ch);

          sparkles.forEach(function (sp) {
            var sy = ((sp.y - t * sp.ds) % 1 + 1) % 1;
            var al = 0.2 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * sp.tf + sp.ph), 2);
            var g = ctx.createRadialGradient(sp.x * cw, sy * ch, 0, sp.x * cw, sy * ch, sp.sz * 3.5);
            g.addColorStop(0, 'rgba(255,247,214,' + al.toFixed(2) + ')');
            g.addColorStop(1, 'rgba(255,247,214,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sp.x * cw, sy * ch, sp.sz * 3.5, 0, Math.PI * 2);
            ctx.fill();
          });

          petals.forEach(function (pt) {
            var py = ((pt.ph / 6.283 + t * pt.sy) % 1.1) - 0.05;
            var px = pt.x + Math.sin(t * pt.fr + pt.ph) * pt.amp;
            ctx.save();
            ctx.translate(px * cw, py * ch);
            ctx.rotate(t * pt.rs + pt.ph);
            ctx.fillStyle = 'rgba(248, 224, 222, 0.5)';
            ctx.beginPath();
            ctx.ellipse(0, 0, pt.sz * 1.15, pt.sz * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          var glowAlpha = (DATA.butterflyGlow || 80) / 100;
          var speed = DATA.butterflySpeed || 1;
          butterflies.forEach(function (b) {
            var bt = t * speed;
            var x = (b.bx + Math.sin(bt * b.fx + b.ph) * b.ax) * cw;
            var y = (b.by + Math.cos(bt * b.fy + b.ph * 1.3) * b.ay) * ch;
            var flap = 0.28 + 0.72 * Math.abs(Math.sin(bt * b.wf + b.ph));
            var sz = 10 * b.sc;
            ctx.save();
            ctx.translate(x, y);
            if (glowAlpha > 0.05) {
              var halo = ctx.createRadialGradient(0, 0, 0, 0, 0, sz * 2.6);
              halo.addColorStop(0, toRgba(DATA.secondaryAccent, (0.55 * glowAlpha).toFixed(2)));
              halo.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = halo;
              ctx.beginPath();
              ctx.arc(0, 0, sz * 2.6, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = DATA.secondaryAccent;
            [-1, 1].forEach(function (side) {
              ctx.save();
              ctx.scale(side * flap, 1);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.bezierCurveTo(sz * 0.5, -sz * 0.9, sz * 1.3, -sz * 0.5, sz * 0.9, sz * 0.15);
              ctx.bezierCurveTo(sz * 0.65, sz * 0.35, sz * 0.25, sz * 0.12, 0, 0);
              ctx.fill();
              ctx.restore();
            });
            ctx.restore();
          });

          requestAnimationFrame(drawFrame);
        }
        requestAnimationFrame(drawFrame);
      }
    })();
  </script>
</body>
</html>`;
}

export function downloadStandaloneHtml(config: InvitationConfig, filename?: string): void {
  const html = buildStandaloneHtml(config);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename || buildDefaultFilename(config, 'html');
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
