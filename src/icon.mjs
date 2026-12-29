// Draws the icons from the loading ring. Only needed if the logo changes: node src/icon.mjs (needs Google Chrome)
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const out = join(dirname(fileURLToPath(import.meta.url)), '../icons'), tmp = mkdtempSync(join(tmpdir(), 'icon-'));
mkdirSync(out, { recursive: true });
const mark = '<path d="M210.42 65.35 A104 104 0 1 1 89.58 65.35"/><path d="M150 20V128"/>';
// share = how much of the icon the mark fills. Android crops maskable icons, so theirs is smaller.
const svg = (size, share) => { const v = 268 / share, at = [150 - v / 2, 137 - v / 2];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${at[0]} ${at[1]} ${v} ${v}" fill="none" stroke-linecap="round" style="display:block">
<defs><radialGradient id="g"><stop stop-color="#2a2118"/><stop offset="1" stop-color="#0f1215"/></radialGradient></defs>
<rect x="${at[0]}" y="${at[1]}" width="${v}" height="${v}" fill="url(#g)"/>
<g stroke="#e68c32" stroke-opacity=".18" stroke-width="38">${mark}</g><g stroke="#e6b04e" stroke-width="22">${mark}</g><g stroke="#fff3d9" stroke-width="10">${mark}</g></svg>`; };
for (const [name, size, share] of [['icon-192', 192, .74], ['icon-512', 512, .74], ['maskable-192', 192, .6], ['maskable-512', 512, .6], ['apple-touch', 180, .7]]) {
  const page = join(tmp, name + '.html');
  writeFileSync(page, `<body style="margin:0;background:#0f1215">${svg(size, share)}`);
  execFileSync('google-chrome', ['--headless', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${size},${size}`, `--screenshot=${join(out, name + '.png')}`, 'file://' + page], { stdio: 'ignore' });
}
rmSync(tmp, { recursive: true, force: true });
