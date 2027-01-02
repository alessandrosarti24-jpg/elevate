// Prepares the app for publishing: node src/build.mjs [output folder, default = the repository]
// Needs esbuild once: npm install --no-save esbuild
import { transformSync } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = dirname(fileURLToPath(import.meta.url)), out = resolve(process.argv[2] || join(src, '..'));
const read = (f) => readFileSync(join(src, f), 'utf8');
rmSync(join(out, 'assets'), { recursive: true, force: true }); mkdirSync(join(out, 'assets'), { recursive: true });

// The name changes with the content, so phones can keep each file forever and still get every update.
const put = (name, ext, data) => { const f = `assets/${name}.${createHash('sha256').update(data).digest('hex').slice(0, 10)}.${ext}`; writeFileSync(join(out, f), data); return '/' + f; };
const target = 'es2020';

const font = put('archivo', 'woff2', readFileSync(join(src, 'fonts/archivo.woff2')));
const vendor = put('react', 'js', read('vendor/react.production.min.js') + '\n' + read('vendor/react-dom.production.min.js'));
const data = transformSync(read('data.js'), { minify: true, charset: 'utf8', target }).code;
const code = ['ui', 'native', 'reminders', 'rest', 'welcome', 'home', 'calendar', 'history', 'workout', 'meals', 'scale', 'profile', 'app'].map((f) => read(f + '.jsx')).join('\n');
const app = put('app', 'js', data + transformSync(code, { loader: 'jsx', format: 'iife', minify: true, charset: 'utf8', target }).code);
const css = transformSync(read('styles.css').replaceAll('{{font}}', font), { loader: 'css', minify: true, charset: 'utf8' }).code.trim();

const html = read('index.html').replaceAll('{{font}}', font).replaceAll('{{vendor}}', vendor).replaceAll('{{app}}', app).replace('{{css}}', () => css);
writeFileSync(join(out, 'index.html'), html);

// Installable app: the manifest and the service worker that keeps everything available offline.
const root = join(src, '..'), manifest = read('manifest.webmanifest');
writeFileSync(join(out, 'manifest.webmanifest'), manifest);
const hash = (parts) => { const h = createHash('sha256'); parts.forEach((p) => h.update(p)); return h.digest('hex').slice(0, 10); };
const list = (dir) => readdirSync(join(root, dir)).sort().map((f) => `/${dir}/${f}`);
const bytes = (files) => files.map((f) => readFileSync(join(root, f)));
const icons = list('icons'), photos = list('exercises');
writeFileSync(join(out, 'sw.js'), read('sw.js')
  .replace('{{shell}}', () => JSON.stringify(['/', '/manifest.webmanifest', font, vendor, app, ...icons]))
  .replace('{{photos}}', () => JSON.stringify(photos))
  .replace('{{shellVersion}}', hash([html, manifest, ...bytes(icons)]))
  .replace('{{photosVersion}}', hash([photos.join(), ...bytes(photos)])));
console.log({ html: html.length, vendor, app, appSize: readFileSync(join(out, app)).length });
