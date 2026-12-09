/**
 * scripts/generate-icons.js
 * Gera ícones PNG reais (192x192, 512x512 e apple-touch-icon 180x180)
 * usando apenas módulos nativos do Node (fs + zlib), sem dependências nativas.
 * O resultado é um PNG válido que passa no critério de instalação do Chrome Android.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC = path.resolve(__dirname, '../public');

/* ---------- Paleta LogOS ---------- */
const BG = [15, 23, 42];        // slate-900 #0f172a
const TRUST_BLUE = [30, 64, 175]; // Azul Confiança #1E40AF
const WHITE = [255, 255, 255];

/* ---------- CRC32 (padrão PNG/zlib) ---------- */
function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/* ---------- Montagem de chunk PNG ---------- */
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

/* ---------- Escrita de PNG (RGB, sem compactação de filtro) ---------- */
function writePNG({ width, height, pixels, file }) {
  // pixels: linhas [y][x] = [r, g, b]
  const scanlines = [];
  for (let y = 0; y < height; y++) {
    const row = [0]; // byte de filtro = 0 (nenhum)
    for (let x = 0; x < width; x++) {
      row.push(...pixels[y][x]);
    }
    scanlines.push(Buffer.from(row));
  }
  const raw = Buffer.concat(scanlines);
  const compressed = zlib.deflateRawSync(raw, { level: 9 });

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 2;  // color type = RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), // assinatura PNG
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
  console.log(`Gerado ${path.relative(process.cwd(), file)} (${png.length.toLocaleString()} bytes)`);
}

/* ---------- Desenho do ícone: quadrado arredondado azul-confiança + "L" branca ---------- */
function draw(size, file) {
  const w = size;
  const h = size;
  const pixels = Array.from({ length: h }, () =>
    Array.from({ length: w }, () => BG.slice())
  );

  const pad = Math.round(size * 0.10);
  const r = Math.round(size * 0.18);

  // Quadrado arredondado (corta as pontas dos cantos fora do círculo)
  for (let y = pad; y < h - pad; y++) {
    for (let x = pad; x < w - pad; x++) {
      let fora = false;
      if (x <= pad + r && y <= pad + r) {
        const dx = pad + r - x;
        const dy = pad + r - y;
        if (dx * dx + dy * dy > r * r) fora = true;
      } else if (x >= w - pad - r && y <= pad + r) {
        const dx = x - (w - pad - r);
        const dy = pad + r - y;
        if (dx * dx + dy * dy > r * r) fora = true;
      } else if (x <= pad + r && y >= h - pad - r) {
        const dx = pad + r - x;
        const dy = y - (h - pad - r);
        if (dx * dx + dy * dy > r * r) fora = true;
      } else if (x >= w - pad - r && y >= h - pad - r) {
        const dx = x - (w - pad - r);
        const dy = y - (h - pad - r);
        if (dx * dx + dy * dy > r * r) fora = true;
      }
      if (!fora) {
        pixels[y][x] = TRUST_BLUE.slice();
      }
    }
  }

  // Letra "L" branca (LogOS)
  const stroke = Math.max(2, Math.round(size * 0.055));
  const Lx = Math.round(w * 0.34);
  const Ly = Math.round(h * 0.28);
  const Lw = Math.round(w * 0.10);
  const Lh = Math.round(h * 0.44);
  for (let y = Ly; y < Ly + Lh; y++) {
    for (let x = Lx; x < Lx + Lw; x++) {
      if (y >= 0 && y < h && x >= 0 && x < w) pixels[y][x] = WHITE.slice();
    }
  }
  const Hw = Math.round(w * 0.17);
  for (let y = Ly + Lh - stroke; y < Ly + Lh; y++) {
    for (let x = Lx; x < Lx + Hw; x++) {
      if (y >= 0 && y < h && x >= 0 && x < w) pixels[y][x] = WHITE.slice();
    }
  }

  writePNG({ width: w, height: h, pixels, file });
}

draw(512, path.join(PUBLIC, 'pwa-512x512.png'));
draw(192, path.join(PUBLIC, 'pwa-192x192.png'));
draw(180, path.join(PUBLIC, 'apple-touch-icon.png'));

console.log('\nÍcones PWA gerados com sucesso em public/');
