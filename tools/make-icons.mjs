// Genera le icone PNG della PWA, senza dipendenze: node tools/make-icons.mjs
// Il disegno: due carte a ventaglio, picche dietro e cuori davanti.
import fs from 'node:fs';
import zlib from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4), cr = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
function png(size, pixel) {
  const raw = Buffer.alloc((size * 3 + 1) * size), S = 4;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = [0, 0, 0];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) pixel((x + (i + 0.5) / S) / size - 0.5, (y + (j + 0.5) / S) / size - 0.5).forEach((v, k) => { s[k] += v; });
    s.forEach((v, k) => { raw[y * (size * 3 + 1) + 1 + x * 3 + k] = Math.round(v / (S * S)); });
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const GROUND = rgb('#2f6f57'), CARD = rgb('#ffffff'), RED = rgb('#c4222e'), INK = rgb('#1b1f27'), EDGE = rgb('#234f3e');
const heart = (x, y) => { const a = x * 1.15, b = -y * 1.15 + 0.12, q = a * a + b * b - 0.09; return q * q * q - a * a * b * b * b * 1.0 < 0 && Math.abs(a) < 0.5; };
const spade = (x, y) => heart(x, -y - 0.03) || (y > 0.05 && y < 0.36 && Math.abs(x) < 0.03 + (y - 0.05) * (y - 0.05) * 1.3);
const rounded = (x, y, w, h, r) => { const dx = Math.max(Math.abs(x) - w + r, 0), dy = Math.max(Math.abs(y) - h + r, 0); return Math.hypot(dx, dy) - r; };
const at = (x, y, cx, cy, deg) => { const a = (deg * Math.PI) / 180, dx = x - cx, dy = y - cy; return [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)]; };
const icon = (size, fill) => png(size, (px, py) => {
  const x = px / fill, y = py / fill;
  const [a, b] = at(x, y, 0.11, 0.02, 14), front = rounded(a, b, 0.24, 0.34, 0.045);
  if (front < 0) return heart(a / 0.95, b / 0.95 + 0.02) ? RED : CARD; if (front < 0.018) return EDGE;
  const [c, d] = at(x, y, -0.13, -0.02, -12);
  if (rounded(c, d, 0.24, 0.34, 0.045) < 0) return spade((c + 0.1) / 0.62, (d + 0.13) / 0.62) ? INK : CARD;
  return GROUND;
});
fs.mkdirSync('public/icons', { recursive: true });
fs.writeFileSync('public/icons/icon-192.png', icon(192, 0.94));
fs.writeFileSync('public/icons/icon-512.png', icon(512, 0.94));
fs.writeFileSync('public/icons/icon-maskable-512.png', icon(512, 0.74));
fs.writeFileSync('public/icons/apple-touch-icon.png', icon(180, 0.88));
console.log('icone create');
