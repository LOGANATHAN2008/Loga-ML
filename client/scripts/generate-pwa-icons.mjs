/**
 * Pure Node.js (zero native dependencies) PWA PNG icon generator.
 * Renders anti-aliased icons directly from Loga ML's "LN </>" favicon geometry.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '../public/icons');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    const srcStart = y * width * 4;
    raw.set(rgba.subarray(srcStart, srcStart + width * 4), rowStart + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k)),
    Math.round(lerp(c1[3], c2[3], k)),
  ];
}

function linearGradientProject(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  return ((x - x1) * dx + (y - y1) * dy) / lenSq;
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

function sampleCubic(p0, p1, p2, p3, steps = 10) {
  const out = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    out.push([
      mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0],
      mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1],
    ]);
  }
  return out;
}

// Geometry matching client/public/favicon.svg (viewBox 0 0 116 108, ink center ~ [56, 53])
const RIGHT_PILLAR = [
  [80, 28],
  [96, 15],
  [96, 86],
  ...sampleCubic([96, 86], [96, 90], [91, 93], [87, 90], 6),
  [80, 82],
];

const LEFT_L = [
  [16, 25],
  [31, 14],
  [31, 70],
  ...sampleCubic([31, 70], [31, 74], [34, 76], [38, 76], 6),
  [66, 76],
  [76, 92],
  [28, 92],
  ...sampleCubic([28, 92], [20, 92], [16, 87], [16, 79], 8),
];

const DIAG_N = [
  [42, 23],
  ...sampleCubic([42, 23], [45, 20], [51, 20], [55, 24], 8),
  [94, 64],
  ...sampleCubic([94, 64], [96, 66], [96, 70], [96, 74], 6),
  [96, 86],
  [43, 35],
  ...sampleCubic([43, 35], [39, 31], [39, 26], [42, 23], 8),
];

const CODE_SEGMENTS = [
  [42, 46, 35, 53],
  [35, 53, 42, 60],
  [51, 44, 46, 62],
  [55, 46, 62, 53],
  [62, 53, 55, 60],
];

const SHAPES = [RIGHT_PILLAR, LEFT_L, DIAG_N];
for (const poly of SHAPES) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  poly.bounds = { minX, minY, maxX, maxY };
}

function insidePoly(x, y, poly) {
  const b = poly.bounds;
  if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) return false;
  return pointInPolygon(x, y, poly);
}

function blendOver(dst, src) {
  const sa = src[3] / 255;
  if (sa <= 0) return dst;
  const da = dst[3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return [0, 0, 0, 0];
  return [
    Math.round((src[0] * sa + dst[0] * da * (1 - sa)) / outA),
    Math.round((src[1] * sa + dst[1] * da * (1 - sa)) / outA),
    Math.round((src[2] * sa + dst[2] * da * (1 - sa)) / outA),
    Math.round(outA * 255),
  ];
}

function inRoundedRect(nx, ny, cornerRadius) {
  if (cornerRadius <= 0) return true;
  const cx = Math.min(nx, 1 - nx);
  const cy = Math.min(ny, 1 - ny);
  if (cx >= cornerRadius || cy >= cornerRadius) return true;
  const dx = cornerRadius - cx;
  const dy = cornerRadius - cy;
  return dx * dx + dy * dy <= cornerRadius * cornerRadius;
}

function sampleMarkColor(vx, vy, { monochrome = false }) {
  // Check code symbol </> first on top
  for (const [ax, ay, bx, by] of CODE_SEGMENTS) {
    if (distToSegment(vx, vy, ax, ay, bx, by) <= 2.25) {
      return monochrome ? [255, 255, 255, 245] : [0, 184, 255, 255];
    }
  }

  // Diagonal N ribbon (above right pillar & left L)
  if (insidePoly(vx, vy, DIAG_N)) {
    if (monochrome) return [255, 255, 255, 255];
    const t = linearGradientProject(vx, vy, 40, 22, 96, 88);
    return lerpColor([0, 191, 255, 255], [0, 76, 230, 255], t);
  }

  // Left L shape
  if (insidePoly(vx, vy, LEFT_L)) {
    if (monochrome) return [255, 255, 255, 255];
    const t = linearGradientProject(vx, vy, 16, 14, 72, 92);
    return lerpColor([0, 198, 255, 255], [0, 82, 255, 255], t);
  }

  // Right pillar behind diagonal
  if (insidePoly(vx, vy, RIGHT_PILLAR)) {
    if (monochrome) return [255, 255, 255, 215];
    const t = linearGradientProject(vx, vy, 80, 16, 96, 92);
    return lerpColor([255, 255, 255, 255], [220, 231, 247, 255], t);
  }

  return null;
}

function renderIcon({ size, markScale, cornerRadiusRatio = 0, bg = [11, 18, 32, 255], glow = true, monochrome = false }) {
  const rgba = new Uint8Array(size * size * 4);
  const ss = size >= 300 ? 3 : 4;
  const invSsSq = 1 / (ss * ss);
  const logoSpan = 80; // artwork width 16..96 centered at (56, 53)
  const unitsPerPx = logoSpan / (size * markScale);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;

      for (let sy = 0; sy < ss; sy += 1) {
        const yF = py + (sy + 0.5) / ss;
        const ny = yF / size;
        const vy = 53 + (yF - size * 0.5) * unitsPerPx;

        for (let sx = 0; sx < ss; sx += 1) {
          const xF = px + (sx + 0.5) / ss;
          const nx = xF / size;
          const vx = 56 + (xF - size * 0.5) * unitsPerPx;

          let base = [0, 0, 0, 0];
          if (bg[3] > 0 && inRoundedRect(nx, ny, cornerRadiusRatio)) {
            if (glow) {
              const dist = Math.hypot(nx - 0.5, ny - 0.45);
              const gFactor = Math.max(0, 1 - dist / 0.65);
              base = [
                Math.round(bg[0] + 18 * gFactor * gFactor),
                Math.round(bg[1] + 44 * gFactor * gFactor),
                Math.round(bg[2] + 92 * gFactor * gFactor),
                bg[3],
              ];
            } else {
              base = [...bg];
            }
          }

          const mark = sampleMarkColor(vx, vy, { monochrome });
          const pixel = mark ? blendOver(base, mark) : base;

          const pAlpha = pixel[3] / 255;
          rSum += pixel[0] * pAlpha;
          gSum += pixel[1] * pAlpha;
          bSum += pixel[2] * pAlpha;
          aSum += pixel[3];
        }
      }

      const avgA = aSum * invSsSq;
      const idx = (py * size + px) * 4;
      if (avgA > 0.5) {
        const aNorm = avgA / 255;
        rgba[idx] = Math.min(255, Math.round((rSum * invSsSq) / aNorm));
        rgba[idx + 1] = Math.min(255, Math.round((gSum * invSsSq) / aNorm));
        rgba[idx + 2] = Math.min(255, Math.round((bSum * invSsSq) / aNorm));
        rgba[idx + 3] = Math.min(255, Math.round(avgA));
      }
    }
  }

  return encodePng(size, size, rgba);
}

const ICONS = [
  {
    file: 'icon-192.png',
    options: { size: 192, markScale: 0.68, cornerRadiusRatio: 0, bg: [11, 18, 32, 255], glow: true },
  },
  {
    file: 'icon-512.png',
    options: { size: 512, markScale: 0.68, cornerRadiusRatio: 0, bg: [11, 18, 32, 255], glow: true },
  },
  {
    file: 'maskable-512.png',
    // Strictly fits inside central 80% safe zone on solid #0B1220
    options: { size: 512, markScale: 0.56, cornerRadiusRatio: 0, bg: [11, 18, 32, 255], glow: false },
  },
  {
    file: 'apple-touch-icon-180.png',
    options: { size: 180, markScale: 0.68, cornerRadiusRatio: 0, bg: [11, 18, 32, 255], glow: true },
  },
  {
    file: 'favicon-32.png',
    options: { size: 32, markScale: 0.72, cornerRadiusRatio: 0.22, bg: [11, 18, 32, 255], glow: false },
  },
  {
    file: 'badge-96.png',
    // Monochrome white-on-transparent mark for Web Push notification badge
    options: { size: 96, markScale: 0.76, cornerRadiusRatio: 0, bg: [0, 0, 0, 0], glow: false, monochrome: true },
  },
];

fs.mkdirSync(outDir, { recursive: true });
for (const spec of ICONS) {
  const pngBuffer = renderIcon(spec.options);
  fs.writeFileSync(path.join(outDir, spec.file), pngBuffer);
}
console.log(`[pwa-icons] Generated ${ICONS.length} PNG icons in ${outDir}`);
