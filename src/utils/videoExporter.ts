import type { InvitationConfig, ThemeTokens, WeddingEvent } from '../types/schema';
import { buildDefaultFilename } from './jsonIO';

export interface VideoExportOptions {
  config: InvitationConfig;
  aspect: '16:9' | '9:16' | '4:3';
  durationSec: number;
  fps?: number;
  onProgress?: (progress: number, status: string) => void;
  signal?: AbortSignal;
}

export interface VideoExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  durationSec: number;
}

interface Dimensions {
  width: number;
  height: number;
}

interface ButterflySeed {
  baseX: number;
  baseY: number;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  phase: number;
  wingFreq: number;
  scale: number;
  tint: string;
}

interface PetalSeed {
  x: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  size: number;
  rotSpeed: number;
  color: string;
}

interface SparkleSeed {
  x: number;
  y: number;
  size: number;
  twinkleFreq: number;
  driftSpeed: number;
  phase: number;
}

function getDimensions(aspect: '16:9' | '9:16' | '4:3'): Dimensions {
  switch (aspect) {
    case '9:16':
      return { width: 720, height: 1280 };
    case '4:3':
      return { width: 960, height: 720 };
    case '16:9':
    default:
      return { width: 1280, height: 720 };
  }
}

function pickSupportedMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser (MediaRecorder unavailable).');
  }
  const candidates: { mimeType: string; extension: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(candidate.mimeType)
    ) {
      return candidate;
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

function createAbortError(): DOMException {
  return new DOMException('Video export cancelled by user.', 'AbortError');
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function sceneEnvelope(
  p: number,
  start: number,
  end: number,
  fadeIn = 0.045,
  fadeOut = 0.045
): number {
  if (p < start || p > end) return 0;
  const inAlpha = fadeIn > 0 ? clamp01((p - start) / fadeIn) : 1;
  const outAlpha = fadeOut > 0 ? clamp01((end - p) / fadeOut) : 1;
  return easeInOutCubic(Math.min(inAlpha, outAlpha));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  let r = 18;
  let g = 28;
  let b = 66;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16) || r;
    g = parseInt(clean[1] + clean[1], 16) || g;
    b = parseInt(clean[2] + clean[2], 16) || b;
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r)) r = 18;
    if (Number.isNaN(g)) g = 28;
    if (Number.isNaN(b)) b = 66;
  }
  return `rgba(${r}, ${g}, ${b}, ${clamp01(alpha).toFixed(3)})`;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function deriveMonogram(config: InvitationConfig): string {
  const custom = config.couple.monogram.trim();
  if (custom) return custom;
  const g = config.couple.groomName.trim().charAt(0).toUpperCase() || 'G';
  const b = config.couple.brideName.trim().charAt(0).toUpperCase() || 'B';
  return `${g} & ${b}`;
}

async function waitForFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
    ]);
  } catch {
    // Continue safely with fallback fonts
  }
}

function loadImage(url: string, timeoutMs = 4500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0 ? img : null);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

function loadVideo(url: string, timeoutMs = 3500): Promise<HTMLVideoElement | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    let settled = false;
    const cleanupAndResolve = (result: HTMLVideoElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.oncanplay = null;
      video.onerror = null;
      if (!result) {
        try {
          video.pause();
          video.removeAttribute('src');
          video.load();
        } catch {
          // ignore
        }
      }
      resolve(result);
    };
    const timer = window.setTimeout(() => cleanupAndResolve(null), timeoutMs);
    video.oncanplay = () => cleanupAndResolve(video.videoWidth > 0 ? video : null);
    video.onerror = () => cleanupAndResolve(null);
    video.src = url;
    try {
      video.load();
    } catch {
      cleanupAndResolve(null);
    }
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawObjectCover(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  mediaW: number,
  mediaH: number,
  canvasW: number,
  canvasH: number,
  focalXPercent: number,
  focalYPercent: number,
  zoom: number,
  offsetX = 0,
  offsetY = 0
): void {
  const scale = Math.max(canvasW / mediaW, canvasH / mediaH) * zoom;
  const drawW = mediaW * scale;
  const drawH = mediaH * scale;
  const fx = clamp01(focalXPercent / 100);
  const fy = clamp01(focalYPercent / 100);
  const x = (canvasW - drawW) * fx + offsetX;
  const y = (canvasH - drawH) * fy + offsetY;
  ctx.drawImage(media, x, y, drawW, drawH);
}

function drawProceduralArchway(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ThemeTokens,
  ambientGlow: number,
  timeSec: number,
  zoom: number,
  offsetX = 0,
  offsetY = 0
): void {
  ctx.save();
  ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);

  // Twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, theme.bgTop);
  sky.addColorStop(0.55, theme.skyTint);
  sky.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);

  // Subtle starfield
  const starRand = seededRand(104729);
  for (let i = 0; i < 65; i++) {
    const sx = starRand() * w;
    const sy = starRand() * h * 0.62;
    const sr = 0.7 + starRand() * 1.6;
    const pulse = 0.45 + 0.55 * Math.sin(timeSec * (1.2 + starRand() * 2.2) + i);
    ctx.fillStyle = hexToRgba('#fff7e6', 0.22 + 0.55 * pulse);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = w * 0.5;
  const horizonY = h * 0.66;
  const glowFactor = (ambientGlow / 100) * (0.88 + 0.12 * Math.sin(timeSec * 1.4));

  // Pavilion warm golden radiance
  const pavGlow = ctx.createRadialGradient(
    cx,
    horizonY - h * 0.08,
    w * 0.02,
    cx,
    horizonY - h * 0.04,
    Math.max(w, h) * 0.48
  );
  pavGlow.addColorStop(0, hexToRgba('#ffe7a8', 0.65 * glowFactor));
  pavGlow.addColorStop(0.32, hexToRgba(theme.primaryAccent, 0.34 * glowFactor));
  pavGlow.addColorStop(0.7, hexToRgba(theme.skyTint, 0.12));
  pavGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pavGlow;
  ctx.fillRect(0, 0, w, h);

  // Distant palace silhouettes
  ctx.fillStyle = hexToRgba(theme.bgTop, 0.78);
  const unit = Math.min(w, h);
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(0, horizonY - unit * 0.14);
  ctx.lineTo(w * 0.12, horizonY - unit * 0.14);
  ctx.lineTo(w * 0.16, horizonY - unit * 0.22);
  ctx.lineTo(w * 0.2, horizonY - unit * 0.14);
  ctx.lineTo(w * 0.8, horizonY - unit * 0.14);
  ctx.lineTo(w * 0.84, horizonY - unit * 0.22);
  ctx.lineTo(w * 0.88, horizonY - unit * 0.14);
  ctx.lineTo(w, horizonY - unit * 0.14);
  ctx.lineTo(w, horizonY);
  ctx.closePath();
  ctx.fill();

  // Glowing golden pavilion dome at center
  const domeW = unit * 0.22;
  const domeH = unit * 0.15;
  ctx.fillStyle = hexToRgba(theme.bgTop, 0.9);
  ctx.fillRect(cx - domeW * 0.8, horizonY - unit * 0.18, domeW * 1.6, unit * 0.18);
  ctx.beginPath();
  ctx.moveTo(cx - domeW * 0.65, horizonY - unit * 0.18);
  ctx.bezierCurveTo(
    cx - domeW * 0.7,
    horizonY - unit * 0.18 - domeH * 0.95,
    cx - domeW * 0.08,
    horizonY - unit * 0.18 - domeH * 1.1,
    cx,
    horizonY - unit * 0.18 - domeH * 1.32
  );
  ctx.bezierCurveTo(
    cx + domeW * 0.08,
    horizonY - unit * 0.18 - domeH * 1.1,
    cx + domeW * 0.7,
    horizonY - unit * 0.18 - domeH * 0.95,
    cx + domeW * 0.65,
    horizonY - unit * 0.18
  );
  ctx.closePath();
  ctx.fillStyle = hexToRgba(theme.primaryAccent, 0.38);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(theme.primaryAccent, 0.72);
  ctx.lineWidth = Math.max(1.5, unit * 0.003);
  ctx.stroke();

  // Inner pavilion glow doorway
  const pDoor = ctx.createLinearGradient(cx, horizonY - unit * 0.14, cx, horizonY);
  pDoor.addColorStop(0, hexToRgba('#ffefbe', 0.92 * glowFactor));
  pDoor.addColorStop(1, hexToRgba(theme.primaryAccent, 0.4 * glowFactor));
  ctx.fillStyle = pDoor;
  ctx.beginPath();
  ctx.arc(cx, horizonY - unit * 0.08, domeW * 0.28, Math.PI, 0);
  ctx.lineTo(cx + domeW * 0.28, horizonY);
  ctx.lineTo(cx - domeW * 0.28, horizonY);
  ctx.closePath();
  ctx.fill();

  // Ground plane & perspective stone walkway
  const ground = ctx.createLinearGradient(0, horizonY, 0, h);
  ground.addColorStop(0, hexToRgba(theme.bgBottom, 0.95));
  ground.addColorStop(1, hexToRgba('#060914', 0.98));
  ctx.fillStyle = ground;
  ctx.fillRect(-w * 0.2, horizonY, w * 1.4, h * 0.55);

  const walkGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  walkGrad.addColorStop(0, hexToRgba(theme.primaryAccent, 0.42 * glowFactor));
  walkGrad.addColorStop(0.55, hexToRgba('#d8c4a4', 0.26));
  walkGrad.addColorStop(1, hexToRgba('#1b2238', 0.58));
  ctx.fillStyle = walkGrad;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.055, horizonY);
  ctx.lineTo(cx + w * 0.055, horizonY);
  ctx.lineTo(cx + w * 0.28, h);
  ctx.lineTo(cx - w * 0.28, h);
  ctx.closePath();
  ctx.fill();

  // Candlelit path lanterns
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 6.6;
    const ly = horizonY + (h - horizonY) * t;
    const spread = w * 0.068 + (w * 0.215 - w * 0.068) * t;
    const r = (4 + t * 14) * (0.9 + 0.1 * Math.sin(timeSec * 3.1 + i * 1.7));
    for (const side of [-1, 1]) {
      const lx = cx + side * spread;
      const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 2.4);
      halo.addColorStop(0, hexToRgba('#fff1c2', 0.85 * glowFactor));
      halo.addColorStop(0.4, hexToRgba(theme.primaryAccent, 0.32 * glowFactor));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.8, r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Carved Mughal stone archway frame
  const archOpenW = w * 0.34;
  const archTopY = h * 0.14;
  const archBaseY = h * 0.96;

  ctx.save();
  ctx.beginPath();
  ctx.rect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
  ctx.moveTo(cx, archTopY);
  ctx.bezierCurveTo(
    cx - archOpenW * 0.38,
    archTopY + h * 0.08,
    cx - archOpenW,
    archTopY + h * 0.18,
    cx - archOpenW,
    archTopY + h * 0.42
  );
  ctx.lineTo(cx - archOpenW, archBaseY);
  ctx.lineTo(cx + archOpenW, archBaseY);
  ctx.lineTo(cx + archOpenW, archTopY + h * 0.42);
  ctx.bezierCurveTo(
    cx + archOpenW,
    archTopY + h * 0.18,
    cx + archOpenW * 0.38,
    archTopY + h * 0.08,
    cx,
    archTopY
  );
  ctx.closePath();

  const stoneGrad = ctx.createLinearGradient(0, 0, w, h);
  stoneGrad.addColorStop(0, hexToRgba('#0c1226', 0.92));
  stoneGrad.addColorStop(0.5, hexToRgba(theme.bgTop, 0.88));
  stoneGrad.addColorStop(1, hexToRgba('#080c1a', 0.94));
  ctx.fillStyle = stoneGrad;
  ctx.fill('evenodd');
  ctx.restore();

  // Golden ornamental arch trim
  ctx.strokeStyle = hexToRgba(theme.primaryAccent, 0.65);
  ctx.lineWidth = Math.max(2, unit * 0.0045);
  ctx.beginPath();
  ctx.moveTo(cx, archTopY);
  ctx.bezierCurveTo(
    cx - archOpenW * 0.38,
    archTopY + h * 0.08,
    cx - archOpenW,
    archTopY + h * 0.18,
    cx - archOpenW,
    archTopY + h * 0.42
  );
  ctx.lineTo(cx - archOpenW, archBaseY);
  ctx.moveTo(cx, archTopY);
  ctx.bezierCurveTo(
    cx + archOpenW * 0.38,
    archTopY + h * 0.08,
    cx + archOpenW,
    archTopY + h * 0.18,
    cx + archOpenW,
    archTopY + h * 0.42
  );
  ctx.lineTo(cx + archOpenW, archBaseY);
  ctx.stroke();

  // Lush floral clusters framing the archway
  const flowerRand = seededRand(8831);
  const flowerPalette = ['#f8e8e0', '#e9a9b0', theme.primaryAccent, '#d7b89c', '#f4d9c6'];
  for (let i = 0; i < 42; i++) {
    const t = i / 41;
    const angle = Math.PI * t;
    const fx = cx - Math.cos(angle) * archOpenW * (0.98 + (flowerRand() - 0.5) * 0.16);
    const fy = archTopY + h * 0.42 - Math.sin(angle) * (h * 0.28 + (flowerRand() - 0.5) * 26);
    const fr = unit * (0.015 + flowerRand() * 0.024);
    ctx.fillStyle = hexToRgba('#1b3b36', 0.55);
    ctx.beginPath();
    ctx.arc(fx + (flowerRand() - 0.5) * 14, fy + (flowerRand() - 0.5) * 14, fr * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexToRgba(flowerPalette[i % flowerPalette.length], 0.72);
    ctx.beginPath();
    ctx.arc(fx, fy, fr * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hanging glowing lanterns on left & right inner arch
  for (const side of [-1, 1]) {
    const lx = cx + side * archOpenW * 0.72;
    const ly = archTopY + h * 0.26;
    ctx.strokeStyle = hexToRgba(theme.primaryAccent, 0.7);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, archTopY + h * 0.1);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    const sway = Math.sin(timeSec * 1.3 + side) * 3;
    const lGlow = ctx.createRadialGradient(lx + sway, ly + 12, 2, lx + sway, ly + 12, unit * 0.08);
    lGlow.addColorStop(0, hexToRgba('#fff3c9', 0.92 * glowFactor));
    lGlow.addColorStop(0.35, hexToRgba(theme.primaryAccent, 0.35 * glowFactor));
    lGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(lx + sway, ly + 12, unit * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexToRgba('#ffe9a6', 0.95);
    drawRoundedRect(ctx, lx + sway - 7, ly, 14, 22, 6);
    ctx.fill();
  }

  ctx.restore();
}

function createButterflySeeds(count: number, secondaryAccent: string): ButterflySeed[] {
  const rand = seededRand(424242);
  const tints = [secondaryAccent, '#7ad7ff', '#38bdf8', '#bde9ff'];
  return Array.from({ length: count }, (_, i) => ({
    baseX: 0.12 + rand() * 0.76,
    baseY: 0.14 + rand() * 0.68,
    ampX: 0.05 + rand() * 0.09,
    ampY: 0.03 + rand() * 0.07,
    freqX: 0.25 + rand() * 0.45,
    freqY: 0.45 + rand() * 0.55,
    phase: rand() * Math.PI * 2,
    wingFreq: 5.5 + rand() * 4.5,
    scale: 0.6 + rand() * 0.8,
    tint: tints[i % tints.length],
  }));
}

function createPetalSeeds(count: number, accent: string): PetalSeed[] {
  const rand = seededRand(991177);
  const colors = ['#f9e6e2', '#f3c2c8', '#fff6e8', accent];
  return Array.from({ length: count }, (_, i) => ({
    x: rand(),
    speedY: 0.045 + rand() * 0.065,
    swayAmp: 0.015 + rand() * 0.035,
    swayFreq: 0.6 + rand() * 1.1,
    phase: rand() * Math.PI * 2,
    size: 4 + rand() * 6,
    rotSpeed: (rand() - 0.5) * 2.4,
    color: colors[i % colors.length],
  }));
}

function createSparkleSeeds(count: number): SparkleSeed[] {
  const rand = seededRand(771133);
  return Array.from({ length: count }, () => ({
    x: 0.08 + rand() * 0.84,
    y: 0.1 + rand() * 0.85,
    size: 1.4 + rand() * 3.2,
    twinkleFreq: 1.4 + rand() * 3.2,
    driftSpeed: 0.012 + rand() * 0.025,
    phase: rand() * Math.PI * 2,
  }));
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: InvitationConfig,
  timeSec: number,
  butterflies: ButterflySeed[],
  petals: PetalSeed[],
  sparkles: SparkleSeed[]
): void {
  const { scene, theme } = config;
  const unit = Math.min(w, h);

  // Twinkling sparkles
  if (scene.showSparkles) {
    for (const s of sparkles) {
      const sy = ((s.y - timeSec * s.driftSpeed) % 1 + 1) % 1;
      const alpha = 0.18 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * s.twinkleFreq + s.phase), 2);
      const x = s.x * w;
      const y = sy * h;
      const r = s.size * (unit / 720);

      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.5);
      g.addColorStop(0, hexToRgba('#fff7d6', alpha));
      g.addColorStop(0.45, hexToRgba(theme.primaryAccent, alpha * 0.55));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Falling petals
  if (scene.showPetals) {
    for (const p of petals) {
      const py = ((p.phase / (Math.PI * 2) + timeSec * p.speedY) % 1.12) - 0.06;
      const px = p.x + Math.sin(timeSec * p.swayFreq + p.phase) * p.swayAmp;
      const x = px * w;
      const y = py * h;
      const sz = p.size * (unit / 720);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(timeSec * p.rotSpeed + p.phase);
      ctx.fillStyle = hexToRgba(p.color, 0.58);
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 1.15, sz * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Iridescent fluttering blue butterflies
  if (scene.showButterflies && butterflies.length > 0) {
    const glowAmt = scene.butterflyGlow / 100;
    const speed = scene.butterflySpeed;
    for (const b of butterflies) {
      const t = timeSec * speed;
      const x = (b.baseX + Math.sin(t * b.freqX + b.phase) * b.ampX) * w;
      const y =
        (b.baseY + Math.cos(t * b.freqY + b.phase * 1.3) * b.ampY) * h;
      const dx = Math.cos(t * b.freqX + b.phase) * b.ampX * b.freqX;
      const dy = -Math.sin(t * b.freqY + b.phase * 1.3) * b.ampY * b.freqY;
      const heading = Math.atan2(dy, dx) * 0.35;
      const flap = 0.28 + 0.72 * Math.abs(Math.sin(t * b.wingFreq + b.phase));
      const sz = 11 * b.scale * (unit / 720);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(heading);

      if (glowAmt > 0.05) {
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, sz * 2.8);
        halo.addColorStop(0, hexToRgba(b.tint, 0.55 * glowAmt));
        halo.addColorStop(0.5, hexToRgba(theme.secondaryAccent, 0.2 * glowAmt));
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Upper wings
      ctx.fillStyle = hexToRgba(b.tint, 0.88);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * flap, 1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(sz * 0.55, -sz * 0.95, sz * 1.35, -sz * 0.55, sz * 0.95, sz * 0.12);
        ctx.bezierCurveTo(sz * 0.72, sz * 0.32, sz * 0.3, sz * 0.12, 0, 0);
        ctx.fill();

        // Lower wing
        ctx.fillStyle = hexToRgba('#e6f8ff', 0.72);
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.08);
        ctx.bezierCurveTo(sz * 0.55, sz * 0.12, sz * 0.82, sz * 0.65, sz * 0.38, sz * 0.78);
        ctx.bezierCurveTo(sz * 0.14, sz * 0.72, 0, sz * 0.36, 0, sz * 0.08);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = hexToRgba(b.tint, 0.88);
      }

      // Delicate glowing body
      ctx.fillStyle = '#f8fdff';
      ctx.beginPath();
      ctx.ellipse(0, sz * 0.12, sz * 0.1, sz * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
}

function drawCardBacking(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: ThemeTokens,
  alpha: number
): void {
  if (theme.cardStyle === 'minimal' || alpha <= 0.01) return;
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24);
  if (theme.cardStyle === 'solid') {
    ctx.fillStyle = hexToRgba(theme.cardSurface, 0.92 * alpha);
  } else if (theme.cardStyle === 'dark-gradient') {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, hexToRgba(theme.bgTop, 0.84 * alpha));
    grad.addColorStop(1, hexToRgba(theme.cardSurface, 0.92 * alpha));
    ctx.fillStyle = grad;
  } else {
    // frosted
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, hexToRgba(theme.cardSurface, 0.68 * alpha));
    grad.addColorStop(1, hexToRgba(theme.bgBottom, 0.56 * alpha));
    ctx.fillStyle = grad;
  }
  ctx.fill();

  ctx.strokeStyle = hexToRgba(theme.cardBorder, 0.42 * alpha);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle top highlight hairline
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 1);
  ctx.lineTo(x + w - 28, y + 1);
  ctx.strokeStyle = hexToRgba(theme.primaryAccent, 0.55 * alpha);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(' ');
        break;
      }
      current = words[i];
    }
  }
  lines.push(current);
  // Ellipsize last line if still overflowing
  const lastIdx = lines.length - 1;
  if (ctx.measureText(lines[lastIdx]).width > maxWidth) {
    let truncated = lines[lastIdx];
    while (truncated.length > 3 && ctx.measureText(`${truncated}…`).width > maxWidth) {
      truncated = truncated.slice(0, -1);
    }
    lines[lastIdx] = `${truncated.trim()}…`;
  }
  return lines;
}

function drawOrnamentalDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfWidth: number,
  accent: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const gLeft = ctx.createLinearGradient(cx - halfWidth, y, cx - 12, y);
  gLeft.addColorStop(0, 'rgba(0,0,0,0)');
  gLeft.addColorStop(1, accent);
  ctx.strokeStyle = gLeft;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfWidth, y);
  ctx.lineTo(cx - 14, y);
  ctx.stroke();

  const gRight = ctx.createLinearGradient(cx + 12, y, cx + halfWidth, y);
  gRight.addColorStop(0, accent);
  gRight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.strokeStyle = gRight;
  ctx.beginPath();
  ctx.moveTo(cx + 14, y);
  ctx.lineTo(cx + halfWidth, y);
  ctx.stroke();

  // Center diamond
  ctx.translate(cx, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = accent;
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
}

function drawMonogramCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  monogram: string,
  theme: ThemeTokens,
  alpha: number,
  pulse: number
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;

  const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.9);
  glow.addColorStop(0, hexToRgba(theme.primaryAccent, 0.35 * pulse));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotated square
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const s = radius * 1.15;
  ctx.fillStyle = hexToRgba(theme.cardSurface, 0.72);
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = hexToRgba(theme.primaryAccent, 0.85);
  ctx.lineWidth = 2;
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = hexToRgba(theme.primaryAccent, 0.35);
  ctx.lineWidth = 1;
  const s2 = s * 0.82;
  ctx.strokeRect(-s2 / 2, -s2 / 2, s2, s2);
  ctx.restore();

  // Monogram lettering
  const fontSize = Math.max(18, radius * (monogram.length > 5 ? 0.34 : 0.44));
  ctx.font = `600 ${fontSize}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = theme.primaryAccent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(monogram, cx, cy + 1);

  ctx.restore();
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  accent: string,
  textColor: string,
  bodyFont: string,
  fontSize: number
): void {
  if (!text.trim()) return;
  ctx.save();
  ctx.font = `600 ${fontSize}px "${bodyFont}", "Plus Jakarta Sans", sans-serif`;
  const upper = text.toUpperCase();
  const tw = ctx.measureText(upper).width;
  const padX = fontSize * 1.5;
  const pillW = tw + padX * 2;
  const pillH = fontSize * 2.2;
  drawRoundedRect(ctx, cx - pillW / 2, cy - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fillStyle = hexToRgba(accent, 0.16);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accent, 0.6);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(upper, cx, cy + 0.5);
  ctx.restore();
}

function drawCornerFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  alpha: number
): void {
  const inset = Math.min(w, h) * 0.045;
  const arm = Math.min(w, h) * 0.065;
  ctx.save();
  ctx.strokeStyle = hexToRgba(accent, 0.42 * alpha);
  ctx.lineWidth = 1.5;

  const corners: [number, number, number, number][] = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * arm);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * arm, cy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEventCardContent(
  ctx: CanvasRenderingContext2D,
  evt: WeddingEvent,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: ThemeTokens,
  alpha: number
): void {
  drawCardBacking(ctx, x, y, w, h, theme, alpha);
  ctx.save();
  ctx.globalAlpha *= alpha;

  const pad = Math.min(w, h) * 0.095;
  const cx = x + w / 2;

  // Color dot + category label
  const dotY = y + pad + 12;
  ctx.fillStyle = evt.badgeColor || theme.primaryAccent;
  ctx.beginPath();
  ctx.arc(cx, dotY, 7, 0, Math.PI * 2);
  ctx.fill();

  const headingSize = Math.round(Math.min(w * 0.11, h * 0.18) * theme.fontScale);
  ctx.font = `600 ${headingSize}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = theme.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(evt.name, cx, dotY + headingSize * 0.95);

  const divY = dotY + headingSize * 1.55;
  drawOrnamentalDivider(ctx, cx, divY, w * 0.24, evt.badgeColor || theme.primaryAccent, 0.9);

  const bodySize = Math.round(Math.min(22, Math.max(14, w * 0.036)) * theme.fontScale);
  ctx.font = `500 ${bodySize}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = theme.primaryAccent;
  const timeLine = [evt.startTime, evt.endTime].filter(Boolean).join(' – ');
  const dateTimeText = [evt.dateDay, timeLine].filter(Boolean).join('  ·  ');
  const dtLines = wrapText(ctx, dateTimeText, w - pad * 1.8, 2);
  let cursorY = divY + bodySize * 1.75;
  for (const line of dtLines) {
    ctx.fillText(line, cx, cursorY);
    cursorY += bodySize * 1.38;
  }

  if (evt.venueName) {
    ctx.font = `600 ${Math.round(bodySize * 1.05)}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = theme.textPrimary;
    const vLines = wrapText(ctx, evt.venueName, w - pad * 1.8, 2);
    cursorY += bodySize * 0.45;
    for (const line of vLines) {
      ctx.fillText(line, cx, cursorY);
      cursorY += bodySize * 1.35;
    }
  }

  if (evt.dressCode) {
    cursorY += bodySize * 0.85;
    drawBadgePill(
      ctx,
      cx,
      Math.min(y + h - pad - bodySize * 0.6, cursorY),
      `Attire: ${evt.dressCode}`,
      evt.badgeColor || theme.primaryAccent,
      theme.textPrimary,
      theme.bodyFont,
      Math.max(11, Math.round(bodySize * 0.68))
    );
  }

  ctx.restore();
}

function drawTimelineScenes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: InvitationConfig,
  p: number,
  timeSec: number
): void {
  const { theme, couple, events, rsvp } = config;
  const isPortrait = h > w;
  const unit = Math.min(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const fs = theme.fontScale;

  // SCENE 1: 0% – 22% (Opening archway + glowing monogram + blessings + greeting badge)
  const s1 = sceneEnvelope(p, 0, 0.24, 0.04, 0.05);
  if (s1 > 0.01) {
    const rise = (1 - easeOutCubic(clamp01(p / 0.14))) * 22;
    const pulse = 0.88 + 0.12 * Math.sin(timeSec * 2.1);
    const cardW = isPortrait ? w * 0.82 : Math.min(w * 0.64, 720);
    const cardH = isPortrait ? h * 0.42 : Math.min(h * 0.62, 420);
    const cardX = cx - cardW / 2;
    const cardY = cy - cardH / 2 + rise;

    ctx.save();
    ctx.globalAlpha = s1;
    drawCardBacking(ctx, cardX, cardY, cardW, cardH, theme, s1);

    drawMonogramCrest(
      ctx,
      cx,
      cardY + cardH * 0.34,
      unit * 0.115,
      deriveMonogram(config),
      theme,
      1,
      pulse
    );

    const blessSize = Math.round(Math.max(16, unit * 0.036) * fs);
    ctx.font = `italic 500 ${blessSize}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = theme.textPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const blessLines = wrapText(ctx, couple.blessingsLine, cardW * 0.84, 2);
    let by = cardY + cardH * 0.64;
    for (const line of blessLines) {
      ctx.fillText(line, cx, by);
      by += blessSize * 1.32;
    }

    drawOrnamentalDivider(ctx, cx, by + 6, cardW * 0.22, theme.primaryAccent, 0.9);
    drawBadgePill(
      ctx,
      cx,
      Math.min(cardY + cardH - 36, by + 40),
      couple.greetingBadge || 'Royal Celebration',
      theme.primaryAccent,
      theme.primaryAccent,
      theme.bodyFont,
      Math.max(11, Math.round(unit * 0.02 * fs))
    );
    ctx.restore();
  }

  // SCENE 2: 22% – 52% (Couple names reveal, date & location)
  const s2 = sceneEnvelope(p, 0.21, 0.54, 0.055, 0.055);
  if (s2 > 0.01) {
    const localP = clamp01((p - 0.21) / 0.15);
    const rise = (1 - easeOutCubic(localP)) * 24;
    const cardW = isPortrait ? w * 0.88 : Math.min(w * 0.78, 920);
    const cardH = isPortrait ? h * 0.48 : Math.min(h * 0.68, 460);
    const cardX = cx - cardW / 2;
    const cardY = cy - cardH / 2 + rise;

    ctx.save();
    ctx.globalAlpha = s2;
    drawCardBacking(ctx, cardX, cardY, cardW, cardH, theme, s2);

    const hostSize = Math.round(Math.max(13, unit * 0.023) * fs);
    ctx.font = `400 ${hostSize}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hostLines = wrapText(ctx, couple.hostLine, cardW * 0.84, 2);
    let hy = cardY + cardH * 0.18;
    for (const line of hostLines) {
      ctx.fillText(line, cx, hy);
      hy += hostSize * 1.38;
    }

    const nameSizeBase = isPortrait ? unit * 0.095 : unit * 0.105;
    const groom = couple.groomName || 'Groom Name';
    const bride = couple.brideName || 'Bride Name';
    const maxNameLen = Math.max(groom.length, bride.length);
    const nameScale = maxNameLen > 16 ? 0.74 : maxNameLen > 12 ? 0.86 : 1;
    const nameSize = Math.round(nameSizeBase * nameScale * fs);

    ctx.font = `600 ${nameSize}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = theme.textPrimary;
    ctx.shadowColor = hexToRgba(theme.primaryAccent, 0.35);
    ctx.shadowBlur = 18;

    const namesCenterY = cardY + cardH * 0.48;
    ctx.fillText(groom, cx, namesCenterY - nameSize * 0.78);

    ctx.font = `italic 500 ${Math.round(nameSize * 0.6)}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = theme.primaryAccent;
    ctx.fillText('&', cx, namesCenterY + 2);

    ctx.font = `600 ${nameSize}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(bride, cx, namesCenterY + nameSize * 0.82);
    ctx.shadowBlur = 0;

    drawOrnamentalDivider(ctx, cx, cardY + cardH * 0.72, cardW * 0.25, theme.primaryAccent, 0.9);

    const metaSize = Math.round(Math.max(15, unit * 0.028) * fs);
    ctx.font = `600 ${metaSize}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = theme.primaryAccent;
    ctx.fillText(couple.weddingDateLabel || 'Event Date & Time', cx, cardY + cardH * 0.81);

    ctx.font = `400 ${Math.round(metaSize * 0.86)}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = theme.textMuted;
    const locLines = wrapText(
      ctx,
      couple.weddingLocationLabel || 'Venue Address & Maps URL',
      cardW * 0.82,
      2
    );
    let ly = cardY + cardH * 0.885;
    for (const line of locLines) {
      ctx.fillText(line, cx, ly);
      ly += metaSize * 1.15;
    }

    ctx.restore();
  }

  // SCENE 3: 52% – 82% (Featured celebration events cycling through up to 4)
  const s3 = sceneEnvelope(p, 0.51, 0.84, 0.045, 0.045);
  if (s3 > 0.01) {
    const featured = events.slice(0, 4);
    const headerSize = Math.round(Math.max(14, unit * 0.024) * fs);

    ctx.save();
    ctx.globalAlpha = s3;
    drawBadgePill(
      ctx,
      cx,
      isPortrait ? h * 0.2 : h * 0.145,
      'Celebration Schedule',
      theme.primaryAccent,
      theme.primaryAccent,
      theme.bodyFont,
      Math.max(11, Math.round(headerSize * 0.78))
    );

    if (featured.length > 0) {
      const span = 0.84 - 0.51;
      const segLen = span / featured.length;
      const cardW = isPortrait ? w * 0.84 : Math.min(w * 0.68, 760);
      const cardH = isPortrait ? h * 0.44 : Math.min(h * 0.54, 380);
      const cardX = cx - cardW / 2;
      const baseCardY = cy - cardH / 2 + (isPortrait ? 16 : 24);

      featured.forEach((evt, idx) => {
        const segStart = 0.51 + idx * segLen;
        const segEnd = segStart + segLen;
        const fadeEdge = Math.min(0.032, segLen * 0.28);
        const alpha = sceneEnvelope(p, segStart, segEnd, fadeEdge, fadeEdge);
        if (alpha <= 0.01) return;
        const slideOffset = (1 - easeOutCubic(clamp01((p - segStart) / (segLen * 0.45)))) * 28;
        ctx.save();
        ctx.globalAlpha = s3 * alpha;
        drawEventCardContent(ctx, evt, cardX, baseCardY + slideOffset, cardW, cardH, theme, alpha);
        ctx.restore();
      });

      // Step indicator dots
      const activeIdx = Math.min(
        featured.length - 1,
        Math.max(0, Math.floor((p - 0.51) / segLen))
      );
      const dotsY = isPortrait ? h * 0.8 : h * 0.86;
      const dotGap = 18;
      const startX = cx - ((featured.length - 1) * dotGap) / 2;
      featured.forEach((evt, idx) => {
        ctx.fillStyle =
          idx === activeIdx
            ? evt.badgeColor || theme.primaryAccent
            : hexToRgba(theme.textMuted, 0.35);
        ctx.beginPath();
        ctx.arc(startX + idx * dotGap, dotsY, idx === activeIdx ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      const cardW = isPortrait ? w * 0.8 : Math.min(w * 0.62, 680);
      const cardH = Math.min(h * 0.42, 300);
      drawCardBacking(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, theme, s3);
      ctx.font = `600 ${Math.round(unit * 0.06 * fs)}px "${theme.headingFont}", Georgia, serif`;
      ctx.fillStyle = theme.textPrimary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Save the Date', cx, cy);
    }
    ctx.restore();
  }

  // SCENE 4: 82% – 100% (RSVP finale card + monogram + save-the-date closing)
  const s4 = sceneEnvelope(p, 0.81, 1.0, 0.05, 0.04);
  if (s4 > 0.01) {
    const rise = (1 - easeOutCubic(clamp01((p - 0.81) / 0.1))) * 20;
    const pulse = 0.9 + 0.1 * Math.sin(timeSec * 2.4);
    const cardW = isPortrait ? w * 0.84 : Math.min(w * 0.68, 760);
    const cardH = isPortrait ? h * 0.48 : Math.min(h * 0.66, 440);
    const cardX = cx - cardW / 2;
    const cardY = cy - cardH / 2 + rise;

    ctx.save();
    ctx.globalAlpha = s4;
    drawCardBacking(ctx, cardX, cardY, cardW, cardH, theme, s4);

    drawMonogramCrest(
      ctx,
      cx,
      cardY + cardH * 0.27,
      unit * 0.095,
      deriveMonogram(config),
      theme,
      1,
      pulse
    );

    const titleSize = Math.round(Math.max(28, unit * 0.066) * fs);
    ctx.font = `600 ${titleSize}px "${theme.headingFont}", "Cormorant Garamond", Georgia, serif`;
    ctx.fillStyle = theme.textPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Save the Date', cx, cardY + cardH * 0.54);

    drawOrnamentalDivider(ctx, cx, cardY + cardH * 0.625, cardW * 0.24, theme.primaryAccent, 0.9);

    const bodySize = Math.round(Math.max(14, unit * 0.024) * fs);
    ctx.font = `500 ${bodySize}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = theme.primaryAccent;
    const deadlineText =
      rsvp.enabled && rsvp.deadline
        ? rsvp.deadline
        : 'We cannot wait to celebrate with you';
    const dLines = wrapText(ctx, deadlineText, cardW * 0.82, 2);
    let dy = cardY + cardH * 0.72;
    for (const line of dLines) {
      ctx.fillText(line, cx, dy);
      dy += bodySize * 1.32;
    }

    const contact = [rsvp.phone, rsvp.email].filter(Boolean).join('  ·  ');
    if (rsvp.enabled && contact) {
      ctx.font = `400 ${Math.round(bodySize * 0.82)}px "${theme.bodyFont}", "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = theme.textMuted;
      ctx.fillText(contact, cx, Math.min(cardY + cardH - 42, dy + 16));
    }

    ctx.restore();
  }
}

export async function exportSceneVideo(options: VideoExportOptions): Promise<VideoExportResult> {
  const { config, aspect, onProgress, signal } = options;
  const durationSec = Math.min(60, Math.max(2, options.durationSec || config.scene.durationSec || 12));
  const fps = Math.min(60, Math.max(15, options.fps || 30));
  const { width, height } = getDimensions(aspect);

  if (signal?.aborted) throw createAbortError();

  const { mimeType, extension } = pickSupportedMimeType();
  onProgress?.(0.03, 'Preparing fonts & cinema canvas…');

  await waitForFonts();
  if (signal?.aborted) throw createAbortError();

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for video export.');
  }

  onProgress?.(0.08, 'Loading archway scene media…');

  const fallbackImgUrl = aspect === '9:16' ? '/assets/archway_tall.jpg' : '/assets/archway_wide.jpg';
  let bgImage: HTMLImageElement | null = null;
  let bgVideo: HTMLVideoElement | null = null;

  try {
    const srcType = config.scene.source;
    if (srcType === 'custom-video' && config.scene.customMediaUrl) {
      bgVideo = await loadVideo(config.scene.customMediaUrl);
      if (!bgVideo) {
        bgImage = await loadImage(fallbackImgUrl);
      }
    } else if (srcType === 'video' && config.scene.videoUrl) {
      bgVideo = await loadVideo(config.scene.videoUrl);
      if (!bgVideo) {
        bgImage = await loadImage(fallbackImgUrl);
      }
    } else if (srcType === 'custom-image' && config.scene.customMediaUrl) {
      bgImage = await loadImage(config.scene.customMediaUrl);
      if (!bgImage) {
        bgImage = await loadImage(fallbackImgUrl);
      }
    } else if (srcType === 'generated') {
      bgImage = await loadImage(fallbackImgUrl);
    }
    // srcType === 'fallback-svg' intentionally uses procedural archway on canvas
  } catch {
    bgImage = null;
    bgVideo = null;
  }

  if (signal?.aborted) {
    if (bgVideo) {
      bgVideo.pause();
      bgVideo.removeAttribute('src');
      bgVideo.load();
    }
    throw createAbortError();
  }

  const butterflies = createButterflySeeds(
    Math.max(0, Math.min(30, config.scene.butterflyCount)),
    config.theme.secondaryAccent
  );
  const petals = createPetalSeeds(28, config.theme.primaryAccent);
  const sparkles = createSparkleSeeds(36);

  const canvasWithStream = canvas as HTMLCanvasElement & {
    captureStream?: (frameRate?: number) => MediaStream;
  };
  if (typeof canvasWithStream.captureStream !== 'function') {
    throw new Error('This browser does not support canvas video stream capture.');
  }

  const stream = canvasWithStream.captureStream(fps);
  const chunks: BlobPart[] = [];
  let recorder: MediaRecorder | null = null;
  let timerId: number | null = null;
  let stopped = false;

  const cleanup = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    try {
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      // ignore
    }
    if (bgVideo) {
      try {
        bgVideo.pause();
        bgVideo.removeAttribute('src');
        bgVideo.load();
      } catch {
        // ignore
      }
      bgVideo = null;
    }
  };

  try {
    if (bgVideo) {
      try {
        bgVideo.currentTime = 0;
        await bgVideo.play();
      } catch {
        // If autoplay blocked, try to use fallback image gracefully
        bgVideo = null;
        if (!bgImage) bgImage = await loadImage(fallbackImgUrl);
      }
    }

    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: aspect === '9:16' || aspect === '16:9' ? 4_500_000 : 3_600_000,
    });

    const recordedBlobPromise = new Promise<Blob>((resolve, reject) => {
      if (!recorder) {
        reject(new Error('Failed to initialize MediaRecorder.'));
        return;
      }
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      recorder.onerror = () => {
        reject(new Error('MediaRecorder encountered an error while encoding the video.'));
      };
      recorder.onstop = () => {
        stopped = true;
        resolve(new Blob(chunks, { type: mimeType }));
      };
    });

    const onAbort = () => {
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    const renderFrame = (timeSec: number) => {
      const p = clamp01(timeSec / durationSec);
      const { theme, scene } = config;
      const fx = aspect === '9:16' ? scene.mobileFocalX : scene.focalX;
      const fy = aspect === '9:16' ? scene.mobileFocalY : scene.focalY;

      // Camera motion from transition type
      let zoom = 1;
      let offsetX = 0;
      let offsetY = 0;
      if (scene.transition === 'zoom-through') {
        zoom = 1.0 + easeInOutCubic(p) * 0.18;
      } else if (scene.transition === 'slide') {
        zoom = 1.08;
        offsetX = Math.sin(p * Math.PI) * (width * -0.025);
        offsetY = (p - 0.5) * (height * -0.02);
      } else {
        zoom = 1.0 + p * 0.05;
      }

      // Base background
      ctx.save();
      ctx.fillStyle = theme.bgTop;
      ctx.fillRect(0, 0, width, height);

      try {
        ctx.filter = `brightness(${theme.brightness}%) contrast(${theme.contrast}%) saturate(${theme.saturation}%)`;
      } catch {
        ctx.filter = 'none';
      }

      if (bgVideo && bgVideo.readyState >= 2 && bgVideo.videoWidth > 0) {
        drawObjectCover(
          ctx,
          bgVideo,
          bgVideo.videoWidth,
          bgVideo.videoHeight,
          width,
          height,
          fx,
          fy,
          zoom,
          offsetX,
          offsetY
        );
      } else if (bgImage && bgImage.naturalWidth > 0) {
        drawObjectCover(
          ctx,
          bgImage,
          bgImage.naturalWidth,
          bgImage.naturalHeight,
          width,
          height,
          fx,
          fy,
          zoom,
          offsetX,
          offsetY
        );
      } else {
        ctx.filter = 'none';
        drawProceduralArchway(ctx, width, height, theme, scene.ambientGlow, timeSec, zoom, offsetX, offsetY);
      }
      ctx.filter = 'none';
      ctx.restore();

      // Sky tint & twilight scrim
      const tintGrad = ctx.createLinearGradient(0, 0, 0, height);
      tintGrad.addColorStop(0, hexToRgba(theme.bgTop, 0.42));
      tintGrad.addColorStop(0.5, hexToRgba(theme.skyTint, 0.16));
      tintGrad.addColorStop(1, hexToRgba(theme.bgBottom, 0.52));
      ctx.fillStyle = tintGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient golden pavilion glow pulse
      if (scene.ambientGlow > 0) {
        const gPulse = (scene.ambientGlow / 100) * (0.85 + 0.15 * Math.sin(timeSec * 1.6));
        const glowGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.52,
          width * 0.02,
          width * 0.5,
          height * 0.52,
          Math.max(width, height) * 0.46
        );
        glowGrad.addColorStop(0, hexToRgba('#ffe6a6', 0.22 * gPulse));
        glowGrad.addColorStop(0.55, hexToRgba(theme.primaryAccent, 0.08 * gPulse));
        glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Vignette overlay
      const vig = clamp01(theme.vignetteOpacity / 100);
      if (vig > 0.01) {
        const vigGrad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          Math.min(width, height) * 0.26,
          width / 2,
          height / 2,
          Math.max(width, height) * 0.72
        );
        vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
        vigGrad.addColorStop(1, `rgba(4, 7, 18, ${(vig * 0.92).toFixed(3)})`);
        ctx.fillStyle = vigGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Atmospheric FX particles
      drawParticles(ctx, width, height, config, timeSec, butterflies, petals, sparkles);

      // Ornamental corner frame
      drawCornerFrame(ctx, width, height, theme.primaryAccent, 0.75 + 0.25 * Math.sin(timeSec * 1.2));

      // Editorial wedding timeline typography scenes
      drawTimelineScenes(ctx, width, height, config, p, timeSec);

      // Soft cinema fade in/out for 'fade' transition (or gentle tail fade)
      if (scene.transition === 'fade') {
        if (p < 0.06) {
          ctx.fillStyle = hexToRgba(theme.bgTop, 1 - p / 0.06);
          ctx.fillRect(0, 0, width, height);
        } else if (p > 0.94) {
          ctx.fillStyle = hexToRgba(theme.bgTop, (p - 0.94) / 0.06);
          ctx.fillRect(0, 0, width, height);
        }
      } else if (p > 0.96) {
        ctx.fillStyle = hexToRgba(theme.bgTop, ((p - 0.96) / 0.04) * 0.5);
        ctx.fillRect(0, 0, width, height);
      }
    };

    // Draw initial frame before starting recorder
    renderFrame(0);
    onProgress?.(0.12, 'Recording cinematic invitation…');

    recorder.start(250);
    const startMs = performance.now();
    const frameIntervalMs = 1000 / fps;
    const totalMs = durationSec * 1000;

    await new Promise<void>((resolve, reject) => {
      const tick = () => {
        if (signal?.aborted) {
          reject(createAbortError());
          return;
        }
        const elapsedMs = performance.now() - startMs;
        const clampedSec = Math.min(durationSec, elapsedMs / 1000);
        try {
          renderFrame(clampedSec);
        } catch (err) {
          reject(err);
          return;
        }

        const pct = 0.12 + 0.82 * clamp01(elapsedMs / totalMs);
        const phaseLabel =
          clampedSec / durationSec < 0.22
            ? 'Rendering opening archway…'
            : clampedSec / durationSec < 0.52
            ? 'Rendering couple reveal…'
            : clampedSec / durationSec < 0.82
            ? 'Rendering celebration events…'
            : 'Rendering RSVP finale…';
        onProgress?.(pct, phaseLabel);

        if (elapsedMs >= totalMs) {
          resolve();
          return;
        }
        timerId = window.setTimeout(tick, Math.max(8, frameIntervalMs));
      };
      timerId = window.setTimeout(tick, frameIntervalMs);
    });

    onProgress?.(0.96, 'Finalizing video file…');
    if (recorder.state !== 'inactive') {
      if (typeof recorder.requestData === 'function') {
        try {
          recorder.requestData();
        } catch {
          // ignore
        }
      }
      recorder.stop();
    }

    const blob = await recordedBlobPromise;
    signal?.removeEventListener('abort', onAbort);

    if (signal?.aborted) throw createAbortError();
    if (!blob || blob.size === 0) {
      throw new Error('The recorded video file was empty. Please try another browser or shorter duration.');
    }

    const aspectTag = aspect.replace(':', 'x');
    const baseName = buildDefaultFilename(config, extension).replace(/\.[^.]+$/, '');
    const filename = `${baseName}-${aspectTag}.${extension}`;

    onProgress?.(1, 'Video ready for download!');
    return {
      blob,
      filename,
      mimeType,
      extension,
      width,
      height,
      durationSec,
    };
  } finally {
    if (!stopped && recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    cleanup();
  }
}
