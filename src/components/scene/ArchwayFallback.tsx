import React, { useId, useMemo } from 'react';
import type { ThemeTokens } from '../../types/schema';

export interface ArchwayFallbackProps {
  theme: ThemeTokens;
  ambientGlow: number;
  progress: number;
}

interface StarDef {
  cx: number;
  cy: number;
  r: number;
  delay: string;
  speed: 'slow' | 'normal' | 'fast';
}

interface FlowerClusterDef {
  x: number;
  y: number;
  scale: number;
  palette: 'blush' | 'marigold' | 'ivory';
}

const STARS: StarDef[] = [
  { cx: 140, cy: 78, r: 1.6, delay: '0s', speed: 'slow' },
  { cx: 265, cy: 132, r: 1.1, delay: '-1.2s', speed: 'normal' },
  { cx: 348, cy: 64, r: 1.8, delay: '-0.6s', speed: 'fast' },
  { cx: 482, cy: 112, r: 1.3, delay: '-2.1s', speed: 'normal' },
  { cx: 590, cy: 52, r: 1.5, delay: '-0.4s', speed: 'slow' },
  { cx: 685, cy: 96, r: 1.2, delay: '-1.7s', speed: 'fast' },
  { cx: 742, cy: 185, r: 1.1, delay: '-0.9s', speed: 'normal' },
  { cx: 812, cy: 162, r: 1.5, delay: '-2.4s', speed: 'slow' },
  { cx: 868, cy: 208, r: 1.2, delay: '-0.3s', speed: 'fast' },
  { cx: 924, cy: 84, r: 1.6, delay: '-1.1s', speed: 'slow' },
  { cx: 1030, cy: 60, r: 1.3, delay: '-2.7s', speed: 'normal' },
  { cx: 1148, cy: 120, r: 1.7, delay: '-0.8s', speed: 'fast' },
  { cx: 1265, cy: 70, r: 1.4, delay: '-1.9s', speed: 'slow' },
  { cx: 1384, cy: 138, r: 1.2, delay: '-0.5s', speed: 'normal' },
  { cx: 1495, cy: 82, r: 1.8, delay: '-1.5s', speed: 'fast' },
  { cx: 640, cy: 245, r: 1.3, delay: '-0.2s', speed: 'normal' },
  { cx: 958, cy: 256, r: 1.4, delay: '-1.8s', speed: 'slow' },
  { cx: 798, cy: 238, r: 1.6, delay: '-0.7s', speed: 'fast' },
  { cx: 708, cy: 295, r: 1.0, delay: '-2.2s', speed: 'normal' },
  { cx: 896, cy: 288, r: 1.1, delay: '-1.4s', speed: 'slow' },
  { cx: 196, cy: 204, r: 1.2, delay: '-2.0s', speed: 'normal' },
  { cx: 1412, cy: 215, r: 1.3, delay: '-0.6s', speed: 'slow' },
];

// Floral garland coordinates hugging the inner scalloped arch
const ARCH_GARLANDS: FlowerClusterDef[] = [
  // Left descending pillar coil
  { x: 586, y: 318, scale: 1.0, palette: 'blush' },
  { x: 572, y: 368, scale: 0.92, palette: 'ivory' },
  { x: 562, y: 422, scale: 0.95, palette: 'marigold' },
  { x: 560, y: 482, scale: 0.88, palette: 'blush' },
  { x: 568, y: 540, scale: 0.96, palette: 'ivory' },
  { x: 582, y: 602, scale: 1.05, palette: 'marigold' },
  { x: 572, y: 658, scale: 1.02, palette: 'blush' },
  // Left arch sweep
  { x: 604, y: 266, scale: 1.12, palette: 'ivory' },
  { x: 632, y: 222, scale: 1.08, palette: 'blush' },
  { x: 676, y: 184, scale: 1.02, palette: 'marigold' },
  { x: 730, y: 162, scale: 1.06, palette: 'ivory' },
  { x: 774, y: 138, scale: 0.96, palette: 'blush' },
  // Crown peak
  { x: 800, y: 120, scale: 1.2, palette: 'ivory' },
  // Right arch sweep
  { x: 826, y: 138, scale: 0.96, palette: 'blush' },
  { x: 870, y: 162, scale: 1.06, palette: 'ivory' },
  { x: 924, y: 184, scale: 1.02, palette: 'marigold' },
  { x: 968, y: 222, scale: 1.08, palette: 'blush' },
  { x: 996, y: 266, scale: 1.12, palette: 'ivory' },
  // Right descending pillar coil
  { x: 1014, y: 318, scale: 1.0, palette: 'blush' },
  { x: 1028, y: 368, scale: 0.92, palette: 'ivory' },
  { x: 1038, y: 422, scale: 0.95, palette: 'marigold' },
  { x: 1040, y: 482, scale: 0.88, palette: 'blush' },
  { x: 1032, y: 540, scale: 0.96, palette: 'ivory' },
  { x: 1018, y: 602, scale: 1.05, palette: 'marigold' },
  { x: 1028, y: 658, scale: 1.02, palette: 'blush' },
];

// Grounded candle lantern pairs along perspective walkway
const LANTERN_POSITIONS = [
  { x: 734, y: 598, s: 0.42 },
  { x: 866, y: 598, s: 0.42 },
  { x: 716, y: 632, s: 0.54 },
  { x: 884, y: 632, s: 0.54 },
  { x: 690, y: 676, s: 0.7 },
  { x: 910, y: 676, s: 0.7 },
  { x: 656, y: 734, s: 0.88 },
  { x: 944, y: 734, s: 0.88 },
  { x: 614, y: 808, s: 1.08 },
  { x: 986, y: 808, s: 1.08 },
];

function FlowerCluster({
  x,
  y,
  scale,
  palette,
  accent,
}: FlowerClusterDef & { accent: string }) {
  const colors =
    palette === 'blush'
      ? ['#f4c6cf', '#e8a1b1', '#fff5ed', '#6e8c68']
      : palette === 'marigold'
        ? ['#f7b84b', '#e5832d', '#fff0ce', '#5f7e58']
        : ['#fff7ea', '#f3dfc4', accent, '#607f5b'];

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="-12" cy="8" rx="11" ry="6" fill={colors[3]} opacity="0.88" transform="rotate(-24 -12 8)" />
      <ellipse cx="13" cy="6" rx="11" ry="6" fill={colors[3]} opacity="0.85" transform="rotate(28 13 6)" />
      <ellipse cx="0" cy="-12" rx="9" ry="5" fill={colors[3]} opacity="0.8" transform="rotate(-8 0 -12)" />
      <circle cx="-7" cy="2" r="9.5" fill={colors[1]} />
      <circle cx="8" cy="0" r="8.5" fill={colors[0]} />
      <circle cx="1" cy="-6" r="7.5" fill={colors[2]} />
      <circle cx="-2" cy="7" r="6.5" fill={colors[0]} opacity="0.95" />
      <circle cx="1" cy="-5" r="2.6" fill="#f7c86a" opacity="0.9" />
    </g>
  );
}

/**
 * Richly layered Mughal/Rajasthani carved sandstone floral archway SVG illustration
 * driven dynamically by active ThemeTokens, ambient glow, and timeline progress.
 */
export const ArchwayFallback: React.FC<ArchwayFallbackProps> = ({
  theme,
  ambientGlow,
  progress,
}) => {
  const uid = useId().replace(/:/g, '');
  const glowRatio = Math.max(0, Math.min(1, ambientGlow / 100));
  const clampedProgress = Math.max(0, Math.min(1, progress));

  // Subtle parallax breathing synced to progress
  const bgScale = useMemo(() => 1 + clampedProgress * 0.035, [clampedProgress]);
  const domePulse = 0.72 + Math.sin(clampedProgress * Math.PI * 2) * 0.14;

  const ids = {
    sky: `${uid}-sky`,
    horizon: `${uid}-horizon`,
    pavilionGlow: `${uid}-pav-glow`,
    stoneLight: `${uid}-stone-light`,
    stoneShade: `${uid}-stone-shade`,
    stoneDeep: `${uid}-stone-deep`,
    goldDome: `${uid}-gold-dome`,
    walkway: `${uid}-walkway`,
    garden: `${uid}-garden`,
    water: `${uid}-water`,
    lanternHalo: `${uid}-lantern-halo`,
    vignette: `${uid}-vignette`,
    archMask: `${uid}-arch-mask`,
  };

  // Central carved scalloped arch frame (leaves central courtyard open from x=592..1008)
  const innerArchPath = [
    'M 576 900',
    'L 576 356',
    'Q 576 304 606 272',
    'C 602 246 626 226 652 228',
    'C 652 200 682 182 708 190',
    'C 716 164 748 152 770 166',
    'C 778 136 792 118 800 102',
    'C 808 118 822 136 830 166',
    'C 852 152 884 164 892 190',
    'C 918 182 948 200 948 228',
    'C 974 226 998 246 994 272',
    'Q 1024 304 1024 356',
    'L 1024 900 Z',
  ].join(' ');

  return (
    <div className="scene-archway" aria-hidden="true">
      <svg
        className="scene-archway-svg"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.bgTop} />
            <stop offset="52%" stopColor={theme.skyTint} stopOpacity="0.96" />
            <stop offset="100%" stopColor={theme.bgBottom} />
          </linearGradient>

          <radialGradient id={ids.horizon} cx="50%" cy="62%" r="46%">
            <stop offset="0%" stopColor={theme.primaryAccent} stopOpacity={0.28 + glowRatio * 0.25} />
            <stop offset="48%" stopColor={theme.secondaryAccent} stopOpacity="0.16" />
            <stop offset="100%" stopColor={theme.bgBottom} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={ids.pavilionGlow} cx="50%" cy="54%" r="28%">
            <stop offset="0%" stopColor="#ffe7ae" stopOpacity={Math.min(0.95, 0.28 + glowRatio * 0.62) * domePulse} />
            <stop offset="35%" stopColor={theme.primaryAccent} stopOpacity={(0.22 + glowRatio * 0.34) * domePulse} />
            <stop offset="100%" stopColor={theme.primaryAccent} stopOpacity="0" />
          </radialGradient>

          <linearGradient id={ids.stoneLight} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9c7b60" />
            <stop offset="50%" stopColor="#775a45" />
            <stop offset="100%" stopColor="#4f3a2c" />
          </linearGradient>

          <linearGradient id={ids.stoneShade} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3c2b21" />
            <stop offset="45%" stopColor="#6c513e" />
            <stop offset="55%" stopColor="#7f6149" />
            <stop offset="100%" stopColor="#35251c" />
          </linearGradient>

          <linearGradient id={ids.stoneDeep} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5e4535" />
            <stop offset="100%" stopColor="#261a14" />
          </linearGradient>

          <linearGradient id={ids.goldDome} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff1c6" />
            <stop offset="45%" stopColor={theme.primaryAccent} />
            <stop offset="100%" stopColor="#9a6b2f" />
          </linearGradient>

          <linearGradient id={ids.walkway} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7d614e" />
            <stop offset="35%" stopColor="#5a453b" />
            <stop offset="100%" stopColor="#2a1f24" />
          </linearGradient>

          <linearGradient id={ids.garden} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b2d2a" />
            <stop offset="100%" stopColor="#0d181a" />
          </linearGradient>

          <linearGradient id={ids.water} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.primaryAccent} stopOpacity="0.45" />
            <stop offset="50%" stopColor={theme.skyTint} stopOpacity="0.65" />
            <stop offset="100%" stopColor={theme.bgTop} stopOpacity="0.9" />
          </linearGradient>

          <radialGradient id={ids.lanternHalo} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff2c2" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#f5b951" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f5b951" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={ids.vignette} cx="50%" cy="48%" r="72%">
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#050814" stopOpacity="0.64" />
          </radialGradient>

          <mask id={ids.archMask}>
            <rect x="0" y="0" width="1600" height="900" fill="#ffffff" />
            <path d={innerArchPath} fill="#000000" />
          </mask>
        </defs>

        {/* Layer 1: Twilight Sky & Stars */}
        <rect x="0" y="0" width="1600" height="900" fill={`url(#${ids.sky})`} />
        <rect x="0" y="0" width="1600" height="900" fill={`url(#${ids.horizon})`} />

        {/* Distant Stars */}
        <g>
          {STARS.map((star, idx) => (
            <circle
              key={idx}
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              fill="#fff7e2"
              style={{ animationDelay: star.delay }}
              className={
                star.speed === 'slow'
                  ? 'scene-archway-star scene-archway-star--slow'
                  : star.speed === 'fast'
                    ? 'scene-archway-star scene-archway-star--fast'
                    : 'scene-archway-star'
              }
            />
          ))}
        </g>

        {/* Subtle crescent moon glow */}
        <g opacity="0.68">
          <circle cx="888" cy="212" r="24" fill={theme.secondaryAccent} opacity="0.14" />
          <path
            d="M 884 198 A 14 14 0 1 0 899 218 A 11 11 0 1 1 884 198 Z"
            fill="#fff5dc"
            opacity="0.82"
          />
        </g>

        {/* Layer 2: Distant Courtyard Palace & Glowing Golden Pavilion */}
        <g transform={`translate(800 500) scale(${bgScale}) translate(-800 -500)`}>
          {/* Pavilion Ambient Aura */}
          <ellipse cx="800" cy="488" rx="280" ry="180" fill={`url(#${ids.pavilionGlow})`} />

          {/* Far Palace Courtyard Walls */}
          <rect x="280" y="456" width="1040" height="106" fill="#2c2432" opacity="0.88" />
          <rect x="280" y="452" width="1040" height="8" fill="#5e493d" opacity="0.7" />

          {/* Flanking Distant Chhatris */}
          {[430, 560, 1040, 1170].map((cx) => (
            <g key={cx} opacity="0.88">
              <path d={`M ${cx - 28} 456 Q ${cx - 28} 418 ${cx} 404 Q ${cx + 28} 418 ${cx + 28} 456 Z`} fill="#493933" />
              <line x1={cx} y1="392" x2={cx} y2="405" stroke={theme.primaryAccent} strokeWidth="2" />
              <circle cx={cx} cy="390" r="3" fill={theme.primaryAccent} />
              <rect x={cx - 24} y="456" width="48" height="36" fill="#3a2d28" />
              <rect x={cx - 12} y="464" width="24" height="28" rx="12" fill="#f5c678" opacity="0.28" />
            </g>
          ))}

          {/* Central Illuminated Golden Pavilion */}
          <g transform="translate(800 492)">
            {/* Back warm glow */}
            <rect x="-112" y="-12" width="224" height="82" rx="6" fill="#f5c86b" opacity={0.14 + glowRatio * 0.24} />
            {/* Side small domes */}
            {[-78, 78].map((dx) => (
              <g key={dx}>
                <path
                  d={`M ${dx - 24} -14 Q ${dx - 26} -48 ${dx} -60 Q ${dx + 26} -48 ${dx + 24} -14 Z`}
                  fill={`url(#${ids.goldDome})`}
                />
                <circle cx={dx} cy="-64" r="3" fill="#fff2c4" />
              </g>
            ))}
            {/* Grand Central Dome */}
            <path
              d="M -46 -18 Q -48 -72 0 -92 Q 48 -72 46 -18 Z"
              fill={`url(#${ids.goldDome})`}
            />
            <path
              d="M -18 -20 Q -16 -64 0 -86 Q 16 -64 18 -20"
              fill="none"
              stroke="#fff4d1"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <line x1="0" y1="-92" x2="0" y2="-110" stroke="#fff2c4" strokeWidth="2.4" />
            <circle cx="0" cy="-112" r="4" fill="#fff6da" />
            {/* Eaves / Cornice */}
            <rect x="-118" y="-18" width="236" height="9" rx="2" fill="#e9c882" />
            <rect x="-108" y="-10" width="216" height="5" fill="#9a6b31" />
            {/* Pavilion Base & Illuminated Arches */}
            <rect x="-106" y="-5" width="212" height="72" fill="#5b3e24" />
            {[-72, -24, 24, 72].map((ax, i) => (
              <g key={ax}>
                <path
                  d={`M ${ax - 17} 66 L ${ax - 17} 22 Q ${ax} -2 ${ax + 17} 22 L ${ax + 17} 66 Z`}
                  fill={i === 1 || i === 2 ? '#ffe196' : '#f2bb62'}
                  opacity={0.55 + glowRatio * 0.35}
                />
                <path
                  d={`M ${ax - 14} 66 L ${ax - 14} 26 Q ${ax} 8 ${ax + 14} 26 L ${ax + 14} 66 Z`}
                  fill="#fff2ca"
                  opacity={0.35 + glowRatio * 0.3}
                />
              </g>
            ))}
            {/* Stepped Golden Plinth */}
            <rect x="-126" y="62" width="252" height="8" fill="#8b6944" />
            <rect x="-136" y="70" width="272" height="6" fill="#5c4430" />
          </g>

          {/* Layer 3: Courtyard Garden, Reflecting Pools & Perspective Stone Walkway */}
          <rect x="0" y="562" width="1600" height="338" fill={`url(#${ids.garden})`} />

          {/* Sweeping Symmetric Hedges & Flower Beds */}
          <path d="M 0 562 L 642 562 L 502 900 L 0 900 Z" fill="#162925" />
          <path d="M 958 562 L 1600 562 L 1600 900 L 1098 900 Z" fill="#162925" />

          {/* Glowing marigold & blush flower bed ribbons */}
          <path d="M 658 568 L 722 568 L 622 900 L 490 900 Z" fill="#23372b" />
          <path d="M 878 568 L 942 568 L 1110 900 L 978 900 Z" fill="#23372b" />

          {/* Warm floral bed stripes */}
          {[0.18, 0.36, 0.56, 0.78].map((t, i) => {
            const y = 576 + t * 290;
            const lxOuter = 670 - t * 145;
            const lxInner = 716 - t * 100;
            const rxInner = 884 + t * 100;
            const rxOuter = 930 + t * 145;
            const dotColor = i % 2 === 0 ? '#e69b3a' : '#f2c7ce';
            return (
              <g key={t} opacity="0.88">
                <ellipse cx={(lxOuter + lxInner) / 2} cy={y} rx={18 + t * 28} ry={6 + t * 8} fill={dotColor} opacity="0.65" />
                <ellipse cx={(rxOuter + rxInner) / 2} cy={y} rx={18 + t * 28} ry={6 + t * 8} fill={dotColor} opacity="0.65" />
              </g>
            );
          })}

          {/* Central Perspective Stone Walkway */}
          <polygon points="736,564 864,564 1032,900 568,900" fill={`url(#${ids.walkway})`} />
          {/* Subtle Pavilion Reflection Strip */}
          <polygon
            points="768,568 832,568 874,732 726,732"
            fill={`url(#${ids.water})`}
            opacity={0.28 + glowRatio * 0.25}
          />
          {/* Stone Paving Perspective Lines */}
          {[600, 636, 680, 736, 804, 876].map((y) => {
            const t = (y - 564) / 336;
            const lx = 736 - t * 168;
            const rx = 864 + t * 168;
            return (
              <line
                key={y}
                x1={lx}
                y1={y}
                x2={rx}
                y2={y}
                stroke="#1c1518"
                strokeWidth={1 + t * 1.6}
                opacity="0.45"
              />
            );
          })}
          <line x1="800" y1="564" x2="800" y2="900" stroke="#1e161a" strokeWidth="1.5" opacity="0.28" />

          {/* Brass Lanterns & Warm Candle Pools */}
          {LANTERN_POSITIONS.map((lan, idx) => (
            <g
              key={idx}
              transform={`translate(${lan.x} ${lan.y}) scale(${lan.s})`}
              className={idx % 2 === 0 ? 'scene-archway-lantern' : 'scene-archway-lantern scene-archway-lantern--alt'}
            >
              <ellipse cx="0" cy="8" rx="34" ry="12" fill={`url(#${ids.lanternHalo})`} opacity={0.45 + glowRatio * 0.4} />
              <circle cx="0" cy="-6" r="24" fill={`url(#${ids.lanternHalo})`} opacity={0.55 + glowRatio * 0.35} />
              <rect x="-7" y="-14" width="14" height="20" rx="2" fill="#2a1d15" stroke={theme.primaryAccent} strokeWidth="1.2" />
              <rect x="-4" y="-10" width="8" height="12" rx="1.5" fill="#ffe6a3" />
              <polygon points="-9,-14 0,-24 9,-14" fill="#3a281c" stroke={theme.primaryAccent} strokeWidth="1" />
              <line x1="0" y1="-24" x2="0" y2="-28" stroke={theme.primaryAccent} strokeWidth="1.4" />
            </g>
          ))}
        </g>

        {/* Layer 4: Foreground Carved Mughal Palace Archway Frame */}
        <g mask={`url(#${ids.archMask})`}>
          {/* Full Sandstone Wall Surface */}
          <rect x="0" y="0" width="1600" height="900" fill={`url(#${ids.stoneLight})`} />

          {/* Side Recessed Wing Arches (visible on widescreen/desktop) */}
          {[220, 1380].map((cx) => (
            <g key={cx}>
              <path
                d={`M ${cx - 115} 620 L ${cx - 115} 308 Q ${cx} 190 ${cx + 115} 308 L ${cx + 115} 620 Z`}
                fill={theme.bgTop}
                opacity="0.72"
              />
              <path
                d={`M ${cx - 102} 610 L ${cx - 102} 316 Q ${cx} 214 ${cx + 102} 316 L ${cx + 102} 610 Z`}
                fill={`url(#${ids.sky})`}
                opacity="0.88"
              />
              {/* Decorative Jali Balustrade */}
              <rect x={cx - 165} y="622" width="330" height="24" fill={`url(#${ids.stoneDeep})`} />
              <rect x={cx - 165} y="646" width="330" height="120" fill="#2e2119" stroke="#7c5e47" strokeWidth="3" />
              {Array.from({ length: 9 }).map((_, i) => (
                <line
                  key={i}
                  x1={cx - 145 + i * 36}
                  y1="650"
                  x2={cx - 145 + i * 36}
                  y2="762"
                  stroke="#5b4333"
                  strokeWidth="3"
                />
              ))}
            </g>
          ))}

          {/* Carved Decorative Frame Moldings */}
          <rect x="462" y="22" width="676" height="878" fill="none" stroke="#9e7d62" strokeWidth="3" opacity="0.55" />
          <rect x="486" y="46" width="628" height="854" fill="none" stroke="#3c2a1f" strokeWidth="5" opacity="0.45" />

          {/* Corner Floral Medallions on Archway Spandrels */}
          {[544, 1056].map((mx) => (
            <g key={mx} opacity="0.55">
              <circle cx={mx} cy="118" r="32" fill="none" stroke="#d9b98b" strokeWidth="2" />
              <circle cx={mx} cy="118" r="20" fill="none" stroke="#3b291e" strokeWidth="2" />
              <circle cx={mx} cy="118" r="8" fill="#d9b98b" opacity="0.5" />
            </g>
          ))}

          {/* Heavy Foreground Carved Pillars */}
          <rect x="498" y="246" width="84" height="654" fill={`url(#${ids.stoneShade})`} />
          <rect x="1018" y="246" width="84" height="654" fill={`url(#${ids.stoneShade})`} />
          {/* Top cornice */}
          <rect x="0" y="0" width="1600" height="32" fill="#3f2d22" />
          <rect x="0" y="32" width="1600" height="10" fill={theme.primaryAccent} opacity="0.28" />
        </g>

        {/* Crisp Carved Arch Bevel Outline */}
        <path
          d={innerArchPath}
          fill="none"
          stroke="#d9b784"
          strokeWidth="4"
          opacity="0.62"
        />
        <path
          d={innerArchPath}
          fill="none"
          stroke="#2c1d15"
          strokeWidth="9"
          opacity="0.32"
        />

        {/* Subtle Inner Hanging Floral Tassels */}
        {[660, 728, 872, 940].map((tx, idx) => {
          const drop = idx === 0 || idx === 3 ? 64 : 46;
          return (
            <g key={tx} opacity="0.9">
              <line x1={tx} y1={idx === 0 || idx === 3 ? 196 : 168} x2={tx} y2={(idx === 0 || idx === 3 ? 196 : 168) + drop} stroke="#fff3db" strokeWidth="2" strokeDasharray="3 4" />
              <circle cx={tx} cy={(idx === 0 || idx === 3 ? 196 : 168) + drop + 4} r="5.5" fill={idx % 2 === 0 ? '#f6be58' : '#f4c5cf'} />
            </g>
          );
        })}

        {/* Layer 5: Lush Floral Garlands Draped Along Archway */}
        <g>
          {ARCH_GARLANDS.map((cluster, idx) => (
            <FlowerCluster key={idx} {...cluster} accent={theme.primaryAccent} />
          ))}
        </g>

        {/* Lower Corner Garden Bouquets */}
        <g transform="translate(556 798) scale(1.7)">
          <FlowerCluster x={0} y={0} scale={1.1} palette="blush" accent={theme.primaryAccent} />
          <FlowerCluster x={24} y={18} scale={0.95} palette="marigold" accent={theme.primaryAccent} />
          <FlowerCluster x={-18} y={24} scale={1.0} palette="ivory" accent={theme.primaryAccent} />
        </g>
        <g transform="translate(1044 798) scale(1.7)">
          <FlowerCluster x={0} y={0} scale={1.1} palette="blush" accent={theme.primaryAccent} />
          <FlowerCluster x={-24} y={18} scale={0.95} palette="marigold" accent={theme.primaryAccent} />
          <FlowerCluster x={18} y={24} scale={1.0} palette="ivory" accent={theme.primaryAccent} />
        </g>

        {/* Layer 6: Soft Vignette Depth */}
        <rect x="0" y="0" width="1600" height="900" fill={`url(#${ids.vignette})`} />
      </svg>
    </div>
  );
};

export default ArchwayFallback;
