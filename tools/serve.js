const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { resolve, extname, sep } = require('node:path');
const publicFolder = resolve(__dirname, '../docs');
const prefix = '/project56/';
const port = Number(process.env.PORT || 8080);
const formats = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff': 'font/woff', '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8'
};

createServer(async (req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (name === '/' || name === prefix.slice(0, -1)) {
      res.writeHead(302, { Location: prefix });
      return res.end();
    }
    if (!name.startsWith(prefix)) throw Error();
    const file = resolve(publicFolder, name.slice(prefix.length) || 'index.html');
    if (!file.startsWith(publicFolder + sep)) throw Error();
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': formats[extname(file)] || 'application/octet-stream',
      'Content-Length': body.length,
      'Cache-Control': 'no-store'
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('404');
  }
}).listen(port, '127.0.0.1', () => {
  console.log('http://127.0.0.1:' + port + prefix);
});
