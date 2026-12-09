/**
 * scripts/generate-icons.js
 * Gera os ícones PNG do LogOS (192, 512, apple-touch 180 e maskable 512)
 * desenhando a mesma arte de public/logo.svg — prancheta branca inclinada
 * com clipe Azul Confiança, linha de ECG e selo de check — usando apenas
 * módulos nativos do Node (fs + zlib), sem dependências.
 * Paleta: Azul Confiança #1E40AF, Grafite #0F172A, Branco Puro #FFFFFF,
 * Branco Gelo #F8FAFC, Cinza Suave #E2E8F0.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC = path.resolve(__dirname, '../public');

/* ---------- Paleta LogOS ---------- */
const BLUE = [30, 64, 175];     // Azul Confiança #1E40AF
const GRAFITE = [15, 23, 42];   // Grafite Escuro #0F172A
const WHITE = [255, 255, 255];  // Branco Puro
const GELO = [248, 250, 252];   // Branco Gelo #F8FAFC
const SUAVE = [226, 232, 240];  // Cinza Suave #E2E8F0

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];

/* ---------- CRC32 / chunk PNG / escrita ---------- */
function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}
function writePNG({ width, height, pixels, file }) {
  const scanlines = [];
  for (let y = 0; y < height; y++) {
    const row = [0];
    for (let x = 0; x < width; x++) row.push(...pixels[y][x]);
    scanlines.push(Buffer.from(row));
  }
  const raw = Buffer.concat(scanlines);
  const compressed = zlib.deflateSync(raw, { level: 9 }); // zlib (não raw): formato exigido pelo chunk IDAT do PNG
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr), chunk('IDAT', compressed), chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
  console.log(`Gerado ${path.relative(process.cwd(), file)} (${png.length.toLocaleString()} bytes)`);
}

/* ---------- Geometria (espaço de design 512x512) ---------- */
function inRoundedRect(x, y, rx, ry, w, h, r) {
  if (x < rx || x > rx + w || y < ry || y > ry + h) return false;
  const cx = Math.max(rx + r, Math.min(x, rx + w - r));
  const cy = Math.max(ry + r, Math.min(y, ry + h - r));
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}
function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
function distToPolyline(px, py, pts) {
  let m = Infinity;
  for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, distSeg(px, py, ...pts[i], ...pts[i + 1]));
  return m;
}

const ECG = [[162, 268], [210, 268], [228, 208], [254, 330], [274, 268], [350, 268]];
const CHECK = [[345, 367], [360, 382], [390, 349]];
const COS = Math.cos((4 * Math.PI) / 180);
const SIN = Math.sin((4 * Math.PI) / 180);

function designColor(X, Y) {
  // Fundo: gradiente diagonal Azul Confiança -> Grafite
  let c = mix(BLUE, GRAFITE, Math.min(1, Math.max(0, (X + Y) / 1024)));
  // Brilhos decorativos suaves
  if (Math.hypot(X - 425, Y - 85) < 135) c = mix(c, WHITE, 0.08);
  if (Math.hypot(X - 75, Y - 445) < 115) c = mix(c, WHITE, 0.06);

  // Prancheta inclinada (-4°): testa o ponto no espaço sem rotação
  const qx = 256 + (X - 256) * COS + (Y - 256) * SIN;
  const qy = 256 - (X - 256) * SIN + (Y - 256) * COS;
  if (inRoundedRect(qx, qy, 132, 108, 248, 308, 28)) c = WHITE;
  if (inRoundedRect(qx, qy, 201, 80, 110, 54, 20)) c = BLUE;               // clipe
  if (Math.hypot(qx - 256, qy - 107) < 9) c = GELO;                        // furo do clipe
  if (distToPolyline(qx, qy, ECG) < 11) c = BLUE;                          // linha de ECG
  if (inRoundedRect(qx, qy, 172, 348, 168, 15, 7.5)) c = SUAVE;            // linha de texto 1
  if (inRoundedRect(qx, qy, 200, 376, 112, 15, 7.5)) c = SUAVE;            // linha de texto 2

  // Selo de check (fora da prancheta, canto inferior direito)
  const dBadge = Math.hypot(X - 366, Y - 366);
  if (dBadge <= 46) c = dBadge > 39 ? BLUE : GELO;
  if (distToPolyline(X, Y, CHECK) < 5.5) c = BLUE;

  return [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])];
}

function draw(size, file) {
  const s = size / 512;
  const pixels = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) row.push(designColor((x + 0.5) / s, (y + 0.5) / s));
    pixels.push(row);
  }
  writePNG({ width: size, height: size, pixels, file });
}

draw(512, path.join(PUBLIC, 'pwa-512x512.png'));
draw(512, path.join(PUBLIC, 'maskable-512x512.png'));
draw(192, path.join(PUBLIC, 'pwa-192x192.png'));
draw(180, path.join(PUBLIC, 'apple-touch-icon.png'));

console.log('\nÍcones PWA gerados com sucesso em public/');
