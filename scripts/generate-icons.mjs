import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Czysty generator PNG (RGBA) w Node.js bez zewnętrznych bibliotek natywnych
function createPngBuffer(size, drawPixel) {
  const rawData = Buffer.alloc(size * (size * 4 + 1));

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    rawData[rowStart] = 0; // filtr None
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = drawPixel(x, y, size);
      const idx = rowStart + 1 + x * 4;
      rawData[idx] = r;
      rawData[idx + 1] = g;
      rawData[idx + 2] = b;
      rawData[idx + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData, { level: 9 });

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
    const crcInput = Buffer.concat([typeBuf, data]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(crcInput), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function drawKaizenIcon(x, y, size) {
  const nx = x / size;
  const ny = y / size;

  // Tło ciemny obsydian #09090B z subtelną ramką
  let r = 9;
  let g = 9;
  let b = 11;

  // Zaokrąglony bursztynowy kafelek w środku
  const pad = 0.14;
  const radius = 0.18;
  const cx = Math.max(pad + radius, Math.min(1 - pad - radius, nx));
  const cy = Math.max(pad + radius, Math.min(1 - pad - radius, ny));
  const insideTile =
    nx >= pad &&
    nx <= 1 - pad &&
    ny >= pad &&
    ny <= 1 - pad &&
    Math.hypot(nx - cx, ny - cy) <= radius + 0.002;

  if (insideTile) {
    // Gradient bursztynowy (#F59E0B -> #FBBF24)
    r = Math.round(245 + (251 - 245) * (1 - ny));
    g = Math.round(158 + (191 - 158) * (1 - ny));
    b = Math.round(11 + (36 - 11) * (1 - ny));

    // Wyrazisty ciemny znak "ptaszka" (Checkmark) w środku
    const d1 = distToSegment(nx, ny, 0.31, 0.52, 0.45, 0.66);
    const d2 = distToSegment(nx, ny, 0.45, 0.66, 0.70, 0.36);
    const stroke = 0.055;
    if (Math.min(d1, d2) <= stroke) {
      r = 9;
      g = 9;
      b = 11;
    }
  }

  return [r, g, b, 255];
}

const publicDir = path.resolve('public');
fs.writeFileSync(path.join(publicDir, 'icon-192.png'), createPngBuffer(192, drawKaizenIcon));
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), createPngBuffer(512, drawKaizenIcon));
console.log('Wygenerowano ikony PWA: icon-192.png oraz icon-512.png');
