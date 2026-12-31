import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import type { CoupleInfo, RsvpSettings, WeddingEvent } from '../../types/schema';

export interface RsvpSectionProps {
  rsvp: RsvpSettings;
  events: WeddingEvent[];
  couple: CoupleInfo;
}

type AttendingChoice = 'yes' | 'maybe' | 'no';

interface SubmittedResponse {
  guestName: string;
  guestCount: number;
  attending: AttendingChoice;
  selectedEvents: string[];
  message: string;
}

function sanitizeDigits(value: string): string {
  return value.replace(/[^\d]/g, '');
}

function sanitizeTel(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

export function RsvpSection({ rsvp, events, couple }: RsvpSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const [attending, setAttending] = useState<AttendingChoice>('yes');
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedResponse | null>(null);

  const phoneHref = useMemo(() => {
    const cleaned = sanitizeTel(rsvp.phone || '');
    return cleaned ? `tel:${cleaned}` : '';
  }, [rsvp.phone]);

  const whatsappHref = useMemo(() => {
    const digits = sanitizeDigits(rsvp.whatsapp || '');
    if (!digits) return '';
    const coupleLabel = [couple.groomName, couple.brideName]
      .filter((n) => n?.trim())
      .join(' & ');
    const text = encodeURIComponent(
      `Hello! Sending our RSVP for the wedding celebrations of ${coupleLabel || 'the couple'}.`,
    );
    return `https://wa.me/${digits}?text=${text}`;
  }, [rsvp.whatsapp, couple.groomName, couple.brideName]);

  const emailHref = useMemo(() => {
    const email = rsvp.email?.trim();
    if (!email) return '';
    const coupleLabel = [couple.groomName, couple.brideName]
      .filter((n) => n?.trim())
      .join(' & ');
    const subject = encodeURIComponent(
      `Wedding RSVP — ${coupleLabel || 'Celebration'}`,
    );
    return `mailto:${email}?subject=${subject}`;
  }, [rsvp.email, couple.groomName, couple.brideName]);

  if (!rsvp.enabled) return null;

  const toggleEvent = (id: string) => {
    setSelectedEventIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setError('Please enter your full name to confirm your RSVP.');
      return;
    }
    setError(null);
    const eventNames = events
      .filter((ev) => selectedEventIds.includes(ev.id))
      .map((ev) => ev.name);
    setSubmitted({
      guestName: trimmedName,
      guestCount: Math.max(1, Math.min(20, Number(guestCount) || 1)),
      attending,
      selectedEvents: eventNames,
      message: message.trim(),
    });
  };

  const resetForm = () => {
    setSubmitted(null);
    setFormOpen(true);
    setError(null);
  };

  return (
    <section className="inv-section" aria-label="RSVP and Contact">
      <div className="inv-surface-card inv-ornament-card inv-rsvp-card">
        <p className="inv-eyebrow">With Warmest Regards</p>
        <h2 className="inv-section-title" style={{ marginTop: '0.3rem' }}>
          Kindly RSVP
        </h2>
        <div className="inv-divider" aria-hidden="true" style={{ marginTop: '0.85rem' }}>
          <span className="inv-divider-diamond" />
        </div>

        {rsvp.deadline?.trim() && (() => {
          const trimmedDeadline = rsvp.deadline.trim();
          const hasPrefix = /^(please|kindly)\s+respond\s+by\b/i.test(trimmedDeadline);
          return (
            <p className="inv-rsvp-deadline">
              <CalendarCheck size={15} aria-hidden="true" />
              <span>{hasPrefix ? trimmedDeadline : `Please respond by ${trimmedDeadline}`}</span>
            </p>
          );
        })()}

        {rsvp.note?.trim() && <p className="inv-rsvp-note">{rsvp.note}</p>}

        <div className="inv-rsvp-actions">
          <button
            type="button"
            className="inv-btn inv-btn-primary"
            onClick={() => {
              setSubmitted(null);
              setFormOpen((prev) => !prev);
            }}
            aria-expanded={formOpen && !submitted}
          >
            <Send size={15} aria-hidden="true" />
            <span>{formOpen && !submitted ? 'Hide RSVP Form' : 'Respond Online'}</span>
          </button>

          {phoneHref && (
            <a href={phoneHref} className="inv-btn">
              <Phone size={15} aria-hidden="true" />
              <span>Call Family</span>
            </a>
          )}

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inv-btn inv-btn-whatsapp"
            >
              <MessageCircle size={15} aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          )}

          {emailHref && (
            <a href={emailHref} className="inv-btn">
              <Mail size={15} aria-hidden="true" />
              <span>Email</span>
            </a>
          )}
        </div>

        {submitted ? (
          <div className="inv-rsvp-confirmation" role="status" aria-live="polite">
            <CheckCircle2 size={28} style={{ color: 'var(--inv-primary)' }} aria-hidden="true" />
            <h3 className="inv-rsvp-confirm-title">Thank You, {submitted.guestName}</h3>
            <p className="inv-rsvp-confirm-text">
              {submitted.attending === 'yes' &&
                `We are delighted to welcome you (${submitted.guestCount} ${submitted.guestCount === 1 ? 'guest' : 'guests'}).`}
              {submitted.attending === 'maybe' &&
                `We have noted your tentative response for ${submitted.guestCount} ${submitted.guestCount === 1 ? 'guest' : 'guests'}.`}
              {submitted.attending === 'no' &&
                'Thank you for letting us know. You will be warmly missed.'}
            </p>
            {submitted.selectedEvents.length > 0 && submitted.attending !== 'no' && (
              <p className="inv-rsvp-confirm-text" style={{ color: 'var(--inv-text-muted)' }}>
                Events: {submitted.selectedEvents.join(', ')}
              </p>
            )}
            <p
              className="inv-rsvp-confirm-text"
              style={{ color: 'var(--inv-text-muted)', fontSize: '0.78rem' }}
            >
              Saved locally in this preview. Use Call or WhatsApp above to notify the hosts directly.
            </p>
            <button
              type="button"
              className="inv-btn"
              onClick={resetForm}
              style={{ marginTop: '0.4rem' }}
            >
              Update Response
            </button>
          </div>
        ) : (
          formOpen && (
            <div className="inv-rsvp-form-wrap">
              <form className="inv-rsvp-form" onSubmit={handleSubmit} noValidate>
                <div className="inv-field">
                  <label htmlFor="inv-rsvp-name" className="inv-label">
                    Full Name
                  </label>
                  <input
                    id="inv-rsvp-name"
                    type="text"
                    className="inv-input"
                    placeholder="Your name or family name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    required
                  />
                </div>

                <div className="inv-field">
                  <label htmlFor="inv-rsvp-guests" className="inv-label">
                    Number of Guests
                  </label>
                  <select
                    id="inv-rsvp-guests"
                    className="inv-select"
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="inv-field inv-field-full">
                  <span className="inv-label">Will you be attending?</span>
                  <div className="inv-radio-row" role="radiogroup" aria-label="Attendance status">
                    {(
                      [
                        { value: 'yes', label: 'Joyfully Accepts' },
                        { value: 'maybe', label: 'Tentative' },
                        { value: 'no', label: 'Regretfully Declines' },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.value}
                        className={`inv-choice-pill ${attending === opt.value ? 'is-active' : ''}`}
                      >
                        <input
                          type="radio"
                          name="inv-rsvp-attending"
                          value={opt.value}
                          checked={attending === opt.value}
                          onChange={() => setAttending(opt.value)}
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {events.length > 0 && attending !== 'no' && (
                  <div className="inv-field inv-field-full">
                    <span className="inv-label">Events Attending</span>
                    <div className="inv-events-check-grid">
                      {events.map((ev) => (
                        <label key={ev.id} className="inv-check-item">
                          <input
                            type="checkbox"
                            checked={selectedEventIds.includes(ev.id)}
                            onChange={() => toggleEvent(ev.id)}
                          />
                          <span>{ev.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="inv-field inv-field-full">
                  <label htmlFor="inv-rsvp-message" className="inv-label">
                    Blessings or Message (Optional)
                  </label>
                  <textarea
                    id="inv-rsvp-message"
                    className="inv-textarea"
                    placeholder="Share wishes, arrival details, or dietary preferences..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                {error && (
                  <div
                    className="inv-field-full"
                    role="alert"
                    style={{ color: '#fca5a5', fontSize: '0.85rem' }}
                  >
                    {error}
                  </div>
                )}

                <div className="inv-field-full" style={{ display: 'flex', justifyContent: 'center' }}>
                  <button type="submit" className="inv-btn inv-btn-primary">
                    <Send size={15} aria-hidden="true" />
                    <span>Confirm RSVP</span>
                  </button>
                </div>
              </form>
            </div>
          )
        )}
      </div>
    </section>
  );
}

export default RsvpSection;
