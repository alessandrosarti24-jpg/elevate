// Draws every icon, for the site and for the Android app. Only needed if the logo changes: node src/icon.mjs (needs Google Chrome)
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), res = join(root, 'android-app/android/app/src/main/res'), tmp = mkdtempSync(join(tmpdir(), 'icon-'));

// Measured like an Android icon: 108 wide, and a phone shows the 72 in the middle. The power ring runs along the edge of that circle,
// drawn like the energy ring in the app: a bright line, a warm glow and thin strands of light around it.
const OPEN = 30, R = 31.2; // the opening at the top, in degrees to each side, and the radius
const on = (r, deg) => { const t = deg * Math.PI / 180; return [54 + r * Math.sin(t), 54 - r * Math.cos(t)]; };
const [x1, y1] = on(R, OPEN), [x2, y2] = on(R, 360 - OPEN);
const ring = `M${x1} ${y1} A${R} ${R} 0 1 1 ${x2} ${y2}`, line = 'M54 23V38', bell = 'M45.5 58H62.5M45.5 49.5V66.5M62.5 49.5V66.5M38.8 53.7V62.3M69.2 53.7V62.3';
const strands = Array.from({ length: 8 }, (_, i) => {
  const d = Array.from({ length: 161 }, (_, k) => {
    const u = k / 160, off = 3.4 * Math.sqrt(Math.sin(Math.PI * u)) * Math.sin(u * 7 * (1 + i * .13) * 6.28 + i * 1.9) * (.55 + .45 * Math.sin(i * 2.3 + u * 9));
    return on(R + off, OPEN + u * (360 - 2 * OPEN)).map((n) => n.toFixed(2)).join(' ');
  });
  return `<path d="M${d.join('L')}" stroke="${i % 3 ? '#e6a04a' : '#ffd58c'}" stroke-width=".45" stroke-opacity="${i % 3 ? .75 : .95}"/>`;
}).join('');
const art = `<defs><radialGradient id="warm" gradientUnits="userSpaceOnUse" cx="54" cy="54" r="40"><stop offset="0" stop-color="#3a2a18"/><stop offset=".55" stop-color="#1b1714"/><stop offset="1" stop-color="#0f1215"/></radialGradient>
<filter id="glow" filterUnits="userSpaceOnUse" x="0" y="0" width="108" height="108"><feGaussianBlur stdDeviation="1.7"/></filter></defs>
<rect width="108" height="108" fill="url(#warm)"/>
<g fill="none" stroke-linecap="round"><g filter="url(#glow)" stroke="#e68c32"><path d="${ring}" stroke-width="7" stroke-opacity=".75"/><path d="${line}" stroke-width="6" stroke-opacity=".7"/><path d="${bell}" stroke-width="5"/></g>
${strands}<g stroke="#fff3d9"><path d="${ring}${line}" stroke-width="2.9"/><path d="${bell}" stroke-width="3.1"/></g></g>`;

// view = how much of the 108 is in the picture; corner = rounding, in % of the side
function draw(file, size, view, corner = 0) {
  const page = join(tmp, 'icon.html'), from = 54 - view / 2;
  writeFileSync(page, `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${from} ${from} ${view} ${view}" style="display:block;border-radius:${corner}%">${art}</svg>`);
  execFileSync('google-chrome', ['--headless', '--no-sandbox', '--hide-scrollbars', '--default-background-color=00000000', '--force-device-scale-factor=1', `--window-size=${size},${size}`, `--screenshot=${file}`, 'file://' + page], { stdio: 'ignore' });
}
for (const s of [192, 512]) { draw(join(root, `icons/icon-${s}.png`), s, 72, 50); draw(join(root, `icons/maskable-${s}.png`), s, 82.5); }
draw(join(root, 'icons/apple-touch.png'), 180, 72);
for (const [dir, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const at = (n) => join(res, `mipmap-${dir}`, n + '.png');
  draw(at('ic_launcher_foreground'), 108 * k, 108); draw(at('ic_launcher'), 48 * k, 72, 24); draw(at('ic_launcher_round'), 48 * k, 72, 50);
}
rmSync(tmp, { recursive: true, force: true });
