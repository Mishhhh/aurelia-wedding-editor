import React, { useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  DeviceFrame,
  SceneSettings,
  SceneSource,
  TransitionType,
} from '../../types/schema';

export interface BackgroundMotionTabProps {
  scene: SceneSettings;
  deviceFrame: DeviceFrame;
  onUpdateScene: (partial: Partial<SceneSettings>) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  currentTime: number;
  onSeek: (t: number) => void;
  onRestart: () => void;
}

const SOURCE_OPTIONS: { value: SceneSource; label: string }[] = [
  { value: 'generated', label: 'Generated Royal Archway' },
  { value: 'video', label: 'intro.mp4 Video Layer' },
  { value: 'custom-image', label: 'Custom Upload Image' },
  { value: 'custom-video', label: 'Custom Upload Video' },
  { value: 'fallback-svg', label: 'Layered SVG Archway' },
];

const TRANSITION_OPTIONS: { value: TransitionType; label: string }[] = [
  { value: 'fade', label: 'Fade' },
  { value: 'zoom-through', label: 'Zoom Through Archway' },
  { value: 'slide', label: 'Slide' },
];

const FOCAL_PRESETS = [
  { label: 'Center', x: 50, y: 50 },
  { label: 'Archway Top', x: 50, y: 24 },
  { label: 'Pavilion Low', x: 50, y: 74 },
];

function rangeBg(value: number, min: number, max: number): React.CSSProperties {
  const pct = ((value - min) / (max - min)) * 100;
  return { '--range-pct': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const BackgroundMotionTab: React.FC<BackgroundMotionTabProps> = ({
  scene,
  deviceFrame,
  onUpdateScene,
  isPlaying,
  onTogglePlay,
  currentTime,
  onSeek,
  onRestart,
}) => {
  const [uploadWarning, setUploadWarning] = useState<string>('');
  const [dragging, setDragging] = useState(false);

  const handleMediaFile = (file: File | null | undefined) => {
    if (!file) return;
    setUploadWarning('');

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setUploadWarning('Please choose a valid image (JPG/PNG/WebP) or video (MP4/WebM) file.');
      return;
    }

    if (isVideo) {
      const objectUrl = URL.createObjectURL(file);
      onUpdateScene({
        source: 'custom-video',
        customMediaUrl: objectUrl,
        customMediaName: file.name,
      });
      setUploadWarning(
        'Custom videos stay active for this session (too large for browser localStorage). Re-upload after page refresh if needed.'
      );
      return;
    }

    // Image upload -> Data URL for persistence when small enough
    const maxPersistBytes = 2 * 1024 * 1024;
    if (file.size > maxPersistBytes) {
      const objectUrl = URL.createObjectURL(file);
      onUpdateScene({
        source: 'custom-image',
        customMediaUrl: objectUrl,
        customMediaName: file.name,
      });
      setUploadWarning(
        `Large image (${(file.size / (1024 * 1024)).toFixed(1)} MB) loaded for this session only so localStorage doesn't overflow.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateScene({
          source: 'custom-image',
          customMediaUrl: reader.result,
          customMediaName: file.name,
        });
      }
    };
    reader.onerror = () => {
      setUploadWarning('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleClearCustomMedia = () => {
    if (scene.customMediaUrl.startsWith('blob:')) {
      URL.revokeObjectURL(scene.customMediaUrl);
    }
    setUploadWarning('');
    onUpdateScene({
      customMediaUrl: '',
      customMediaName: '',
      source: 'generated',
    });
  };

  const applyFocalPreset = (x: number, y: number, target: 'desktop' | 'mobile') => {
    if (target === 'mobile') {
      onUpdateScene({ mobileFocalX: x, mobileFocalY: y });
    } else {
      onUpdateScene({ focalX: x, focalY: y });
    }
  };

  return (
    <div className="ins-pane">
      {/* Scene Source */}
      <section className="ins-section" aria-labelledby="ins-source-heading">
        <div className="ins-section-head">
          <h3 id="ins-source-heading" className="ins-section-title">
            <ImageIcon size={14} aria-hidden="true" />
            Scene Backdrop Source
          </h3>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-scene-source">
            <span>Active Layer</span>
          </label>
          <select
            id="ins-scene-source"
            className="ins-select"
            value={scene.source}
            onChange={(e) =>
              onUpdateScene({ source: e.target.value as SceneSource })
            }
          >
            {SOURCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {scene.source === 'video' && (
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-video-url">
              <span>Video Layer URL</span>
            </label>
            <input
              id="ins-video-url"
              type="text"
              className="ins-input ins-mono"
              value={scene.videoUrl}
              placeholder="/intro.mp4"
              onChange={(e) => onUpdateScene({ videoUrl: e.target.value })}
            />
            <p className="ins-hint">
              Automatically falls back to the layered SVG royal archway if{' '}
              <code>{scene.videoUrl || '/intro.mp4'}</code> is unavailable.
            </p>
          </div>
        )}

        <div
          className={`ins-dropzone ${dragging ? 'ins-dropzone--drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleMediaFile(e.dataTransfer.files?.[0]);
          }}
        >
          <Upload size={18} aria-hidden="true" />
          <span>Upload Custom Image or Video</span>
          <span className="ins-hint">JPG, PNG, WebP, MP4, or WebM</span>
          <input
            id="ins-custom-media-upload"
            type="file"
            accept="image/*,video/*"
            aria-label="Upload custom background image or video"
            onChange={(e) => {
              handleMediaFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {scene.customMediaName && (
          <div className="ins-file-badge">
            <span className="ins-file-name" title={scene.customMediaName}>
              {scene.customMediaName}
            </span>
            <button
              type="button"
              className="ins-icon-btn ins-icon-btn--danger"
              aria-label="Remove custom background media"
              onClick={handleClearCustomMedia}
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {uploadWarning && (
          <div className="ins-alert ins-alert--warn" role="status">
            <AlertTriangle size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{uploadWarning}</span>
          </div>
        )}
      </section>

      {/* Responsive Focal Point Framing */}
      <section className="ins-section" aria-labelledby="ins-focal-heading">
        <div className="ins-section-head">
          <h3 id="ins-focal-heading" className="ins-section-title">
            <Crosshair size={14} aria-hidden="true" />
            Responsive Focal Point
          </h3>
          <span className="ins-value-badge">
            {deviceFrame === 'mobile' ? 'Mobile active' : 'Desktop/iPad'}
          </span>
        </div>

        <div className="ins-field">
          <div className="ins-label">
            <span>Desktop &amp; Tablet Framing</span>
          </div>
          <div className="ins-chip-row">
            {FOCAL_PRESETS.map((p) => (
              <button
                key={`desk-${p.label}`}
                type="button"
                className="ins-chip"
                onClick={() => applyFocalPreset(p.x, p.y, 'desktop')}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ins-field-row">
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-focal-x">
              <span>Focal X</span>
              <span className="ins-value-badge">{scene.focalX}%</span>
            </label>
            <input
              id="ins-focal-x"
              type="range"
              className="ins-range"
              min={0}
              max={100}
              step={1}
              value={scene.focalX}
              style={rangeBg(scene.focalX, 0, 100)}
              onChange={(e) => onUpdateScene({ focalX: Number(e.target.value) })}
            />
          </div>
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-focal-y">
              <span>Focal Y</span>
              <span className="ins-value-badge">{scene.focalY}%</span>
            </label>
            <input
              id="ins-focal-y"
              type="range"
              className="ins-range"
              min={0}
              max={100}
              step={1}
              value={scene.focalY}
              style={rangeBg(scene.focalY, 0, 100)}
              onChange={(e) => onUpdateScene({ focalY: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="ins-divider" />

        <div className="ins-field">
          <div className="ins-label">
            <span>Mobile 9:16 Framing</span>
          </div>
          <div className="ins-chip-row">
            {FOCAL_PRESETS.map((p) => (
              <button
                key={`mob-${p.label}`}
                type="button"
                className="ins-chip"
                onClick={() => applyFocalPreset(p.x, p.y, 'mobile')}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="ins-field-row">
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-mob-focal-x">
              <span>Mobile X</span>
              <span className="ins-value-badge">{scene.mobileFocalX}%</span>
            </label>
            <input
              id="ins-mob-focal-x"
              type="range"
              className="ins-range"
              min={0}
              max={100}
              step={1}
              value={scene.mobileFocalX}
              style={rangeBg(scene.mobileFocalX, 0, 100)}
              onChange={(e) =>
                onUpdateScene({ mobileFocalX: Number(e.target.value) })
              }
            />
          </div>
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-mob-focal-y">
              <span>Mobile Y</span>
              <span className="ins-value-badge">{scene.mobileFocalY}%</span>
            </label>
            <input
              id="ins-mob-focal-y"
              type="range"
              className="ins-range"
              min={0}
              max={100}
              step={1}
              value={scene.mobileFocalY}
              style={rangeBg(scene.mobileFocalY, 0, 100)}
              onChange={(e) =>
                onUpdateScene({ mobileFocalY: Number(e.target.value) })
              }
            />
          </div>
        </div>
      </section>

      {/* Particle & Accent Effects */}
      <section className="ins-section" aria-labelledby="ins-fx-heading">
        <div className="ins-section-head">
          <h3 id="ins-fx-heading" className="ins-section-title">
            <Sparkles size={14} aria-hidden="true" />
            Particles &amp; Ambient Glow
          </h3>
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Blue Butterflies</span>
            <span className="ins-toggle-sub">Luminous cyan butterflies gliding across archway</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={scene.showButterflies}
            aria-label="Toggle blue butterflies"
            className="ins-switch"
            onClick={() => onUpdateScene({ showButterflies: !scene.showButterflies })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        {scene.showButterflies && (
          <>
            <div className="ins-field">
              <label className="ins-label" htmlFor="ins-butterfly-count">
                <span>Butterfly Count</span>
                <span className="ins-value-badge">{scene.butterflyCount}</span>
              </label>
              <input
                id="ins-butterfly-count"
                type="range"
                className="ins-range"
                min={0}
                max={28}
                step={1}
                value={scene.butterflyCount}
                style={rangeBg(scene.butterflyCount, 0, 28)}
                onChange={(e) =>
                  onUpdateScene({ butterflyCount: Number(e.target.value) })
                }
              />
            </div>

            <div className="ins-field">
              <label className="ins-label" htmlFor="ins-butterfly-speed">
                <span>Flight Speed</span>
                <span className="ins-value-badge">{scene.butterflySpeed.toFixed(1)}×</span>
              </label>
              <input
                id="ins-butterfly-speed"
                type="range"
                className="ins-range"
                min={0.2}
                max={3}
                step={0.1}
                value={scene.butterflySpeed}
                style={rangeBg(scene.butterflySpeed, 0.2, 3)}
                onChange={(e) =>
                  onUpdateScene({ butterflySpeed: Number(e.target.value) })
                }
              />
            </div>

            <div className="ins-field">
              <label className="ins-label" htmlFor="ins-butterfly-glow">
                <span>Glow Intensity</span>
                <span className="ins-value-badge">{scene.butterflyGlow}%</span>
              </label>
              <input
                id="ins-butterfly-glow"
                type="range"
                className="ins-range"
                min={0}
                max={100}
                step={1}
                value={scene.butterflyGlow}
                style={rangeBg(scene.butterflyGlow, 0, 100)}
                onChange={(e) =>
                  onUpdateScene({ butterflyGlow: Number(e.target.value) })
                }
              />
            </div>
          </>
        )}

        <div className="ins-divider" />

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Floating Petals</span>
            <span className="ins-toggle-sub">Soft ivory &amp; blush petals drifting gently</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={scene.showPetals}
            aria-label="Toggle floating petals"
            className="ins-switch"
            onClick={() => onUpdateScene({ showPetals: !scene.showPetals })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Sparkles / Fireflies</span>
            <span className="ins-toggle-sub">Twinkling golden motes near the pavilion</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={scene.showSparkles}
            aria-label="Toggle sparkles and fireflies"
            className="ins-switch"
            onClick={() => onUpdateScene({ showSparkles: !scene.showSparkles })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-ambient-glow">
            <span>Ambient Pavilion Glow</span>
            <span className="ins-value-badge">{scene.ambientGlow}%</span>
          </label>
          <input
            id="ins-ambient-glow"
            type="range"
            className="ins-range"
            min={0}
            max={100}
            step={1}
            value={scene.ambientGlow}
            style={rangeBg(scene.ambientGlow, 0, 100)}
            onChange={(e) =>
              onUpdateScene({ ambientGlow: Number(e.target.value) })
            }
          />
        </div>
      </section>

      {/* Playback & Transitions */}
      <section className="ins-section" aria-labelledby="ins-playback-heading">
        <div className="ins-section-head">
          <h3 id="ins-playback-heading" className="ins-section-title">
            <Film size={14} aria-hidden="true" />
            Playback &amp; Transitions
          </h3>
          <span className="ins-time-readout">
            {formatTime(currentTime)} / {formatTime(scene.durationSec)}
          </span>
        </div>

        <div className="ins-btn-row">
          <button
            type="button"
            className="ins-btn ins-btn--primary"
            style={{ flex: 1 }}
            onClick={onTogglePlay}
          >
            {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {isPlaying ? 'Pause' : 'Play Scene'}
          </button>
          <button
            type="button"
            className="ins-btn"
            aria-label="Restart scene timeline"
            onClick={onRestart}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Restart
          </button>
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-scrubber">
            <span>Timeline Position</span>
            <span className="ins-value-badge">
              {scene.durationSec > 0
                ? `${Math.round((currentTime / scene.durationSec) * 100)}%`
                : '0%'}
            </span>
          </label>
          <input
            id="ins-scrubber"
            type="range"
            className="ins-range"
            min={0}
            max={scene.durationSec}
            step={0.1}
            value={Math.min(currentTime, scene.durationSec)}
            style={rangeBg(currentTime, 0, Math.max(1, scene.durationSec))}
            onChange={(e) => onSeek(Number(e.target.value))}
          />
        </div>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-duration">
            <span>Scene Duration</span>
            <span className="ins-value-badge">{scene.durationSec}s</span>
          </label>
          <input
            id="ins-duration"
            type="range"
            className="ins-range"
            min={10}
            max={30}
            step={1}
            value={scene.durationSec}
            style={rangeBg(scene.durationSec, 10, 30)}
            onChange={(e) =>
              onUpdateScene({ durationSec: Number(e.target.value) })
            }
          />
        </div>

        <div className="ins-toggle-row">
          <div className="ins-toggle-info">
            <span className="ins-toggle-title">Auto-Loop Timeline</span>
            <span className="ins-toggle-sub">Seamlessly replay intro scene</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={scene.autoLoop}
            aria-label="Toggle auto-loop"
            className="ins-switch"
            onClick={() => onUpdateScene({ autoLoop: !scene.autoLoop })}
          >
            <span className="ins-switch-thumb" />
          </button>
        </div>

        <div className="ins-field">
          <span className="ins-label">Camera Transition</span>
          <div
            className="ins-segmented ins-segmented--3"
            role="group"
            aria-label="Transition type"
          >
            {TRANSITION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="ins-seg-btn"
                aria-pressed={scene.transition === opt.value}
                onClick={() => onUpdateScene({ transition: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default BackgroundMotionTab;
