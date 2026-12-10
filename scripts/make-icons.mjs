// Renders the app icons (PNG) from one SVG drawing: three books on a ledge.
// Run: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const books = (s) => `
  <g transform="translate(${s.x} ${s.y}) scale(${s.k})">
    <rect x="6" y="7" width="5" height="19" fill="#4F3A94"/>
    <rect x="12" y="10" width="6" height="16" fill="#66736B"/>
    <rect x="19" y="8" width="4" height="18" fill="#272926" transform="rotate(-8 21 26)"/>
    <rect x="4" y="26" width="24" height="2" fill="#3F4842"/>
  </g>`;
// "any": rounded tile. "maskable": full bleed, drawing inside the 80% safe zone.
const svg = {
  any: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#E3E5E1"/>${books({ x: 0, y: 0, k: 1 })}</svg>`,
  maskable: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#E3E5E1"/>${books({ x: 4.8, y: 4.4, k: 0.7 })}</svg>`,
  apple: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#E3E5E1"/>${books({ x: 2.4, y: 2, k: 0.85 })}</svg>`,
};
const out = [
  ['any', 192, 'icon-192.png'],
  ['any', 512, 'icon-512.png'],
  ['maskable', 512, 'icon-maskable-512.png'],
  ['apple', 180, 'apple-touch-icon.png'],
];
const b = await chromium.launch();
const p = await b.newPage();
for (const [kind, size, file] of out) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg[kind]}`);
  writeFileSync(`public/icons/${file}`, await p.screenshot({ omitBackground: true }));
}
await b.close();
console.log('icons written to public/icons');
