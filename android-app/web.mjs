// Copies the built app into www/, the folder that goes inside the APK.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), www = join(here, 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
for (const d of ['assets', 'exercises', 'icons']) cpSync(join(root, d), join(www, d), { recursive: true });
// Android already keeps the page clear of the status and gesture bars, and nothing needs the web install files.
writeFileSync(join(www, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace(', viewport-fit=cover', '').replace(/<link rel="manifest"[^>]*>\n?/, ''));
