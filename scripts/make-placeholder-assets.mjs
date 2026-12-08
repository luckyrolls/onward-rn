// Draws the PLACEHOLDER icon and splash for Onward: a ring with a small rising dot, in
// the app's palette. No dependencies — it writes PNGs with node's own zlib.
//
//   node scripts/make-placeholder-assets.mjs
//
// These are stand-ins until real artwork exists. To change a colour, change it here and
// in src/theme/colors.ts, then re-run. Filenames match what app.json and the screens
// already reference, so replacing the artwork later is a file swap with no code change.

import { Buffer } from 'node:buffer';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

// Teal and coral (Mark, 2026-12-08): primary ground, cream ring, coral dot.
const PRIMARY = [0x0f, 0x5c, 0x63];
const ACCENT = [0xe8, 0x73, 0x4a];
const CREAM = [0xfb, 0xf7, 0xf0];

// ---- PNG encoding (8-bit RGBA, no filtering) ------------------------------------

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function png(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- The mark -------------------------------------------------------------------

/** 0..1 coverage of a disc of radius r at distance d, both in pixels (1px soft edge). */
const disc = (d, r) => Math.min(1, Math.max(0, r - d + 0.5));

/**
 * @param width, height  canvas size in pixels
 * @param size           diameter of the mark's box in pixels
 * @param background     RGB, or null for transparent
 */
function draw(width, height, size, background) {
  const rgba = Buffer.alloc(width * height * 4);
  const cx = width / 2;
  const cy = height / 2;
  const outer = size * 0.36;
  const inner = size * 0.235;
  // The dot sits on the ring at 45 degrees, up and to the right.
  const dx = cx + outer * Math.SQRT1_2;
  const dy = cy - outer * Math.SQRT1_2;
  const dot = size * 0.105;
  const gap = size * 0.15; // clear space cut out of the ring around the dot

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dc = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const dd = Math.hypot(x + 0.5 - dx, y + 0.5 - dy);
      const ring = (disc(dc, outer) - disc(dc, inner)) * (1 - disc(dd, gap));
      const spot = disc(dd, dot);

      let r = background ? background[0] : 0;
      let g = background ? background[1] : 0;
      let b = background ? background[2] : 0;
      let a = background ? 1 : 0;
      for (const [cov, col] of [[ring, CREAM], [spot, ACCENT]]) {
        if (cov <= 0) continue;
        const outA = cov + a * (1 - cov);
        r = (col[0] * cov + r * a * (1 - cov)) / outA;
        g = (col[1] * cov + g * a * (1 - cov)) / outA;
        b = (col[2] * cov + b * a * (1 - cov)) / outA;
        a = outA;
      }
      const i = (y * width + x) * 4;
      rgba[i] = Math.round(r);
      rgba[i + 1] = Math.round(g);
      rgba[i + 2] = Math.round(b);
      rgba[i + 3] = Math.round(a * 255);
    }
  }
  return png(width, height, rgba);
}

const files = {
  // App icon: the mark on the primary colour.
  'icon.png': draw(1024, 1024, 1024, PRIMARY),
  // Android adaptive foreground: transparent, mark inside the 66% safe zone. The
  // background colour comes from app.json (android.adaptiveIcon.backgroundColor).
  'adaptive-icon.png': draw(1024, 1024, 620, null),
  // Splash: full-bleed primary with the mark centred (app.json uses resizeMode "cover").
  'splash.png': draw(1242, 2688, 520, PRIMARY),
  // The mark alone, for use on primary-coloured screens (rewards, lesson complete).
  'icon-cream.png': draw(512, 512, 512, null),
};

for (const [name, data] of Object.entries(files)) {
  writeFileSync(join(ASSETS, name), data);
  console.log(`${name}  ${(data.length / 1024).toFixed(1)} KB`);
}
