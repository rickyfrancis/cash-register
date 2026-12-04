// Renders the app icons in public/ from the artwork below.
// sharp is not a project dependency: npm install --no-save sharp && node scripts/make-icons.mjs public
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
mkdirSync(out, { recursive: true });

const INK = '#2d1b4e';

/** Penny the coin on a tomato sunburst. `scale` shrinks the coin for maskable icons; `radius` rounds the corners. */
function icon({ scale = 1, radius = 0 }) {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a0 = ((i * 30 - 8) * Math.PI) / 180;
    const a1 = ((i * 30 + 8) * Math.PI) / 180;
    const r = 420;
    return `<path d="M256 256 L${256 + Math.cos(a0) * r} ${256 + Math.sin(a0) * r} L${256 + Math.cos(a1) * r} ${256 + Math.sin(a1) * r} Z"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><clipPath id="c"><rect width="512" height="512" rx="${radius}"/></clipPath></defs>
  <g clip-path="url(#c)">
    <rect width="512" height="512" fill="#ff5d5d"/>
    <g fill="#ff776f">${rays}</g>
    <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
      <circle cx="256" cy="282" r="168" fill="${INK}"/>
      <circle cx="256" cy="250" r="168" fill="#ffd65a" stroke="${INK}" stroke-width="20"/>
      <circle cx="256" cy="250" r="130" fill="none" stroke="#d39a12" stroke-width="10" stroke-dasharray="6 24" stroke-linecap="round"/>
      <path d="M142 190 A130 130 0 0 1 242 124" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" opacity="0.8"/>
      <g fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round">
        <path d="M182 236 Q206 202 230 236"/>
        <path d="M282 236 Q306 202 330 236"/>
      </g>
      <circle cx="166" cy="282" r="21" fill="#ff7a8a" opacity="0.6"/>
      <circle cx="346" cy="282" r="21" fill="#ff7a8a" opacity="0.6"/>
      <path d="M206 278 Q256 356 306 278 Z" fill="#7a1f3d" stroke="${INK}" stroke-width="16" stroke-linejoin="round"/>
      <path d="M232 314 Q256 334 280 314 Q256 300 232 314 Z" fill="#ff7a8a"/>
    </g>
  </g>
</svg>`;
}

const rounded = icon({ scale: 1, radius: 112 });
const full = icon({ scale: 1, radius: 0 });
const maskable = icon({ scale: 0.74, radius: 0 });

writeFileSync(join(out, 'favicon.svg'), rounded);
const png = (svg, size, name) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toFile(join(out, name));
await Promise.all([
  png(rounded, 48, 'favicon-48.png'),
  png(rounded, 192, 'pwa-192.png'),
  png(rounded, 512, 'pwa-512.png'),
  png(maskable, 512, 'pwa-maskable-512.png'),
  png(full, 180, 'apple-touch-icon.png'),
]);
console.log('icons written to', out);
