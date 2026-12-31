import { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';

export interface CountdownTimerProps {
  targetIso: string;
  label?: string;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  completed: boolean;
  valid: boolean;
}

function computeRemaining(targetMs: number): TimeRemaining {
  if (!Number.isFinite(targetMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      completed: false,
      valid: false,
    };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      completed: true,
      valid: true,
    };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, completed: false, valid: true };
}

function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export function CountdownTimer({ targetIso, label }: CountdownTimerProps) {
  const targetMs = useMemo(() => {
    if (!targetIso) return Number.NaN;
    return Date.parse(targetIso);
  }, [targetIso]);

  const [remaining, setRemaining] = useState<TimeRemaining>(() =>
    computeRemaining(targetMs),
  );

  useEffect(() => {
    setRemaining(computeRemaining(targetMs));
    if (!Number.isFinite(targetMs)) return undefined;
    const id = window.setInterval(() => {
      setRemaining(computeRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetMs]);

  const formattedDate = useMemo(() => {
    if (!Number.isFinite(targetMs)) return '';
    try {
      return new Intl.DateTimeFormat(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(targetMs));
    } catch {
      return '';
    }
  }, [targetMs]);

  if (!remaining.valid) return null;

  return (
    <section className="inv-section" aria-label="Wedding Countdown">
      <div className="inv-surface-card inv-ornament-card inv-countdown-card">
        <p className="inv-eyebrow">{label || 'Counting Down To Forever'}</p>
        <h2 className="inv-section-title" style={{ marginTop: '0.3rem' }}>
          {remaining.completed ? 'Celebration Has Begun' : 'Save The Moment'}
        </h2>
        <div className="inv-divider" aria-hidden="true" style={{ marginTop: '0.85rem' }}>
          <span className="inv-divider-diamond" />
        </div>

        {remaining.completed ? (
          <p className="inv-countdown-done" role="status">
            <Sparkles size={20} aria-hidden="true" />
            <span>The festivities are now underway</span>
          </p>
        ) : (
          <div className="inv-countdown-grid" role="timer" aria-live="off">
            <div className="inv-countdown-unit">
              <span className="inv-countdown-value">{pad2(remaining.days)}</span>
              <span className="inv-countdown-label">Days</span>
            </div>
            <div className="inv-countdown-unit">
              <span className="inv-countdown-value">{pad2(remaining.hours)}</span>
              <span className="inv-countdown-label">Hours</span>
            </div>
            <div className="inv-countdown-unit">
              <span className="inv-countdown-value">{pad2(remaining.minutes)}</span>
              <span className="inv-countdown-label">Minutes</span>
            </div>
            <div className="inv-countdown-unit">
              <span className="inv-countdown-value">{pad2(remaining.seconds)}</span>
              <span className="inv-countdown-label">Seconds</span>
            </div>
          </div>
        )}

        {formattedDate && (
          <p className="inv-countdown-target">{formattedDate}</p>
        )}
      </div>
    </section>
  );
}

export default CountdownTimer;
