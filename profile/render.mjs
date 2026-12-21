import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');
const FONT_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);

const THEMES = {
  light: {
    bg: '#FBF3EC',
    border: '#EAD3CC',
    panel: '#F5EAE2',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    accent: '#E1141A',
    accentStrong: '#9A0B10',
    sweep: '#FFFFFF',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    // 7 shades from empty background -> deepest accent for light mode (bright, airy skin tones)
    portrait: ['#F1E2DD', '#FCEAE6', '#FAD5CE', '#F49D94', '#E84C49', '#C8141A', '#9A0B10']
  },
  dark: {
    bg: '#140A0B',
    border: '#2E1A1C',
    panel: '#1B0E10',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    accent: '#E1141A',
    accentStrong: '#FF5A5E',
    sweep: '#FFE6E7',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    // 7 shades from empty background -> bright luminous coral/rose highlights for dark mode
    portrait: ['#24100F', '#4A0C10', '#751015', '#A91319', '#E1141A', '#FF5A5E', '#FFA6A8']
  }
};

const LANG_COLORS = {
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  Rust: '#DEA584',
  Go: '#00ADD8',
  CSS: '#563D7C',
  HTML: '#E34C26',
  Shell: '#89E051',
  Vue: '#41B883',
  Svelte: '#FF3E00',
  Java: '#B07219',
  'C++': '#F34B7D',
  C: '#555555'
};

const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  let idx = 0;

  while (idx < words.length && lines.length < maxLines) {
    const word = words[idx];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
      idx++;
    } else {
      if (lines.length === maxLines - 1) break;
      lines.push(current);
      current = '';
    }
  }
  if (current) lines.push(current);

  if (idx < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    if (last.length > maxChars - 3) last = last.slice(0, maxChars - 3);
    lines[lines.length - 1] = `${last.replace(/[.,;:\s]+$/, '')}...`;
  }
  return lines;
}

function shortUrlLabel(url) {
  if (!url) return '';
  if (url.startsWith('mailto:')) return url.replace('mailto:', '');
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`.replace(/\/$/, '');
  } catch {
    return url;
  }
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function findSimpleIcon(name) {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const aliases = {
    nodejs: 'nodedotjs',
    nextjs: 'nextdotjs',
    threejs: 'threedotjs',
    tailwindcss: 'tailwindcss',
    postgresql: 'postgresql',
    csharp: 'dotnet',
    cpp: 'cplusplus',
    html: 'html5',
    css: 'css3',
    github: 'github',
    instagram: 'instagram'
  };
  const key = aliases[normalized] || normalized;
  for (const icon of Object.values(simpleIcons)) {
    if (icon && typeof icon === 'object' && icon.slug === key) {
      return icon.path;
    }
  }
  return null;
}

function fallbackIcon(name) {
  const n = name.toLowerCase();
  if (n.includes('linkedin')) {
    return (
      '<rect x="3" y="3" width="18" height="18" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<circle cx="8" cy="8.2" r="1.2" fill="currentColor"/>' +
      '<line x1="8" y1="11.2" x2="8" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M12 17v-5.8M12 13.5c0-1.6 1.2-2.5 2.5-2.5s2.5.9 2.5 2.6V17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    );
  }
  if (n.includes('mail') || n.includes('email')) {
    return (
      '<rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M3.5 6.5L12 12.8l8.5-6.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    );
  }
  if (n.includes('web') || n.includes('site') || n.includes('globe')) {
    return (
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<line x1="3.5" y1="12" x2="20.5" y2="12" stroke="currentColor" stroke-width="1.8"/>'
    );
  }
  return (
    '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="8" y="8" width="8" height="8" rx="1.5" fill="currentColor"/>'
  );
}

function renderIconSvg(name, x, y, size, color) {
  const iconPath = findSimpleIcon(name);
  const scale = size / 24;
  if (iconPath) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${iconPath}" fill="${color}"/></g>`;
  }
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" style="color:${color}">${fallbackIcon(name)}</g>`;
}

function renderSampleBadge(x, y, t) {
  return `
    <g>
      <rect x="${x - 88}" y="${y - 16}" width="88" height="22" rx="5" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
      <rect x="${x - 79}" y="${y - 8}" width="6" height="6" rx="1.5" fill="${t.accent}"/>
      <text x="${x - 67}" y="${y - 1}" font-size="10.5" fill="${t.secondary}">Sample data</text>
    </g>
  `;
}

async function embedFontCss(fontBuffer, textContent) {
  const base = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:-_()/>#%!+@$→←↗·•&';
  const uniqueChars = Array.from(new Set(base + textContent)).join('');
  const subset = await subsetFont(fontBuffer, uniqueChars, { targetFormat: 'woff2' });
  const b64 = subset.toString('base64');
  return `@font-face { font-family: 'JetBrains Mono'; src: url('data:font/woff2;base64,${b64}') format('woff2'); font-weight: 400; font-style: normal; }`;
}

function wrapSvg({ width, height, theme, fontCss, extraCss = '', defs = '', body, title }) {
  const t = THEMES[theme];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <defs>${defs}</defs>
  <style>
    ${fontCss}
    * { box-sizing: border-box; }
    text { font-family: 'JetBrains Mono', monospace; }
    @keyframes popIn {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      7%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.6); }
    }
    @keyframes dropIn {
      0%, 2% { opacity: 0; transform: translateY(-28px) scaleY(0.8); }
      6% { opacity: 1; transform: translateY(2px) scaleY(1.04); }
      8.5%, 85% { opacity: 1; transform: translateY(0) scaleY(1); }
      93%, 100% { opacity: 0; transform: translateY(8px) scaleY(0.85); }
    }
    @keyframes flipIn {
      0%, 2% { opacity: 0; transform: scaleX(0); }
      6.5% { opacity: 1; transform: scaleX(1.05); }
      9%, 85% { opacity: 1; transform: scaleX(1); }
      93%, 100% { opacity: 0; transform: scaleX(0); }
    }
    @keyframes fadeLine {
      0%, 2% { opacity: 0; transform: translateY(4px); }
      9%, 85% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(-2px); }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0.15; }
    }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
      .reduce-hide { opacity: 0 !important; }
    }
    ${extraCss}
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="${t.bg}" stroke="${t.border}" stroke-width="2"/>
  ${body}
</svg>
`;
}

async function resolvePhotoPath(configuredPath) {
  const candidates = [configuredPath, 'profile/profile.png', 'profile/profile.jpg', 'profile/profile.jpeg', 'profile/profile.webp'].filter(Boolean);
  for (const rel of candidates) {
    try {
      const abs = path.join(ROOT, rel);
      await fs.access(abs);
      return abs;
    } catch {
      // try next
    }
  }
  return null;
}

function lerpHex(stops, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const parse = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
  const a = parse(stops[idx]);
  const b = parse(stops[idx + 1]);
  const r = Math.round(a[0] + (b[0] - a[0]) * frac);
  const g = Math.round(a[1] + (b[1] - a[1]) * frac);
  const bl = Math.round(a[2] + (b[2] - a[2]) * frac);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

async function buildPortraitGrid(photoPath) {
  const size = 64;
  try {
    const abs = await resolvePhotoPath(photoPath);
    if (!abs) throw new Error('No portrait photo found');

    const meta = await sharp(abs).metadata();
    const w = meta.width || 400;
    const h = meta.height || 400;

    // Frame portrait cleanly from hair to chin with natural aspect ratio
    let extractOpts;
    let padColor = { r: 255, g: 255, b: 255, alpha: 1 };
    const isTall = h > w * 1.25;

    if (isTall) {
      const cropH = Math.round(h * 0.62);
      const top = Math.max(0, Math.round(h * 0.23));
      const cropW = Math.min(w, Math.round(w * 0.78));
      const left = Math.max(0, Math.round(w * 0.18));
      extractOpts = { left, top, width: Math.min(cropW, w - left), height: Math.min(cropH, h - top) };
    } else {
      const side = Math.min(w, h);
      const left = Math.max(0, Math.round((w - side) / 2));
      const top = Math.max(0, Math.round((h - side) / 2));
      extractOpts = { left, top, width: side, height: side };
    }

    // Probe border to detect light vs dark background and monochrome tint
    const probe = await sharp(abs)
      .extract(extractOpts)
      .resize(size, size, { fit: 'contain', background: padColor, kernel: 'lanczos3' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let borderSum = 0;
    let borderCount = 0;
    const ch = probe.info.channels;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * ch;
        const r = probe.data[idx];
        const g = probe.data[idx + 1];
        const b = probe.data[idx + 2];
        rSum += r;
        gSum += g;
        bSum += b;
        if (x === 0 || x === size - 1 || y === 0 || y === size - 1) {
          borderSum += Math.max(r, g, b);
          borderCount++;
        }
      }
    }

    const totalPx = size * size;
    const avgR = rSum / totalPx;
    const avgG = gSum / totalPx;
    const avgB = bSum / totalPx;
    const isTintedMonochrome = avgR > Math.max(avgG, avgB) * 2.2 || avgG > Math.max(avgR, avgB) * 2.2 || avgB > Math.max(avgR, avgG) * 2.2;
    const isDarkBg = borderSum / borderCount < 110;
    padColor = isDarkBg ? { r: 0, g: 0, b: 0, alpha: 1 } : { r: 255, g: 255, b: 255, alpha: 1 };

    // Downsample to crisp 60x60 inside 64x64 (2-cell margin around hair/chin)
    const inner = isDarkBg ? size : size - 4;
    const pad = isDarkBg ? 0 : 2;
    const sampled = isTintedMonochrome
      ? await sharp(abs)
          .extract(extractOpts)
          .blur(1.2)
          .resize(inner, inner, { fit: 'contain', background: padColor, kernel: 'lanczos3' })
          .extend({ top: pad, bottom: pad, left: pad, right: pad, background: padColor })
          .raw()
          .toBuffer({ resolveWithObject: true })
      : await sharp(abs)
          .extract(extractOpts)
          .resize(inner, inner, { fit: 'contain', background: padColor, kernel: 'lanczos3' })
          .sharpen({ sigma: 0.9, m1: 1.0, m2: 2.0 })
          .extend({ top: pad, bottom: pad, left: pad, right: pad, background: padColor })
          .raw()
          .toBuffer({ resolveWithObject: true });

    const values = [];
    const bgMask = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * sampled.info.channels;
        const r = sampled.data[idx];
        const g = sampled.data[idx + 1];
        const b = sampled.data[idx + 2];
        const rawLum = isTintedMonochrome ? Math.max(r, g, b) : 0.299 * r + 0.587 * g + 0.114 * b;
        values.push(rawLum);
        // Clean cutout mask: pure/near-white or black background becomes empty
        if (!isDarkBg) {
          bgMask.push(r > 236 && g > 232 && b > 232);
        } else {
          bgMask.push(rawLum < 16);
        }
      }
    }

    // Clean anti-aliased white halo pixels touching the outer background
    const isEdge = new Array(size * size).fill(false);
    if (!isDarkBg) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = y * size + x;
          if (bgMask[i]) continue;
          const touchesBg =
            (x > 0 && bgMask[i - 1]) ||
            (x < size - 1 && bgMask[i + 1]) ||
            (y > 0 && bgMask[i - size]) ||
            (y < size - 1 && bgMask[i + size]);
          if (touchesBg && values[i] > 185) isEdge[i] = true;
        }
      }
    }

    // Percentile stretch over foreground pixels for full detail from pupil to highlight
    const fgValues = values.filter((_, i) => !bgMask[i] && !isEdge[i]).sort((a, b) => a - b);
    const low = fgValues[Math.floor(fgValues.length * 0.03)] ?? 0;
    const high = fgValues[Math.floor(fgValues.length * 0.98)] ?? 255;
    const span = Math.max(1, high - low);

    // Return normalized brightness grid: -1 for empty background, 0..1 (darkest -> brightest)
    const grid = [];
    for (let y = 0; y < size; y++) {
      const row = [];
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        if (bgMask[i] || isEdge[i]) {
          row.push(-1);
          continue;
        }
        let norm = (values[i] - low) / span;
        norm = Math.max(0, Math.min(1, norm));
        if (isDarkBg) {
          // Dark-bg photos already have dark background; keep brightness natural
          row.push(Math.pow(norm, 0.92));
        } else {
          // Subtle curve keeps hair/eyes rich and deep while cheeks/forehead glow brightly
          row.push(Math.pow(norm, 0.92));
        }
      }
      grid.push(row);
    }
    return { grid, size, isDarkBg };
  } catch (err) {
    console.warn('Portrait fallback used:', err.message);
    const grid = [];
    for (let y = 0; y < size; y++) {
      const row = [];
      for (let x = 0; x < size; x++) {
        const dx = x - 31.5;
        const dy = y - 26;
        const head = dx * dx + dy * dy < 220;
        const body = y > 42 && Math.abs(dx) < 20;
        row.push(head || body ? 0.5 : -1);
      }
      grid.push(row);
    }
    return { grid, size, isDarkBg: true };
  }
}

function getSampleGithubData(username) {
  const weeks = [];
  const rand = seededRand(42);
  const start = new Date('2026-01-01T00:00:00Z');
  let total = 0;
  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start.getTime() + (w * 7 + d) * 86400000).toISOString().slice(0, 10);
      const r = rand();
      // Create a realistic strong streak cluster around weeks 24-27
      let count;
      if (w >= 24 && w <= 26) {
        count = 4 + Math.floor(rand() * 10);
      } else if (w === 51 && d >= 2) {
        count = 2 + Math.floor(rand() * 6);
      } else {
        count = r < 0.36 ? 0 : r < 0.66 ? 2 : r < 0.85 ? 5 : r < 0.95 ? 9 : 14;
      }
      total += count;
      contributionDays.push({ date, contributionCount: count });
    }
    weeks.push({ contributionDays });
  }
  return {
    isSample: true,
    username,
    followers: 128,
    repos: 24,
    stars: 340,
    commits: 842,
    prs: 64,
    issues: 38,
    calendar: { totalContributions: total, weeks },
    languages: [
      { name: 'TypeScript', size: 480000, color: '#3178C6' },
      { name: 'JavaScript', size: 220000, color: '#F1E05A' },
      { name: 'Rust', size: 150000, color: '#DEA584' },
      { name: 'CSS', size: 90000, color: '#563D7C' },
      { name: 'Python', size: 60000, color: '#3572A5' }
    ]
  };
}

function computeRoundedPercentages(langs) {
  const total = langs.reduce((acc, l) => acc + l.size, 0) || 1;
  const raw = langs.map((l, i) => {
    const exact = (l.size / total) * 100;
    const base = Math.floor(exact);
    return { i, base, frac: exact - base };
  });
  let sum = raw.reduce((acc, r) => acc + r.base, 0);
  const byFrac = [...raw].sort((a, b) => b.frac - a.frac);
  let k = 0;
  while (sum < 100 && byFrac.length > 0) {
    byFrac[k % byFrac.length].base++;
    sum++;
    k++;
  }
  const result = new Array(langs.length);
  for (const r of raw) result[r.i] = r.base;
  return result;
}

function computeStreaks(weeks) {
  const days = [];
  for (const w of weeks) {
    for (const d of w.contributionDays || []) {
      days.push(d);
    }
  }
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let cur = 0;
  let curStart = '';
  let bestRange = [];
  let tempRange = [];

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (cur === 0) curStart = day.date;
      cur++;
      tempRange.push(day.date);
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = day.date;
        bestRange = [...tempRange];
      }
    } else {
      cur = 0;
      tempRange = [];
    }
  }

  const longestOrder = new Map();
  bestRange.forEach((d, idx) => longestOrder.set(d, idx));

  let currentStreak = 0;
  let currentStart = '';
  let currentEnd = '';
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) {
      if (currentStreak === 0) currentEnd = days[i].date;
      currentStart = days[i].date;
      currentStreak++;
    } else if (currentStreak > 0) {
      break;
    }
  }

  return { days, longest, longestStart, longestEnd, currentStreak, currentStart, currentEnd, longestOrder };
}

function renderHeaderCard(config, portraitInfo, theme, fontCss) {
  const t = THEMES[theme];
  const { grid: portraitGrid, size: pSize } = portraitInfo;
  const width = 1280;
  const height = 420;
  const frameX = 30;
  const frameY = 24;
  const frameSize = 372;
  const innerSize = frameSize - 12; // 360px
  const step = innerSize / pSize;
  const gap = 0.45;
  const sq = step - gap;
  const startX = frameX + 6;
  const startY = frameY + 6;

  // Smooth crimson/blush mosaic gradient matching the photorealistic pixel portrait
  const lightStops = ['#3B0409', '#6C0A14', '#A41626', '#DC4152', '#F28691', '#FBB9BF', '#FFEAEA'];
  const darkStops = ['#38080D', '#670D17', '#A41626', '#DC4152', '#F2838E', '#FCAFB6', '#FFE2E4'];
  const stops = theme === 'light' ? lightStops : darkStops;
  const bgTileFill = theme === 'light' ? t.bg : t.panel;
  const emptySqFill = theme === 'light' ? '#C81E2B' : '#7A111A';

  // Group foreground pixels into 16 diagonal bands for lightweight SVG + silky 60fps ripple
  const bandCount = 16;
  const bands = Array.from({ length: bandCount }, () => []);
  const emptyRects = [];
  for (let y = 0; y < pSize; y++) {
    for (let x = 0; x < pSize; x++) {
      const val = portraitGrid[y][x];
      const px = (startX + x * step).toFixed(1);
      const py = (startY + y * step).toFixed(1);
      if (val < 0) {
        emptyRects.push(`<rect x="${px}" y="${py}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" rx="0.85" fill="${emptySqFill}"/>`);
        continue;
      }
      const color = lerpHex(stops, val);
      const bandIdx = Math.min(bandCount - 1, Math.floor(((x + y) / ((pSize - 1) * 2)) * bandCount));
      bands[bandIdx].push(`<rect x="${px}" y="${py}" width="${sq.toFixed(2)}" height="${sq.toFixed(2)}" rx="0.85" fill="${color}"/>`);
    }
  }

  let portraitSvg = `<rect x="${frameX}" y="${frameY}" width="${frameSize}" height="${frameSize}" rx="12" fill="${bgTileFill}" stroke="${t.border}" stroke-width="1.5"/>`;
  if (emptyRects.length > 0) {
    portraitSvg += `<g>${emptyRects.join('')}</g>`;
  }
  let bandCss = '';
  bands.forEach((rects, bIdx) => {
    if (rects.length === 0) return;
    const delay = (0.04 + bIdx * 0.055).toFixed(2);
    bandCss += `.pb${bIdx} { animation: fadeLine 12s ${delay}s infinite backwards; }`;
    portraitSvg += `<g class="pb${bIdx}">${rects.join('')}</g>`;
  });

  // Right side: 5x7 pixel font name on a grid of squares
  const name = (config.name || config.username || 'ZWGN').toUpperCase().slice(0, 8);
  const nameWidthCols = name.length * 6 - 1;
  const cols = Math.max(47, nameWidthCols);
  const rows = 9;
  const nSq = 13;
  const nGap = 3.5;
  const nStep = nSq + nGap;
  const gridX = 442;
  const gridY = 48;
  const gridW = cols * nStep - nGap;
  const gridH = rows * nStep - nGap;
  const colOffset = Math.floor((cols - nameWidthCols) / 2);
  const rand = seededRand(1337);

  const activeCells = new Set();
  for (let i = 0; i < name.length; i++) {
    const ch = PIXEL_FONT_5X7[name[i]] || PIXEL_FONT_5X7[' '];
    const ox = colOffset + i * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (ch[r][c] === '1') {
          activeCells.add(`${ox + c},${r + 1}`);
        }
      }
    }
  }

  let nameGridSvg = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isName = activeCells.has(`${c},${r}`);
      const startRandLvl = Math.floor(rand() * 4);
      const settleBgLvl = rand() < 0.72 ? 0 : 1;
      const x = gridX + c * nStep;
      const y = gridY + r * nStep;
      if (isName) {
        const delay = (0.35 + c * 0.032).toFixed(2);
        const shade = theme === 'dark' ? (r <= 2 ? t.squares[4] : t.squares[3]) : (r >= 6 ? t.squares[4] : t.squares[3]);
        nameGridSvg += `<rect x="${x}" y="${y}" width="${nSq}" height="${nSq}" rx="3" fill="${shade}" style="transform-origin:${x + nSq / 2}px ${y + nSq / 2}px;animation:nameLight 12s ${delay}s infinite backwards"/>`;
      } else {
        const bgDelay = (c * 0.012 + r * 0.015).toFixed(2);
        const bgColor = t.squares[settleBgLvl];
        const randColor = t.squares[startRandLvl];
        nameGridSvg += `<rect x="${x}" y="${y}" width="${nSq}" height="${nSq}" rx="3" fill="${bgColor}" opacity="0.58" data-r="${randColor}" style="animation:bgSettle 12s ${bgDelay}s infinite backwards"/>`;
      }
    }
  }

  // Soft diagonal light sweep across the name grid
  const defs = `
    <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.sweep}" stop-opacity="0"/>
      <stop offset="45%" stop-color="${t.sweep}" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="${t.sweep}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${t.sweep}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="nameClip">
      <rect x="${gridX}" y="${gridY}" width="${gridW}" height="${gridH}" rx="6"/>
    </clipPath>
  `;

  const extraCss = `
    ${bandCss}
    @keyframes nameLight {
      0%, 6% { opacity: 0.28; transform: scale(0.85); }
      12%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0.22; transform: scale(0.85); }
    }
    @keyframes bgSettle {
      0%, 3% { opacity: 0.92; }
      10%, 85% { opacity: 0.48; }
      93%, 100% { opacity: 0.9; }
    }
    @keyframes lightSweep {
      0%, 24% { transform: translateX(-220px) skewX(-18deg); opacity: 0; }
      28% { opacity: 1; }
      46% { transform: translateX(${gridW + 220}px) skewX(-18deg); opacity: 0; }
      62% { transform: translateX(-220px) skewX(-18deg); opacity: 0; }
      66% { opacity: 0.85; }
      82% { transform: translateX(${gridW + 220}px) skewX(-18deg); opacity: 0; }
      100% { transform: translateX(${gridW + 220}px) skewX(-18deg); opacity: 0; }
    }
  `;

  const roleLines = wrapText(config.role, 50, 2);
  let roleSvg = '';
  roleLines.forEach((line, idx) => {
    roleSvg += `<text x="${gridX}" y="${242 + idx * 30}" font-size="21" fill="${t.text}" style="animation:fadeLine 12s ${(0.75 + idx * 0.12).toFixed(2)}s infinite backwards">${esc(line)}</text>`;
  });

  const metaY = roleLines.length > 1 ? 314 : 284;
  const legendSquares = t.squares.map((c, i) => `<rect x="${1240 - (5 - i) * 18}" y="366" width="12" height="12" rx="2.5" fill="${c}"/>`).join('');

  const body = `
    ${portraitSvg}
    ${nameGridSvg}
    <g clip-path="url(#nameClip)" class="reduce-hide">
      <rect x="${gridX}" y="${gridY - 12}" width="160" height="${gridH + 24}" opacity="0" fill="url(#sweepGrad)" style="animation:lightSweep 12s 0s infinite"/>
    </g>
    <line x1="${gridX}" y1="208" x2="1240" y2="208" stroke="${t.border}" stroke-width="1"/>
    ${roleSvg}
    <g style="animation:fadeLine 12s 1.0s infinite backwards">
      <rect x="${gridX}" y="${metaY - 12}" width="10" height="10" rx="2" fill="${t.accentStrong}"/>
      <text x="${gridX + 18}" y="${metaY - 2}" font-size="15.5" fill="${t.secondary}">${esc(config.location)}  ·  @${esc(config.username)}</text>
    </g>
    <g style="animation:fadeLine 12s 1.15s infinite backwards">
      <rect x="${gridX}" y="362" width="164" height="24" rx="6" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
      <rect x="${gridX + 10}" y="370" width="8" height="8" rx="2" fill="${t.accentStrong}" style="animation:cursorBlink 1.8s infinite"/>
      <text x="${gridX + 26}" y="378" font-size="11.5" fill="${t.secondary}">BUILDING IN PUBLIC</text>
      ${legendSquares}
      <text x="${1240 - 100}" y="376" font-size="11" fill="${t.secondary}" text-anchor="end">Less</text>
    </g>
  `;

  return wrapSvg({ width, height, theme, fontCss, defs, extraCss, body, title: `${config.name} header` });
}

function renderAboutCard(config, theme, fontCss) {
  const t = THEMES[theme];
  const width = 1280;
  const commits = (config.about || []).slice(0, 6);
  const rowH = 50;
  const startY = 104;
  const height = startY + commits.length * rowH + 22;
  const lineH = Math.max(0, (commits.length - 1) * rowH);

  const extraCss = `
    @keyframes drawBranch {
      0%, 4% { stroke-dashoffset: ${lineH}; }
      22%, 85% { stroke-dashoffset: 0; }
      93%, 100% { stroke-dashoffset: ${lineH}; }
    }
  `;

  let body = `
    <rect x="2" y="2" width="${width - 4}" height="46" rx="14" fill="${t.panel}"/>
    <rect x="2" y="34" width="${width - 4}" height="14" fill="${t.panel}"/>
    <line x1="2" y1="48" x2="${width - 2}" y2="48" stroke="${t.border}" stroke-width="1.5"/>
    <rect x="28" y="20" width="10" height="10" rx="2.5" fill="${t.squares[3]}"/>
    <rect x="44" y="20" width="10" height="10" rx="2.5" fill="${t.squares[2]}"/>
    <rect x="60" y="20" width="10" height="10" rx="2.5" fill="${t.squares[1]}"/>
    <text x="86" y="30" font-size="13.5" fill="${t.secondary}">$ git log --graph --oneline --decorate</text>
    <rect x="1156" y="13" width="96" height="24" rx="6" fill="${t.bg}" stroke="${t.border}" stroke-width="1"/>
    <text x="1204" y="29" font-size="11.5" fill="${t.secondary}" text-anchor="middle">${commits.length} commits</text>
  `;

  // Continuous branch line that draws down as commits appear
  body += `<line x1="52" y1="${startY}" x2="52" y2="${startY + lineH}" stroke="${t.border}" stroke-width="2.5"/>`;
  body += `<line x1="52" y1="${startY}" x2="52" y2="${startY + lineH}" stroke="${t.squares[3]}" stroke-width="2.5" stroke-dasharray="${lineH}" style="animation:drawBranch 12s 0.2s infinite both"/>`;

  commits.forEach((c, i) => {
    const y = startY + i * rowH;
    const hash = shortHash(`${c.message}:${c.date}`);
    const delay = (0.25 + i * 0.24).toFixed(2);
    const isHead = i === 0;
    const msg = String(c.message || '');
    const headX = 166 + msg.length * 9.15 + 14;
    const badgeSvg = isHead && headX < 1080
      ? `
        <rect x="${headX}" y="${y - 11}" width="128" height="22" rx="5" fill="${t.panel}" stroke="${t.accentStrong}" stroke-width="1"/>
        <text x="${headX + 64}" y="${y + 4}" font-size="11.5" fill="${t.accentStrong}" text-anchor="middle">HEAD -&gt; main</text>
      `
      : '';

    body += `
      <g style="animation:fadeLine 12s ${delay}s infinite backwards">
        <rect x="45" y="${y - 7}" width="14" height="14" rx="3" fill="${isHead ? t.accentStrong : t.squares[3]}" stroke="${t.bg}" stroke-width="2"/>
        <rect x="78" y="${y - 12}" width="76" height="24" rx="5" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
        <text x="116" y="${y + 4}" font-size="13" fill="${t.squares[3]}" text-anchor="middle">${hash}</text>
        <text x="166" y="${y + 4}" font-size="15" fill="${t.text}">${esc(msg)}</text>
        ${badgeSvg}
        <text x="1244" y="${y + 4}" font-size="13" fill="${t.secondary}" text-anchor="end">${esc(c.date)}</text>
      </g>
    `;
  });

  return wrapSvg({ width, height, theme, fontCss, extraCss, body, title: 'About git log' });
}

function renderStackCard(config, theme, fontCss) {
  const t = THEMES[theme];
  const width = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(tools.length / cols);
  const tileW = 140;
  const tileH = 112;
  const gap = 12;
  const startX = 38;
  const startY = 74;
  const height = startY + rows * (tileH + gap) + 22;

  let body = `
    <rect x="36" y="28" width="12" height="12" rx="2.5" fill="${t.squares[3]}"/>
    <text x="58" y="39" font-size="14" fill="${t.secondary}">TECH STACK</text>
    <text x="1244" y="39" font-size="12" fill="${t.secondary}" text-anchor="end">${tools.length} tools</text>
    <line x1="36" y1="54" x2="1244" y2="54" stroke="${t.border}" stroke-width="1"/>
  `;

  tools.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (0.12 + idx * 0.075).toFixed(2);
    const accentDot = t.squares[1 + (idx % 4)];
    body += `
      <g style="transform-origin:${x + tileW / 2}px ${y + tileH / 2}px;animation:flipIn 12s ${delay}s infinite backwards">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${t.panel}" stroke="${t.border}" stroke-width="1.5"/>
        <rect x="${x + tileW - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${accentDot}"/>
        ${renderIconSvg(tool, x + tileW / 2 - 18, y + 24, 36, t.text)}
        <text x="${x + tileW / 2}" y="${y + 88}" font-size="12.5" fill="${t.text}" text-anchor="middle">${esc(tool)}</text>
      </g>
    `;
  });

  return wrapSvg({ width, height, theme, fontCss, body, title: 'Tech Stack' });
}

function renderStatsCard(data, theme, fontCss) {
  const t = THEMES[theme];
  const width = 630;
  const height = 320;
  const items = [
    { label: 'Commits', value: data.commits },
    { label: 'PRs', value: data.prs },
    { label: 'Issues', value: data.issues },
    { label: 'Stars', value: data.stars },
    { label: 'Repos', value: data.repos }
  ];

  let body = `
    <rect x="30" y="26" width="12" height="12" rx="2.5" fill="${t.squares[3]}"/>
    <text x="50" y="37" font-size="14" fill="${t.secondary}">GITHUB STATS</text>
    ${data.isSample ? renderSampleBadge(600, 38, t) : `<text x="600" y="37" font-size="12" fill="${t.secondary}" text-anchor="end">${formatNumber(data.followers)} followers</text>`}
    <line x1="30" y1="54" x2="600" y2="54" stroke="${t.border}" stroke-width="1"/>
  `;

  const baseY = 252;
  const colW = 108;
  const startX = 71;
  const maxBlocks = 8;

  // Horizontal baseline ticks for clear scale readability
  for (let b = 1; b <= maxBlocks; b++) {
    const gy = baseY - b * 19;
    body += `<line x1="36" y1="${gy}" x2="594" y2="${gy}" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 5" opacity="0.45"/>`;
  }
  body += `<line x1="36" y1="${baseY}" x2="594" y2="${baseY}" stroke="${t.border}" stroke-width="1.5"/>`;

  items.forEach((item, idx) => {
    const x = startX + idx * colW;
    const blocks = item.value <= 0 ? 1 : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(item.value + 1) * 2.55)));
    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * 19;
      const color = t.squares[Math.min(4, Math.floor((b / (maxBlocks - 1)) * 3) + 1)];
      const delay = (0.1 + idx * 0.14 + b * 0.065).toFixed(2);
      body += `<rect x="${x}" y="${y}" width="56" height="14" rx="3.5" fill="${color}" style="transform-origin:${x + 28}px ${y + 7}px;animation:dropIn 12s ${delay}s infinite backwards"/>`;
    }
    const topY = baseY - blocks * 19 - 10;
    body += `<text x="${x + 28}" y="${topY}" font-size="14.5" fill="${t.text}" text-anchor="middle" style="animation:fadeLine 12s ${(0.25 + idx * 0.14 + blocks * 0.065).toFixed(2)}s infinite backwards">${formatNumber(item.value)}</text>`;
    body += `<text x="${x + 28}" y="278" font-size="12.5" fill="${t.secondary}" text-anchor="middle">${item.label}</text>`;
  });

  body += `<text x="30" y="302" font-size="10.5" fill="${t.secondary}" opacity="0.8">Log-scaled block towers · ${formatNumber(data.followers)} followers</text>`;

  return wrapSvg({ width, height, theme, fontCss, body, title: 'GitHub Stats' });
}

function renderLanguagesCard(data, theme, fontCss) {
  const t = THEMES[theme];
  const width = 630;
  const height = 320;
  const langs = (data.languages || []).slice(0, 5);
  const pcts = computeRoundedPercentages(langs);
  const palette = [t.squares[4], t.squares[3], t.squares[2], t.squares[1], t.secondary];

  const cells = [];
  langs.forEach((_, i) => {
    for (let k = 0; k < pcts[i] && cells.length < 100; k++) {
      cells.push(palette[i]);
    }
  });
  while (cells.length < 100) cells.push(t.squares[0]);

  let body = `
    <rect x="30" y="26" width="12" height="12" rx="2.5" fill="${t.squares[3]}"/>
    <text x="50" y="37" font-size="14" fill="${t.secondary}">LANGUAGES</text>
    ${data.isSample ? renderSampleBadge(600, 38, t) : `<text x="600" y="37" font-size="12" fill="${t.secondary}" text-anchor="end">1 sq = 1%</text>`}
    <line x1="30" y1="54" x2="600" y2="54" stroke="${t.border}" stroke-width="1"/>
  `;

  const gx = 36;
  const gy = 74;
  const sq = 17;
  const gap = 4;
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * (sq + gap);
    const y = gy + r * (sq + gap);
    const delay = (0.06 + i * 0.016).toFixed(2);
    body += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${cells[i]}" style="transform-origin:${x + sq / 2}px ${y + sq / 2}px;animation:popIn 12s ${delay}s infinite backwards"/>`;
  }

  langs.forEach((l, i) => {
    const pct = pcts[i];
    const ly = 90 + i * 40;
    const barW = 290;
    const fillW = Math.max(4, Math.round((pct / 100) * barW));
    const delay = (0.25 + i * 0.1).toFixed(2);
    body += `
      <g style="animation:fadeLine 12s ${delay}s infinite backwards">
        <rect x="284" y="${ly - 12}" width="13" height="13" rx="3" fill="${palette[i]}"/>
        <text x="306" y="${ly}" font-size="14" fill="${t.text}">${esc(l.name)}</text>
        <text x="594" y="${ly}" font-size="13.5" fill="${t.secondary}" text-anchor="end">${pct}%</text>
        <rect x="306" y="${ly + 8}" width="${barW - 18}" height="5" rx="2.5" fill="${t.squares[0]}"/>
        <rect x="306" y="${ly + 8}" width="${Math.min(barW - 18, fillW)}" height="5" rx="2.5" fill="${palette[i]}"/>
      </g>
    `;
  });

  body += `<text x="36" y="302" font-size="10.5" fill="${t.secondary}" opacity="0.8">10×10 breakdown grid · 1 square = 1% of code</text>`;

  return wrapSvg({ width, height, theme, fontCss, body, title: 'Languages' });
}

function renderStreakCard(data, theme, fontCss) {
  const t = THEMES[theme];
  const width = 1280;
  const height = 290;
  const weeks = (data.calendar?.weeks || []).slice(-52);
  const { longest, longestStart, longestEnd, currentStreak, currentStart, currentEnd, longestOrder } = computeStreaks(weeks);

  let body = `
    <rect x="36" y="26" width="12" height="12" rx="2.5" fill="${t.squares[3]}"/>
    <text x="56" y="37" font-size="14" fill="${t.secondary}">CONTRIBUTION STREAK</text>
    ${data.isSample ? renderSampleBadge(1244, 38, t) : `<text x="1244" y="37" font-size="12" fill="${t.secondary}" text-anchor="end">Past 52 weeks</text>`}
    <line x1="36" y1="54" x2="1244" y2="54" stroke="${t.border}" stroke-width="1"/>
  `;

  const gx = 68;
  const gy = 90;
  const sq = 13;
  const gap = 3;
  const step = sq + gap;

  // Day labels
  const dayLabels = [
    { row: 1, text: 'Mon' },
    { row: 3, text: 'Wed' },
    { row: 5, text: 'Fri' }
  ];
  dayLabels.forEach(({ row, text }) => {
    body += `<text x="36" y="${gy + row * step + 10}" font-size="10" fill="${t.secondary}">${text}</text>`;
  });

  // Month labels
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const first = w.contributionDays?.[0]?.date;
    if (!first) return;
    const m = new Date(`${first}T00:00:00Z`).getUTCMonth();
    if (m !== lastMonth) {
      lastMonth = m;
      body += `<text x="${gx + wi * step}" y="${gy - 10}" font-size="10.5" fill="${t.secondary}">${MONTH_NAMES[m]}</text>`;
    }
  });

  // Graph squares: base ripples left-to-right, then longest streak lights up one day at a time
  const extraCss = `
    @keyframes streakLit {
      0%, 2% { opacity: 0; transform: scale(0.5); }
      7% { opacity: 1; transform: scale(1.22); }
      10%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.7); }
    }
  `;

  weeks.forEach((w, wi) => {
    (w.contributionDays || []).forEach((d, di) => {
      const x = gx + wi * step;
      const y = gy + di * step;
      const order = longestOrder.get(d.date);
      const isStreak = order !== undefined;
      const lvl = d.contributionCount === 0 ? 0 : d.contributionCount < 3 ? 1 : d.contributionCount < 6 ? 2 : d.contributionCount < 10 ? 3 : 4;
      const color = isStreak ? t.accentStrong : t.squares[lvl];
      const baseDelay = (0.04 + wi * 0.012 + di * 0.006).toFixed(2);
      if (isStreak) {
        const streakDelay = (0.95 + order * 0.075).toFixed(2);
        body += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${t.squares[Math.max(1, lvl)]}" opacity="0.5"/>`;
        body += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${color}" stroke="${t.bg}" stroke-width="0.6" style="transform-origin:${x + sq / 2}px ${y + sq / 2}px;animation:streakLit 12s ${streakDelay}s infinite backwards"/>`;
      } else {
        body += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${color}" style="transform-origin:${x + sq / 2}px ${y + sq / 2}px;animation:popIn 12s ${baseDelay}s infinite backwards"/>`;
      }
    });
  });

  // Graph legend
  const legY = gy + 7 * step + 18;
  const legendSwatches = t.squares.map((c, i) => `<rect x="${gx + 42 + i * 16}" y="${legY - 9}" width="11" height="11" rx="2" fill="${c}"/>`).join('');
  body += `
    <text x="${gx}" y="${legY}" font-size="10.5" fill="${t.secondary}">Less</text>
    ${legendSwatches}
    <text x="${gx + 130}" y="${legY}" font-size="10.5" fill="${t.secondary}">More</text>
    <rect x="${gx + 210}" y="${legY - 9}" width="11" height="11" rx="2" fill="${t.accentStrong}"/>
    <text x="${gx + 228}" y="${legY}" font-size="10.5" fill="${t.secondary}">Longest streak highlighted day by day</text>
  `;

  // Right-side summary cards
  const sx = 928;
  const sw = 316;
  const hw = 152;
  body += `
    <g style="animation:fadeLine 12s 0.45s infinite backwards">
      <rect x="${sx}" y="74" width="${sw}" height="80" rx="10" fill="${t.panel}" stroke="${t.border}" stroke-width="1.2"/>
      <text x="${sx + 18}" y="100" font-size="11" fill="${t.secondary}">TOTAL CONTRIBUTIONS</text>
      <text x="${sx + 18}" y="136" font-size="28" fill="${t.text}">${formatNumber(data.calendar?.totalContributions || 0)}</text>
    </g>
    <g style="animation:fadeLine 12s 0.65s infinite backwards">
      <rect x="${sx}" y="166" width="${hw}" height="96" rx="10" fill="${t.panel}" stroke="${t.border}" stroke-width="1.2"/>
      <text x="${sx + 14}" y="190" font-size="10.5" fill="${t.secondary}">CURRENT STREAK</text>
      <text x="${sx + 14}" y="224" font-size="24" fill="${t.text}">${currentStreak}<tspan font-size="13" fill="${t.secondary}"> d</tspan></text>
      <text x="${sx + 14}" y="247" font-size="10" fill="${t.secondary}">${currentStreak > 0 ? `${formatShortDate(currentStart)} → ${formatShortDate(currentEnd)}` : '—'}</text>
    </g>
    <g style="animation:fadeLine 12s 0.85s infinite backwards">
      <rect x="${sx + hw + 12}" y="166" width="${hw}" height="96" rx="10" fill="${t.panel}" stroke="${t.accentStrong}" stroke-width="1.2"/>
      <text x="${sx + hw + 26}" y="190" font-size="10.5" fill="${t.accentStrong}">LONGEST STREAK</text>
      <text x="${sx + hw + 26}" y="224" font-size="24" fill="${t.accentStrong}">${longest}<tspan font-size="13" fill="${t.secondary}"> d</tspan></text>
      <text x="${sx + hw + 26}" y="247" font-size="10" fill="${t.secondary}">${longest > 0 ? `${formatShortDate(longestStart)} → ${formatShortDate(longestEnd)}` : '—'}</text>
    </g>
  `;

  return wrapSvg({ width, height, theme, fontCss, extraCss, body, title: 'Contribution Streak' });
}

function renderProjectsHeadingCard(count, theme, fontCss) {
  const t = THEMES[theme];
  const deco = t.squares.slice(1).map((c, i) => `<rect x="${1200 - i * 16}" y="31" width="11" height="11" rx="2.5" fill="${c}"/>`).join('');
  const body = `
    <rect x="36" y="30" width="13" height="13" rx="3" fill="${t.squares[3]}"/>
    <text x="58" y="42" font-size="15.5" fill="${t.text}">FEATURED PROJECTS</text>
    <rect x="236" y="25" width="76" height="24" rx="6" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
    <text x="274" y="41" font-size="11.5" fill="${t.secondary}" text-anchor="middle">${count} repos</text>
    ${deco}
  `;
  return wrapSvg({ width: 1280, height: 74, theme, fontCss, body, title: 'Featured Projects' });
}

function renderProjectCard(proj, idx, theme, fontCss) {
  const t = THEMES[theme];
  const width = 630;
  const height = 208;
  const delay = (0.1 + idx * 0.12).toFixed(2);
  const langColor = LANG_COLORS[proj.language] || t.squares[3];
  const descLines = wrapText(proj.description, 56, 2);

  let tagsSvg = '';
  let tx = 30;
  (proj.tags || []).slice(0, 3).forEach((tag) => {
    const w = tag.length * 7.8 + 22;
    tagsSvg += `
      <rect x="${tx}" y="152" width="${w}" height="26" rx="6" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
      <text x="${tx + w / 2}" y="169" font-size="11.5" fill="${t.secondary}" text-anchor="middle">${esc(tag)}</text>
    `;
    tx += w + 8;
  });

  const descSvg = descLines
    .map((line, i) => `<text x="30" y="${96 + i * 24}" font-size="14" fill="${t.secondary}">${esc(line)}</text>`)
    .join('');

  const body = `
    <g style="animation:fadeLine 12s ${delay}s infinite backwards">
      <rect x="30" y="34" width="12" height="12" rx="2.5" fill="${t.squares[2 + (idx % 3)]}"/>
      <text x="52" y="46" font-size="19" fill="${t.text}">${esc(proj.name)}</text>
      <rect x="572" y="28" width="28" height="28" rx="6" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
      <text x="586" y="47" font-size="14" fill="${t.secondary}" text-anchor="middle">↗</text>
      <line x1="30" y1="68" x2="600" y2="68" stroke="${t.border}" stroke-width="1"/>
      ${descSvg}
      ${tagsSvg}
      <circle cx="496" cy="165" r="5" fill="${langColor}"/>
      <text x="508" y="169" font-size="12.5" fill="${t.secondary}">${esc(proj.language)}</text>
    </g>
  `;
  return wrapSvg({ width, height, theme, fontCss, body, title: proj.name });
}

function renderLinkCard(link, idx, theme, fontCss) {
  const t = THEMES[theme];
  const width = 295;
  const height = 88;
  const delay = (0.1 + idx * 0.1).toFixed(2);
  const sub = shortUrlLabel(link.url);
  const body = `
    <g style="animation:popIn 12s ${delay}s infinite backwards;transform-origin:147px 44px">
      <rect x="18" y="20" width="48" height="48" rx="10" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
      ${renderIconSvg(link.icon || link.label, 28, 30, 28, t.text)}
      <text x="80" y="41" font-size="16" fill="${t.text}">${esc(link.label)}</text>
      <text x="80" y="61" font-size="10.5" fill="${t.secondary}">${esc(sub.slice(0, 24))}</text>
      <text x="274" y="48" font-size="13" fill="${t.squares[3]}" text-anchor="end">↗</text>
    </g>
  `;
  return wrapSvg({ width, height, theme, fontCss, body, title: link.label });
}

function renderFooterCard(theme, fontCss) {
  const t = THEMES[theme];
  const width = 1280;
  const height = 116;
  const count = 38;
  let bar = '';
  for (let i = 0; i < count; i++) {
    const x = 304 + i * 17;
    const delay = (0.18 + i * 0.04).toFixed(2);
    const color = t.squares[Math.min(4, Math.floor((i / count) * 4) + 1)];
    bar += `<rect x="${x}" y="52" width="12" height="12" rx="2.5" fill="${t.squares[0]}" opacity="0.6"/>`;
    bar += `<rect x="${x}" y="52" width="12" height="12" rx="2.5" fill="${color}" style="transform-origin:${x + 6}px 58px;animation:popIn 12s ${delay}s infinite backwards"/>`;
  }
  const body = `
    <rect x="36" y="44" width="248" height="28" rx="6" fill="${t.panel}" stroke="${t.border}" stroke-width="1"/>
    <text x="50" y="63" font-size="14" fill="${t.text}">$ git push origin main</text>
    ${bar}
    <g style="animation:fadeLine 12s 1.75s infinite backwards">
      <rect x="968" y="44" width="276" height="28" rx="6" fill="${t.panel}" stroke="${t.accentStrong}" stroke-width="1"/>
      <rect x="980" y="53" width="10" height="10" rx="2.5" fill="${t.accentStrong}"/>
      <text x="1000" y="63" font-size="13.5" fill="${t.accentStrong}">Everything up-to-date</text>
    </g>
    <text x="640" y="96" font-size="10.5" fill="${t.secondary}" text-anchor="middle" opacity="0.75">Built with squares · pure SVG + CSS keyframes · no JS</text>
  `;
  return wrapSvg({ width, height, theme, fontCss, body, title: 'Footer' });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${name}-light.svg" width="${widthAttr}">
</picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectPairs = [
    [projects[0], 0, projects[1], 1],
    [projects[2], 2, projects[3], 3]
  ]
    .map(([a, ai, b, bi]) => {
      const left = a ? `<a href="${esc(a.url)}">${pictureTag(`project-${ai}`, a.name, '49%')}</a>` : '';
      const right = b ? `<a href="${esc(b.url)}">${pictureTag(`project-${bi}`, b.name, '49%')}</a>` : '';
      return `<p align="center">\n  ${left}\n  ${right}\n</p>`;
    })
    .join('\n\n');

  const linkRow = links
    .map((l, i) => `  <a href="${esc(l.url)}">${pictureTag(`link-${i}`, l.label, '23%')}</a>`)
    .join('\n');

  return `<p align="center">
  ${pictureTag('header', `${config.name} header`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', 'About git log', '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Tech stack', '100%')}
</p>

<p align="center">
  ${pictureTag('stats', 'GitHub stats', '49%')}
  ${pictureTag('languages', 'Languages', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', 'Contribution streak', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured projects', '100%')}
</p>

${projectPairs}

<p align="center">
${linkRow}
</p>

<p align="center">
  ${pictureTag('footer', 'Git push footer', '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    data.isSample = false;
  } catch {
    data = getSampleGithubData(config.username);
  }

  const fontBuffer = await fs.readFile(FONT_PATH);
  const portraitInfo = await buildPortraitGrid(config.photo || 'profile/profile.png');

  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const cardSpecs = [
    {
      name: 'header',
      text: `${config.name}${config.role}${config.location}@${config.username}BUILDING IN PUBLICLess`,
      render: (t, f) => renderHeaderCard(config, portraitInfo, t, f)
    },
    {
      name: 'about',
      text: `$ git log --graph --oneline --decorate HEAD -> main commits ${JSON.stringify(config.about)}`,
      render: (t, f) => renderAboutCard(config, t, f)
    },
    {
      name: 'stack',
      text: `TECH STACK tools ${(config.stack || []).join('')}`,
      render: (t, f) => renderStackCard(config, t, f)
    },
    {
      name: 'stats',
      text: `GITHUB STATS Sample data Commits PRs Issues Stars Repos Log-scaled block towers followers ${formatNumber(data.commits)}${formatNumber(data.prs)}${formatNumber(data.issues)}${formatNumber(data.stars)}${formatNumber(data.repos)}${formatNumber(data.followers)}`,
      render: (t, f) => renderStatsCard(data, t, f)
    },
    {
      name: 'languages',
      text: `LANGUAGES Sample data 10x10 breakdown grid 1 square = 1% of code ${(data.languages || []).map((l) => l.name).join('')}`,
      render: (t, f) => renderLanguagesCard(data, t, f)
    },
    {
      name: 'streak',
      text: `CONTRIBUTION STREAK Past 52 weeks TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK Sample data Less More Longest streak highlighted day by day Mon Wed Fri ${MONTH_NAMES.join('')}`,
      render: (t, f) => renderStreakCard(data, t, f)
    },
    {
      name: 'projects-heading',
      text: `FEATURED PROJECTS ${projects.length} repos`,
      render: (t, f) => renderProjectsHeadingCard(projects.length, t, f)
    },
    ...projects.map((p, i) => ({
      name: `project-${i}`,
      text: `${p.name}${p.language}${p.description}${(p.tags || []).join('')}↗`,
      render: (t, f) => renderProjectCard(p, i, t, f)
    })),
    ...links.map((l, i) => ({
      name: `link-${i}`,
      text: `${l.label}${shortUrlLabel(l.url)}↗`,
      render: (t, f) => renderLinkCard(l, i, t, f)
    })),
    {
      name: 'footer',
      text: '$ git push origin main Everything up-to-date Built with squares pure SVG + CSS keyframes no JS',
      render: (t, f) => renderFooterCard(t, f)
    }
  ];

  await fs.mkdir(CARDS_DIR, { recursive: true });

  for (const spec of cardSpecs) {
    const fontCss = await embedFontCss(fontBuffer, spec.text);
    for (const theme of ['light', 'dark']) {
      const svg = spec.render(theme, fontCss);
      await fs.writeFile(path.join(CARDS_DIR, `${spec.name}-${theme}.svg`), svg, 'utf8');
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${cardSpecs.length * 2} SVG cards to profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
