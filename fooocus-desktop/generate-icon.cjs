'use strict';

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico');

async function main() {
  const dir = path.join(__dirname, 'assets');
  fs.mkdirSync(dir, { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#08102b"/><stop offset="1" stop-color="#14052f"/></linearGradient>
    <linearGradient id="cyan" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#69f7ff"/><stop offset="1" stop-color="#075cff"/></linearGradient>
    <linearGradient id="violet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ed9dff"/><stop offset="1" stop-color="#8a16ff"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#fff"/><stop offset=".22" stop-color="#9afaff"/><stop offset="1" stop-color="#1685ff" stop-opacity="0"/></radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="16"/></filter>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="178" fill="#0965ff" opacity=".42" filter="url(#blur)"/>
  <path d="M203 93H149c-34 0-56 22-56 56v54" fill="none" stroke="url(#cyan)" stroke-width="43" stroke-linecap="round"/>
  <path d="M309 93h54c34 0 56 22 56 56v54" fill="none" stroke="url(#violet)" stroke-width="43" stroke-linecap="round"/>
  <path d="M93 309v54c0 34 22 56 56 56h54" fill="none" stroke="url(#violet)" stroke-width="43" stroke-linecap="round"/>
  <path d="M419 309v54c0 34-22 56-56 56h-54" fill="none" stroke="url(#cyan)" stroke-width="43" stroke-linecap="round"/>
  <circle cx="256" cy="256" r="112" fill="url(#glow)"/>
  <path d="M256 166 278 234 346 256 278 278 256 346 234 278 166 256 234 234Z" fill="#f8ffff"/>
  <circle cx="256" cy="256" r="13" fill="#fff"/>
  </svg>`;
  const source = Buffer.from(svg);
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const icons = [];
  for (const size of sizes) {
    icons.push(await sharp(source).resize(size, size).png().toBuffer());
  }
  await fs.promises.writeFile(path.join(dir, 'fooocus-icon.png'), icons[icons.length - 1]);
  await fs.promises.writeFile(path.join(dir, 'fooocus.ico'), await pngToIco(icons));
  console.log('Generated Fooocus app icon (PNG + multi-size ICO).');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
