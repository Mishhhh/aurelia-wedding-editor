import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Images,
  MailCheck,
  Music,
  Plus,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AudioSettings,
  GalleryItem,
  RsvpSettings,
} from '../../types/schema';

export interface MediaAudioTabProps {
  gallery: GalleryItem[];
  onSetGallery: (gallery: GalleryItem[]) => void;
  rsvp: RsvpSettings;
  onUpdateRsvp: (partial: Partial<RsvpSettings>) => void;
  audio: AudioSettings;
  onUpdateAudio: (partial: Partial<AudioSettings>) => void;
}

function makeGalleryId(): string {
  return `gal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function rangeBg(value: number, min: number, max: number): React.CSSProperties {
  const pct = ((value - min) / (max - min)) * 100;
  return { '--range-pct': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties;
}

async function compressImageToDataUrl(file: File, maxDim = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(String(reader.result));
        }
      };
      img.onerror = () => reject(new Error('Could not decode image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export const MediaAudioTab: React.FC<MediaAudioTabProps> = ({
  gallery,
  onSetGallery,
  rsvp,
  onUpdateRsvp,
  audio,
  onUpdateAudio,
}) => {
  const [urlDraft, setUrlDraft] = useState('');
  const [captionDraft, setCaptionDraft] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [audioNotice, setAudioNotice] = useState('');

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setMediaError('');
    const additions: GalleryItem[] = [];

    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) {
        setMediaError('Only image files can be added to the photo gallery.');
        continue;
      }
      try {
        const dataUrl = await compressImageToDataUrl(file);
        additions.push({
          id: makeGalleryId(),
          url: dataUrl,
          caption: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
          type: 'image',
        });
      } catch {
        setMediaError(`Failed to process ${file.name}.`);
      }
    }

    if (additions.length > 0) {
      onSetGallery([...gallery, ...additions]);
    }
  };

  const handleAddUrlPhoto = () => {
    const url = urlDraft.trim();
    if (!url) return;
    setMediaError('');
    onSetGallery([
      ...gallery,
      {
        id: makeGalleryId(),
        url,
        caption: captionDraft.trim() || 'Wedding moment',
        type: 'image',
      },
    ]);
    setUrlDraft('');
    setCaptionDraft('');
  };

  const handleMovePhoto = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onSetGallery(next);
  };

  const handleUpdateCaption = (id: string, caption: string) => {
    onSetGallery(
      gallery.map((item) => (item.id === id ? { ...item, caption } : item))
    );
  };

  const handleDeletePhoto = (id: string) => {
    onSetGallery(gallery.filter((item) => item.id !== id));
  };

  const handleAudioUpload = (file: File | null | undefined) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    onUpdateAudio({
      url: objectUrl,
      trackName: file.name.replace(/\.[^.]+$/, ''),
      enabled: true,
      muted: false,
    });
    setAudioNotice(
      'Local audio file loaded for this browser session. For shared links, paste a hosted MP3 URL below.'
    );
  };

  return (
    <div className="ins-pane">
      {/* Photo Gallery Manager */}
      <section className="ins-section" aria-labelledby="ins-gallery-heading">
        <div className="ins-section-head">
          <h3 id="ins-gallery-heading" className="ins-section-title">
            <Images size={14} aria-hidden="true" />
            Photo Gallery
          </h3>
          <span className="ins-value-badge">{gallery.length} photos</span>
        </div>

        <label className="ins-dropzone" htmlFor="ins-gallery-upload">
          <Upload size={17} aria-hidden="true" />
          <span>Upload Photos (auto-compressed)</span>
          <span className="ins-hint">JPG, PNG, or WebP · Multi-select supported</span>
          <input
            id="ins-gallery-upload"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              void handleGalleryUpload(e.target.files);
              e.target.value = '';
            }}
          />
        </label>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-photo-url">
            <span>Or Add Image URL</span>
          </label>
          <input
            id="ins-photo-url"
            type="url"
            className="ins-input"
            value={urlDraft}
            placeholder="https://example.com/photo.jpg"
            onChange={(e) => setUrlDraft(e.target.value)}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-photo-caption">
            <span>Caption</span>
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="ins-photo-caption"
              type="text"
              className="ins-input"
              value={captionDraft}
              placeholder="Under the golden lanterns"
              onChange={(e) => setCaptionDraft(e.target.value)}
            />
            <button
              type="button"
              className="ins-btn ins-btn--primary"
              disabled={!urlDraft.trim()}
              onClick={handleAddUrlPhoto}
            >
              <Plus size={14} aria-hidden="true" />
              Add
            </button>
          </div>
        </div>

        {mediaError && (
          <div className="ins-alert ins-alert--error" role="alert">
            <AlertTriangle size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{mediaError}</span>
          </div>
        )}

        {gallery.length > 0 && (
          <div className="ins-gallery-list">
            {gallery.map((item, idx) => (
              <div key={item.id} className="ins-gallery-item">
                <img
                  src={item.url}
                  alt={item.caption || `Gallery photo ${idx + 1}`}
                  className="ins-gallery-thumb"
                />
                <div className="ins-gallery-fields">
                  <input
                    type="text"
                    className="ins-input"
                    style={{ minHeight: 34, fontSize: 12 }}
                    value={item.caption}
                    aria-label={`Caption for photo ${idx + 1}`}
                    onChange={(e) => handleUpdateCaption(item.id, e.target.value)}
                  />
                  <div className="ins-gallery-controls">
                    <button
                      type="button"
                      className="ins-icon-btn"
                      aria-label={`Move photo ${idx + 1} up`}
                      disabled={idx === 0}
                      onClick={() => handleMovePhoto(idx, -1)}
                    >
                      <ArrowUp size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="ins-icon-btn"
                      aria-label={`Move photo ${idx + 1} down`}
                      disabled={idx === gallery.length - 1}
                      onClick={() => handleMovePhoto(idx, 1)}
                    >
                      <ArrowDown size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="ins-icon-btn ins-icon-btn--danger"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() => handleDeletePhoto(item.id)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RSVP Configuration */}
      <section className="ins-section" aria-labelledby="ins-rsvp-heading">
        <div className="ins-section-head">
          <h3 id="ins-rsvp-heading" className="ins-section-title">
            <MailCheck size={14} aria-hidden="true" />
            RSVP &amp; Contact
          </h3>
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Enable RSVP Form</span>
            <span className="ins-toggle-sub">Allow guests to confirm attendance inline</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={rsvp.enabled}
            aria-label="Toggle RSVP form"
            className="ins-switch"
            onClick={() => onUpdateRsvp({ enabled: !rsvp.enabled })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-rsvp-deadline">
            <span>RSVP Deadline</span>
          </label>
          <input
            id="ins-rsvp-deadline"
            type="text"
            className="ins-input"
            value={rsvp.deadline}
            placeholder="Kindly respond by January 25, 2027"
            onChange={(e) => onUpdateRsvp({ deadline: e.target.value })}
          />
        </div>

        <div className="ins-field-row">
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-rsvp-phone">
              <span>Phone (tel:)</span>
            </label>
            <input
              id="ins-rsvp-phone"
              type="tel"
              className="ins-input"
              value={rsvp.phone}
              placeholder="+91 98000 00000"
              onChange={(e) => onUpdateRsvp({ phone: e.target.value })}
            />
          </div>
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-rsvp-wa">
              <span>WhatsApp</span>
            </label>
            <input
              id="ins-rsvp-wa"
              type="tel"
              className="ins-input"
              value={rsvp.whatsapp}
              placeholder="+919800000000"
              onChange={(e) => onUpdateRsvp({ whatsapp: e.target.value })}
            />
          </div>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-rsvp-email">
            <span>Email Address</span>
          </label>
          <input
            id="ins-rsvp-email"
            type="email"
            className="ins-input"
            value={rsvp.email}
            placeholder="rsvp@example.com"
            onChange={(e) => onUpdateRsvp({ email: e.target.value })}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-rsvp-note">
            <span>RSVP Note</span>
          </label>
          <textarea
            id="ins-rsvp-note"
            className="ins-textarea"
            rows={2}
            value={rsvp.note}
            onChange={(e) => onUpdateRsvp({ note: e.target.value })}
          />
        </div>
      </section>

      {/* Background Audio */}
      <section className="ins-section" aria-labelledby="ins-audio-heading">
        <div className="ins-section-head">
          <h3 id="ins-audio-heading" className="ins-section-title">
            <Music size={14} aria-hidden="true" />
            Background Music
          </h3>
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Enable Audio Player</span>
            <span className="ins-toggle-sub">Shows floating mute/play control on invite</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={audio.enabled}
            aria-label="Toggle background audio player"
            className="ins-switch"
            onClick={() => onUpdateAudio({ enabled: !audio.enabled })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        <label className="ins-dropzone" htmlFor="ins-audio-upload">
          <Upload size={17} aria-hidden="true" />
          <span>Upload Audio Track</span>
          <span className="ins-hint">.mp3, .wav, .m4a, or .ogg</span>
          <input
            id="ins-audio-upload"
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.ogg"
            onChange={(e) => {
              handleAudioUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>

        {audioNotice && (
          <div className="ins-alert ins-alert--info" role="status">
            <span>{audioNotice}</span>
          </div>
        )}

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-audio-url">
            <span>Audio URL</span>
          </label>
          <input
            id="ins-audio-url"
            type="url"
            className="ins-input ins-mono"
            value={audio.url}
            placeholder="https://example.com/shehnai.mp3"
            onChange={(e) => onUpdateAudio({ url: e.target.value })}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-audio-name">
            <span>Track Label</span>
          </label>
          <input
            id="ins-audio-name"
            type="text"
            className="ins-input"
            value={audio.trackName}
            placeholder="Ambient Royal Strings"
            onChange={(e) => onUpdateAudio({ trackName: e.target.value })}
          />
        </div>

        <div className="ins-btn-row">
          <button
            type="button"
            className="ins-btn ins-btn--sm"
            onClick={() => onUpdateAudio({ muted: !audio.muted })}
          >
            {audio.muted ? (
              <VolumeX size={14} aria-hidden="true" />
            ) : (
              <Volume2 size={14} aria-hidden="true" />
            )}
            {audio.muted ? 'Muted' : 'Sound On'}
          </button>
          <div className="ins-field" style={{ flex: 1 }}>
            <label className="ins-label" htmlFor="ins-audio-vol">
              <span>Volume</span>
              <span className="ins-value-badge">{audio.volume}%</span>
            </label>
            <input
              id="ins-audio-vol"
              type="range"
              className="ins-range"
              min={0}
              max={100}
              step={1}
              value={audio.volume}
              style={rangeBg(audio.volume, 0, 100)}
              onChange={(e) => onUpdateAudio({ volume: Number(e.target.value) })}
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default MediaAudioTab;
