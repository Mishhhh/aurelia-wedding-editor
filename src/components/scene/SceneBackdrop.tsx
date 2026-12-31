import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import type { DeviceFrame, SceneSettings, ThemeTokens } from '../../types/schema';
import { ArchwayFallback } from './ArchwayFallback';
import { ParticleCanvas } from './ParticleCanvas';
import './scene.css';

export interface SceneBackdropProps {
  scene: SceneSettings;
  theme: ThemeTokens;
  deviceFrame: DeviceFrame;
  isPlaying: boolean;
  progress: number;
  scrollProgress?: number;
  className?: string;
}

const WIDE_ARCHWAY_URL = '/assets/archway_wide.jpg';
const TALL_ARCHWAY_URL = '/assets/archway_tall.jpg';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return `rgba(14, 23, 56, ${alpha})`;
  }
  const r = parseInt(expanded.slice(0, 2), 16);
  const g = parseInt(expanded.slice(2, 4), 16);
  const b = parseInt(expanded.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const SceneBackdrop: React.FC<SceneBackdropProps> = ({
  scene,
  theme,
  deviceFrame,
  isPlaying,
  progress,
  scrollProgress = 0,
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [containerPortrait, setContainerPortrait] = useState(deviceFrame === 'mobile');
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  // Respect prefers-reduced-motion for camera motion & video autoplay
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Track container aspect ratio so standalone portrait views also get archway_tall.jpg
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const check = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerPortrait(rect.width / rect.height < 0.85);
      }
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isPortrait = deviceFrame === 'mobile' || containerPortrait;
  const generatedUrl = isPortrait ? TALL_ARCHWAY_URL : WIDE_ARCHWAY_URL;

  const focalX = clamp(isPortrait ? scene.mobileFocalX : scene.focalX, 0, 100);
  const focalY = clamp(isPortrait ? scene.mobileFocalY : scene.focalY, 0, 100);
  const objectPosition = `${focalX}% ${focalY}%`;

  // Determine effective media layer & fallback notice
  const videoUrl =
    scene.source === 'video'
      ? scene.videoUrl?.trim() || '/intro.mp4'
      : scene.source === 'custom-video'
        ? scene.customMediaUrl?.trim() || ''
        : '';

  const customImageUrl =
    scene.source === 'custom-image' ? scene.customMediaUrl?.trim() || '' : '';

  const isVideoMode = scene.source === 'video' || scene.source === 'custom-video';
  const videoBroken = isVideoMode && (!videoUrl || failedVideoUrl === videoUrl);
  const customImageBroken =
    scene.source === 'custom-image' &&
    (!customImageUrl || failedImageUrl === customImageUrl);

  const generatedBroken = failedImageUrl === generatedUrl;

  let renderKind: 'svg' | 'video' | 'image' = 'image';
  let activeImageSrc = generatedUrl;
  let noticeText: string | null = null;

  if (scene.source === 'fallback-svg') {
    renderKind = 'svg';
  } else if (scene.source === 'video') {
    if (videoBroken) {
      renderKind = 'svg';
      noticeText = `Intro video not found (${videoUrl || '/intro.mp4'}) — showing archway`;
    } else {
      renderKind = 'video';
    }
  } else if (scene.source === 'custom-video') {
    if (videoBroken) {
      renderKind = generatedBroken ? 'svg' : 'image';
      activeImageSrc = generatedUrl;
      noticeText = scene.customMediaUrl
        ? 'Custom video unavailable — showing archway'
        : 'No custom video uploaded — showing archway';
    } else {
      renderKind = 'video';
    }
  } else if (scene.source === 'custom-image') {
    if (customImageBroken) {
      renderKind = generatedBroken ? 'svg' : 'image';
      activeImageSrc = generatedUrl;
    } else {
      renderKind = 'image';
      activeImageSrc = customImageUrl;
    }
  } else {
    renderKind = generatedBroken ? 'svg' : 'image';
    activeImageSrc = generatedUrl;
  }

  // Synchronize HTML5 <video> element with timeline play/pause & scrub position
  useEffect(() => {
    if (renderKind !== 'video') return;
    const vid = videoRef.current;
    if (!vid) return;

    if (isPlaying && !reducedMotion) {
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay restriction rejections silently
        });
      }
    } else {
      vid.pause();
      if (Number.isFinite(vid.duration) && vid.duration > 0) {
        const target = clamp(progress, 0, 1) * vid.duration;
        if (Math.abs(vid.currentTime - target) > 0.08) {
          try {
            vid.currentTime = target;
          } catch {
            // Seek may throw before metadata is ready
          }
        }
      }
    }
  }, [renderKind, isPlaying, progress, reducedMotion, videoUrl]);

  // Camera motion style driven by scene.transition and timeline progress
  const p = clamp(progress, 0, 1);
  const eased = easeInOutCubic(p);

  const cameraStyle = useMemo<React.CSSProperties>(() => {
    if (reducedMotion) {
      return {
        transform: 'scale(1)',
        opacity: 1,
      };
    }

    if (scene.transition === 'zoom-through') {
      // Gently glide into the glowing archway pavilion (1.0 -> 1.18)
      const scale = 1.0 + eased * 0.18;
      const translateY = -eased * 1.4;
      return {
        transform: `translate3d(0, ${translateY.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`,
        opacity: 1,
        ['--scene-origin-x' as string]: `${focalX}%`,
        ['--scene-origin-y' as string]: `${Math.min(62, Math.max(38, focalY))}%`,
      };
    }

    if (scene.transition === 'slide') {
      // Soft panoramic drift with overscan so edges stay cleanly hidden
      const tx = (eased - 0.5) * -4.2;
      const scale = 1.08 + Math.sin(p * Math.PI) * 0.025;
      return {
        transform: `translate3d(${tx.toFixed(3)}%, 0, 0) scale(${scale.toFixed(4)})`,
        opacity: 1,
      };
    }

    // Default 'fade': serene breath + subtle loop boundary dissolve
    const scale = 1.0 + eased * 0.045;
    const fadeIn = p < 0.04 ? p / 0.04 : 1;
    const fadeOut = p > 0.96 ? (1 - p) / 0.04 : 1;
    const opacity = 0.82 + 0.18 * Math.min(fadeIn, fadeOut);
    return {
      transform: `scale(${scale.toFixed(4)})`,
      opacity,
    };
  }, [scene.transition, eased, p, focalX, focalY, reducedMotion]);

  // Brightness / Contrast / Saturation + subtle scroll-linked depth blur
  const scrollBlurPx = useMemo(() => {
    const sp = clamp(scrollProgress, 0, 1);
    const maxBlur = clamp(theme.scrollBlur, 0, 28);
    return sp * maxBlur;
  }, [scrollProgress, theme.scrollBlur]);

  const filterLayerStyle = useMemo<React.CSSProperties>(() => {
    const parts = [
      `brightness(${clamp(theme.brightness, 30, 180)}%)`,
      `contrast(${clamp(theme.contrast, 40, 180)}%)`,
      `saturate(${clamp(theme.saturation, 0, 220)}%)`,
    ];
    if (scrollBlurPx > 0.05) {
      parts.push(`blur(${scrollBlurPx.toFixed(2)}px)`);
    }
    // Slight scale compensation eliminates blurred soft edges around the frame
    const edgePadScale = scrollBlurPx > 0.05 ? 1 + scrollBlurPx * 0.009 : 1;
    return {
      filter: parts.join(' '),
      transform: `scale(${edgePadScale.toFixed(4)})`,
    };
  }, [theme.brightness, theme.contrast, theme.saturation, scrollBlurPx]);

  // Sky tint & vignette gradient overlays matching ThemeTokens
  const tintScrimStyle = useMemo<React.CSSProperties>(
    () => ({
      background: `linear-gradient(180deg, ${hexToRgba(theme.bgTop, 0.34)} 0%, ${hexToRgba(
        theme.skyTint,
        0.18,
      )} 36%, rgba(0, 0, 0, 0) 64%, ${hexToRgba(theme.bgBottom, 0.56)} 100%)`,
    }),
    [theme.bgTop, theme.skyTint, theme.bgBottom],
  );

  const vignetteOpacity = clamp(theme.vignetteOpacity / 100, 0, 1);
  const vignetteScrimStyle = useMemo<React.CSSProperties>(
    () => ({
      background: `radial-gradient(ellipse 76% 70% at 50% 48%, rgba(0,0,0,0) 42%, ${hexToRgba(
        theme.bgTop,
        vignetteOpacity * 0.65,
      )} 82%, rgba(4, 7, 18, ${vignetteOpacity * 0.92}) 100%)`,
    }),
    [theme.bgTop, vignetteOpacity],
  );

  // Subtle warm CSS pavilion bloom overlay synchronized with ambientGlow
  const ambientGlowFactor = clamp(scene.ambientGlow / 100, 0, 1);
  const pavilionGlowStyle = useMemo<React.CSSProperties>(
    () => ({
      opacity: ambientGlowFactor * 0.52,
      background: `radial-gradient(circle at ${focalX}% ${Math.min(
        68,
        Math.max(42, focalY + 2),
      )}%, ${hexToRgba('#ffe3a3', 0.42)} 0%, ${hexToRgba(
        theme.primaryAccent,
        0.2,
      )} 24%, rgba(0, 0, 0, 0) 56%)`,
    }),
    [ambientGlowFactor, focalX, focalY, theme.primaryAccent],
  );

  const rootStyle = useMemo<React.CSSProperties>(
    () => ({
      ['--scene-bg-top' as string]: theme.bgTop,
      ['--scene-bg-bottom' as string]: theme.bgBottom,
    }),
    [theme.bgTop, theme.bgBottom],
  );

  return (
    <div
      ref={rootRef}
      className={`scene-backdrop ${className}`.trim()}
      style={rootStyle}
      aria-hidden="true"
    >
      {/* Active Background Media Layer with Camera Transition & Filters */}
      <div className="scene-camera-layer" style={cameraStyle}>
        <div className="scene-filter-layer" style={filterLayerStyle}>
          {renderKind === 'svg' && (
            <ArchwayFallback
              theme={theme}
              ambientGlow={scene.ambientGlow}
              progress={p}
            />
          )}

          {renderKind === 'image' && (
            <img
              className="scene-media"
              src={activeImageSrc}
              alt=""
              draggable={false}
              style={{ objectPosition }}
              onError={() => setFailedImageUrl(activeImageSrc)}
            />
          )}

          {renderKind === 'video' && (
            <video
              ref={videoRef}
              key={videoUrl}
              className="scene-media"
              src={videoUrl}
              playsInline
              muted
              loop
              preload="auto"
              style={{ objectPosition }}
              onError={() => setFailedVideoUrl(videoUrl)}
            />
          )}
        </div>
      </div>

      {/* Atmospheric Theme Sky Tint & Vignette Scrims */}
      <div className="scene-tint-scrim" style={tintScrimStyle} />
      <div className="scene-vignette-scrim" style={vignetteScrimStyle} />

      {/* Warm Ambient Pavilion Glow Pulse */}
      <div
        className={`scene-pavilion-glow ${
          !isPlaying || reducedMotion ? 'scene-pavilion-glow--paused' : ''
        }`}
        style={pavilionGlowStyle}
      />

      {/* Luminous Blue Butterflies, Falling Petals & Sparkles */}
      <ParticleCanvas
        scene={scene}
        theme={theme}
        isPlaying={isPlaying}
        progress={p}
        reducedMotion={reducedMotion}
      />

      {/* Discreet Inline Notice when Video Source Falls Back */}
      {noticeText && (
        <div className="scene-fallback-badge" role="status">
          <Film size={13} aria-hidden="true" />
          <span>{noticeText}</span>
        </div>
      )}
    </div>
  );
};

export default SceneBackdrop;
