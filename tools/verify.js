const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../docs');
const pages = ['index', 'history', 'afisha', 'gallery', 'booking', 'location'];
const errors = new Set();
const host = 'https://example.org/project56/';
let count = 0;
function check(name, ref) {
  if (!ref || ref.startsWith('#') || /^(https?:|tel:|data:|mailto:|\/\/)/i.test(ref)) return;
  const url = new URL(ref, host + name);
  count++;
  const target = decodeURIComponent(url.pathname.slice('/project56/'.length));
  if (!url.href.startsWith(host) || !fs.existsSync(path.join(root, target))) {
    errors.add(name + ' → ' + ref);
  }
}
function walk(dir) {
  for (const item of fs.readdirSync(dir, {withFileTypes: true})) {
    const file = path.join(dir,item.name);
    if (item.isDirectory()) { walk(file); continue; }
    if (!/\.(html|css)$/.test(file)) continue;
    const name = path.relative(root,file).split(path.sep).join('/');
    const source = fs.readFileSync(file, 'utf8');
    for (const m of source.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/gi)) check(name, m[1]);
    for (const m of source.matchAll(/\bsrcset=["']([^"']+)["']/gi)) {
      for (const option of m[1].split(',')) check(name, option.trim().split(/\s+/)[0]);
    }
    for (const m of source.matchAll(/url\(\s*["']?([^)"'\s]+)["']?\s*\)/gi)) check(name,m[1]);
  }
}
for (const name of pages) {
  check('index.html', name + '.html');
  check('index.html', 'bundles/' + name + '.js');
}
check('index.html','.nojekyll');
walk(root);
const gallery = fs.readFileSync(path.resolve(__dirname, '../src/assets/js/collection.js'),'utf8');
for (const [,id] of gallery.matchAll(/^\s*\["(\d{2})",/gm)) {
  for (const dir of ['full','small']) check('gallery.html', 'media/' + dir + '/' + id + '.webp');
}
if (errors.size) {
  console.error([...errors].join('\n'));
  process.exitCode = 1;
} else {
  console.log('Проверено страниц — ' + pages.length + '. Локальных ссылок и ресурсов — ' + count + '.');
}
