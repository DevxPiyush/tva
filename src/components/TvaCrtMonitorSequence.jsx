import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';

// ============================================================================
// INLINE SVG ICONS (ZERO EXTERNAL ICON DEPENDENCIES)
// ============================================================================
const IconBase = ({ className = 'w-4 h-4', children }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {children}
  </svg>
);

const Play = ({ className }) => (
  <IconBase className={className}>
    <polygon points="5 3 19 12 5 21 5 3" fill="currentColor" />
  </IconBase>
);

const Pause = ({ className }) => (
  <IconBase className={className}>
    <rect x="6" y="4" width="4" height="16" fill="currentColor" />
    <rect x="14" y="4" width="4" height="16" fill="currentColor" />
  </IconBase>
);

const Stop = ({ className }) => (
  <IconBase className={className}>
    <rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor" />
  </IconBase>
);

const RotateCcw = ({ className }) => (
  <IconBase className={className}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </IconBase>
);

const Volume2 = ({ className }) => (
  <IconBase className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </IconBase>
);

const VolumeX = ({ className }) => (
  <IconBase className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </IconBase>
);

const Sliders = ({ className }) => (
  <IconBase className={className}>
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </IconBase>
);

const Upload = ({ className }) => (
  <IconBase className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </IconBase>
);

const CheckCircle2 = ({ className }) => (
  <IconBase className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </IconBase>
);

const Tv = ({ className }) => (
  <IconBase className={className}>
    <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
    <polyline points="17 2 12 7 7 2" />
  </IconBase>
);

// ============================================================================
// BUILT-IN ZERO-DEPENDENCY TIMELINE ENGINE (GSAP-COMPATIBLE API)
// ============================================================================
function createTimeline(options = {}) {
  const tweens = [];
  const initialSnapshots = new Map();
  let currentTime = 0;
  let totalDuration = 0;
  let isPaused = false;
  let isKilled = false;
  let repeatWait = 0;

  const easeFn = (name, p) => {
    const t = Math.max(0, Math.min(1, p));
    switch (name) {
      case 'power1.out':
        return 1 - (1 - t) * (1 - t);
      case 'power1.inOut':
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      case 'power2.in':
        return t * t;
      case 'power2.out':
        return 1 - (1 - t) * (1 - t);
      case 'power2.inOut':
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      case 'power3.out':
        return 1 - Math.pow(1 - t, 3);
      default:
        return t;
    }
  };

  const captureDefaults = (target) => {
    if (!initialSnapshots.has(target)) {
      initialSnapshots.set(target, { ...target });
    }
  };

  const evaluate = (t) => {
    // Reset all targets to their initial values before replaying active tweens
    initialSnapshots.forEach((snap, target) => {
      Object.assign(target, snap);
    });

    for (let i = 0; i < tweens.length; i++) {
      const tw = tweens[i];
      if (t < tw.start) continue;
      if (tw.duration <= 0) {
        Object.keys(tw.props).forEach((k) => {
          tw.target[k] = tw.props[k];
        });
      } else {
        const rawP = Math.min(1, (t - tw.start) / tw.duration);
        const eased = easeFn(tw.ease, rawP);
        Object.keys(tw.props).forEach((k) => {
          const fromVal = tw.target[k];
          const toVal = tw.props[k];
          tw.target[k] = fromVal + (toVal - fromVal) * eased;
        });
      }
    }

    if (options.onUpdate) options.onUpdate();
  };

  const api = {
    to(target, vars, startTime = 0) {
      captureDefaults(target);
      const { duration = 0, ease = 'linear', ...props } = vars;
      tweens.push({ target, props, start: startTime, duration, ease, order: tweens.length });
      tweens.sort((a, b) => a.start - b.start || a.order - b.order);
      totalDuration = Math.max(totalDuration, startTime + duration);
      return api;
    },
    set(target, vars, startTime = 0) {
      return api.to(target, { ...vars, duration: 0 }, startTime);
    },
    tick(dt) {
      if (isKilled || isPaused) return;
      if (repeatWait > 0) {
        repeatWait -= dt;
        if (repeatWait <= 0) {
          currentTime = 0;
          evaluate(0);
        }
        return;
      }
      currentTime += dt;
      if (currentTime >= totalDuration) {
        currentTime = totalDuration;
        evaluate(currentTime);
        if (options.repeat === -1) {
          repeatWait = options.repeatDelay || 0;
          if (repeatWait <= 0) {
            currentTime = 0;
            evaluate(0);
          }
        } else {
          isPaused = true;
        }
      } else {
        evaluate(currentTime);
      }
    },
    time(val) {
      if (typeof val === 'number') {
        repeatWait = 0;
        currentTime = Math.max(0, Math.min(totalDuration || TOTAL_DURATION, val));
        evaluate(currentTime);
        return api;
      }
      return currentTime;
    },
    paused() {
      return isPaused;
    },
    play() {
      isPaused = false;
      return api;
    },
    pause() {
      isPaused = true;
      return api;
    },
    restart() {
      repeatWait = 0;
      currentTime = 0;
      isPaused = false;
      evaluate(0);
      return api;
    },
    kill() {
      isKilled = true;
    },
  };

  return api;
}

// ============================================================================
// CONSTANTS & TIMED PA VOICE LINES
// ============================================================================
const TOTAL_DURATION = 46.5;

// Timed TVA Female PA voice lines (used when no custom .MP4 audio is loaded)
const PA_LINES = [
  { time: 3.8, text: 'Attention TVA personnel. Critical reality failure in progress.' },
  { time: 9.2, text: 'We have got an unauthorized timeline convergence. Two branches are occupying the same space.' },
  { time: 16.2, text: 'Both universes are engaging. Containment protocols have failed.' },
  { time: 20.6, text: 'They are initiating mutual erasure.' },
  { time: 25.2, text: 'Warning. Impact imminent.' },
  { time: 29.3, text: 'Cascade failure. Reality collapse spreading.' },
  { time: 34.8, text: 'The multiverse is collapsing. Collapsing. Collapsing.' },
];

// ============================================================================
// PROCEDURAL 2048x1024 EQUIRECTANGULAR EARTH TEXTURE GENERATOR
// ============================================================================
function createEarthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Deep midnight-navy holographic ocean
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGrad.addColorStop(0, '#010510');
  oceanGrad.addColorStop(0.5, '#030b1f');
  oceanGrad.addColorStop(1, '#010510');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle lat/lon holographic graticule
  ctx.strokeStyle = 'rgba(42, 140, 255, 0.14)';
  ctx.lineWidth = 1.2;
  for (let x = 0; x <= 2048; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }
  for (let y = 0; y <= 1024; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(2048, y);
    ctx.stroke();
  }

  // Helper: convert (lon, lat) in degrees to equirectangular (x, y)
  const toXY = ([lon, lat]) => [
    ((lon + 180) / 360) * 2048,
    ((90 - lat) / 180) * 1024,
  ];

  // Crisp vector continent polygons (lon, lat)
  const continents = [
    // North America
    [
      [-168, 66], [-160, 71], [-140, 70], [-125, 70], [-110, 68], [-95, 68],
      [-82, 64], [-78, 54], [-64, 58], [-55, 52], [-66, 44], [-75, 36],
      [-81, 25], [-83, 30], [-90, 29], [-97, 26], [-96, 19], [-88, 21],
      [-83, 10], [-78, 8], [-85, 11], [-92, 15], [-105, 20], [-112, 31],
      [-117, 32], [-124, 40], [-125, 49], [-136, 58], [-152, 60], [-162, 55],
    ],
    // Greenland
    [
      [-52, 60], [-42, 60], [-32, 68], [-20, 74], [-18, 81], [-36, 83],
      [-55, 81], [-68, 76], [-56, 70], [-52, 64],
    ],
    // South America
    [
      [-78, 9], [-72, 11], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
      [-42, -23], [-52, -33], [-60, -38], [-66, -46], [-68, -55], [-74, -52],
      [-72, -38], [-71, -18], [-81, -5], [-79, 2],
    ],
    // Europe
    [
      [-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [10, 58],
      [6, 62], [14, 68], [26, 71], [38, 68], [48, 66], [56, 60], [50, 50],
      [42, 44], [32, 46], [28, 41], [23, 37], [16, 40], [12, 44], [5, 43],
      [-2, 36],
    ],
    // UK & Ireland
    [[-6, 50], [1, 51], [-2, 58], [-6, 57], [-5, 53]],
    // Africa
    [
      [-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [24, 32], [32, 31],
      [39, 21], [43, 12], [51, 12], [45, 2], [40, -10], [35, -24], [28, -33],
      [18, -34], [14, -22], [12, -6], [9, 4], [2, 6], [-8, 5], [-16, 11],
    ],
    // Madagascar
    [[44, -25], [47, -25], [50, -14], [48, -12], [44, -18]],
    // Asia
    [
      [27, 40], [36, 37], [36, 31], [44, 13], [54, 17], [59, 23], [52, 26],
      [56, 28], [67, 25], [73, 19], [77, 8], [82, 16], [89, 22], [97, 16],
      [101, 6], [104, 2], [103, 12], [108, 12], [109, 21], [118, 24],
      [122, 31], [120, 38], [126, 36], [129, 41], [136, 45], [141, 53],
      [158, 53], [163, 60], [178, 66], [170, 70], [140, 73], [110, 74],
      [85, 73], [68, 70], [58, 65], [52, 54], [42, 43],
    ],
    // Japan
    [[130, 31], [136, 34], [141, 38], [145, 44], [140, 42], [136, 37], [130, 34]],
    // Indonesia / SE Asia Islands
    [[96, 5], [105, -6], [114, -8], [116, -3], [106, -2], [99, 2]],
    [[118, 1], [125, 1], [123, -5], [118, -4]],
    // Australia
    [
      [114, -22], [122, -17], [131, -12], [136, -13], [142, -11], [149, -20],
      [153, -28], [150, -37], [141, -38], [136, -35], [128, -32], [115, -34],
      [113, -27],
    ],
    // New Zealand
    [[167, -46], [173, -41], [178, -37], [174, -36], [171, -43]],
    // Antarctica
    [
      [-180, -72], [-140, -74], [-90, -73], [-60, -65], [-30, -72],
      [0, -70], [45, -68], [90, -67], [140, -68], [180, -72],
      [180, -89], [-180, -89],
    ],
  ];

  // Fill dark translucent continent interior + glowing electric blue & cyan coastlines
  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach((pt, idx) => {
      const [x, y] = toXY(pt);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    ctx.fillStyle = 'rgba(18, 64, 150, 0.36)';
    ctx.fill();

    // Outer glow stroke
    ctx.save();
    ctx.strokeStyle = 'rgba(58, 180, 255, 0.55)';
    ctx.shadowColor = '#3ab4ff';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // Crisp bright cyan coastline
    ctx.strokeStyle = '#7ce0ff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// BAYER 4x4 PIXEL-ART DOCTOR DOOM SPRITE BUFFER (128x108)
// ============================================================================
function createDoctorDoomSprite() {
  const PW = 128;
  const PH = 108;
  const off = document.createElement('canvas');
  off.width = PW;
  off.height = PH;
  const ctx = off.getContext('2d');
  ctx.clearRect(0, 0, PW, PH);

  // Build grayscale lighting buffer first
  const lum = new Float32Array(PW * PH).fill(-1); // -1 = transparent

  const setPx = (x, y, val) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= PW || iy < 0 || iy >= PH) return;
    lum[iy * PW + ix] = Math.max(0, Math.min(1, val));
  };

  // 1) Broad cloaked shoulders & heavy draped mantle folds
  for (let y = 62; y < PH; y++) {
    const t = (y - 62) / (PH - 62);
    const halfW = 26 + t * 38;
    const cx = 64;
    for (let x = Math.floor(cx - halfW); x <= Math.ceil(cx + halfW); x++) {
      if (x < 0 || x >= PW) continue;
      const nx = (x - cx) / halfW; // -1..1
      // Draped diagonal cloak folds
      const fold1 = Math.sin((x * 0.22 + y * 0.16) * 1.15) * 0.24;
      const fold2 = Math.cos((x * 0.12 - y * 0.28) * 1.3) * 0.18;
      // Strong key light from top-right / rim light on left
      const key = Math.max(0, nx * 0.55 + 0.35);
      const rim = nx < -0.78 ? 0.55 : 0;
      const neckShadow = y < 74 && Math.abs(nx) < 0.35 ? -0.35 : 0;
      const val = Math.max(0.06, Math.min(0.98, 0.42 + key * 0.35 + fold1 + fold2 + rim + neckShadow));
      setPx(x, y, val);
    }
  }

  // 2) Heavy cowl collar across chest
  for (let y = 60; y < 80; y++) {
    const curve = Math.pow((y - 60) / 20, 1.4) * 10;
    for (let x = 32; x <= 96; x++) {
      const dist = Math.abs(y - (67 + Math.cos((x - 64) * 0.06) * 6));
      if (dist < 4.5) {
        const highlight = dist < 2.1 ? 0.92 : 0.38;
        setPx(x, y + curve * 0.15, highlight);
      }
    }
  }

  // 3) Iconic pointed Doctor Doom hood silhouette
  for (let y = 8; y <= 68; y++) {
    const t = (y - 8) / 60;
    // Pointed apex at y=8, widening gracefully to shoulders
    const halfW = t < 0.18 ? 4 + t * 88 : 19 + Math.sin(t * Math.PI * 0.85) * 14 + t * 5;
    const cx = 64 - Math.sin(t * 2.1) * 1.8;
    for (let x = Math.floor(cx - halfW); x <= Math.ceil(cx + halfW); x++) {
      if (x < 0 || x >= PW) continue;
      const nx = (x - cx) / Math.max(1, halfW);
      // Deep interior hood cavity
      const inCavity = y > 22 && y < 63 && Math.abs(nx) < 0.62 && (y > 26 || Math.abs(nx) < 0.42);
      if (inCavity) {
        setPx(x, y, 0.04);
      } else {
        // Bright sculptural rim-light on right side & pointed hood ridge
        const rightRim = nx > 0.35 ? 0.72 + nx * 0.28 : 0.18 + Math.max(0, (nx + 1) * 0.22);
        const leftRim = nx < -0.78 ? 0.84 : 0;
        const crest = y < 18 ? 0.85 : 0;
        const val = Math.max(0.08, Math.min(1.0, Math.max(rightRim, leftRim, crest)));
        setPx(x, y, val);
      }
    }
  }

  // 4) Metallic Steel Mask inside the dark hood cavity
  for (let y = 27; y <= 58; y++) {
    const t = (y - 27) / 31;
    const jawTaper = t > 0.55 ? 1 - (t - 0.55) * 0.75 : 1;
    const halfW = 11.5 * jawTaper;
    const cx = 64;
    for (let x = Math.floor(cx - halfW); x <= Math.ceil(cx + halfW); x++) {
      const nx = (x - cx) / Math.max(1, halfW);
      // Brow shadow + angular cheekbones + steel highlight on right
      let val = 0.12;
      if (nx > 0.15 && y > 32 && y < 54) val = 0.55 + nx * 0.38;
      if (nx < -0.55 && y > 36 && y < 50) val = 0.32;
      // Nose bridge metallic glint
      if (Math.abs(x - 64) <= 1.2 && y >= 34 && y <= 46) val = 0.86;
      setPx(x, y, val);
    }
  }

  // 5) Piercing glowing eye slits & angular brow plates
  for (let dx = -7; dx <= -3; dx++) {
    setPx(64 + dx, 37, 0.98);
    setPx(64 + dx, 38, 0.75);
  }
  for (let dx = 3; dx <= 7; dx++) {
    setPx(64 + dx, 37, 1.0);
    setPx(64 + dx, 38, 0.82);
  }

  // 6) Classic Doom steel mask dotted/slotted mouth grille
  for (let y = 49; y <= 55; y += 2) {
    for (let x = 59; x <= 69; x += 2) {
      setPx(x, y, 0.92);
      setPx(x + 1, y, 0.05);
    }
  }

  // Apply 4x4 Bayer ordered dithering to produce crisp retro 1-bit/2-bit CRT pixel art
  const bayer4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const imgData = ctx.createImageData(PW, PH);
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      const v = lum[y * PW + x];
      const idx = (y * PW + x) * 4;
      if (v < 0) {
        imgData.data[idx + 3] = 0;
        continue;
      }
      const threshold = (bayer4[y & 3][x & 3] + 0.5) / 16;
      const isLit = v > threshold;
      // High-contrast monochrome phosphor white/cream vs deep obsidian shadow
      if (isLit) {
        imgData.data[idx] = 248;
        imgData.data[idx + 1] = 244;
        imgData.data[idx + 2] = 236;
        imgData.data[idx + 3] = 255;
      } else {
        imgData.data[idx] = 10;
        imgData.data[idx + 1] = 8;
        imgData.data[idx + 2] = 12;
        imgData.data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return off;
}

// ============================================================================
// PROCEDURAL YGGDRASIL MULTIVERSE TREE GENERATOR
// ============================================================================
function buildYggdrasilTree() {
  const branches = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  function grow(x, y, angle, len, depth, maxDepth, startT) {
    const segs = 6;
    const pts = [[x, y]];
    let cx = x;
    let cy = y;
    let a = angle;
    const step = len / segs;

    for (let i = 0; i < segs; i++) {
      a += (rand() - 0.5) * 0.24;
      cx += Math.cos(a) * step;
      cy += Math.sin(a) * step;
      pts.push([cx, cy]);
    }

    const dur = 0.14 + (1 - depth / maxDepth) * 0.08;
    branches.push({
      pts,
      depth,
      startT,
      endT: Math.min(1, startT + dur),
      width: Math.max(1.4, (maxDepth - depth + 1) * 1.9),
      sparkPhase: rand() * Math.PI * 2,
    });

    if (depth < maxDepth) {
      const childCount = depth < 2 ? 3 : 2;
      for (let c = 0; c < childCount; c++) {
        const spread = childCount === 3 ? (c - 1) * 0.48 : (c === 0 ? -0.42 : 0.42);
        const jitter = (rand() - 0.5) * 0.22;
        grow(
          cx,
          cy,
          a + spread + jitter,
          len * (0.72 + rand() * 0.14),
          depth + 1,
          maxDepth,
          startT + dur * 0.72
        );
      }
    }
  }

  // Root trunk at bottom-center of safe stage
  grow(640, 740, -Math.PI / 2, 128, 0, 5, 0.0);
  // Secondary lower roots / side tendrils
  grow(640, 735, -Math.PI / 2 - 0.55, 86, 1, 4, 0.08);
  grow(640, 735, -Math.PI / 2 + 0.55, 86, 1, 4, 0.08);
  return branches;
}

// ============================================================================
// GLSL SHADERS: FRESNEL EARTH & UNIFIED CRT OPTICAL PIPELINE
// ============================================================================
const EARTH_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const EARTH_FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uAlertMix;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float ndotv = max(0.0, dot(normalize(vNormal), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndotv, 2.7);

    vec3 baseRim = mix(vec3(0.24, 0.68, 1.0), vec3(1.0, 0.25, 0.35), uAlertMix);
    vec3 color = tex.rgb * (0.75 + 0.45 * ndotv) + baseRim * fresnel * 1.45;
    // Slight bright outer atmosphere ring
    color += baseRim * pow(1.0 - ndotv, 5.0) * 1.1;

    gl_FragColor = vec4(color, uOpacity);
  }
`;

const CRT_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const CRT_FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D uSceneTex;
  uniform sampler2D uHudTex;
  uniform float uTime;
  uniform float uPower;
  uniform float uGlitch;
  uniform float uCurvature;
  uniform float uBloom;
  uniform float uScanlineIntensity;
  uniform float uChromatic;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec2 curveUV(vec2 uv, float amount) {
    vec2 centered = uv * 2.0 - 1.0;
    vec2 offset = abs(centered.yx) / max(0.001, (6.0 - amount * 3.8));
    centered = centered + centered * offset * offset;
    return centered * 0.5 + 0.5;
  }

  vec3 sampleComposite(vec2 uv) {
    vec4 sc = texture2D(uSceneTex, uv);
    vec4 hd = texture2D(uHudTex, uv);
    // Additive/screen blend for glowing HUD over 3D scene
    vec3 col = sc.rgb * (1.0 - hd.a * 0.65) + hd.rgb * hd.a;
    return col;
  }

  void main() {
    vec2 uv = curveUV(vUv, uCurvature);

    // Mask outside curved CRT screen bounds
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.015, 0.012, 0.01, 1.0);
      return;
    }

    // CRT Power-On horizontal/vertical collapse
    vec2 pUv = uv;
    if (uPower < 0.999) {
      float yScale = max(0.004, smoothstep(0.0, 0.75, uPower));
      float xScale = max(0.015, smoothstep(0.0, 0.35, uPower));
      pUv.y = (uv.y - 0.5) / yScale + 0.5;
      pUv.x = (uv.x - 0.5) / xScale + 0.5;
      if (pUv.x < 0.0 || pUv.x > 1.0 || pUv.y < 0.0 || pUv.y > 1.0) {
        gl_FragColor = vec4(0.01, 0.01, 0.01, 1.0);
        return;
      }
    }

    // Dynamic horizontal sync tear on glitch spikes
    float tearBand = step(0.86 - uGlitch * 0.3, hash(vec2(floor(pUv.y * 28.0), floor(uTime * 24.0))));
    float tearShift = (hash(vec2(floor(pUv.y * 42.0), floor(uTime * 19.0))) - 0.5) * 0.045 * uGlitch * tearBand;
    vec2 gUv = vec2(clamp(pUv.x + tearShift, 0.0, 1.0), pUv.y);

    // Chromatic aberration (stronger near screen edges & during glitches)
    vec2 fromCenter = gUv - 0.5;
    float edgeDist = length(fromCenter);
    float ca = (uChromatic * 0.0032 + uGlitch * 0.012) * (0.4 + edgeDist * 1.4);

    vec3 col;
    col.r = sampleComposite(clamp(gUv + vec2(ca, 0.0), 0.0, 1.0)).r;
    col.g = sampleComposite(gUv).g;
    col.b = sampleComposite(clamp(gUv - vec2(ca, 0.0), 0.0, 1.0)).b;

    // Multi-tap phosphor halation / bloom
    vec3 bloomSum = vec3(0.0);
    float px = 2.6 / uResolution.x;
    float py = 2.6 / uResolution.y;
    bloomSum += sampleComposite(clamp(gUv + vec2(px, 0.0), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv - vec2(px, 0.0), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv + vec2(0.0, py), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv - vec2(0.0, py), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv + vec2(px * 2.0, py * 2.0), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv - vec2(px * 2.0, py * 2.0), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv + vec2(px * 2.0, -py * 2.0), 0.0, 1.0));
    bloomSum += sampleComposite(clamp(gUv - vec2(px * 2.0, -py * 2.0), 0.0, 1.0));
    bloomSum /= 8.0;
    col += bloomSum * uBloom * 0.62;

    // CRT power-on bright white phosphor flash
    if (uPower > 0.01 && uPower < 0.85) {
      float flash = sin(uPower * 3.14159) * 0.9;
      col += vec3(1.0, 0.88, 0.72) * flash * (1.0 - abs(uv.y - 0.5) * 2.0);
    }

    // Scanlines + RGB aperture grille phosphor triads
    float scan = sin(uv.y * uResolution.y * 1.35) * 0.5 + 0.5;
    float scanMask = 1.0 - uScanlineIntensity * 0.28 * (1.0 - scan);

    float triadIdx = mod(floor(gl_FragCoord.x), 3.0);
    vec3 triad = vec3(
      triadIdx == 0.0 ? 1.08 : 0.86,
      triadIdx == 1.0 ? 1.08 : 0.86,
      triadIdx == 2.0 ? 1.08 : 0.86
    );
    col *= mix(vec3(1.0), triad, uScanlineIntensity * 0.42) * scanMask;

    // Rolling analog hum bar
    float humY = fract(uv.y - uTime * 0.14);
    float hum = smoothstep(0.0, 0.08, humY) * (1.0 - smoothstep(0.08, 0.18, humY));
    col += vec3(0.04, 0.025, 0.015) * hum * uPower;

    // Fine analog film grain
    float grain = (hash(uv * uResolution + fract(uTime * 17.3)) - 0.5) * 0.055;
    col += grain * uPower;

    // Curved glass specular highlight & deep CRT vignette
    float glassSpec = smoothstep(0.65, 0.0, length((uv - vec2(0.22, 0.82)) * vec2(1.0, 1.5))) * 0.065;
    col += vec3(0.8, 0.85, 0.95) * glassSpec;

    float vig = 1.0 - smoothstep(0.55, 1.25, length((uv - 0.5) * 1.48));
    col *= mix(0.28, 1.0, vig);

    // Master power brightness
    col *= smoothstep(0.0, 0.15, uPower);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ============================================================================
// MAIN REACT COMPONENT
// ============================================================================
export default function App() {
  const mountRef = useRef(null);
  const timelineRef = useRef(null);
  const audioCtxRef = useRef(null);
  const masterGainRef = useRef(null);
  const customAudioRef = useRef(null);
  const spokenSetRef = useRef(new Set());
  const gongPlayedRef = useRef(false);
  const fileInputRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [hasCustomAudio, setHasCustomAudio] = useState(true);
  const [customAudioName, setCustomAudioName] = useState('THE MULTIVERSE IS COLLAPSING');
  const [showOptics, setShowOptics] = useState(false);
  const [bezelGlow, setBezelGlow] = useState('rgba(255, 138, 43, 0.25)');

  // Start the bundled soundtrack with the page and keep it aligned with the timeline.
  useEffect(() => {
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/tva-theme.mp3`);
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 1;
    audio.muted = false;
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.playbackRate = audio.duration / TOTAL_DURATION;
      }
    });
    customAudioRef.current = audio;
    const startAfterInteraction = () => {
      audio.muted = false;
      audio.play().then(() => {
        timelineRef.current?.play();
        setIsPlaying(true);
        window.removeEventListener('pointerdown', startAfterInteraction, true);
        window.removeEventListener('touchstart', startAfterInteraction, true);
        window.removeEventListener('keydown', startAfterInteraction, true);
      }).catch((error) => {
        console.warn('Soundtrack playback was blocked:', error);
      });
    };
    window.addEventListener('pointerdown', startAfterInteraction, true);
    window.addEventListener('touchstart', startAfterInteraction, true);
    window.addEventListener('keydown', startAfterInteraction, true);
    audio.play().catch(() => {
      // Browsers that block audible autoplay will retry after the first page interaction.
      setIsPlaying(false);
      timelineRef.current?.pause();
      console.info('Soundtrack will start after the first page interaction.');
    });
    return () => {
      window.removeEventListener('pointerdown', startAfterInteraction, true);
      window.removeEventListener('touchstart', startAfterInteraction, true);
      window.removeEventListener('keydown', startAfterInteraction, true);
      audio.pause();
      customAudioRef.current = null;
    };
  }, []);

  // Live CRT Optics shader parameters
  const [optics, setOptics] = useState({
    curvature: 0.45,
    bloom: 0.72,
    scanlines: 0.65,
    chromatic: 0.45,
  });
  const opticsRef = useRef(optics);
  useEffect(() => {
    opticsRef.current = optics;
  }, [optics]);

  // Ref-synced mute state for animation loop callbacks
  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        isMuted ? 0 : 0.32,
        audioCtxRef.current.currentTime,
        0.05
      );
    }
    if (customAudioRef.current) {
      customAudioRef.current.muted = isMuted;
    }
    if (isMuted && typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }, [isMuted]);

  const hasCustomAudioRef = useRef(hasCustomAudio);
  useEffect(() => {
    hasCustomAudioRef.current = hasCustomAudio;
  }, [hasCustomAudio]);

  // Procedural Web Audio Synthesizer (CRT Hum + Alert Beeps + 42.5s Resonant Gong)
  const ensureAudioEngine = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = isMutedRef.current ? 0 : 0.32;
        master.connect(ctx.destination);

        // Continuous subtle 60Hz CRT transformer hum + 120Hz harmonic
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = 60;
        const humGain = ctx.createGain();
        humGain.gain.value = 0.08;
        osc1.connect(humGain);
        humGain.connect(master);
        osc1.start();

        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = 120;
        const humGain2 = ctx.createGain();
        humGain2.gain.value = 0.025;
        osc2.connect(humGain2);
        humGain2.connect(master);
        osc2.start();

        audioCtxRef.current = ctx;
        masterGainRef.current = master;
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
    } catch (_) {}
  }, []);

  const triggerGongSfx = useCallback(() => {
    if (isMutedRef.current || hasCustomAudioRef.current) return;
    try {
      ensureAudioEngine();
      const ctx = audioCtxRef.current;
      const master = masterGainRef.current;
      if (!ctx || !master) return;
      const now = ctx.currentTime;
      const freqs = [110, 164.8, 233.1, 311.1, 466.2];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 3.6);
        g.gain.setValueAtTime(0.28 / (idx + 1), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + 3.9);
      });
    } catch (_) {}
  }, [ensureAudioEngine]);

  const speakPALine = useCallback((text) => {
    if (isMutedRef.current || hasCustomAudioRef.current) return;
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.04;
      utter.pitch = 1.15;
      utter.volume = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find((v) => /female|samantha|victoria|google us english/i.test(v.name));
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }, []);

  // Load original video (.mp4 / .mp3 / .wav) audio track and sync 1:1 with GSAP timeline
  const handleAudioUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = URL.createObjectURL(file);
      if (customAudioRef.current) {
        customAudioRef.current.pause();
        URL.revokeObjectURL(customAudioRef.current.src);
      }
      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.muted = false;
      customAudioRef.current = audio;
      setHasCustomAudio(true);
      setCustomAudioName(file.name);
      setIsMuted(false);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (timelineRef.current) {
        audio.currentTime = timelineRef.current.time();
        if (!timelineRef.current.paused()) {
          audio.play().catch(() => {});
        }
      }
    } catch (_) {}
  };

  // ============================================================================
  // THREE.JS + 2D HUD CANVAS + GSAP MASTER TIMELINE INITIALIZATION
  // ============================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Setup WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Use the user's comic-ink Doom artwork for the final sequence.
    const doomFrame = document.createElement('iframe');
    doomFrame.src = `${import.meta.env.BASE_URL}Doom_Comic_Ink.html`;
    doomFrame.title = 'Doom Comic Ink';
    doomFrame.setAttribute('aria-hidden', 'true');
    Object.assign(doomFrame.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      border: '0',
      opacity: '0',
      pointerEvents: 'none',
      zIndex: '2',
    });
    container.appendChild(doomFrame);

    const doomEndCard = document.createElement('div');
    doomEndCard.textContent = 'GOD EMPEROR DOOM WILL RETURN IN SECRET WARS';
    doomEndCard.setAttribute('aria-label', 'God Emperor Doom will return in Secret Wars');
    Object.assign(doomEndCard.style, {
      position: 'absolute',
      left: '5%',
      right: '5%',
      bottom: '9%',
      zIndex: '3',
      color: '#fff3df',
      fontFamily: 'monospace',
      fontSize: 'clamp(12px, 2.15vw, 30px)',
      fontWeight: '900',
      letterSpacing: '0.09em',
      lineHeight: '1.25',
      textAlign: 'center',
      opacity: '0',
      pointerEvents: 'none',
      textShadow: '3px 0 #ff163c, -3px 0 #00eaff, 0 0 16px #ff7b24',
      willChange: 'opacity, transform, filter',
    });
    container.appendChild(doomEndCard);

    // Render target for the 3D scene
    const rtWidth = Math.max(640, container.clientWidth);
    const rtHeight = Math.max(480, container.clientHeight);
    const sceneRT = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    // 2. Setup 3D Scene & Camera
    const scene3D = new THREE.Scene();
    scene3D.background = new THREE.Color(0x010205);

    const camera3D = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera3D.position.set(0, 0, 6.3);

    // Subtle Starfield
    const starGeo = new THREE.BufferGeometry();
    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 28;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      starPos[i * 3 + 2] = -4 - Math.random() * 24;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffd2a6,
      size: 0.06,
      transparent: true,
      opacity: 0.55,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene3D.add(stars);

    // 3. Fresnel-lit 3D Earths (:E10005 & :E96283)
    const earthTex = createEarthTexture();
    const earthGeo = new THREE.SphereGeometry(1, 64, 64);

    const earthMatL = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX_SHADER,
      fragmentShader: EARTH_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: earthTex },
        uOpacity: { value: 0 },
        uAlertMix: { value: 0 },
      },
      transparent: true,
    });
    const earthMatR = earthMatL.clone();
    earthMatR.uniforms = {
      uMap: { value: earthTex },
      uOpacity: { value: 0 },
      uAlertMix: { value: 0 },
    };

    const leftEarth = new THREE.Mesh(earthGeo, earthMatL);
    const rightEarth = new THREE.Mesh(earthGeo, earthMatR);
    leftEarth.position.set(-2.25, -0.15, 0);
    rightEarth.position.set(2.25, -0.15, 0);
    scene3D.add(leftEarth, rightEarth);

    // 4. Incursion Cyan Energy Orbs + Animated Ballistic Missiles (Earth-to-Earth)
    const incursionGroup = new THREE.Group();
    scene3D.add(incursionGroup);

    const orbGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const orbMat = new THREE.MeshBasicMaterial({
      color: 0x3bf4ff,
      transparent: true,
      opacity: 0,
    });
    const orbs = [];
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(orbGeo, orbMat);
      mesh.userData = {
        baseX: (Math.random() - 0.5) * 0.9,
        baseY: -0.95 + (i / 9) * 1.75,
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 1.4,
      };
      incursionGroup.add(mesh);
      orbs.push(mesh);
    }

    // Animated ballistic missiles launching from one Earth to the other
    const TRAIL_SEGMENTS = 24;
    const missileHeadGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const impactRingGeo = new THREE.RingGeometry(0.04, 0.14, 20);
    const missiles = [];

    for (let i = 0; i < 14; i++) {
      const dir = i % 2 === 0 ? 1 : -1; // +1: Left Earth -> Right Earth, -1: Right -> Left
      const lane = ((i % 7) / 6) * 2 - 1; // -1..1 vertical spread
      const yStart = -0.15 + lane * 0.62 + (Math.random() - 0.5) * 0.16;
      const yEnd = -0.15 + (lane * 0.55 + (Math.random() - 0.5) * 0.35);
      const arcHeight = (lane >= 0 ? 1 : -1) * (0.45 + Math.random() * 0.72);
      const zArc = 0.55 + Math.random() * 0.65;

      const positions = new Float32Array((TRAIL_SEGMENTS + 1) * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const trailMat = new THREE.LineBasicMaterial({
        color: dir > 0 ? 0xff3b47 : 0xff5a36,
        transparent: true,
        opacity: 0,
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);

      const headMat = new THREE.MeshBasicMaterial({
        color: 0xffebe0,
        transparent: true,
        opacity: 0,
      });
      const headMesh = new THREE.Mesh(missileHeadGeo, headMat);

      const impactMat = new THREE.MeshBasicMaterial({
        color: 0xff4838,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });
      const impactMesh = new THREE.Mesh(impactRingGeo, impactMat);

      incursionGroup.add(trailLine, headMesh, impactMesh);
      missiles.push({
        dir,
        yStart,
        yEnd,
        arcHeight,
        zArc,
        phase: (i / 14) + Math.random() * 0.08,
        speed: 0.42 + (i % 3) * 0.1,
        trailGeo,
        trailMat,
        headMesh,
        headMat,
        impactMesh,
        impactMat,
      });
    }

    // 5. Infinite Multiverse Tunnel & Cascade Failure Earth Rings
    const tunnelGroup = new THREE.Group();
    scene3D.add(tunnelGroup);
    const tunnelEarths = [];
    const tunnelPairs = 7;

    for (let i = 0; i < tunnelPairs; i++) {
      const depth = i * 2.4;
      const scale = Math.max(0.28, 1.0 - i * 0.11);
      const matL = new THREE.ShaderMaterial({
        vertexShader: EARTH_VERTEX_SHADER,
        fragmentShader: EARTH_FRAGMENT_SHADER,
        uniforms: {
          uMap: { value: earthTex },
          uOpacity: { value: 0 },
          uAlertMix: { value: 0 },
        },
        transparent: true,
      });
      const matR = matL.clone();
      const eL = new THREE.Mesh(earthGeo, matL);
      const eR = new THREE.Mesh(earthGeo, matR);
      eL.scale.setScalar(scale);
      eR.scale.setScalar(scale);
      eL.position.set(-2.35 + i * 0.24, -0.1, -depth);
      eR.position.set(2.35 - i * 0.24, -0.1, -depth);
      tunnelGroup.add(eL, eR);
      tunnelEarths.push({ eL, eR, matL, matR, baseZ: -depth, idx: i });
    }

    // Cascade Failure Shockwave Rings
    const ringGeo = new THREE.RingGeometry(1.18, 1.32, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff4050,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    const cascadeRingL = new THREE.Mesh(ringGeo, ringMat);
    const cascadeRingR = new THREE.Mesh(ringGeo, ringMat);
    cascadeRingL.position.set(-2.1, -0.1, 0.4);
    cascadeRingR.position.set(2.1, -0.1, 0.4);
    tunnelGroup.add(cascadeRingL, cascadeRingR);

    // 6. Setup 2D Overlay Canvas (TVA HUD, Timeline, Yggdrasil, Doctor Doom)
    const W = 1280;
    const H = 840;
    const hudCanvas = document.createElement('canvas');
    hudCanvas.width = W;
    hudCanvas.height = H;
    const hudCtx = hudCanvas.getContext('2d');
    const hudTex = new THREE.CanvasTexture(hudCanvas);
    hudTex.minFilter = THREE.LinearFilter;
    hudTex.magFilter = THREE.LinearFilter;

    // Pre-generate Doctor Doom pixel-art buffer & Yggdrasil branches
    const doomSprite = createDoctorDoomSprite();
    const yggdrasilBranches = buildYggdrasilTree();

    // 7. Fullscreen CRT Post-Processing Scene
    const crtScene = new THREE.Scene();
    const crtCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const crtMat = new THREE.ShaderMaterial({
      vertexShader: CRT_VERTEX_SHADER,
      fragmentShader: CRT_FRAGMENT_SHADER,
      uniforms: {
        uSceneTex: { value: sceneRT.texture },
        uHudTex: { value: hudTex },
        uTime: { value: 0 },
        uPower: { value: 0 },
        uGlitch: { value: 0 },
        uCurvature: { value: opticsRef.current.curvature },
        uBloom: { value: opticsRef.current.bloom },
        uScanlineIntensity: { value: opticsRef.current.scanlines },
        uChromatic: { value: opticsRef.current.chromatic },
        uResolution: { value: new THREE.Vector2(rtWidth, rtHeight) },
      },
    });
    const crtQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), crtMat);
    crtScene.add(crtQuad);

    // ============================================================================
    // ANIMATION STATE & 2D CANVAS DRAWING HELPERS
    // ============================================================================
    const state = {
      power: 0,
      logoOpacity: 0,
      logoScale: 0.85,
      glitch: 0,
      hudOpacity: 0,
      hudSlideY: 0,
      leftEarthOpacity: 0,
      rightEarthOpacity: 0,
      labelsOpacity: 0,
      earthSpread: 2.25,
      cameraZ: 6.3,
      timelineOpacity: 0,
      timelineZoom: 0,
      branchGrowth: 0,
      branchFusePulse: 0,
      branchPixelate: 0,
      convergenceTextOpacity: 0,
      incursionOpacity: 0,
      missilesBannerOpacity: 0,
      tunnelOpacity: 0,
      tunnelSpeed: 0,
      cascadeAlertMix: 0,
      cascadeBannerOpacity: 0,
      cascadeTextFlicker: 1,
      yggdrasilOpacity: 0,
      yggdrasilGrowth: 0,
      yggdrasilColorShift: 0,
      yggdrasilZoom: 1,
      doomOpacity: 0,
      doomScale: 1.0,
      doomOffsetX: 0,
      doomCityFlash: 0,
      blackout: 0,
    };

    // Pixelation scratch buffer for Timeline Convergence retro-block phase
    const pixCanvas = document.createElement('canvas');
    pixCanvas.width = Math.floor(W / 7);
    pixCanvas.height = Math.floor(H / 7);
    const pixCtx = pixCanvas.getContext('2d');

    // Helper: Authentic Marvel TVA Logo Mark (split-serif T, bold V, interlocked A)
    function drawTVALogoMark(ctx, scale = 1, fill = '#ffb259', glow = '#ff6a00') {
      ctx.save();
      ctx.scale(scale, scale);
      ctx.fillStyle = fill;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 28;

      // "T" — Left angled flag/notch + bold vertical stem
      ctx.beginPath();
      ctx.moveTo(-124, -44);
      ctx.lineTo(-93, -44);
      ctx.lineTo(-93, -15);
      ctx.lineTo(-114, -15);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-87, -44);
      ctx.lineTo(-56, -44);
      ctx.lineTo(-56, 44);
      ctx.lineTo(-87, 44);
      ctx.closePath();
      ctx.fill();

      // "V" — Bold geometric chevron interlocking tightly with A
      ctx.beginPath();
      ctx.moveTo(-51, -44);
      ctx.lineTo(-20, -44);
      ctx.lineTo(3, 12);
      ctx.lineTo(26, -44);
      ctx.lineTo(57, -44);
      ctx.lineTo(19, 44);
      ctx.lineTo(-13, 44);
      ctx.closePath();
      ctx.fill();

      // "A" — Interlocked right-leaning triangle with authentic TVA bottom notch
      ctx.beginPath();
      ctx.moveTo(64, -44);
      ctx.lineTo(124, 44);
      ctx.lineTo(88, 44);
      ctx.lineTo(79, 28);
      ctx.lineTo(54, 28);
      ctx.lineTo(45, 44);
      ctx.lineTo(24, 44);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Helper: Outer CRT Amber Frame + Persistent Top TVA Header HUD (3% - 20% Safe Zone)
    function drawTVABorderAndHUD(ctx, st, t) {
      if (st.hudOpacity <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = st.hudOpacity;

      // Outer glowing amber screen border
      const pad = 22;
      ctx.strokeStyle = '#ff9838';
      ctx.shadowColor = '#ff6a00';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 24);
      ctx.stroke();

      // Subtle dashed curved side arcs (matching TVA CRT monitor telemetry)
      ctx.save();
      ctx.shadowBlur = 6;
      ctx.strokeStyle = 'rgba(255, 148, 56, 0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.55, W * 0.36, Math.PI * 0.78, Math.PI * 1.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.55, W * 0.36, -Math.PI * 0.22, Math.PI * 0.22);
      ctx.stroke();
      ctx.restore();

      // Top HUD Panel (slides up cleanly during macro push-in)
      const slideOffset = st.hudSlideY * 185;
      if (slideOffset > -175) {
        ctx.save();
        ctx.translate(0, slideOffset);

        // Top amber header block (Y: 36 -> 114)
        ctx.fillStyle = 'rgba(255, 128, 32, 0.14)';
        ctx.strokeStyle = 'rgba(255, 154, 64, 0.72)';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff7b1a';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(42, 36, W - 84, 74, 8);
        ctx.fill();
        ctx.stroke();

        // Left metadata
        ctx.fillStyle = '#ffbc6e';
        ctx.font = 'bold 17px monospace';
        ctx.fillText('GRND._betaiLog.DIR.Bridge', 60, 65);
        ctx.fillStyle = '#ff9e44';
        ctx.font = 'bold 23px monospace';
        ctx.fillText('0 DE 2654K. : 2031 SPOONOD8', 60, 96);

        // Center mini TVA logo
        ctx.save();
        ctx.translate(W / 2, 72);
        drawTVALogoMark(ctx, 0.56, '#ffb866', '#ff6a00');
        ctx.restore();

        // Right metadata
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffae52';
        ctx.font = 'bold 17px monospace';
        ctx.fillText('RENG  DEFL  Z080H0Q TN8. S008. H8P0K38', W - 60, 92);
        ctx.textAlign = 'left';

        // Warning Sub-Bar (Y: 122 -> 168)
        ctx.fillStyle = 'rgba(255, 132, 36, 0.18)';
        ctx.strokeStyle = 'rgba(255, 154, 64, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(42, 122, W - 84, 46, 6);
        ctx.fill();
        ctx.stroke();

        // Left sub-bar badge
        ctx.fillStyle = '#ffb866';
        ctx.font = 'bold 19px monospace';
        ctx.fillText('IIEX  6R2N8BX IM', 62, 152);

        // Warning star / hazard glyph
        const pulse = 0.65 + 0.35 * Math.sin(t * 9);
        ctx.save();
        ctx.fillStyle = `rgba(255, 224, 168, ${pulse})`;
        ctx.fillRect(352, 130, 32, 30);
        ctx.fillStyle = '#180c04';
        ctx.font = 'bold 22px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('✳', 368, 153);
        ctx.restore();

        // Right sub-bar Japanese + serial code
        ctx.fillStyle = '#ffcb85';
        ctx.font = 'bold 15px monospace';
        ctx.fillText('K7QX92MPL4ZTB1VN86B    W3HY5', 402, 141);
        ctx.font = 'bold 17px monospace';
        ctx.fillText('侵入警告  UC  OX3RO:  H5T94VK', 402, 161);

        ctx.restore();
      }
      ctx.restore();
    }

    // Helper: Earth Badges (:E10005 & :E96283) in safe 72%-84% zone
    function drawEarthLabels(ctx, st) {
      if (st.labelsOpacity <= 0.01) return;
      const drawBadge = (cx, text, alpha) => {
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        const bw = 250;
        const bh = 74;
        const bx = cx - bw / 2;
        const by = H * 0.75;

        ctx.fillStyle = 'rgba(255, 146, 48, 0.22)';
        ctx.strokeStyle = '#ffaa4c';
        ctx.shadowColor = '#ff7b1a';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();

        // Top amber header strip inside badge
        ctx.fillStyle = '#ffae4c';
        ctx.fillRect(bx + 4, by + 4, bw - 8, 12);

        ctx.fillStyle = '#ffd79a';
        ctx.font = 'bold 40px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, by + 46);
        ctx.restore();
      };

      drawBadge(W * 0.26, ':E10005', st.labelsOpacity * st.leftEarthOpacity);
      drawBadge(W * 0.74, ':E96283', st.labelsOpacity * st.rightEarthOpacity);
    }

    // Helper: Sacred Timeline + Meeting Crimson S-Curve Branches + Pixelation
    function drawSacredTimeline(ctx, st, t) {
      if (st.timelineOpacity <= 0.01) return;

      const drawTo = (targetCtx, scaleX = 1, scaleY = 1) => {
        targetCtx.save();
        targetCtx.scale(scaleX, scaleY);

        // Clip cleanly inside safe stage below HUD
        targetCtx.beginPath();
        targetCtx.rect(42, 182, W - 84, H - 220);
        targetCtx.clip();

        // Dark amber coordinate grid
        targetCtx.strokeStyle = 'rgba(255, 130, 35, 0.14)';
        targetCtx.lineWidth = 1;
        const step = 48 + st.timelineZoom * 26;
        for (let x = 42; x < W - 42; x += step) {
          targetCtx.beginPath();
          targetCtx.moveTo(x, 182);
          targetCtx.lineTo(x, H - 38);
          targetCtx.stroke();
        }
        for (let y = 182; y < H - 38; y += step) {
          targetCtx.beginPath();
          targetCtx.moveTo(42, y);
          targetCtx.lineTo(W - 42, y);
          targetCtx.stroke();
        }

        // Top & bottom Sacred Timeline Y positions zoom from 32%/82% to 23%/94%
        const topY = H * (0.32 - st.timelineZoom * 0.09);
        const botY = H * (0.82 + st.timelineZoom * 0.12);

        // Threshold lines & glowing white/amber timeline tracks
        const drawTrack = (yPos, dir) => {
          // Subtle red threshold line
          targetCtx.strokeStyle = 'rgba(255, 65, 55, 0.35)';
          targetCtx.lineWidth = 1.5;
          targetCtx.beginPath();
          targetCtx.moveTo(42, yPos + dir * 34);
          targetCtx.lineTo(W - 42, yPos + dir * 34);
          targetCtx.stroke();

          // Main wavy luminous timeline core
          targetCtx.save();
          targetCtx.strokeStyle = '#fff0d6';
          targetCtx.shadowColor = '#ff9838';
          targetCtx.shadowBlur = 14;
          targetCtx.lineWidth = 3.5;
          targetCtx.beginPath();
          for (let x = 42; x <= W - 42; x += 18) {
            const wy = yPos + Math.sin(x * 0.015 + t * 2.4 * dir) * 3.5;
            if (x === 42) targetCtx.moveTo(x, wy);
            else targetCtx.lineTo(x, wy);
          }
          targetCtx.stroke();
          targetCtx.restore();

          // Diagonal amber normal branches sprouting off the track
          targetCtx.strokeStyle = 'rgba(255, 174, 68, 0.72)';
          targetCtx.lineWidth = 2;
          for (let i = 0; i < 8; i++) {
            const bx = 110 + i * 150 + (dir > 0 ? 25 : -15);
            const len = 46 + (i % 3) * 28 + st.timelineZoom * 34;
            targetCtx.beginPath();
            targetCtx.moveTo(bx, yPos);
            targetCtx.lineTo(bx + len * 0.65, yPos + dir * len);
            targetCtx.stroke();
          }
        };

        drawTrack(topY, 1);
        drawTrack(botY, -1);

        // Rogue Crimson S-Curve Branches growing inward & physically meeting at (meetX, meetY)
        if (st.branchGrowth > 0.005) {
          const meetX = W * 0.54;
          const meetY = H * 0.62;

          // Cubic Bezier evaluator
          const evalCubic = (p0, p1, p2, p3, u) => {
            const inv = 1 - u;
            return [
              inv * inv * inv * p0[0] +
                3 * inv * inv * u * p1[0] +
                3 * inv * u * u * p2[0] +
                u * u * u * p3[0],
              inv * inv * inv * p0[1] +
                3 * inv * inv * u * p1[1] +
                3 * inv * u * u * p2[1] +
                u * u * u * p3[1],
            ];
          };

          const drawPartialCubic = (p0, p1, p2, p3, progress) => {
            const steps = 48;
            const maxStep = Math.max(1, Math.floor(steps * Math.min(1, progress)));
            targetCtx.beginPath();
            for (let i = 0; i <= maxStep; i++) {
              const u = (i / steps) * Math.min(1, progress) / Math.max(0.001, maxStep / steps);
              const clampedU = Math.min(progress, (i / steps));
              const [px, py] = evalCubic(p0, p1, p2, p3, clampedU);
              if (i === 0) targetCtx.moveTo(px, py);
              else targetCtx.lineTo(px, py);
            }
            const [endX, endY] = evalCubic(p0, p1, p2, p3, Math.min(1, progress));
            targetCtx.lineTo(endX, endY);
            targetCtx.stroke();
            return [endX, endY];
          };

          targetCtx.save();
          targetCtx.strokeStyle = '#ff2436';
          targetCtx.shadowColor = '#ff1a2c';
          targetCtx.shadowBlur = 18;
          targetCtx.lineWidth = 4.2;
          targetCtx.lineCap = 'round';

          // Top crimson S-curve descending to (meetX, meetY)
          const tipTop = drawPartialCubic(
            [W * 0.49, topY],
            [W * 0.61, topY + (meetY - topY) * 0.34],
            [W * 0.43, topY + (meetY - topY) * 0.72],
            [meetX, meetY],
            st.branchGrowth
          );

          // Bottom crimson S-curve ascending to (meetX, meetY)
          const tipBot = drawPartialCubic(
            [W * 0.58, botY],
            [W * 0.46, botY - (botY - meetY) * 0.36],
            [W * 0.63, botY - (botY - meetY) * 0.72],
            [meetX, meetY],
            st.branchGrowth
          );

          // Hot glowing tips while growing
          if (st.branchGrowth < 0.99) {
            targetCtx.fillStyle = '#fff0f2';
            [tipTop, tipBot].forEach(([tx, ty]) => {
              targetCtx.beginPath();
              targetCtx.arc(tx, ty, 5.5, 0, Math.PI * 2);
              targetCtx.fill();
            });
          }

          // White-crimson fusion spark pulse when both branches physically collide
          if (st.branchFusePulse > 0.01) {
            const r = 18 + (1 - st.branchFusePulse) * 75;
            const grad = targetCtx.createRadialGradient(meetX, meetY, 2, meetX, meetY, r);
            grad.addColorStop(0, `rgba(255, 255, 255, ${st.branchFusePulse})`);
            grad.addColorStop(0.35, `rgba(255, 60, 80, ${st.branchFusePulse * 0.9})`);
            grad.addColorStop(1, 'rgba(255, 20, 40, 0)');
            targetCtx.fillStyle = grad;
            targetCtx.beginPath();
            targetCtx.arc(meetX, meetY, r, 0, Math.PI * 2);
            targetCtx.fill();
          }
          targetCtx.restore();
        }

        targetCtx.restore();
      };

      ctx.save();
      ctx.globalAlpha = st.timelineOpacity;

      if (st.branchPixelate > 0.5) {
        // Chunky 7px retro-pixelated stair-step quantization
        pixCtx.clearRect(0, 0, pixCanvas.width, pixCanvas.height);
        drawTo(pixCtx, pixCanvas.width / W, pixCanvas.height / H);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pixCanvas, 0, 0, W, H);
        ctx.imageSmoothingEnabled = true;
      } else {
        drawTo(ctx, 1, 1);
      }

      // "TIMELINE CONVERGENCE." crimson alert text
      if (st.convergenceTextOpacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = st.convergenceTextOpacity;
        ctx.fillStyle = '#ff2838';
        ctx.shadowColor = '#ff1022';
        ctx.shadowBlur = 24;
        ctx.font = 'bold 58px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TIMELINE CONVERGENCE.', W / 2, H * 0.54);
        ctx.restore();
      }

      ctx.restore();
    }

    // Helper: Recursive Yggdrasil Multiverse Tree Expansion
    function drawYggdrasilTree(ctx, st, t) {
      if (st.yggdrasilOpacity <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = st.yggdrasilOpacity;
      ctx.translate(W / 2, H * 0.55);
      ctx.scale(st.yggdrasilZoom, st.yggdrasilZoom);
      ctx.translate(-W / 2, -H * 0.55);

      // Clip cleanly inside CRT stage
      ctx.beginPath();
      ctx.rect(36, 178, W - 72, H - 208);
      ctx.clip();

      const shift = st.yggdrasilColorShift;
      // Blend from electric cyan-white to magenta-rose-gold as collapse spreads
      const r = Math.round(145 + shift * 110);
      const g = Math.round(220 - shift * 115);
      const b = Math.round(255 - shift * 95);
      const strokeColor = `rgb(${r}, ${g}, ${b})`;
      const glowColor = shift > 0.5 ? '#ff315c' : '#58c4ff';

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      yggdrasilBranches.forEach((br) => {
        if (st.yggdrasilGrowth <= br.startT) return;
        const localP = Math.min(1, (st.yggdrasilGrowth - br.startT) / Math.max(0.01, br.endT - br.startT));
        const maxIdx = Math.max(1, Math.floor((br.pts.length - 1) * localP));

        ctx.save();
        ctx.strokeStyle = strokeColor;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 18 + shift * 12;
        ctx.lineWidth = br.width * (1 + shift * 0.18);
        ctx.beginPath();
        for (let i = 0; i <= maxIdx; i++) {
          const [px, py] = br.pts[i];
          const sway = Math.sin(t * 2.2 + br.sparkPhase + i * 0.5) * (br.depth * 0.9);
          if (i === 0) ctx.moveTo(px + sway, py);
          else ctx.lineTo(px + sway, py);
        }
        ctx.stroke();

        // A fine hot core inside each branch gives the tree a layered phosphor look.
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(255, 245, 225, ${0.24 + localP * 0.22})`;
        ctx.lineWidth = Math.max(0.75, br.width * 0.28);
        ctx.beginPath();
        for (let i = 0; i <= maxIdx; i++) {
          const [px, py] = br.pts[i];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();

        // Racing energy sparks along grown branches
        if (localP > 0.65 && br.depth >= 2) {
          const sparkU = (t * 0.75 + br.sparkPhase) % 1;
          const sIdx = Math.min(br.pts.length - 1, Math.floor(sparkU * br.pts.length));
          const [sx, sy] = br.pts[sIdx];
          ctx.fillStyle = '#fff5d6';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Ambient side chaos tendrils framing the collapsing multiverse
      ctx.strokeStyle = shift > 0.4 ? 'rgba(255, 110, 85, 0.55)' : 'rgba(255, 170, 95, 0.45)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const baseX = side > 0 ? 110 + (i * 18) : W - 110 - (i * 18);
        ctx.beginPath();
        ctx.moveTo(baseX, H - 60);
        ctx.quadraticCurveTo(
          baseX + side * 60,
          H * 0.55 + Math.sin(t * 3 + i) * 35,
          baseX - side * 25,
          210 + i * 35
        );
        ctx.stroke();
      }

      ctx.restore();
    }

    // Helper: Bayer 4x4 Pixel-Art Doctor Doom Sequence
    function drawDoctorDoom(ctx, st) {
      if (st.doomOpacity <= 0.01 && st.doomCityFlash <= 0.01) return;

      if (st.doomCityFlash > 0.5) {
        // 1-frame high-contrast comic skyline flash right before blackout
        ctx.save();
        ctx.fillStyle = '#140c18';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f5ecd8';
        const towers = [90, 180, 260, 410, 560, 720, 860, 1020, 1140];
        towers.forEach((tx, idx) => {
          const tw = 65 + (idx % 3) * 35;
          const th = 220 + ((idx * 97) % 340);
          ctx.fillRect(tx, H - th, tw, th);
        });
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.globalAlpha = st.doomOpacity;
      ctx.imageSmoothingEnabled = false;

      const drawW = W * 0.72 * st.doomScale;
      const drawH = (drawW * doomSprite.height) / doomSprite.width;
      const dx = (W - drawW) / 2 + st.doomOffsetX * W;
      const dy = H - drawH + (st.doomScale - 1) * 140;

      ctx.drawImage(doomSprite, dx, dy, drawW, drawH);
      ctx.imageSmoothingEnabled = true;
      ctx.restore();
    }

    // Helper: MISSILES INCOMING & CASCADE FAILURE Warning Banners
    function drawWarningBanners(ctx, st) {
      // 1. MISSILES INCOMING hazard stripe banner
      if (st.missilesBannerOpacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = st.missilesBannerOpacity;
        const bw = 470;
        const bh = 96;
        const bx = (W - bw) / 2;
        const by = (H - bh) / 2;

        ctx.fillStyle = '#1a0406';
        ctx.fillRect(bx, by, bw, bh);

        // Diagonal red/black hazard stripes
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx, by, bw, bh);
        ctx.clip();
        ctx.fillStyle = '#cc1422';
        for (let x = bx - bh; x < bx + bw + bh; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x, by + bh);
          ctx.lineTo(x + 18, by + bh);
          ctx.lineTo(x + 18 + bh, by);
          ctx.lineTo(x + bh, by);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Inner dark plate + bold text
        ctx.fillStyle = 'rgba(18, 2, 4, 0.88)';
        ctx.fillRect(bx + 14, by + 18, bw - 28, bh - 36);
        ctx.strokeStyle = '#ff3848';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = '#ffeef0';
        ctx.font = 'bold 38px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MISSILES INCOMING', W / 2, H / 2 + 2);
        ctx.restore();
      }

      // 2. CASCADE FAILURE amber alert box
      if (st.cascadeBannerOpacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = st.cascadeBannerOpacity;
        const bw = 540;
        const bh = 88;
        const bx = (W - bw) / 2;
        const by = H * 0.74;

        ctx.fillStyle = '#f5b841';
        ctx.shadowColor = '#ff8c1a';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 8);
        ctx.fill();

        ctx.strokeStyle = '#fff0b8';
        ctx.lineWidth = 3;
        ctx.stroke();

        if (st.cascadeTextFlicker > 0.4) {
          ctx.fillStyle = '#1c1004';
          ctx.shadowBlur = 0;
          ctx.font = 'bold 42px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚠ CASCADE FAILURE.', W / 2, by + bh / 2 + 2);
        }
        ctx.restore();
      }
    }

    // ============================================================================
    // BUILD 46.5-SECOND MASTER TIMELINE
    // ============================================================================
    const tl = createTimeline({
      repeat: -1,
      repeatDelay: 1.5,
      onUpdate: () => {
        const t = tl.time();
        setCurrentTime(t);

        if (t >= 42.5) {
          setBezelGlow('rgba(0, 0, 0, 0)');
        } else if (t >= 39.0) {
          setBezelGlow('rgba(255, 90, 140, 0.34)');
        } else if (t >= 33.2) {
          setBezelGlow('rgba(255, 85, 165, 0.30)');
        } else if (t >= 27.0) {
          setBezelGlow('rgba(65, 170, 255, 0.32)');
        } else if (t >= 17.0) {
          setBezelGlow('rgba(70, 185, 255, 0.28)');
        } else if (t >= 12.2) {
          setBezelGlow('rgba(255, 50, 60, 0.28)');
        } else {
          setBezelGlow('rgba(255, 138, 43, 0.26)');
        }

        // Trigger timed PA voice lines (only if no custom .mp4 audio is loaded)
        if (!hasCustomAudioRef.current && !isMutedRef.current) {
          PA_LINES.forEach((line) => {
            if (t >= line.time && t < line.time + 0.35 && !spokenSetRef.current.has(line.time)) {
              spokenSetRef.current.add(line.time);
              speakPALine(line.text);
            }
          });
        }

        // Trigger resonant gong at 42.5s blackout
        if (t >= 42.5 && t < 43.0 && !gongPlayedRef.current) {
          gongPlayedRef.current = true;
          triggerGongSfx();
        }
        if (t < 1.0) {
          spokenSetRef.current.clear();
          gongPlayedRef.current = false;
        }
      },
    });

    const s = state;

    // 00:00.0 - 00:03.5: CRT Power On & Glowing Amber TVA Logo
    tl.to(s, { power: 1, duration: 0.75, ease: 'power3.out' }, 0.4);
    tl.to(s, { logoOpacity: 1, logoScale: 1.0, duration: 0.65, ease: 'power2.out' }, 1.2);
    tl.to(s, { logoOpacity: 0, glitch: 0.75, duration: 0.3 }, 3.15);

    // 00:03.5 - 00:05.5: TVA OS Boot & Persistent HUD
    tl.to(s, { hudOpacity: 1, glitch: 0.12, duration: 0.45, ease: 'power2.out' }, 3.45);
    tl.to(s, { glitch: 0, duration: 0.4 }, 4.2);

    // 00:05.5 - 00:11.5: Dual Earths (:E10005 at 5.5s, :E96283 at 7.5s)
    tl.to(s, { leftEarthOpacity: 1, labelsOpacity: 1, duration: 0.65, ease: 'power2.out' }, 5.5);
    tl.to(s, { rightEarthOpacity: 1, duration: 0.65, ease: 'power2.out' }, 7.5);

    // 00:11.5 - 00:17.0: Timeline Convergence (Wide Tracks -> Zoom-In -> Branches Physically Meet & Fuse -> Pixelate)
    tl.to(
      s,
      {
        leftEarthOpacity: 0,
        rightEarthOpacity: 0,
        labelsOpacity: 0,
        timelineOpacity: 1,
        timelineZoom: 0,
        branchGrowth: 0,
        branchFusePulse: 0,
        branchPixelate: 0,
        duration: 0.35,
      },
      11.5
    );
    // 12.2s: Rogue crimson branches sprout inward
    tl.to(s, { branchGrowth: 0.16, duration: 0.3, ease: 'power1.out' }, 12.2);
    // 12.5s - 15.85s: Both red S-curve branches grow inward toward (meetX, meetY)
    tl.to(s, { branchGrowth: 1, duration: 3.35, ease: 'power1.inOut' }, 12.5);
    // 13.5s - 15.6s: Smooth zoom-in pushing top track to 23% and bottom track to 94%
    tl.to(s, { timelineZoom: 1, glitch: 0.2, duration: 2.1, ease: 'power2.inOut' }, 13.5);
    // 14.3s - 14.8s: First "TIMELINE CONVERGENCE." flash
    tl.to(s, { convergenceTextOpacity: 1, duration: 0.08 }, 14.3);
    tl.to(s, { convergenceTextOpacity: 0, duration: 0.12 }, 14.7);
    // 15.85s: Physical collision & fusion spark pulse at (meetX, meetY)
    tl.set(s, { branchFusePulse: 1, glitch: 0.65 }, 15.85);
    tl.to(s, { branchFusePulse: 0, glitch: 0.18, duration: 0.45, ease: 'power2.out' }, 15.86);
    // 15.9s - 16.25s: Second "TIMELINE CONVERGENCE." flash over the fused red bridge
    tl.to(s, { convergenceTextOpacity: 1, duration: 0.06 }, 15.9);
    tl.to(s, { convergenceTextOpacity: 0, duration: 0.08 }, 16.2);
    // 16.25s - 16.9s: Quantize fused red bridge & amber branches into chunky 7px retro-pixelated blocks
    tl.set(s, { branchPixelate: 1, glitch: 0.45 }, 16.25);
    tl.to(s, { timelineOpacity: 0, branchPixelate: 0, glitch: 0, duration: 0.15 }, 16.85);

    // 00:17.0 - 00:27.0: Incursion & Macro Push-In
    tl.to(
      s,
      {
        leftEarthOpacity: 1,
        rightEarthOpacity: 1,
        labelsOpacity: 1,
        earthSpread: 2.25,
        cameraZ: 6.3,
        duration: 0.35,
      },
      17.0
    );
    tl.to(s, { incursionOpacity: 1, duration: 0.5 }, 17.6);
    // "MISSILES INCOMING" hazard banner flash
    tl.to(s, { missilesBannerOpacity: 1, glitch: 0.35, duration: 0.12 }, 19.6);
    tl.to(s, { missilesBannerOpacity: 0, glitch: 0.08, duration: 0.15 }, 20.65);
    // Macro push-in between the two Earths (slide HUD & labels out cleanly)
    tl.to(
      s,
      {
        cameraZ: 3.1,
        earthSpread: 1.75,
        hudSlideY: -1,
        labelsOpacity: 0,
        duration: 1.8,
        ease: 'power2.inOut',
      },
      22.0
    );
    // Pull back out right before Multiverse Tunnel
    tl.to(
      s,
      {
        cameraZ: 6.3,
        earthSpread: 2.25,
        hudSlideY: 0,
        labelsOpacity: 1,
        duration: 0.7,
        ease: 'power2.out',
      },
      25.5
    );

    // 00:27.0 - 00:29.2: Infinite Multiverse Tunnel
    tl.to(
      s,
      {
        leftEarthOpacity: 0,
        rightEarthOpacity: 0,
        labelsOpacity: 0,
        incursionOpacity: 0,
        tunnelOpacity: 1,
        tunnelSpeed: 1,
        glitch: 0.25,
        duration: 0.35,
      },
      27.0
    );

    // 00:29.2 - 00:33.2: Cascade Failure
    tl.to(
      s,
      {
        cascadeAlertMix: 0.85,
        cascadeBannerOpacity: 1,
        tunnelSpeed: 2.6,
        glitch: 0.45,
        duration: 0.4,
      },
      29.2
    );
    // Flicker Cascade banner text slightly
    tl.to(s, { cascadeTextFlicker: 0, duration: 0.08 }, 32.8);
    tl.to(s, { cascadeTextFlicker: 1, duration: 0.08 }, 33.4);

    // 00:33.2 - 00:39.0: Yggdrasil Multiverse Tree Expansion
    tl.to(
      s,
      {
        tunnelOpacity: 0,
        yggdrasilOpacity: 1,
        yggdrasilGrowth: 0.35,
        glitch: 0.2,
        duration: 0.6,
      },
      33.2
    );
    tl.to(s, { cascadeBannerOpacity: 0, duration: 0.25 }, 34.9);
    tl.to(
      s,
      {
        yggdrasilGrowth: 1.0,
        yggdrasilColorShift: 1.0,
        glitch: 0.35,
        duration: 4.8,
        ease: 'power1.inOut',
      },
      33.8
    );

    // 00:36.8 - 00:39.0: Push into the tree as its signal starts to tear.
    tl.to(s, { yggdrasilGrowth: 1.16, yggdrasilZoom: 1.42, glitch: 0.32, duration: 1.5, ease: 'power2.in' }, 36.8);
    tl.to(s, { glitch: 0.72 }, 36.8);
    tl.to(s, { glitch: 0.14 }, 37.02);
    tl.to(s, { glitch: 0.92 }, 37.18);
    tl.to(s, { glitch: 0.2 }, 37.34);
    tl.to(s, { glitch: 0.78 }, 38.18);
    tl.to(s, { glitch: 0.28 }, 38.42);
    tl.to(s, { glitch: 0.9 }, 38.72);
    tl.to(s, { glitch: 0.25 }, 38.92);

    // 00:39.0 - 00:46.5: Doom manifests through the tree and owns the final frame.
    tl.set(s, { hudSlideY: -1, hudOpacity: 0, glitch: 0.72 }, 39.0);
    // Let the tree remain visible behind the first corrupting apparition.
    tl.set(s, { doomOpacity: 0.38, doomScale: 1.0, doomOffsetX: 0 }, 39.05);
    tl.to(s, { doomOpacity: 1, doomScale: 1.12, glitch: 0.92, duration: 0.48, ease: 'power2.in' }, 39.28);
    // A few broken frames reveal the full hooded face before the hard push-in.
    tl.set(s, { doomOpacity: 0.18, glitch: 1 }, 39.78);
    tl.set(s, { doomOpacity: 1, doomScale: 1.28, doomOffsetX: -0.035, glitch: 0.76 }, 39.88);
    tl.to(s, { doomScale: 1.72, doomOffsetX: 0.015, glitch: 0.5, duration: 1.55, ease: 'power2.in' }, 40.0);
    tl.to(s, { yggdrasilOpacity: 0.38, doomScale: 2.12, doomOffsetX: -0.025, glitch: 0.86, duration: 1.1, ease: 'power2.in' }, 41.55);
    // Violent signal tearing, then a held close-up with a slow predatory pulse.
    tl.set(s, { doomOpacity: 0.24, glitch: 1 }, 42.68);
    tl.set(s, { doomOpacity: 1, doomScale: 2.26, doomOffsetX: 0.035, glitch: 0.58 }, 42.8);
    tl.set(s, { doomOpacity: 0.12, glitch: 1 }, 43.12);
    tl.set(s, { doomOpacity: 1, doomScale: 2.34, doomOffsetX: -0.02, glitch: 0.74 }, 43.22);
    tl.to(s, { doomScale: 2.52, doomOffsetX: 0, glitch: 1, duration: 1.5, ease: 'power1.inOut' }, 43.3);
    tl.to(s, { glitch: 0.72, duration: 0.08 }, 44.25);
    tl.to(s, { glitch: 1, duration: 0.08 }, 44.33);
    tl.to(s, { glitch: 0.68, duration: 0.08 }, 44.72);
    tl.to(s, { glitch: 1, duration: 0.1 }, 44.8);
    tl.to(s, { glitch: 0.74, duration: 0.08 }, 45.45);
    tl.to(s, { glitch: 1, duration: 0.08 }, 45.53);
    tl.to(s, { glitch: 0.7, duration: 0.08 }, 45.7);
    tl.to(s, { glitch: 1, duration: 0.08 }, 45.78);

    // Clear Doom first, hold the end card by itself, then power off the Tempad.
    tl.to(s, { doomOpacity: 0, yggdrasilOpacity: 0, duration: 0.6, ease: 'power2.in' }, 43.8);
    tl.to(s, { power: 0, glitch: 0, duration: 0.5, ease: 'power2.in' }, TOTAL_DURATION - 0.5);

    timelineRef.current = tl;

    // ============================================================================
    // MAIN RENDER LOOP
    // ============================================================================
    let rafId;
    let lastNow = performance.now();

    const renderLoop = () => {
      rafId = requestAnimationFrame(renderLoop);
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      const soundtrack = customAudioRef.current;
      if (soundtrack && !soundtrack.paused && soundtrack.readyState >= 2) {
        // The soundtrack is the master clock. Rendering reads its playback time
        // directly, avoiding periodic seeks that can make the audio stutter.
        tl.time(soundtrack.currentTime % TOTAL_DURATION);
      } else if (!soundtrack) {
        tl.tick(dt);
      }
      const elapsed = tl.time();
      doomFrame.style.opacity = String(state.doomOpacity);
      const glitchJitter = state.glitch * Math.sin(elapsed * 137) * 12;
      const glitchTilt = state.glitch * Math.sin(elapsed * 91) * 1.2;
      doomFrame.style.transform = `scale(${1 + (state.doomScale - 1) * 0.48}) translate(${state.doomOffsetX * 32 + glitchJitter}px, ${state.glitch * Math.cos(elapsed * 113) * 3}px) skewX(${glitchTilt}deg)`;
      doomFrame.style.transformOrigin = '50% 56%';
      doomFrame.style.filter = `contrast(${1 + state.glitch * 1.2}) saturate(${1 + state.glitch * 2.5}) hue-rotate(${Math.sin(elapsed * 83) * state.glitch * 30}deg) drop-shadow(${state.glitch * 9}px 0 #ff163c) drop-shadow(${-state.glitch * 9}px 0 #00eaff)`;
      const endCardIn = Math.max(0, Math.min(1, (elapsed - 44.45) / 0.4));
      doomEndCard.style.opacity = String(endCardIn * state.power);
      doomEndCard.style.transform = `translate(${state.glitch * Math.sin(elapsed * 149) * 5}px, ${state.glitch * Math.cos(elapsed * 127) * 2}px) skewX(${state.glitch * Math.sin(elapsed * 73) * 3}deg)`;
      doomEndCard.style.filter = `contrast(${1 + state.glitch * 1.4}) hue-rotate(${Math.sin(elapsed * 97) * state.glitch * 24}deg)`;

      // 1. Update 3D Scene
      camera3D.position.z = state.cameraZ;
      stars.rotation.y = elapsed * 0.025;
      stars.visible = state.blackout < 0.5;

      // Primary Dual Earths (:E10005 & :E96283)
      leftEarth.visible = state.leftEarthOpacity > 0.01 && state.blackout < 0.5;
      rightEarth.visible = state.rightEarthOpacity > 0.01 && state.blackout < 0.5;
      leftEarth.position.x = -state.earthSpread;
      rightEarth.position.x = state.earthSpread;
      leftEarth.rotation.y = elapsed * 0.34;
      rightEarth.rotation.y = -elapsed * 0.34 + 1.4;
      earthMatL.uniforms.uOpacity.value = state.leftEarthOpacity;
      earthMatR.uniforms.uOpacity.value = state.rightEarthOpacity;
      earthMatL.uniforms.uAlertMix.value = state.incursionOpacity * 0.35;
      earthMatR.uniforms.uAlertMix.value = state.incursionOpacity * 0.35;

      // Incursion orbs & animated ballistic missiles launching Earth-to-Earth
      incursionGroup.visible = state.incursionOpacity > 0.01;
      // Keep the cyan bubble markers out of the Earth-to-Earth scene.
      orbMat.opacity = 0;
      orbs.forEach((orb) => {
        const d = orb.userData;
        orb.position.set(
          d.baseX + Math.sin(elapsed * d.speed + d.phase) * 0.28,
          d.baseY + Math.cos(elapsed * d.speed * 0.8 + d.phase) * 0.14,
          0.35 + Math.sin(elapsed * 2 + d.phase) * 0.18
        );
      });

      if (incursionGroup.visible) {
        const surfaceOffset = Math.max(0.55, state.earthSpread - 1.05);
        missiles.forEach((m) => {
          const cycle = (elapsed * m.speed + m.phase) % 1.0;
          const flightEnd = 0.78; // 0..0.78 in flight, 0.78..1.0 impact flash
          const startX = -m.dir * surfaceOffset;
          const endX = m.dir * surfaceOffset;
          const ctrlX = 0;
          const ctrlY = (m.yStart + m.yEnd) * 0.5 + m.arcHeight;

          const evalArc = (u) => {
            const inv = 1 - u;
            return [
              inv * inv * startX + 2 * inv * u * ctrlX + u * u * endX,
              inv * inv * m.yStart + 2 * inv * u * ctrlY + u * u * m.yEnd,
              inv * inv * 0.35 + 2 * inv * u * m.zArc + u * u * 0.35,
            ];
          };

          if (cycle <= flightEnd) {
            const headU = cycle / flightEnd;
            const tailU = Math.max(0, headU - 0.32);
            const posAttr = m.trailGeo.attributes.position;

            for (let sIdx = 0; sIdx <= TRAIL_SEGMENTS; sIdx++) {
              const segU = tailU + (headU - tailU) * (sIdx / TRAIL_SEGMENTS);
              const [px, py, pz] = evalArc(segU);
              posAttr.setXYZ(sIdx, px, py, pz);
            }
            posAttr.needsUpdate = true;

            const [hx, hy, hz] = evalArc(headU);
            m.headMesh.position.set(hx, hy, hz);
            m.trailMat.opacity = state.incursionOpacity * 0.88;
            m.headMat.opacity = state.incursionOpacity;
            m.impactMat.opacity = 0;
          } else {
            // Impact shockwave ring on the destination Earth's surface
            const impP = (cycle - flightEnd) / (1.0 - flightEnd);
            const [ix, iy, iz] = evalArc(1.0);
            m.impactMesh.position.set(ix, iy, iz + 0.08);
            m.impactMesh.scale.setScalar(0.6 + impP * 2.4);
            m.impactMat.opacity = state.incursionOpacity * (1.0 - impP) * 0.95;
            m.trailMat.opacity = state.incursionOpacity * Math.max(0, 0.5 - impP) * 1.4;
            m.headMat.opacity = 0;
          }
        });
      }

      // Infinite Multiverse Tunnel & Cascade Failure
      tunnelGroup.visible = state.tunnelOpacity > 0.01;
      if (tunnelGroup.visible) {
        const travel = (elapsed * (1.8 + state.tunnelSpeed * 1.4)) % 2.4;
        tunnelEarths.forEach(({ eL, eR, matL, matR, baseZ, idx }) => {
          const z = baseZ + travel;
          eL.position.z = z;
          eR.position.z = z;
          eL.rotation.y = elapsed * (0.6 + idx * 0.1);
          eR.rotation.y = -elapsed * (0.6 + idx * 0.1);
          const fade = Math.max(0, Math.min(1, 1 + z / 16)) * state.tunnelOpacity;
          matL.uniforms.uOpacity.value = fade;
          matR.uniforms.uOpacity.value = fade;
          matL.uniforms.uAlertMix.value = state.cascadeAlertMix;
          matR.uniforms.uAlertMix.value = state.cascadeAlertMix;
        });

        const pulse = 1 + (Math.sin(elapsed * 12) * 0.5 + 0.5) * 0.35;
        cascadeRingL.scale.setScalar(pulse);
        cascadeRingR.scale.setScalar(pulse);
        ringMat.opacity = state.tunnelOpacity * state.cascadeAlertMix * 0.7;
      }

      // Render 3D scene to WebGLRenderTarget
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene3D, camera3D);
      renderer.setRenderTarget(null);

      // 2. Render 2D HUD / Timeline / Yggdrasil / Doom Canvas
      hudCtx.clearRect(0, 0, W, H);

      if (state.blackout < 0.5) {
        // Scene 1: Center TVA Logo
        if (state.logoOpacity > 0.01) {
          hudCtx.save();
          hudCtx.globalAlpha = state.logoOpacity;
          hudCtx.translate(W / 2, H / 2);
          drawTVALogoMark(hudCtx, state.logoScale * 1.15, '#ffb259', '#ff6a00');
          hudCtx.restore();
        }

        drawSacredTimeline(hudCtx, state, elapsed);
        drawYggdrasilTree(hudCtx, state, elapsed);
        // Horror pass: blood-red transmission tears and brief phosphor afterimages
        // intensify as Doom's signal takes over the TVA feed.
        if (state.doomOpacity > 0.01) {
          const terror = Math.min(1, state.doomOpacity * (0.35 + state.glitch * 0.8));
          hudCtx.save();
          hudCtx.globalCompositeOperation = 'screen';
          hudCtx.globalAlpha = terror * 0.42;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 31);
          hudCtx.fillStyle = pulse > 0.75 ? '#ff1710' : '#7b0611';
          for (let i = 0; i < 9; i++) {
            const y = ((elapsed * 173 + i * 97) % H) | 0;
            const x = ((Math.sin(elapsed * 19 + i * 8) * 0.5 + 0.5) * W * 0.7) | 0;
            hudCtx.fillRect(x, y, W * (0.05 + ((i * 13) % 18) / 100), 2 + (i % 3));
          }
          hudCtx.restore();
          // A hard, intermittent red wash makes the final close-up feel like a corrupted feed.
          if (pulse > 0.91) {
            hudCtx.save();
            hudCtx.globalAlpha = terror * 0.12;
            hudCtx.fillStyle = '#c20b13';
            hudCtx.fillRect(0, 0, W, H);
            hudCtx.restore();
          }
        }
        drawEarthLabels(hudCtx, state);
        drawWarningBanners(hudCtx, state);
        drawTVABorderAndHUD(hudCtx, state, elapsed);
      }

      hudTex.needsUpdate = true;

      // 3. Update CRT Optical Shader Uniforms & Render to Screen
      const opt = opticsRef.current;
      crtMat.uniforms.uTime.value = elapsed;
      crtMat.uniforms.uPower.value = state.power;
      crtMat.uniforms.uGlitch.value = state.glitch;
      crtMat.uniforms.uCurvature.value = opt.curvature;
      crtMat.uniforms.uBloom.value = opt.bloom;
      crtMat.uniforms.uScanlineIntensity.value = opt.scanlines;
      crtMat.uniforms.uChromatic.value = opt.chromatic;

      renderer.render(crtScene, crtCamera);
    };

    renderLoop();

    // Responsive Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      renderer.setSize(w, h);
      sceneRT.setSize(w, h);
      camera3D.aspect = w / h;
      camera3D.updateProjectionMatrix();
      crtMat.uniforms.uResolution.value.set(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      tl.kill();
      renderer.dispose();
      sceneRT.dispose();
      earthTex.dispose();
      hudTex.dispose();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {}
      }
    };
  }, [speakPALine, triggerGongSfx]);

  // ============================================================================
  // PLAYBACK CONTROLS
  // ============================================================================
  const togglePlay = () => {
    const tl = timelineRef.current;
    if (!tl) return;
    if (tl.paused()) {
      const audio = customAudioRef.current;
      if (audio) {
        audio.currentTime = tl.time();
        audio.play().then(() => {
          tl.play();
          setIsPlaying(true);
        }).catch(() => {});
      } else {
        tl.play();
        setIsPlaying(true);
      }
    } else {
      tl.pause();
      setIsPlaying(false);
      if (customAudioRef.current) customAudioRef.current.pause();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }
  };

  const handleRestart = () => {
    const tl = timelineRef.current;
    if (!tl) return;
    spokenSetRef.current.clear();
    gongPlayedRef.current = false;
    tl.restart();
    if (customAudioRef.current) {
      customAudioRef.current.currentTime = 0;
      customAudioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    const tl = timelineRef.current;
    if (!tl) return;
    tl.pause();
    tl.time(0);
    setCurrentTime(0);
    setIsPlaying(false);
    if (customAudioRef.current) {
      customAudioRef.current.pause();
      customAudioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const seekTo = (t) => {
    const tl = timelineRef.current;
    if (!tl) return;
    spokenSetRef.current.clear();
    gongPlayedRef.current = t >= 42.5;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    tl.time(t);
    setCurrentTime(t);
    if (customAudioRef.current) {
      customAudioRef.current.currentTime = Math.min(t, customAudioRef.current.duration || t);
    }
  };

  const toggleMute = () => {
    ensureAudioEngine();
    setIsMuted((prev) => !prev);
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const d = Math.floor((sec % 1) * 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
  };

  return (
    <div className="min-h-screen w-full bg-[#090706] text-amber-100 flex flex-col items-center justify-between p-2 sm:p-4 select-none overflow-x-hidden font-mono">
      {/* Top Status Strip */}
      <div className="w-full max-w-5xl flex items-center justify-between px-2 py-1 text-xs text-amber-400/80">
        <div className="flex items-center gap-2">
          <Tv className="w-4 h-4 text-amber-500" />
          <span className="tracking-widest font-bold text-amber-300">TVA TEMPAD CRT // UNIT-002</span>
        </div>
      </div>

      {/* Main Retro Chamfered CRT Monitor Bezel */}
      <div
        className="relative aspect-[16/10.5] rounded-[2rem] p-3 sm:p-5 md:p-7 transition-shadow duration-300"
        style={{
          width: 'min(96vw, 1400px, calc((100vh - 120px) * 1.5238))',
          background: 'linear-gradient(145deg, #2a211b 0%, #17120e 52%, #0e0a08 100%)',
          boxShadow: `0 0 85px ${bezelGlow}, 0 24px 48px rgba(0,0,0,0.72), inset 0 3px 5px rgba(255,210,160,0.2), inset 0 -10px 22px rgba(0,0,0,0.92)`,
          border: '3px solid #3a2d24',
        }}
      >
        {/* Inner Recessed Monitor Rim */}
        <div className="relative w-full h-full rounded-[1.4rem] overflow-hidden bg-black border-[7px] border-[#0a0705] shadow-[inset_0_0_38px_rgba(0,0,0,0.98),inset_0_8px_12px_rgba(255,220,170,0.06),inset_0_-14px_20px_rgba(0,0,0,0.9)]">
          <div ref={mountRef} className="w-full h-full" />
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 pointer-events-none rounded-[1rem]"
            style={{
              background: 'linear-gradient(128deg, rgba(255,231,190,0.075), transparent 18%, transparent 76%, rgba(255,153,74,0.035)), radial-gradient(ellipse at center, transparent 54%, rgba(0,0,0,0.34) 100%)',
              boxShadow: 'inset 0 2px 7px rgba(255,230,190,0.1), inset 0 -10px 24px rgba(0,0,0,0.42)',
            }}
          />
        </div>

        {/* Subtle Hardware LED Indicator */}
        <div className="absolute bottom-2 right-8 flex items-center gap-2 text-[10px] tracking-widest text-amber-500/60">
          <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_#ff9d2b] animate-pulse" />
          <span>PWR</span>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-3">
        <button
          onClick={togglePlay}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition cursor-pointer"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isPlaying ? 'PAUSE' : 'PLAY'}
        </button>
        <button
          onClick={handleStop}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-950/70 hover:bg-amber-900/70 border border-amber-500/30 text-amber-200 text-sm transition cursor-pointer"
        >
          <Stop className="w-4 h-4" />
          STOP
        </button>
      </div>

    </div>
  );
}
