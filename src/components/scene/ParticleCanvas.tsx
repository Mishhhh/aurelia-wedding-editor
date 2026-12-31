import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SceneSettings, ThemeTokens } from '../../types/schema';

export interface ParticleCanvasProps {
  scene: SceneSettings;
  theme: ThemeTokens;
  isPlaying: boolean;
  progress: number;
  reducedMotion?: boolean;
}

interface ButterflySeed {
  id: number;
  homeX: number;
  homeY: number;
  ampX: number;
  ampY: number;
  freqX: number;
  freqY: number;
  phase: number;
  flapRate: number;
  size: number;
  tint: string;
  glowTint: string;
  depth: number;
}

interface PetalSeed {
  id: number;
  x0: number;
  y0: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotSpeed: number;
  size: number;
  color: string;
  edgeColor: string;
  alpha: number;
}

interface SparkleSeed {
  id: number;
  x0: number;
  y0: number;
  riseSpeed: number;
  driftAmp: number;
  driftFreq: number;
  twinkleRate: number;
  phase: number;
  radius: number;
  warm: boolean;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return [89, 195, 255];
  }
  return [
    parseInt(expanded.slice(0, 2), 16),
    parseInt(expanded.slice(2, 4), 16),
    parseInt(expanded.slice(4, 6), 16),
  ];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildButterflySeeds(count: number): ButterflySeed[] {
  const rng = mulberry32(90421);
  const tints = ['#48c9ff', '#5ad7ff', '#3bb4f5', '#7be3ff', '#3e9fff'];
  const glows = ['#59c3ff', '#7ce7ff', '#4aa8ff'];

  return Array.from({ length: count }, (_, id) => {
    // Keep butterflies framing the archway naturally with graceful crossing flights
    const sideBias = id % 3 === 0 ? 0.5 : id % 2 === 0 ? 0.24 : 0.76;
    const homeX = clamp(sideBias + (rng() - 0.5) * 0.28, 0.1, 0.9);
    const homeY = clamp(0.16 + rng() * 0.58, 0.12, 0.8);
    const depth = 0.72 + rng() * 0.65;
    return {
      id,
      homeX,
      homeY,
      ampX: 0.055 + rng() * 0.11,
      ampY: 0.04 + rng() * 0.085,
      freqX: 0.24 + rng() * 0.28,
      freqY: 0.36 + rng() * 0.38,
      phase: rng() * Math.PI * 2,
      flapRate: 7.5 + rng() * 4.5,
      size: (9 + rng() * 7) * depth,
      tint: tints[Math.floor(rng() * tints.length)],
      glowTint: glows[Math.floor(rng() * glows.length)],
      depth,
    };
  });
}

function buildPetalSeeds(count: number): PetalSeed[] {
  const rng = mulberry32(31847);
  const palette: Array<[string, string]> = [
    ['#f9d6df', '#e5a4b4'], // blush rose
    ['#fff4e8', '#ebd3b8'], // soft ivory
    ['#fde1a9', '#e5a64d'], // warm gold-marigold
    ['#f4c0ce', '#d9899e'], // deep petal rose
  ];

  return Array.from({ length: count }, (_, id) => {
    const [color, edgeColor] = palette[Math.floor(rng() * palette.length)];
    return {
      id,
      x0: rng(),
      y0: rng(),
      speedY: 0.022 + rng() * 0.028,
      swayAmp: 0.015 + rng() * 0.032,
      swayFreq: 0.45 + rng() * 0.65,
      phase: rng() * Math.PI * 2,
      rotSpeed: (rng() > 0.5 ? 1 : -1) * (0.6 + rng() * 1.1),
      size: 4.5 + rng() * 5.2,
      color,
      edgeColor,
      alpha: 0.52 + rng() * 0.36,
    };
  });
}

function buildSparkleSeeds(count: number): SparkleSeed[] {
  const rng = mulberry32(77213);
  return Array.from({ length: count }, (_, id) => ({
    id,
    x0: 0.06 + rng() * 0.88,
    y0: rng(),
    riseSpeed: 0.012 + rng() * 0.022,
    driftAmp: 0.008 + rng() * 0.022,
    driftFreq: 0.5 + rng() * 0.8,
    twinkleRate: 1.4 + rng() * 2.2,
    phase: rng() * Math.PI * 2,
    radius: 1.0 + rng() * 2.2,
    warm: rng() > 0.3,
  }));
}

function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  flap: number,
  tint: string,
  glowTint: string,
  glowStrength: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft bioluminescent cyan halo
  if (glowStrength > 0.02) {
    const haloRadius = size * (2.2 + glowStrength * 1.8);
    const halo = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, haloRadius);
    const [gr, gg, gb] = hexToRgbTuple(glowTint);
    halo.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${0.55 * glowStrength})`);
    halo.addColorStop(0.42, `rgba(${gr}, ${gg}, ${gb}, ${0.2 * glowStrength})`);
    halo.addColorStop(1, `rgba(${gr}, ${gg}, ${gb}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wing foreshortening: oscillates smoothly between 0.14 (folded) and 1.0 (open)
  const wingSpread = 0.14 + 0.86 * Math.abs(Math.cos(flap));
  const drawSide = (dir: 1 | -1) => {
    ctx.save();
    ctx.scale(dir * wingSpread, 1);

    // Forewing iridescent gradient
    const fgGrad = ctx.createLinearGradient(0, -size * 0.9, size * 1.35, size * 0.2);
    fgGrad.addColorStop(0, '#c8f6ff');
    fgGrad.addColorStop(0.32, tint);
    fgGrad.addColorStop(0.78, '#1766c2');
    fgGrad.addColorStop(1, '#091b42');

    // Forewing silhouette
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.12);
    ctx.bezierCurveTo(
      size * 0.55,
      -size * 1.15,
      size * 1.55,
      -size * 0.98,
      size * 1.28,
      -size * 0.04,
    );
    ctx.bezierCurveTo(
      size * 1.06,
      size * 0.24,
      size * 0.42,
      size * 0.12,
      0,
      size * 0.06,
    );
    ctx.closePath();
    ctx.fillStyle = fgGrad;
    ctx.fill();

    // Subtle dark outer trim & white luminous marginal spots
    ctx.strokeStyle = 'rgba(10, 22, 54, 0.72)';
    ctx.lineWidth = Math.max(0.6, size * 0.075);
    ctx.stroke();

    // Hindwing scalloped silhouette
    const hgGrad = ctx.createLinearGradient(0, 0, size * 0.98, size * 0.96);
    hgGrad.addColorStop(0, '#9beaff');
    hgGrad.addColorStop(0.45, tint);
    hgGrad.addColorStop(0.88, '#1455ad');
    hgGrad.addColorStop(1, '#091a3d');

    ctx.beginPath();
    ctx.moveTo(0, size * 0.05);
    ctx.bezierCurveTo(
      size * 0.62,
      size * 0.04,
      size * 1.05,
      size * 0.44,
      size * 0.74,
      size * 0.86,
    );
    ctx.bezierCurveTo(
      size * 0.46,
      size * 1.1,
      size * 0.12,
      size * 0.72,
      0,
      size * 0.36,
    );
    ctx.closePath();
    ctx.fillStyle = hgGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 22, 54, 0.65)';
    ctx.lineWidth = Math.max(0.5, size * 0.065);
    ctx.stroke();

    // Specular iridescence vein highlight
    ctx.beginPath();
    ctx.moveTo(size * 0.12, -size * 0.06);
    ctx.quadraticCurveTo(size * 0.68, -size * 0.56, size * 1.02, -size * 0.25);
    ctx.strokeStyle = 'rgba(225, 252, 255, 0.58)';
    ctx.lineWidth = Math.max(0.5, size * 0.06);
    ctx.stroke();

    // Tiny luminous wingtip dots
    ctx.fillStyle = 'rgba(235, 253, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(size * 1.08, -size * 0.44, size * 0.075, 0, Math.PI * 2);
    ctx.arc(size * 1.12, -size * 0.22, size * 0.055, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawSide(1);
  drawSide(-1);

  // Delicate dark velvet body & antennae
  ctx.fillStyle = '#0c1630';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.08, size * 0.095, size * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(190, 240, 255, 0.62)';
  ctx.lineWidth = Math.max(0.45, size * 0.045);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.26);
  ctx.quadraticCurveTo(-size * 0.18, -size * 0.56, -size * 0.28, -size * 0.62);
  ctx.moveTo(0, -size * 0.26);
  ctx.quadraticCurveTo(size * 0.18, -size * 0.56, size * 0.28, -size * 0.62);
  ctx.stroke();

  ctx.restore();
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  tumble: number,
  color: string,
  edgeColor: string,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, 0.38 + 0.62 * Math.abs(Math.cos(tumble)));
  ctx.globalAlpha = alpha;

  const grad = ctx.createRadialGradient(-size * 0.2, -size * 0.2, size * 0.1, 0, 0, size * 1.1);
  grad.addColorStop(0, color);
  grad.addColorStop(1, edgeColor);

  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.9, -size * 0.45, size * 0.85, size * 0.75, 0, size);
  ctx.bezierCurveTo(-size * 0.85, size * 0.75, -size * 0.9, -size * 0.45, 0, -size);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.restore();
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({
  scene,
  theme,
  isPlaying,
  progress,
  reducedMotion: reducedMotionProp,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });

  // Detect prefers-reduced-motion automatically when prop isn't forced
  const [prefersReduced, setPrefersReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const reducedMotion = reducedMotionProp ?? prefersReduced;

  // Deterministic particle seeds
  const butterflyCount = clamp(Math.round(scene.butterflyCount), 0, 30);
  const butterflies = useMemo(() => buildButterflySeeds(butterflyCount), [butterflyCount]);
  const petals = useMemo(() => buildPetalSeeds(34), []);
  const sparkles = useMemo(() => buildSparkleSeeds(48), []);

  // Keep latest props in refs for seamless rAF loop without re-creating canvas
  const propsRef = useRef({ scene, theme, isPlaying, progress, reducedMotion });
  propsRef.current = { scene, theme, isPlaying, progress, reducedMotion };

  // Track continuous animation time offset when playing so pause/scrub stays seamless
  const playClockRef = useRef<number>(progress * Math.max(1, scene.durationSec));
  const lastFrameRef = useRef<number | null>(null);

  // When paused or scrubbed externally, lock clock to deterministic progress time
  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      playClockRef.current = clamp(progress, 0, 1) * Math.max(1, scene.durationSec);
      lastFrameRef.current = null;
    }
  }, [isPlaying, progress, scene.durationSec, reducedMotion]);

  // Draw helper
  const drawFrameRef = useRef<(t: number) => void>(() => {});
  drawFrameRef.current = (t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, dpr } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    const { scene: s, theme: th, reducedMotion: rm } = propsRef.current;
    const animT = rm ? clamp(propsRef.current.progress, 0, 1) * 4 : t;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const minDim = Math.min(width, height);
    const scaleUnit = clamp(minDim / 720, 0.52, 1.35);

    // 1. Ambient warm pavilion glow pulse
    const glowFactor = clamp(s.ambientGlow / 100, 0, 1);
    if (glowFactor > 0.01) {
      const pulse = rm ? 1 : 0.88 + 0.12 * Math.sin(animT * 1.15);
      const px = width * 0.5;
      const py = height * 0.53;
      const r = Math.max(width, height) * 0.34;
      const [ar, ag, ab] = hexToRgbTuple(th.primaryAccent);
      const pavGrad = ctx.createRadialGradient(px, py, 0, px, py, r);
      pavGrad.addColorStop(0, `rgba(255, 232, 175, ${0.22 * glowFactor * pulse})`);
      pavGrad.addColorStop(0.35, `rgba(${ar}, ${ag}, ${ab}, ${0.14 * glowFactor * pulse})`);
      pavGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = pavGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    }

    // 2. Twinkling sparkles / rising golden fireflies
    if (s.showSparkles) {
      const [ar, ag, ab] = hexToRgbTuple(th.primaryAccent);
      const [sr, sg, sb] = hexToRgbTuple(th.secondaryAccent);
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const yNorm = ((sp.y0 - animT * sp.riseSpeed) % 1 + 1) % 1;
        const xNorm =
          sp.x0 + Math.sin(animT * sp.driftFreq + sp.phase) * sp.driftAmp;
        const twinkle = rm
          ? 0.55 + 0.35 * Math.sin(sp.phase)
          : Math.pow(0.5 + 0.5 * Math.sin(animT * sp.twinkleRate + sp.phase), 1.8);
        // Fade gently near top/bottom edges
        const edgeFade = Math.sin(yNorm * Math.PI);
        const alpha = clamp(twinkle * edgeFade * 0.9, 0, 0.95);
        if (alpha < 0.04) continue;

        const sx = xNorm * width;
        const sy = yNorm * height;
        const r = sp.radius * scaleUnit * (0.8 + twinkle * 0.6);

        const glowR = r * 4.2;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
        if (sp.warm) {
          g.addColorStop(0, `rgba(255, 246, 214, ${alpha})`);
          g.addColorStop(0.35, `rgba(${ar}, ${ag}, ${ab}, ${alpha * 0.55})`);
          g.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
        } else {
          g.addColorStop(0, `rgba(225, 250, 255, ${alpha})`);
          g.addColorStop(0.35, `rgba(${sr}, ${sg}, ${sb}, ${alpha * 0.52})`);
          g.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // 3. Floating flower petals drifting downward with soft rotation
    if (s.showPetals) {
      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        const yNorm = ((pt.y0 + animT * pt.speedY) % 1.12) - 0.06;
        const xNorm =
          ((pt.x0 + Math.sin(animT * pt.swayFreq + pt.phase) * pt.swayAmp) % 1 + 1) % 1;
        const edgeFade = clamp(Math.min((yNorm + 0.06) * 8, (1.06 - yNorm) * 8), 0, 1);
        drawPetal(
          ctx,
          xNorm * width,
          yNorm * height,
          pt.size * scaleUnit,
          pt.phase + animT * pt.rotSpeed,
          pt.phase * 1.3 + animT * pt.rotSpeed * 1.4,
          pt.color,
          pt.edgeColor,
          pt.alpha * edgeFade,
        );
      }
    }

    // 4. Luminous iridescent blue butterflies
    if (s.showButterflies && butterflies.length > 0) {
      const speed = clamp(s.butterflySpeed, 0.2, 3.0);
      const glowStrength = clamp(s.butterflyGlow / 100, 0, 1);
      const bt = animT * speed;
      const [sr, sg, sb] = hexToRgbTuple(th.secondaryAccent);

      for (let i = 0; i < butterflies.length; i++) {
        const bf = butterflies[i];
        const px = bf.homeX + Math.sin(bt * bf.freqX + bf.phase) * bf.ampX;
        const py =
          bf.homeY +
          Math.sin(bt * bf.freqY * 2 + bf.phase * 1.7) * bf.ampY * 0.72 +
          Math.cos(bt * bf.freqX + bf.phase) * bf.ampY * 0.28;

        // Instantaneous velocity vector for natural flight heading tilt
        const vx = Math.cos(bt * bf.freqX + bf.phase) * bf.ampX * bf.freqX;
        const vy =
          Math.cos(bt * bf.freqY * 2 + bf.phase * 1.7) * bf.ampY * 1.44 * bf.freqY -
          Math.sin(bt * bf.freqX + bf.phase) * bf.ampY * 0.28 * bf.freqX;
        const angle = Math.atan2(vy, vx) * 0.45 + Math.sin(bt * 0.9 + bf.phase) * 0.16;

        const x = clamp(px, 0.04, 0.96) * width;
        const y = clamp(py, 0.06, 0.92) * height;
        const flap = rm ? bf.phase * 0.5 : bt * bf.flapRate + bf.phase;

        // Delicate luminous dust trail behind butterfly
        if (glowStrength > 0.1 && !rm) {
          ctx.globalCompositeOperation = 'screen';
          for (let trail = 1; trail <= 3; trail++) {
            const tt = bt - trail * 0.11;
            const tx =
              clamp(
                bf.homeX + Math.sin(tt * bf.freqX + bf.phase) * bf.ampX,
                0.04,
                0.96,
              ) * width;
            const ty =
              clamp(
                bf.homeY +
                  Math.sin(tt * bf.freqY * 2 + bf.phase * 1.7) * bf.ampY * 0.72 +
                  Math.cos(tt * bf.freqX + bf.phase) * bf.ampY * 0.28,
                0.06,
                0.92,
              ) * height;
            ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${(0.28 / trail) * glowStrength})`;
            ctx.beginPath();
            ctx.arc(tx, ty, (2.2 - trail * 0.45) * scaleUnit, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalCompositeOperation = 'source-over';
        }

        drawButterfly(
          ctx,
          x,
          y,
          angle,
          bf.size * scaleUnit,
          flap,
          bf.tint,
          bf.glowTint,
          glowStrength,
        );
      }
    }

    ctx.restore();
  };

  // Observe container sizing with DPR scaling capped at 2
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      sizeRef.current = { width: w, height: h, dpr };
      drawFrameRef.current(playClockRef.current);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Re-render deterministically whenever paused props change (scrubbing/toggles)
  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      drawFrameRef.current(clamp(progress, 0, 1) * Math.max(1, scene.durationSec));
    }
  }, [
    isPlaying,
    progress,
    reducedMotion,
    scene.durationSec,
    scene.showButterflies,
    scene.butterflyCount,
    scene.butterflySpeed,
    scene.butterflyGlow,
    scene.showPetals,
    scene.showSparkles,
    scene.ambientGlow,
    theme.primaryAccent,
    theme.secondaryAccent,
  ]);

  // Smooth rAF loop when playing and motion is allowed
  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      playClockRef.current += dt;
      drawFrameRef.current(playClockRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isPlaying, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="scene-particle-canvas"
      aria-hidden="true"
    />
  );
};

export default ParticleCanvas;
