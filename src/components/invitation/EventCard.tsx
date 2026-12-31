import { Calendar, Clock, ExternalLink, MapPin, Shirt } from 'lucide-react';
import type { WeddingEvent } from '../../types/schema';
import { getRelativeLuminance, hexToRgb } from '../../utils/contrast';

export interface EventCardProps {
  event: WeddingEvent;
  index: number;
}

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function EventCard({ event, index }: EventCardProps) {
  const accent = event.badgeColor?.trim() || '#e6c27a';
  const rgb = hexToRgb(accent);
  const isDarkAccent = rgb ? getRelativeLuminance(rgb) < 0.16 : false;
  const badgeText = isDarkAccent ? '#f8f4ea' : accent;
  const badgeBg = rgb
    ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDarkAccent ? 0.55 : 0.14})`
    : 'rgba(230, 194, 122, 0.14)';
  const badgeBorder = rgb
    ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDarkAccent ? 0.85 : 0.62})`
    : 'var(--inv-primary)';
  const timeRange = [event.startTime?.trim(), event.endTime?.trim()]
    .filter(Boolean)
    .join(' – ');
  const mapsOk = isSafeExternalUrl(event.mapsUrl || '');

  return (
    <article className="inv-surface-card inv-event-card">
      <span
        className="inv-event-accent-bar"
        aria-hidden="true"
        style={{ background: accent }}
      />

      <div className="inv-event-top">
        <span className="inv-event-index">
          Event {String(index + 1).padStart(2, '0')}
        </span>

        {event.dressCode?.trim() && (
          <span
            className="inv-event-badge"
            style={{
              color: badgeText,
              backgroundColor: badgeBg,
              borderColor: badgeBorder,
            }}
            title={`Dress code: ${event.dressCode}`}
          >
            <Shirt size={12} aria-hidden="true" />
            <span>{event.dressCode}</span>
          </span>
        )}
      </div>

      <h3 className="inv-event-name">{event.name || 'Celebration Event'}</h3>

      <div className="inv-event-meta-list">
        {event.dateDay?.trim() && (
          <div className="inv-event-meta-row">
            <Calendar size={15} className="inv-event-meta-icon" aria-hidden="true" />
            <span>{event.dateDay}</span>
          </div>
        )}

        {timeRange && (
          <div className="inv-event-meta-row">
            <Clock size={15} className="inv-event-meta-icon" aria-hidden="true" />
            <span>{timeRange}</span>
          </div>
        )}

        {(event.venueName?.trim() || event.venueAddress?.trim()) && (
          <div className="inv-event-meta-row">
            <MapPin size={15} className="inv-event-meta-icon" aria-hidden="true" />
            <div>
              {event.venueName?.trim() && (
                <div className="inv-event-venue-name">{event.venueName}</div>
              )}
              {event.venueAddress?.trim() && (
                <div className="inv-event-venue-addr">{event.venueAddress}</div>
              )}
            </div>
          </div>
        )}
      </div>

      {event.description?.trim() && (
        <p className="inv-event-desc">{event.description}</p>
      )}

      {mapsOk && (
        <div className="inv-event-actions">
          <a
            href={event.mapsUrl.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="inv-btn"
          >
            <MapPin size={14} aria-hidden="true" />
            <span>Open in Maps</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}

export default EventCard;
