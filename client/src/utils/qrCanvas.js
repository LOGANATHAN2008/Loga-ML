/**
 * Minimal dependency-free ISO-18004 QR Code encoder (Byte mode, Level L, Versions 1..5).
 * Produces genuine camera-scannable QR matrices for URLs up to 106 ASCII bytes.
 */

const VERSION_SPECS = [
  { version: 1, size: 21, dataBytes: 19, ecBytes: 7, align: [] },
  { version: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
  { version: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
  { version: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
  { version: 5, size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeRsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function computeFormatBits(maskId) {
  // Error correction Level L = 0b01
  const data = (1 << 3) | maskId;
  let rem = data << 10;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function buildByteCodewords(text, spec) {
  const bytes = new TextEncoder().encode(text.slice(0, spec.dataBytes - 2));
  const bits = [];
  const pushBits = (val, count) => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.dataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(spec.dataBytes);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b += 1) v = (v << 1) | bits[i + b];
    data[byteIdx++] = v;
  }

  let padToggle = 0;
  while (byteIdx < spec.dataBytes) {
    data[byteIdx++] = padToggle % 2 === 0 ? 0xec : 0x11;
    padToggle += 1;
  }

  const ec = computeRsRemainder(data, spec.ecBytes);
  const full = new Uint8Array(data.length + ec.length);
  full.set(data, 0);
  full.set(ec, data.length);
  return full;
}

export function encodeQrMatrix(rawText) {
  const text = String(rawText || 'https://book.loganathanm.in');
  const rawBytesLen = new TextEncoder().encode(text).length;
  const spec =
    VERSION_SPECS.find((s) => rawBytesLen <= s.dataBytes - 2) ||
    VERSION_SPECS[VERSION_SPECS.length - 1];
  const size = spec.size;

  const isReserved = Array.from({ length: size }, () => new Uint8Array(size));
  const base = Array.from({ length: size }, () => new Uint8Array(size));

  const setFixed = (r, c, val) => {
    if (r >= 0 && c >= 0 && r < size && c < size) {
      base[r][c] = val ? 1 : 0;
      isReserved[r][c] = 1;
    }
  };

  const placeFinder = (top, left) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFixed(rr, cc, inOuter && (onBorder || inInner));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setFixed(6, i, i % 2 === 0);
    setFixed(i, 6, i % 2 === 0);
  }

  // Alignment pattern (single bottom-right center for V2..V5)
  if (spec.align.length >= 2) {
    const center = spec.align[spec.align.length - 1];
    for (let r = -2; r <= 2; r += 1) {
      for (let c = -2; c <= 2; c += 1) {
        const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
        setFixed(center + r, center + c, dark);
      }
    }
  }

  // Dark module & reserve format strips
  setFixed(4 * spec.version + 9, 8, 1);
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      isReserved[8][i] = 1;
      isReserved[i][8] = 1;
    }
  }
  for (let i = size - 8; i < size; i += 1) {
    isReserved[8][i] = 1;
    isReserved[i][8] = 1;
  }

  const codewords = buildByteCodewords(text, spec);

  // Place zigzag data bits cleanly once, then try masks 0..3 and pick lowest penalty
  const unmasked = base.map((row) => new Uint8Array(row));
  let cwIdx = 0;
  let bitIdx = 7;
  let up = true;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const r = up ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (isReserved[r][c]) continue;
        const bit = cwIdx < codewords.length ? (codewords[cwIdx] >> bitIdx) & 1 : 0;
        unmasked[r][c] = bit;
        bitIdx -= 1;
        if (bitIdx < 0) {
          bitIdx = 7;
          cwIdx += 1;
        }
      }
    }
    up = !up;
  }

  const maskFn = (m, r, c) => {
    if (m === 0) return (r + c) % 2 === 0;
    if (m === 1) return r % 2 === 0;
    if (m === 2) return c % 3 === 0;
    return (r + c) % 3 === 0;
  };

  let bestMatrix = null;
  let bestPenalty = Infinity;

  for (let m = 0; m < 4; m += 1) {
    const mat = unmasked.map((row, r) =>
      row.map((val, c) => (isReserved[r][c] ? val : val ^ (maskFn(m, r, c) ? 1 : 0)))
    );

    const fmt = computeFormatBits(m);
    for (let i = 0; i <= 5; i += 1) {
      const bit = (fmt >> i) & 1;
      mat[8][i] = (fmt >> (14 - i)) & 1;
      mat[size - 1 - i][8] = bit;
    }
    mat[8][7] = (fmt >> 8) & 1;
    mat[8][8] = (fmt >> 7) & 1;
    mat[7][8] = (fmt >> 6) & 1;
    for (let i = 0; i <= 6; i += 1) {
      mat[size - 7 + i][8] = (fmt >> (14 - i)) & 1;
    }
    mat[size - 7][8] = 1;
    for (let i = 0; i <= 7; i += 1) {
      mat[8][size - 8 + i] = (fmt >> (7 - i)) & 1;
    }

    // Balance & run penalty heuristic
    let darkCount = 0;
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) darkCount += mat[r][c];
    }
    const penalty = Math.abs(Math.round((darkCount * 100) / (size * size)) - 50);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMatrix = mat;
    }
  }

  return bestMatrix;
}

export function drawQrOnCanvas(ctx, text, x, y, boxSize, fg = '#0F172A', bg = '#FFFFFF') {
  const mat = encodeQrMatrix(text);
  const size = mat.length;
  const quiet = 2;
  const cell = boxSize / (size + quiet * 2);

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, boxSize, boxSize);
  ctx.fillStyle = fg;

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (mat[r][c]) {
        ctx.fillRect(
          x + (c + quiet) * cell,
          y + (r + quiet) * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
  ctx.restore();
}
