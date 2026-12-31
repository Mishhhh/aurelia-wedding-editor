import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileJson,
  Film,
  Globe,
  Link2,
  RotateCcw,
  Square,
  Upload,
} from 'lucide-react';
import type { DeviceFrame, InvitationConfig } from '../../types/schema';
import { THEME_PRESETS } from '../../data/presets';
import { getContrastRatio, getWcagRating } from '../../utils/contrast';
import { downloadJsonConfig, readJsonConfigFile } from '../../utils/jsonIO';
import { exportSceneVideo } from '../../utils/videoExporter';
import { downloadStandaloneHtml } from '../../utils/htmlExporter';

export interface ExportTabProps {
  config: InvitationConfig;
  deviceFrame: DeviceFrame;
  onImportConfig: (cfg: InvitationConfig) => void;
  onResetToPreset: () => void;
  onOpenStandalone: () => void;
  onCopyShareLink: () => Promise<boolean>;
}

type AspectChoice = 'match' | '9:16' | '16:9' | '4:3';

function frameToAspect(frame: DeviceFrame): '16:9' | '9:16' | '4:3' {
  if (frame === 'mobile') return '9:16';
  if (frame === 'tablet') return '4:3';
  return '16:9';
}

function detectSupportedVideoFormat(): { label: string; ext: '.mp4' | '.webm' } {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return { label: 'Unsupported in this browser', ext: '.webm' };
  }
  if (typeof MediaRecorder.isTypeSupported === 'function') {
    if (
      MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E') ||
      MediaRecorder.isTypeSupported('video/mp4')
    ) {
      return { label: 'MP4 (H.264)', ext: '.mp4' };
    }
    if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
      return { label: 'WebM (VP9)', ext: '.webm' };
    }
    if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8')) {
      return { label: 'WebM (VP8)', ext: '.webm' };
    }
  }
  return { label: 'WebM', ext: '.webm' };
}

function rangeBg(value: number, min: number, max: number): React.CSSProperties {
  const pct = ((value - min) / (max - min)) * 100;
  return { '--range-pct': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const ExportTab: React.FC<ExportTabProps> = ({
  config,
  deviceFrame,
  onImportConfig,
  onResetToPreset,
  onOpenStandalone,
  onCopyShareLink,
}) => {
  const [jsonStatus, setJsonStatus] = useState<{
    kind: 'ok' | 'error';
    message: string;
  } | null>(null);

  const [aspectChoice, setAspectChoice] = useState<AspectChoice>('match');
  const [durationSec, setDurationSec] = useState<number>(
    Math.min(30, Math.max(5, Math.round(config.scene.durationSec || 20)))
  );
  const [fps, setFps] = useState<24 | 30>(30);
  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoStatus, setVideoStatus] = useState<string>('');
  const [videoResultMsg, setVideoResultMsg] = useState<string>('');
  const [videoError, setVideoError] = useState<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);
  const [htmlDownloaded, setHtmlDownloaded] = useState(false);

  useEffect(() => {
    setDurationSec(
      Math.min(30, Math.max(5, Math.round(config.scene.durationSec || 20)))
    );
  }, [config.scene.durationSec]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const formatInfo = useMemo(() => detectSupportedVideoFormat(), []);
  const activePreset =
    THEME_PRESETS.find((p) => p.id === config.theme.presetId) ??
    THEME_PRESETS[0];

  const textRatio = getContrastRatio(
    config.theme.textPrimary,
    config.theme.cardSurface
  );
  const accentRatio = getContrastRatio(
    config.theme.primaryAccent,
    config.theme.cardSurface
  );
  const minRatio = Math.min(textRatio, accentRatio);
  const contrastRating = getWcagRating(minRatio);

  const resolvedAspect =
    aspectChoice === 'match' ? frameToAspect(deviceFrame) : aspectChoice;

  const handleDownloadJson = () => {
    downloadJsonConfig(config);
    setJsonStatus({
      kind: 'ok',
      message: 'Project JSON downloaded successfully.',
    });
  };

  const handleImportJson = async (file: File | null | undefined) => {
    if (!file) return;
    setJsonStatus(null);
    const result = await readJsonConfigFile(file);
    if (result.ok) {
      onImportConfig(result.config);
      setJsonStatus({
        kind: 'ok',
        message: `Loaded "${result.config.couple.groomName} & ${result.config.couple.brideName}" (${result.config.events.length} events).`,
      });
    } else {
      setJsonStatus({
        kind: 'error',
        message: result.error,
      });
    }
  };

  const handleRecordVideo = async () => {
    if (isRecording) return;
    setVideoError('');
    setVideoResultMsg('');
    setProgress(0);
    setVideoStatus('Preparing canvas renderer...');
    setIsRecording(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await exportSceneVideo({
        config,
        aspect: resolvedAspect,
        durationSec,
        fps,
        signal: controller.signal,
        onProgress: (p, status) => {
          setProgress(Math.round(Math.max(0, Math.min(1, p)) * 100));
          setVideoStatus(status);
        },
      });
      triggerBlobDownload(result.blob, result.filename);
      const sizeMb = (result.blob.size / (1024 * 1024)).toFixed(2);
      setProgress(100);
      setVideoStatus('Export complete');
      setVideoResultMsg(
        `Saved ${result.filename} (${result.width}×${result.height}, ${result.durationSec}s, ${sizeMb} MB).`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setVideoStatus('Export cancelled.');
      } else if (err instanceof Error && /abort|cancel/i.test(err.message)) {
        setVideoStatus('Export cancelled.');
      } else {
        setVideoError(
          err instanceof Error
            ? err.message
            : 'Video export failed in this browser. Try downloading the standalone HTML instead.'
        );
      }
    } finally {
      setIsRecording(false);
      abortRef.current = null;
    }
  };

  const handleCancelVideo = () => {
    abortRef.current?.abort();
  };

  const handleDownloadHtml = () => {
    downloadStandaloneHtml(config);
    setHtmlDownloaded(true);
    window.setTimeout(() => setHtmlDownloaded(false), 3000);
  };

  const handleCopyLink = async () => {
    const ok = await onCopyShareLink();
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2800);
    }
  };

  return (
    <div className="ins-pane">
      {/* Quick Summary Card */}
      <section className="ins-section" aria-labelledby="ins-summary-heading">
        <div className="ins-section-head">
          <h3 id="ins-summary-heading" className="ins-section-title">
            <CheckCircle2 size={14} aria-hidden="true" />
            Invitation Summary
          </h3>
        </div>

        <div className="ins-summary-grid">
          <div className="ins-stat-card">
            <span className="ins-stat-label">Theme Preset</span>
            <span className="ins-stat-value" title={activePreset.name}>
              {activePreset.name.split('&')[0].trim()}
            </span>
          </div>
          <div className="ins-stat-card">
            <span className="ins-stat-label">Schedule</span>
            <span className="ins-stat-value">
              {config.events.length} Events
            </span>
          </div>
          <div className="ins-stat-card">
            <span className="ins-stat-label">Photo Gallery</span>
            <span className="ins-stat-value">
              {config.gallery.length} Photos
            </span>
          </div>
          <div className="ins-stat-card">
            <span className="ins-stat-label">Contrast Health</span>
            <span
              className={`ins-pill ${
                minRatio >= 4.5
                  ? 'ins-pill--ok'
                  : minRatio >= 3
                    ? 'ins-pill--warn'
                    : 'ins-pill--low'
              }`}
              style={{ alignSelf: 'flex-start' }}
            >
              {minRatio.toFixed(1)}:1 · {contrastRating.level}
            </span>
          </div>
        </div>
      </section>

      {/* Video Export */}
      <section className="ins-section" aria-labelledby="ins-video-export-heading">
        <div className="ins-section-head">
          <h3 id="ins-video-export-heading" className="ins-section-title">
            <Film size={14} aria-hidden="true" />
            Video Scene Export
          </h3>
          <span className="ins-value-badge">{formatInfo.ext}</span>
        </div>

        <p className="ins-section-desc">
          Renders an animated invitation video with camera motion, butterflies,
          typography reveals, and events directly in your browser ({formatInfo.label}).
        </p>

        <div className="ins-field">
          <label className="ins-label" htmlFor="ins-export-aspect">
            <span>Aspect Ratio</span>
            <span className="ins-value-badge">{resolvedAspect}</span>
          </label>
          <select
            id="ins-export-aspect"
            className="ins-select"
            value={aspectChoice}
            disabled={isRecording}
            onChange={(e) => setAspectChoice(e.target.value as AspectChoice)}
          >
            <option value="match">
              Matches Current Frame ({frameToAspect(deviceFrame)})
            </option>
            <option value="9:16">9:16 Reels / Mobile (720×1280)</option>
            <option value="16:9">16:9 Desktop (1280×720)</option>
            <option value="4:3">4:3 iPad (960×720)</option>
          </select>
        </div>

        <div className="ins-field-row">
          <div className="ins-field">
            <label className="ins-label" htmlFor="ins-export-duration">
              <span>Duration</span>
              <span className="ins-value-badge">{durationSec}s</span>
            </label>
            <input
              id="ins-export-duration"
              type="range"
              className="ins-range"
              min={5}
              max={30}
              step={1}
              disabled={isRecording}
              value={durationSec}
              style={rangeBg(durationSec, 5, 30)}
              onChange={(e) => setDurationSec(Number(e.target.value))}
            />
          </div>

          <div className="ins-field">
            <span className="ins-label">Frame Rate</span>
            <div className="ins-segmented" role="group" aria-label="Video FPS">
              <button
                type="button"
                className="ins-seg-btn"
                disabled={isRecording}
                aria-pressed={fps === 30}
                onClick={() => setFps(30)}
              >
                30 fps
              </button>
              <button
                type="button"
                className="ins-seg-btn"
                disabled={isRecording}
                aria-pressed={fps === 24}
                onClick={() => setFps(24)}
              >
                24 fps
              </button>
            </div>
          </div>
        </div>

        {isRecording ? (
          <div className="ins-progress-wrap">
            <div className="ins-label">
              <span>{videoStatus || 'Rendering...'}</span>
              <span className="ins-value-badge">{progress}%</span>
            </div>
            <div
              className="ins-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="ins-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
            <button
              type="button"
              className="ins-btn ins-btn--danger ins-btn--block"
              onClick={handleCancelVideo}
            >
              <Square size={13} aria-hidden="true" />
              Cancel Export
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="ins-btn ins-btn--primary ins-btn--block"
            onClick={() => void handleRecordVideo()}
          >
            <Download size={15} aria-hidden="true" />
            Record &amp; Download Video
          </button>
        )}

        {videoResultMsg && (
          <div className="ins-alert ins-alert--ok" role="status">
            <CheckCircle2 size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{videoResultMsg}</span>
          </div>
        )}

        {videoError && (
          <div className="ins-alert ins-alert--error" role="alert">
            <AlertTriangle size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{videoError}</span>
          </div>
        )}
      </section>

      {/* Standalone Web Export */}
      <section className="ins-section" aria-labelledby="ins-web-export-heading">
        <div className="ins-section-head">
          <h3 id="ins-web-export-heading" className="ins-section-title">
            <Globe size={14} aria-hidden="true" />
            Standalone Web Invitation
          </h3>
        </div>

        <button
          type="button"
          className="ins-btn ins-btn--primary ins-btn--block"
          onClick={onOpenStandalone}
        >
          <ExternalLink size={14} aria-hidden="true" />
          Open Live Standalone Preview
        </button>

        <button
          type="button"
          className="ins-btn ins-btn--block"
          onClick={handleDownloadHtml}
        >
          {htmlDownloaded ? (
            <ClipboardCheck size={14} aria-hidden="true" />
          ) : (
            <Download size={14} aria-hidden="true" />
          )}
          {htmlDownloaded ? 'Standalone HTML Saved!' : 'Download Standalone HTML'}
        </button>

        <button
          type="button"
          className="ins-btn ins-btn--block"
          onClick={() => void handleCopyLink()}
        >
          {copiedLink ? (
            <ClipboardCheck size={14} aria-hidden="true" />
          ) : (
            <Link2 size={14} aria-hidden="true" />
          )}
          {copiedLink ? 'Share Link Copied!' : 'Copy Share Link'}
        </button>

        <p className="ins-hint">
          Downloads a self-contained responsive HTML file with countdown, butterflies,
          gallery lightbox, RSVP form, and zero editor chrome.
        </p>
      </section>

      {/* Save / Load Project JSON */}
      <section className="ins-section" aria-labelledby="ins-json-heading">
        <div className="ins-section-head">
          <h3 id="ins-json-heading" className="ins-section-title">
            <FileJson size={14} aria-hidden="true" />
            Save / Load Project JSON
          </h3>
        </div>

        <div className="ins-btn-row">
          <button
            type="button"
            className="ins-btn"
            style={{ flex: 1 }}
            onClick={handleDownloadJson}
          >
            <Download size={14} aria-hidden="true" />
            Export JSON
          </button>

          <label
            className="ins-btn"
            style={{ flex: 1, position: 'relative', overflow: 'hidden' }}
            htmlFor="ins-json-import"
          >
            <Upload size={14} aria-hidden="true" />
            Import JSON
            <input
              id="ins-json-import"
              type="file"
              accept="application/json,.json"
              style={{
                position: 'absolute',
                inset: 0,
                opacity: 0,
                cursor: 'pointer',
                width: '100%',
                height: '100%',
              }}
              onChange={(e) => {
                void handleImportJson(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        <button
          type="button"
          className="ins-btn ins-btn--ghost ins-btn--block"
          onClick={onResetToPreset}
        >
          <RotateCcw size={13} aria-hidden="true" />
          Reset Current Config to Preset Defaults
        </button>

        {jsonStatus && (
          <div
            className={`ins-alert ${
              jsonStatus.kind === 'ok' ? 'ins-alert--ok' : 'ins-alert--error'
            }`}
            role={jsonStatus.kind === 'error' ? 'alert' : 'status'}
          >
            {jsonStatus.kind === 'ok' ? (
              <CheckCircle2 size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            ) : (
              <AlertTriangle size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            )}
            <span>{jsonStatus.message}</span>
          </div>
        )}
      </section>
    </div>
  );
};

export default ExportTab;
