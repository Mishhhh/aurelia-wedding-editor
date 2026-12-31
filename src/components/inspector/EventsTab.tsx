import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarHeart,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import type { WeddingEvent } from '../../types/schema';

export interface EventsTabProps {
  events: WeddingEvent[];
  onSetEvents: (events: WeddingEvent[]) => void;
}

const EVENT_PRESETS: {
  label: string;
  template: Omit<WeddingEvent, 'id'>;
}[] = [
  {
    label: 'Haldi',
    template: {
      name: 'Haldi',
      dateDay: 'Event Date & Time',
      startTime: '10:00 AM',
      endTime: '01:00 PM',
      venueName: 'Sunlit Courtyard Lawn',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Marigold Yellow & Ivory',
      badgeColor: '#f5b942',
      description:
        'Turmeric blessings, marigold showers, folk melodies, and sunlit warmth.',
    },
  },
  {
    label: 'Mehndi',
    template: {
      name: 'Mehndi',
      dateDay: 'Event Date & Time',
      startTime: '03:00 PM',
      endTime: '06:00 PM',
      venueName: 'Garden Pavilion Terrace',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Emerald & Pastel Festive',
      badgeColor: '#34c49c',
      description:
        'Intricate henna artistry, acoustic sitar, fresh chai, and garden lounges.',
    },
  },
  {
    label: 'Sangeet',
    template: {
      name: 'Sangeet',
      dateDay: 'Event Date & Time',
      startTime: '07:30 PM',
      endTime: '11:30 PM',
      venueName: 'Grand Starlight Ballroom',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Royal Indigo & Shimmer',
      badgeColor: '#59c3ff',
      description:
        'An evening of music, dance performances, cocktails, and celebration.',
    },
  },
  {
    label: 'Baraat',
    template: {
      name: 'Baraat',
      dateDay: 'Event Date & Time',
      startTime: '05:00 PM',
      endTime: '06:30 PM',
      venueName: 'Heritage Forecourt Gate',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Regal Traditional',
      badgeColor: '#e6c27a',
      description:
        'A joyful royal procession accompanied by dhol rhythms and floral garlands.',
    },
  },
  {
    label: 'Pheras',
    template: {
      name: 'Pheras',
      dateDay: 'Event Date & Time',
      startTime: '07:00 PM',
      endTime: '09:00 PM',
      venueName: 'Floral Stone Mandap',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Classic Silk & Gold',
      badgeColor: '#f08c7d',
      description:
        'Sacred vows exchanged beneath the illuminated archway and starry sky.',
    },
  },
  {
    label: 'Reception',
    template: {
      name: 'Reception',
      dateDay: 'Event Date & Time',
      startTime: '08:00 PM',
      endTime: '11:30 PM',
      venueName: 'Lakeside Royal Banquet',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Black Tie / Formal Indian',
      badgeColor: '#c39bff',
      description:
        'A candlelit celebratory dinner raising a toast to the newlyweds.',
    },
  },
  {
    label: 'Custom',
    template: {
      name: 'New Celebration',
      dateDay: 'Event Date & Time',
      startTime: '06:00 PM',
      endTime: '09:00 PM',
      venueName: 'Celebration Venue',
      venueAddress: 'Venue Address & Maps URL',
      mapsUrl: 'https://maps.google.com',
      dressCode: 'Festive Attire',
      badgeColor: '#e6c27a',
      description: 'Join us to celebrate this special chapter together.',
    },
  },
];

function makeEventId(): string {
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed);
}

export const EventsTab: React.FC<EventsTabProps> = ({
  events,
  onSetEvents,
}) => {
  const [openId, setOpenId] = useState<string | null>(events[0]?.id ?? null);

  const handleAddPreset = (template: Omit<WeddingEvent, 'id'>) => {
    const newEvent: WeddingEvent = { ...template, id: makeEventId() };
    onSetEvents([...events, newEvent]);
    setOpenId(newEvent.id);
  };

  const handleUpdate = (id: string, patch: Partial<WeddingEvent>) => {
    onSetEvents(events.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= events.length) return;
    const next = [...events];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onSetEvents(next);
  };

  const handleDuplicate = (index: number) => {
    const source = events[index];
    const copy: WeddingEvent = {
      ...source,
      id: makeEventId(),
      name: `${source.name} (Copy)`,
    };
    const next = [...events];
    next.splice(index + 1, 0, copy);
    onSetEvents(next);
    setOpenId(copy.id);
  };

  const handleDelete = (id: string) => {
    const next = events.filter((ev) => ev.id !== id);
    onSetEvents(next);
    if (openId === id) {
      setOpenId(next[0]?.id ?? null);
    }
  };

  return (
    <div className="ins-pane">
      {/* Quick Add */}
      <section className="ins-section" aria-labelledby="ins-add-event-heading">
        <div className="ins-section-head">
          <h3 id="ins-add-event-heading" className="ins-section-title">
            <Plus size={14} aria-hidden="true" />
            Quick-Add Function
          </h3>
          <span className="ins-value-badge">{events.length} total</span>
        </div>
        <div className="ins-chip-row">
          {EVENT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="ins-chip"
              onClick={() => handleAddPreset(preset.template)}
            >
              + {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Accordion List */}
      <section className="ins-section" aria-labelledby="ins-events-list-heading">
        <div className="ins-section-head">
          <h3 id="ins-events-list-heading" className="ins-section-title">
            <CalendarHeart size={14} aria-hidden="true" />
            Wedding Schedule
          </h3>
        </div>

        {events.length === 0 ? (
          <p className="ins-hint">
            No events added yet. Tap any quick-add button above to build your schedule.
          </p>
        ) : (
          <div className="ins-accordion-list">
            {events.map((ev, index) => {
              const isOpen = openId === ev.id;
              return (
                <div
                  key={ev.id}
                  className={`ins-event-card ${
                    isOpen ? 'ins-event-card--open' : ''
                  }`}
                >
                  <div className="ins-event-header">
                    <button
                      type="button"
                      className="ins-event-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`ins-event-body-${ev.id}`}
                      onClick={() => setOpenId(isOpen ? null : ev.id)}
                    >
                      <span
                        className="ins-event-dot"
                        style={{ backgroundColor: ev.badgeColor }}
                        aria-hidden="true"
                      />
                      <span className="ins-event-summary">
                        <span className="ins-event-name">
                          {ev.name || 'Untitled Event'}
                        </span>
                        <span className="ins-event-meta">
                          {ev.startTime}
                          {ev.endTime ? ` – ${ev.endTime}` : ''} · {ev.venueName || 'Venue'}
                        </span>
                      </span>
                      {isOpen ? (
                        <ChevronUp size={16} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div id={`ins-event-body-${ev.id}`} className="ins-event-body">
                      <div className="ins-field-row">
                        <div className="ins-field">
                          <label className="ins-label" htmlFor={`ev-name-${ev.id}`}>
                            <span>Event Name</span>
                          </label>
                          <input
                            id={`ev-name-${ev.id}`}
                            type="text"
                            className="ins-input"
                            value={ev.name}
                            onChange={(e) =>
                              handleUpdate(ev.id, { name: e.target.value })
                            }
                          />
                        </div>
                        <div className="ins-field">
                          <label className="ins-label" htmlFor={`ev-color-${ev.id}`}>
                            <span>Badge Color</span>
                          </label>
                          <div className="ins-color-control">
                            <input
                              id={`ev-color-${ev.id}`}
                              type="color"
                              className="ins-color-native"
                              value={
                                /^#[0-9a-fA-F]{6}$/.test(ev.badgeColor)
                                  ? ev.badgeColor
                                  : '#e6c27a'
                              }
                              onChange={(e) =>
                                handleUpdate(ev.id, { badgeColor: e.target.value })
                              }
                            />
                            <input
                              type="text"
                              className="ins-color-hex"
                              aria-label="Badge color hex"
                              value={ev.badgeColor}
                              onChange={(e) =>
                                handleUpdate(ev.id, { badgeColor: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div className="ins-field">
                        <label className="ins-label" htmlFor={`ev-date-${ev.id}`}>
                          <span>Date &amp; Day</span>
                        </label>
                        <input
                          id={`ev-date-${ev.id}`}
                          type="text"
                          className="ins-input"
                          value={ev.dateDay}
                          placeholder="Saturday, February 13, 2027"
                          onChange={(e) =>
                            handleUpdate(ev.id, { dateDay: e.target.value })
                          }
                        />
                      </div>

                      <div className="ins-field-row">
                        <div className="ins-field">
                          <label className="ins-label" htmlFor={`ev-start-${ev.id}`}>
                            <span>Start Time</span>
                          </label>
                          <input
                            id={`ev-start-${ev.id}`}
                            type="text"
                            className="ins-input"
                            value={ev.startTime}
                            placeholder="10:00 AM"
                            onChange={(e) =>
                              handleUpdate(ev.id, { startTime: e.target.value })
                            }
                          />
                        </div>
                        <div className="ins-field">
                          <label className="ins-label" htmlFor={`ev-end-${ev.id}`}>
                            <span>End Time</span>
                          </label>
                          <input
                            id={`ev-end-${ev.id}`}
                            type="text"
                            className="ins-input"
                            value={ev.endTime}
                            placeholder="01:00 PM"
                            onChange={(e) =>
                              handleUpdate(ev.id, { endTime: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      <div className="ins-field">
                        <label className="ins-label" htmlFor={`ev-venue-${ev.id}`}>
                          <span>Venue Name</span>
                        </label>
                        <input
                          id={`ev-venue-${ev.id}`}
                          type="text"
                          className="ins-input"
                          value={ev.venueName}
                          onChange={(e) =>
                            handleUpdate(ev.id, { venueName: e.target.value })
                          }
                        />
                      </div>

                      <div className="ins-field">
                        <label className="ins-label" htmlFor={`ev-addr-${ev.id}`}>
                          <span>Full Street Address</span>
                        </label>
                        <textarea
                          id={`ev-addr-${ev.id}`}
                          className="ins-textarea"
                          rows={2}
                          value={ev.venueAddress}
                          onChange={(e) =>
                            handleUpdate(ev.id, { venueAddress: e.target.value })
                          }
                        />
                      </div>

                      <div className="ins-field">
                        <label className="ins-label" htmlFor={`ev-maps-${ev.id}`}>
                          <span>Google Maps URL</span>
                          {isSafeUrl(ev.mapsUrl) && (
                            <a
                              href={ev.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ins-btn ins-btn--ghost"
                            >
                              Test Link
                              <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          )}
                        </label>
                        <input
                          id={`ev-maps-${ev.id}`}
                          type="url"
                          className="ins-input ins-mono"
                          value={ev.mapsUrl}
                          placeholder="https://maps.google.com/?q=..."
                          onChange={(e) =>
                            handleUpdate(ev.id, { mapsUrl: e.target.value })
                          }
                        />
                      </div>

                      <div className="ins-field">
                        <label className="ins-label" htmlFor={`ev-dress-${ev.id}`}>
                          <span>Dress Code</span>
                        </label>
                        <input
                          id={`ev-dress-${ev.id}`}
                          type="text"
                          className="ins-input"
                          value={ev.dressCode}
                          placeholder="Royal Indigo & Gold"
                          onChange={(e) =>
                            handleUpdate(ev.id, { dressCode: e.target.value })
                          }
                        />
                      </div>

                      <div className="ins-field">
                        <label className="ins-label" htmlFor={`ev-desc-${ev.id}`}>
                          <span>Description</span>
                        </label>
                        <textarea
                          id={`ev-desc-${ev.id}`}
                          className="ins-textarea"
                          rows={2}
                          value={ev.description}
                          onChange={(e) =>
                            handleUpdate(ev.id, { description: e.target.value })
                          }
                        />
                      </div>

                      <div className="ins-event-actions">
                        <div className="ins-event-action-group">
                          <button
                            type="button"
                            className="ins-icon-btn"
                            title="Move Up"
                            aria-label={`Move ${ev.name} up`}
                            disabled={index === 0}
                            onClick={() => handleMove(index, -1)}
                          >
                            <ArrowUp size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="ins-icon-btn"
                            title="Move Down"
                            aria-label={`Move ${ev.name} down`}
                            disabled={index === events.length - 1}
                            onClick={() => handleMove(index, 1)}
                          >
                            <ArrowDown size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="ins-icon-btn"
                            title="Duplicate"
                            aria-label={`Duplicate ${ev.name}`}
                            onClick={() => handleDuplicate(index)}
                          >
                            <Copy size={14} aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="ins-btn ins-btn--sm ins-btn--danger"
                          aria-label={`Delete ${ev.name}`}
                          onClick={() => handleDelete(ev.id)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default EventsTab;
