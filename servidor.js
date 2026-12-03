// Servidor local opcional: node servidor.js  ->  http://localhost:8000
const http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(__dirname, path.normalize(p));
  if (!f.startsWith(__dirname)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('No encontrado'); } r.writeHead(200, { 'Content-Type': (T[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8' }); r.end(d); });
}).listen(8000, () => console.log('LINKIA en http://localhost:8000'));
