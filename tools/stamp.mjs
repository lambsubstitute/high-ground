// Puts a version on every module URL in index.html, so a new deploy never runs
// alongside old cached modules. Run before each commit that goes live: npm run stamp
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const file = new URL('../index.html', import.meta.url), d = new Date(), p = n => String(n).padStart(2, '0');
const v = `${d.getFullYear() % 100}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
const mods = readdirSync(new URL('../js/', import.meta.url)).filter(n => n.endsWith('.js') && n !== 'main.js');
const imports = Object.fromEntries(mods.map(n => [`./js/${n}`, `./js/${n}?v=${v}`]));
let html = readFileSync(file, 'utf8');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">${JSON.stringify({ imports })}</script>`)
  .replace(/src="js\/main\.js[^"]*"/, `src="js/main.js?v=${v}"`).replace(/<p class="ver">[^<]*<\/p>/, `<p class="ver">v${v}</p>`);
writeFileSync(file, html); console.log('stamped', v);
