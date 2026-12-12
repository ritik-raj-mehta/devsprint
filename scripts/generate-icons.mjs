import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

// CRC32 lookup table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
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
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, width, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= width) return;
  const idx = (y * width + x) * 4;
  if (idx + 3 >= buf.length) return;
  const alpha = a / 255;
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.min(255, Math.round(a + buf[idx + 3] * inv));
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const pad = maskable ? 0.14 : 0.04;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      // Background rounded rect (#09090B) or full bleed for maskable
      let bgAlpha = 255;
      if (!maskable) {
        const r = 0.22;
        const cx = Math.max(r, Math.min(1 - r, u));
        const cy = Math.max(r, Math.min(1 - r, v));
        const d = Math.hypot(u - cx, v - cy);
        if (d > r) bgAlpha = 0;
        else if (d > r - 1.5 / size) bgAlpha = Math.round(((r - d) / (1.5 / size)) * 255);
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = 9;
      rgba[idx + 1] = 9;
      rgba[idx + 2] = 11;
      rgba[idx + 3] = bgAlpha;

      if (bgAlpha === 0) continue;

      // Inner surface card (#18181B)
      const inset = pad;
      const cardR = 0.16;
      const cu = (u - inset) / (1 - 2 * inset);
      const cv = (v - inset) / (1 - 2 * inset);
      if (cu >= 0 && cu <= 1 && cv >= 0 && cv <= 1) {
        const cx = Math.max(cardR, Math.min(1 - cardR, cu));
        const cy = Math.max(cardR, Math.min(1 - cardR, cv));
        const d = Math.hypot(cu - cx, cv - cy);
        if (d <= cardR) {
          blendPixel(rgba, size, x, y, 24, 24, 27, 255);
        }
      }

      // Draw stylized ">_" DevSprint emblem in center
      const nx = x / scale;
      const ny = y / scale;
      const insetScale = maskable ? 0.78 : 0.92;
      const ox = (nx - 256) / insetScale + 256;
      const oy = (ny - 256) / insetScale + 256;

      // Outer indigo "D" loop stroke
      const dTop = distToSegment(ox, oy, 152, 160, 244, 160);
      const dBot = distToSegment(ox, oy, 152, 352, 244, 352);
      const dLeft = distToSegment(ox, oy, 152, 160, 152, 352);
      const arcDist = ox >= 244 ? Math.abs(Math.hypot(ox - 244, oy - 256) - 96) : 999;
      const dStroke = Math.min(dTop, dBot, dLeft, arcDist);

      if (dStroke < 15) {
        const aa = dStroke < 13 ? 255 : Math.round(((15 - dStroke) / 2) * 255);
        blendPixel(rgba, size, x, y, 99, 102, 241, aa);
      }

      // Prompt chevron ">"
      const c1 = distToSegment(ox, oy, 206, 224, 242, 256);
      const c2 = distToSegment(ox, oy, 242, 256, 206, 288);
      const chev = Math.min(c1, c2);
      if (chev < 12) {
        const aa = chev < 10 ? 255 : Math.round(((12 - chev) / 2) * 255);
        blendPixel(rgba, size, x, y, 244, 244, 245, aa);
      }

      // Green terminal underscore "_"
      const under = distToSegment(ox, oy, 260, 290, 304, 290);
      if (under < 12) {
        const aa = under < 10 ? 255 : Math.round(((12 - under) / 2) * 255);
        blendPixel(rgba, size, x, y, 34, 197, 94, aa);
      }

      // Accent status dot
      const dot = Math.hypot(ox - 376, oy - 136);
      if (dot < 20) {
        const aa = dot < 18 ? 255 : Math.round(((20 - dot) / 2) * 255);
        blendPixel(rgba, size, x, y, 99, 102, 241, aa);
      }
    }
  }

  return encodePNG(size, size, rgba);
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIcon(180, true));

console.log('Generated PNG icons in public/icons/');
