import { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { AudioSettings } from '../../types/schema';

export interface AudioPlayerProps {
  audio: AudioSettings;
  onAudioChange?: (partial: Partial<AudioSettings>) => void;
}

export function AudioPlayer({ audio, onAudioChange }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [localMuted, setLocalMuted] = useState(audio.muted);
  const [localVolume, setLocalVolume] = useState(audio.volume);

  // Sync external audio prop updates cleanly
  useEffect(() => {
    setLocalMuted(audio.muted);
  }, [audio.muted]);

  useEffect(() => {
    setLocalVolume(audio.volume);
  }, [audio.volume]);

  const effectiveMuted = onAudioChange ? audio.muted : localMuted;
  const effectiveVolume = onAudioChange ? audio.volume : localVolume;

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = effectiveMuted;
    el.volume = Math.min(1, Math.max(0, effectiveVolume / 100));
  }, [effectiveMuted, effectiveVolume]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!audio.enabled || !audio.url.trim()) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    el.loop = true;
    // Gracefully handle autoplay blocks without throwing unhandled rejections
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [audio.enabled, audio.url]);

  if (!audio.enabled) return null;

  const hasUrl = Boolean(audio.url?.trim());

  const handleToggleMute = () => {
    const nextMuted = !effectiveMuted;
    setLocalMuted(nextMuted);
    onAudioChange?.({ muted: nextMuted });

    // User gesture can also resume playback if autoplay was blocked
    const el = audioRef.current;
    if (el && hasUrl && !nextMuted && el.paused) {
      el.muted = false;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    }
  };

  const handleTogglePlay = () => {
    const el = audioRef.current;
    if (!el || !hasUrl) return;
    if (el.paused) {
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(nextVol)));
    setLocalVolume(clamped);
    const nextMuted = clamped === 0;
    setLocalMuted(nextMuted);
    onAudioChange?.({ volume: clamped, muted: nextMuted });
  };

  return (
    <div
      className="inv-audio-dock"
      role="region"
      aria-label="Background music player"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      {hasUrl && (
        <audio
          ref={audioRef}
          src={audio.url}
          preload="metadata"
          loop
          muted={effectiveMuted}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setIsPlaying(false)}
        />
      )}

      {expanded && (
        <div className="inv-audio-drawer">
          <Music size={14} aria-hidden="true" style={{ color: 'var(--inv-primary)', flexShrink: 0 }} />
          <span className="inv-audio-track" title={audio.trackName || 'Wedding Melody'}>
            {audio.trackName || 'Wedding Melody'}
          </span>
          {hasUrl && (
            <button
              type="button"
              className="inv-audio-status-btn"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
            >
              {isPlaying ? <Pause size={12} /> : <Play size={12} />}
            </button>
          )}
          <input
            type="range"
            className="inv-audio-volume"
            min={0}
            max={100}
            step={1}
            value={effectiveMuted ? 0 : Math.min(100, Math.max(0, Math.round(effectiveVolume)))}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            aria-label="Music volume"
          />
        </div>
      )}

      <button
        type="button"
        className="inv-audio-btn"
        onClick={() => {
          if (!expanded) {
            setExpanded(true);
          }
          handleToggleMute();
        }}
        onFocus={() => setExpanded(true)}
        aria-label={effectiveMuted ? 'Unmute background music' : 'Mute background music'}
        title={effectiveMuted ? 'Unmute music' : 'Mute music'}
      >
        {effectiveMuted || effectiveVolume === 0 ? (
          <VolumeX size={18} aria-hidden="true" />
        ) : (
          <Volume2 size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export default AudioPlayer;
