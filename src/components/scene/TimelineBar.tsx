import React, { useMemo } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import './scene.css';

export interface TimelineBarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  currentTime: number;
  durationSec: number;
  onSeek: (t: number) => void;
  onRestart: () => void;
  sceneLabel?: string;
  compact?: boolean;
}

function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const total = Math.floor(safe);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function derivePhaseLabel(progress: number): string {
  if (progress < 0.22) return 'Opening Archway';
  if (progress < 0.52) return 'Blessings & Couple';
  if (progress < 0.82) return 'Celebration Events';
  return 'RSVP Finale';
}

const CHAPTER_TICKS = [22, 52, 82];

export const TimelineBar: React.FC<TimelineBarProps> = ({
  isPlaying,
  onTogglePlay,
  currentTime,
  durationSec,
  onSeek,
  onRestart,
  sceneLabel,
  compact = false,
}) => {
  const safeDuration = Math.max(1, Number.isFinite(durationSec) ? durationSec : 20);
  const safeCurrent = Math.max(0, Math.min(safeDuration, Number.isFinite(currentTime) ? currentTime : 0));
  const progress = safeCurrent / safeDuration;
  const progressPct = `${(progress * 100).toFixed(2)}%`;

  const activeLabel = useMemo(
    () => sceneLabel?.trim() || derivePhaseLabel(progress),
    [sceneLabel, progress],
  );

  const formattedCurrent = formatTime(safeCurrent);
  const formattedTotal = formatTime(safeDuration);

  return (
    <div
      className={`scene-timeline ${compact ? 'scene-timeline--compact' : ''}`}
      role="region"
      aria-label="Scene preview timeline"
    >
      <div className="scene-tl-controls">
        <button
          type="button"
          className="scene-tl-btn scene-tl-btn--primary"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause scene preview' : 'Play scene preview'}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: 1 }} />}
        </button>

        <button
          type="button"
          className="scene-tl-btn"
          onClick={onRestart}
          aria-label="Restart scene preview"
          title="Restart scene"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      <div className="scene-tl-track-wrap">
        <div className="scene-tl-meta">
          <span className="scene-tl-phase" title={activeLabel}>
            <span
              className={`scene-tl-phase-dot ${isPlaying ? 'scene-tl-phase-dot--playing' : ''}`}
              aria-hidden="true"
            />
            <span>{activeLabel}</span>
          </span>

          <span className="scene-tl-time" aria-live="off">
            {formattedCurrent} / {formattedTotal}
          </span>
        </div>

        <div className="scene-tl-scrubber">
          <div className="scene-tl-ticks" aria-hidden="true">
            {CHAPTER_TICKS.map((tick) => (
              <span
                key={tick}
                className="scene-tl-tick"
                style={{ left: `${tick}%` }}
              />
            ))}
          </div>

          <input
            type="range"
            className="scene-tl-range"
            min={0}
            max={safeDuration}
            step={0.05}
            value={safeCurrent}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Scrub scene timeline"
            aria-valuetext={`${formattedCurrent} of ${formattedTotal} — ${activeLabel}`}
            style={{ ['--tl-progress' as string]: progressPct }}
          />
        </div>
      </div>

      {!compact && (
        <span className="scene-tl-pill-badge" aria-hidden="true">
          {isPlaying ? 'Playing' : 'Paused'}
        </span>
      )}
    </div>
  );
};

export default TimelineBar;
