// Draws every icon, for the site and for the Android app. Only needed if the logo changes: node src/icon.mjs (needs Google Chrome)
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), res = join(root, 'android-app/android/app/src/main/res'), tmp = mkdtempSync(join(tmpdir(), 'icon-'));

// Measured like an Android icon: 108 wide, and a phone shows the 72 in the middle. The power ring is the edge of that circle;
// outside it the colour goes on, so icons that aren't round get dark corners.
const arc = (r, deg) => { const t = deg * Math.PI / 180, x = r * Math.sin(t), y = r * Math.cos(t); return `M${54 + x} ${54 - y} A${r} ${r} 0 1 1 ${54 - x} ${54 - y}`; };
const fade = (id, stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="54" y1="18" x2="54" y2="90">${stops.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const pill = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="${fill}" ${more}/>`;
const art = `<defs>${fade('ring', [[0, '#56616f'], [.45, '#272e37'], [1, '#0c0f13']])}${fade('gold', [[0, '#ffd36e'], [.5, '#ffd36e'], [.62, '#f5a42a'], [.74, '#d87810'], [1, '#d87810']])}${fade('white', [[0, '#e9edf2'], [1, '#fff']])}
<filter id="lift" filterUnits="userSpaceOnUse" x="-20" y="-20" width="148" height="148"><feDropShadow dx="0" dy="2.4" stdDeviation="2" flood-color="#1b2330" flood-opacity=".38"/></filter></defs>
<rect width="108" height="108" fill="url(#white)"/>
<g filter="url(#lift)"><g fill="none" stroke="url(#ring)"><path d="${arc(56, 33)}" stroke-width="46"/><path d="${arc(31.95, 33)}" stroke-width="8.5" stroke-linecap="round"/></g>${pill(49.8, 20.5, 8.4, 18, 'url(#ring)')}</g>
<path d="${arc(32.6, 40)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.6" stroke-linecap="round"/>
<g filter="url(#lift)">${pill(31.5, 55.4, 45, 6.4, 'url(#gold)')}</g>
<g filter="url(#lift)">${pill(37, 46.5, 9.5, 24, 'url(#gold)')}${pill(61.5, 46.5, 9.5, 24, 'url(#gold)')}</g>${pill(39.4, 48.4, 4.7, 2.6, '#fff', 'opacity=".65"')}${pill(63.9, 48.4, 4.7, 2.6, '#fff', 'opacity=".65"')}`;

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
