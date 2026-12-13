'use client';

import React, { useId, useMemo } from 'react';

export interface VitaliaAvatarProps {
  /** Deterministic seed string (e.g. username or email) */
  seed: string;
  /** Size in pixels (default: 128) */
  size?: number;
  /** Optional CSS class */
  className?: string;
  /** Optional inline styles */
  style?: React.CSSProperties;
}

/**
 * FNV-1a 32-bit hash function for deterministic seed-to-integer conversion.
 */
function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 deterministic PRNG returning floats in [0, 1).
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CuratedPalette {
  name: string;
  base: string;
  blob1: string;
  blob2: string;
  blob3: string;
  background: string;
}

/**
 * 8 pre-curated Mesh Gradient palettes derived from Vitalia's brand colors.
 */
const CURATED_PALETTES: CuratedPalette[] = [
  {
    name: 'aurora-vitalia',
    base: '#D9468F',
    blob1: '#F47A5B',
    blob2: '#6B3FA0',
    blob3: '#25C2C8',
    background: '#FFFFFF',
  },
  {
    name: 'atardecer-durazno',
    base: '#F47A5B',
    blob1: '#F9B17A',
    blob2: '#D9468F',
    blob3: '#6B3FA0',
    background: '#FFF8F5',
  },
  {
    name: 'brisa-turquesa',
    base: '#25C2C8',
    blob1: '#7EE0C3',
    blob2: '#4A90E2',
    blob3: '#6B3FA0',
    background: '#F4FBFB',
  },
  {
    name: 'crepusculo-lavanda',
    base: '#6B3FA0',
    blob1: '#D9468F',
    blob2: '#4A90E2',
    blob3: '#F9B17A',
    background: '#F9F6FC',
  },
  {
    name: 'cielo-sereno',
    base: '#4A90E2',
    blob1: '#7EE0C3',
    blob2: '#25C2C8',
    blob3: '#D9468F',
    background: '#F4F8FD',
  },
  {
    name: 'flor-de-loto',
    base: '#D9468F',
    blob1: '#F9B17A',
    blob2: '#7EE0C3',
    blob3: '#6B3FA0',
    background: '#FDF5F9',
  },
  {
    name: 'alba-menta',
    base: '#7EE0C3',
    blob1: '#25C2C8',
    blob2: '#F9B17A',
    blob3: '#4A90E2',
    background: '#FFFFFF',
  },
  {
    name: 'horizonte-azul',
    base: '#6B3FA0',
    blob1: '#25C2C8',
    blob2: '#F47A5B',
    blob3: '#4A90E2',
    background: '#F6F7FC',
  },
];

type ExpressionType = 'classic' | 'meditation' | 'wink' | 'serene';
const EXPRESSIONS: ExpressionType[] = ['classic', 'meditation', 'wink', 'serene'];

interface ProjectedFeature {
  x: number;
  y: number;
  scaleX: number;
  rotationDeg: number;
}

/**
 * Projects a facial landmark defined in spherical offsets (lonDeg, latDeg)
 * onto the 2D SVG plane of a 3D sphere centered at (cx, cy) with radius R,
 * rotated by gaze angles (yawDeg, pitchDeg).
 * Also computes foreshortening (scaleX = cos(angle)) and curvature rotation.
 */
function projectSphericalPoint(
  cx: number,
  cy: number,
  R: number,
  yawDeg: number,
  pitchDeg: number,
  lonDeg: number,
  latDeg: number,
): ProjectedFeature {
  const degToRad = Math.PI / 180;
  const yaw = yawDeg * degToRad;
  const pitch = pitchDeg * degToRad;
  const lon = lonDeg * degToRad;
  const lat = latDeg * degToRad;

  // Unit sphere normal at (lon, lat)
  const x0 = Math.cos(lat) * Math.sin(lon);
  const y0 = Math.sin(lat);
  const z0 = Math.cos(lat) * Math.cos(lon);

  // Rotate around X axis (pitch)
  const x1 = x0;
  const y1 = y0 * Math.cos(pitch) + z0 * Math.sin(pitch);
  const z1 = -y0 * Math.sin(pitch) + z0 * Math.cos(pitch);

  // Rotate around Y axis (yaw)
  const x2 = x1 * Math.cos(yaw) + z1 * Math.sin(yaw);
  const y2 = y1;
  const z2 = -x1 * Math.sin(yaw) + z1 * Math.cos(yaw);

  // Local east (+lon) tangent vector for spherical curvature tilt
  const tx0 = Math.cos(lon);
  const ty0 = 0;
  const tz0 = -Math.sin(lon);

  const tx1 = tx0;
  const ty1 = ty0 * Math.cos(pitch) + tz0 * Math.sin(pitch);
  const tz1 = -ty0 * Math.sin(pitch) + tz0 * Math.cos(pitch);

  const tx2 = tx1 * Math.cos(yaw) + tz1 * Math.sin(yaw);
  const ty2 = ty1;

  return {
    x: cx + R * x2,
    y: cy + R * y2,
    scaleX: Math.max(0.28, z2),
    rotationDeg: Math.atan2(ty2, tx2) * (180 / Math.PI),
  };
}

export const VitaliaAvatar: React.FC<VitaliaAvatarProps> = ({
  seed,
  size = 128,
  className,
  style,
}) => {
  const enableGrain = size > 48;
  const reactId = useId().replace(/:/g, '');

  const avatar = useMemo(() => {
    const normalizedSeed = seed.trim() || 'vitalia';
    const hash = fnv1a(normalizedSeed);
    const rand = mulberry32(hash);

    const uid = `va-${hash.toString(36)}`;
    const palette = CURATED_PALETTES[Math.floor(rand() * CURATED_PALETTES.length)];

    // Pure circular silhouette peeking from the lower-left corner
    const cx = 28 + rand() * 6; // 28..34
    const cy = 68 + rand() * 6; // 68..74
    const R = 56 + rand() * 6; // 56..62

    // Gaze angle biased toward the open top-right area of the canvas
    const yaw = 5 + rand() * 30; // 5°..35°
    const pitch = -22 + rand() * 30; // -22°..8°

    // Slightly shift mesh gradient blobs around the sphere
    const b1x = cx + R * (0.28 + rand() * 0.25);
    const b1y = cy - R * (0.55 + rand() * 0.25);
    const b2x = cx - R * (0.45 + rand() * 0.25);
    const b2y = cy - R * (0.1 + rand() * 0.2);
    const b3x = cx + R * (0.35 + rand() * 0.25);
    const b3y = cy + R * (0.1 + rand() * 0.25);

    const expression = EXPRESSIONS[Math.floor(rand() * EXPRESSIONS.length)];

    // 3D spherical projection of wide-set mascot facial landmarks
    const leftEye = projectSphericalPoint(cx, cy, R, yaw, pitch, -18.5, -3);
    const rightEye = projectSphericalPoint(cx, cy, R, yaw, pitch, 18.5, -3);
    const mouth = projectSphericalPoint(cx, cy, R, yaw, pitch, 0, 8.5);

    // Top-right rim light arc along sphere contour
    const rimR = R - 1.4;
    const rimStartX = cx + rimR * Math.cos((-68 * Math.PI) / 180);
    const rimStartY = cy + rimR * Math.sin((-68 * Math.PI) / 180);
    const rimEndX = cx + rimR * Math.cos((12 * Math.PI) / 180);
    const rimEndY = cy + rimR * Math.sin((12 * Math.PI) / 180);
    const rimArcPath = `M ${rimStartX.toFixed(2)} ${rimStartY.toFixed(2)} A ${rimR.toFixed(2)} ${rimR.toFixed(2)} 0 0 1 ${rimEndX.toFixed(2)} ${rimEndY.toFixed(2)}`;

    return {
      uid,
      palette,
      cx,
      cy,
      R,
      b1x,
      b1y,
      b2x,
      b2y,
      b3x,
      b3y,
      expression,
      leftEye,
      rightEye,
      mouth,
      rimArcPath,
    };
  }, [seed]);

  const {
    uid,
    palette,
    cx,
    cy,
    R,
    b1x,
    b1y,
    b2x,
    b2y,
    b3x,
    b3y,
    expression,
    leftEye,
    rightEye,
    mouth,
    rimArcPath,
  } = avatar;

  const instanceUid = `${uid}-${reactId}`;
  const clipId = `${instanceUid}-clip`;
  const meshBlurId = `${instanceUid}-mesh-blur`;
  const rimBlurId = `${instanceUid}-rim-blur`;
  const shadowBlurId = `${instanceUid}-shadow-blur`;
  const sphereVolumeId = `${instanceUid}-sphere-volume`;
  const castShadowId = `${instanceUid}-cast-shadow`;
  const grainFilterId = `${instanceUid}-grain`;
  const faceGlowId = `${instanceUid}-face-glow`;

  const renderEye = (
    proj: ProjectedFeature,
    kind: 'dot' | 'arc' | 'serene-dot',
  ) => {
    const transform = `translate(${proj.x.toFixed(2)}, ${proj.y.toFixed(2)}) rotate(${proj.rotationDeg.toFixed(2)}) scale(${proj.scaleX.toFixed(3)}, 1)`;
    if (kind === 'arc') {
      return (
        <g transform={transform}>
          <path d="M -3.2 0.7 Q 0 -3.0 3.2 0.7" strokeWidth="2.1" />
        </g>
      );
    }
    const radius = kind === 'serene-dot' ? 2.3 : 2.55;
    return (
      <g transform={transform}>
        <circle cx="0" cy="0" r={radius} fill="#FFFFFF" stroke="none" />
      </g>
    );
  };

  const renderMouth = (proj: ProjectedFeature, kind: 'smile' | 'serene') => {
    const transform = `translate(${proj.x.toFixed(2)}, ${proj.y.toFixed(2)}) rotate(${proj.rotationDeg.toFixed(2)}) scale(${proj.scaleX.toFixed(3)}, 1)`;
    if (kind === 'serene') {
      return (
        <g transform={transform}>
          <path d="M -2.2 -0.3 Q 0 1.4 2.2 -0.3" strokeWidth="1.95" />
        </g>
      );
    }
    return (
      <g transform={transform}>
        <path d="M -2.7 -0.8 Q 0 2.9 2.7 -0.8" strokeWidth="2.1" />
      </g>
    );
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      style={style}
      role="img"
      aria-label={`Avatar de ${seed || 'Vitalia'}`}
    >
      <defs>
        {/* Pure circular head silhouette clipPath */}
        <clipPath id={clipId}>
          <circle cx={cx.toFixed(2)} cy={cy.toFixed(2)} r={R.toFixed(2)} />
        </clipPath>

        {/* High-stdDeviation blur for organic Mesh Gradient blobs */}
        <filter
          id={meshBlurId}
          x="-60%"
          y="-60%"
          width="220%"
          height="220%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="16" />
        </filter>

        {/* Soft spherical inner shadow blur */}
        <filter
          id={shadowBlurId}
          x="-40%"
          y="-40%"
          width="180%"
          height="180%"
        >
          <feGaussianBlur stdDeviation="6" />
        </filter>

        {/* Barely perceptible rim light blur */}
        <filter id={rimBlurId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>

        {/* 3D spherical diffuse light & terminator shadow gradient (lit from top-right) */}
        <radialGradient
          id={sphereVolumeId}
          cx={(cx + R * 0.26).toFixed(2)}
          cy={(cy - R * 0.30).toFixed(2)}
          r={(R * 1.35).toFixed(2)}
          fx={(cx + R * 0.32).toFixed(2)}
          fy={(cy - R * 0.36).toFixed(2)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.20" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="72%" stopColor="#230D42" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#1D0B3B" stopOpacity="0.34" />
        </radialGradient>

        {/* Soft ambient cast shadow on background */}
        <filter id={castShadowId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>

        {/* Fine airbrushed grain texture (disabled when size <= 48) */}
        {enableGrain && (
          <filter id={grainFilterId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="3"
              stitchTiles="stitch"
              result="noise"
            />
            <feColorMatrix type="saturate" values="0" in="noise" />
          </filter>
        )}

        {/* Gentle pure-white drop-shadow glow for facial features */}
        <filter id={faceGlowId} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="0.9"
            floodColor="#FFFFFF"
            floodOpacity="0.45"
          />
        </filter>
      </defs>

      {/* Clean high-contrast background */}
      <rect x="-4" y="-4" width="108" height="108" fill={palette.background} />

      {/* Subtle ambient shadow cast onto the background */}
      <circle
        cx={(cx + 2.5).toFixed(2)}
        cy={(cy + 3.5).toFixed(2)}
        r={R.toFixed(2)}
        fill="#230D42"
        fillOpacity="0.11"
        filter={`url(#${castShadowId})`}
      />

      {/* Clipped Mesh Gradient + 3D Spherical Shading + Grain */}
      <g clipPath={`url(#${clipId})`}>
        {/* 1. Solid harmonious base color */}
        <rect x="-4" y="-4" width="108" height="108" fill={palette.base} />

        {/* 2. Organic Mesh Gradient blobs */}
        <g filter={`url(#${meshBlurId})`}>
          <ellipse
            cx={b1x.toFixed(1)}
            cy={b1y.toFixed(1)}
            rx="38"
            ry="32"
            fill={palette.blob1}
          />
          <ellipse
            cx={b2x.toFixed(1)}
            cy={b2y.toFixed(1)}
            rx="34"
            ry="36"
            fill={palette.blob2}
          />
          <ellipse
            cx={b3x.toFixed(1)}
            cy={b3y.toFixed(1)}
            rx="36"
            ry="30"
            fill={palette.blob3}
          />
        </g>

        {/* 3. 3D spherical diffuse lighting & terminator shadow */}
        <circle
          cx={cx.toFixed(2)}
          cy={cy.toFixed(2)}
          r={R.toFixed(2)}
          fill={`url(#${sphereVolumeId})`}
        />

        {/* 4. Deep bottom-left inner shadow along curve (dark violet @ 26%) */}
        <circle
          cx={(cx + 14).toFixed(2)}
          cy={(cy - 14).toFixed(2)}
          r={(R + 3).toFixed(2)}
          fill="none"
          stroke="#230D42"
          strokeWidth="16"
          strokeOpacity="0.26"
          filter={`url(#${shadowBlurId})`}
        />

        {/* 5. Top-right rim light along arc */}
        <path
          d={rimArcPath}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.0"
          strokeLinecap="round"
          strokeOpacity="0.34"
          filter={`url(#${rimBlurId})`}
        />

        {/* 6. Fine velvety grain texture (disabled for size <= 48) */}
        {enableGrain && (
          <rect
            x="0"
            y="0"
            width="100"
            height="100"
            filter={`url(#${grainFilterId})`}
            opacity="0.08"
            style={{ mixBlendMode: 'overlay' }}
          />
        )}
      </g>

      {/* 3D spherically projected facial features in pure white */}
      <g
        fill="none"
        stroke="#FFFFFF"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${faceGlowId})`}
      >
        {expression === 'classic' && (
          <>
            {renderEye(leftEye, 'dot')}
            {renderEye(rightEye, 'dot')}
            {renderMouth(mouth, 'smile')}
          </>
        )}

        {expression === 'meditation' && (
          <>
            {renderEye(leftEye, 'arc')}
            {renderEye(rightEye, 'arc')}
            {renderMouth(mouth, 'smile')}
          </>
        )}

        {expression === 'wink' && (
          <>
            {renderEye(leftEye, 'dot')}
            {renderEye(rightEye, 'arc')}
            {renderMouth(mouth, 'smile')}
          </>
        )}

        {expression === 'serene' && (
          <>
            {renderEye(leftEye, 'serene-dot')}
            {renderEye(rightEye, 'serene-dot')}
            {renderMouth(mouth, 'serene')}
          </>
        )}
      </g>
    </svg>
  );
};

export default VitaliaAvatar;
