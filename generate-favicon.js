/**
 * generate-favicon.js
 * Generates:
 *   public/favicon.svg   — scalable SVG favicon
 *   app/favicon.ico      — 32x32 ICO (BMP-based, no external deps)
 *
 * Run: node generate-favicon.js
 */

const fs = require('fs');
const path = require('path');

// ── 1. SVG favicon ────────────────────────────────────────────────────────────
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e40af"/>
      <stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>
  </defs>
  <!-- Background rounded square -->
  <rect width="64" height="64" rx="14" fill="url(#bg)"/>
  <!-- Graduation cap mortarboard top -->
  <polygon points="32,14 54,24 32,34 10,24" fill="white" opacity="0.95"/>
  <!-- Cap base / body -->
  <rect x="22" y="30" width="20" height="12" rx="2" fill="white" opacity="0.85"/>
  <!-- Tassel string -->
  <line x1="54" y1="24" x2="54" y2="36" stroke="white" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
  <!-- Tassel end -->
  <circle cx="54" cy="38" r="3" fill="#fbbf24"/>
  <!-- Pulse dot — bottom right accent -->
  <circle cx="46" cy="48" r="5" fill="#34d399"/>
  <circle cx="46" cy="48" r="3" fill="white"/>
</svg>`;

fs.writeFileSync(path.join(__dirname, 'public', 'favicon.svg'), svg, 'utf8');
console.log('✅ public/favicon.svg written');

// ── 2. ICO file (32×32, 32-bit BGRA BMP inside ICO container) ────────────────
// We render the SVG concept as a pixel grid manually for a crisp 32×32 icon.

const SIZE = 32;

// Build BGRA pixel buffer — draw the icon programmatically
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0); // BGRA, default transparent

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const i = (y * SIZE + x) * 4;
  pixels[i]     = b; // B
  pixels[i + 1] = g; // G
  pixels[i + 2] = r; // R
  pixels[i + 3] = a; // A
}

function fillRect(x0, y0, w, h, r, g, b, a = 255) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      setPixel(x, y, r, g, b, a);
}

function drawCircle(cx, cy, radius, r, g, b, a = 255) {
  for (let y = cy - radius; y <= cy + radius; y++)
    for (let x = cx - radius; x <= cx + radius; x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2)
        setPixel(x, y, r, g, b, a);
}

// Rounded background — dark blue
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const r = 6; // corner radius
    const inCornerTL = x < r && y < r && (x - r) ** 2 + (y - r) ** 2 > r ** 2;
    const inCornerTR = x >= SIZE - r && y < r && (x - (SIZE - r)) ** 2 + (y - r) ** 2 > r ** 2;
    const inCornerBL = x < r && y >= SIZE - r && (x - r) ** 2 + (y - (SIZE - r)) ** 2 > r ** 2;
    const inCornerBR = x >= SIZE - r && y >= SIZE - r && (x - (SIZE - r)) ** 2 + (y - (SIZE - r)) ** 2 > r ** 2;
    if (!inCornerTL && !inCornerTR && !inCornerBL && !inCornerBR) {
      setPixel(x, y, 30, 64, 175, 255); // #1e40af blue
    }
  }
}

// Mortarboard top diamond (rotated square) — white
const capCY = 13;
for (let y = 6; y <= capCY + 5; y++) {
  const half = Math.round(((y <= capCY ? y - 6 : capCY * 2 + 5 - y) / (capCY - 6)) * 11);
  for (let x = 16 - half; x <= 16 + half; x++)
    setPixel(x, y, 255, 255, 255, 240);
}

// Cap body rectangle — white
fillRect(10, 18, 13, 7, 255, 255, 255, 220);

// Tassel line — white
for (let y = 13; y <= 20; y++) setPixel(27, y, 255, 255, 255, 200);

// Tassel ball — amber
drawCircle(27, 22, 2, 251, 191, 36, 255);

// Pulse dot — green
drawCircle(23, 26, 3, 52, 211, 153, 255);
drawCircle(23, 26, 1, 255, 255, 255, 255);

// ── Build ICO binary ──────────────────────────────────────────────────────────
// ICO header: 6 bytes
// Image directory entry: 16 bytes
// DIB (BITMAPINFOHEADER + pixel data + AND mask)

const dibHeaderSize = 40;
const pixelDataSize = SIZE * SIZE * 4; // 32-bit BGRA, bottom-up
const andMaskSize   = SIZE * (SIZE / 8); // 1-bit AND mask, padded to 4 bytes per row
const imageSize     = dibHeaderSize + pixelDataSize + andMaskSize;

const ico = Buffer.alloc(6 + 16 + imageSize);
let off = 0;

// ICO header
ico.writeUInt16LE(0, off); off += 2;       // reserved
ico.writeUInt16LE(1, off); off += 2;       // type: 1 = ICO
ico.writeUInt16LE(1, off); off += 2;       // image count

// Directory entry
ico.writeUInt8(SIZE, off); off++;          // width
ico.writeUInt8(SIZE, off); off++;          // height
ico.writeUInt8(0, off);    off++;          // color count (0 = >256)
ico.writeUInt8(0, off);    off++;          // reserved
ico.writeUInt16LE(1, off); off += 2;       // color planes
ico.writeUInt16LE(32, off); off += 2;      // bits per pixel
ico.writeUInt32LE(imageSize, off); off += 4; // size of image data
ico.writeUInt32LE(22, off); off += 4;      // offset to image data (6 + 16)

// BITMAPINFOHEADER
ico.writeUInt32LE(dibHeaderSize, off); off += 4;
ico.writeInt32LE(SIZE, off);           off += 4;  // width
ico.writeInt32LE(SIZE * 2, off);       off += 4;  // height * 2 (XOR + AND)
ico.writeUInt16LE(1, off);             off += 2;  // planes
ico.writeUInt16LE(32, off);            off += 2;  // bit count
ico.writeUInt32LE(0, off);             off += 4;  // compression: BI_RGB
ico.writeUInt32LE(pixelDataSize, off); off += 4;  // image size
ico.writeInt32LE(0, off);              off += 4;  // X pixels per meter
ico.writeInt32LE(0, off);              off += 4;  // Y pixels per meter
ico.writeUInt32LE(0, off);             off += 4;  // colors used
ico.writeUInt32LE(0, off);             off += 4;  // colors important

// Pixel data — bottom-up row order
for (let y = SIZE - 1; y >= 0; y--) {
  for (let x = 0; x < SIZE; x++) {
    const src = (y * SIZE + x) * 4;
    ico[off++] = pixels[src];     // B
    ico[off++] = pixels[src + 1]; // G
    ico[off++] = pixels[src + 2]; // R
    ico[off++] = pixels[src + 3]; // A
  }
}

// AND mask — all zeros (fully opaque, alpha channel handles transparency)
for (let i = 0; i < andMaskSize; i++) ico[off++] = 0x00;

fs.writeFileSync(path.join(__dirname, 'app', 'favicon.ico'), ico);
console.log('✅ app/favicon.ico written (32×32 ICO)');
console.log('Done. Restart the dev server to see the new favicon.');
