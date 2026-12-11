'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const password = process.env.WRITER_PASSWORD;
if (!password || password.length < 16) {
  throw new Error('Set WRITER_PASSWORD to at least 16 characters in the hosting dashboard.');
}
const root = path.resolve(process.env.WRITER_ROOT || '/app/writer-preview');
const index = path.join(root, 'index.html');
if (!fs.statSync(index).isFile()) throw new Error('Writer build missing');
const digest = value => crypto.createHash('sha256').update(value).digest();
const expected = digest('Basic ' + Buffer.from('mae:' + password).toString('base64'));
const types = {'.html':'text/html; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'};
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const end = (status, msg) => {
    res.writeHead(status, {'Content-Type':'text/plain; charset=utf-8'});
    res.end(req.method === 'HEAD' ? undefined : msg);
  };
  if (req.url === '/health' && (req.method === 'GET' || req.method === 'HEAD')) return end(200, 'ok');
  if (!crypto.timingSafeEqual(digest(req.headers.authorization || ''), expected)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Private Writer", charset="UTF-8"');
    return end(401, 'Private Writer');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(405, 'Method not allowed');
  const raw = req.url.split('?')[0];
  let file;
  if (raw === '/' || raw === '/index.html') file = index;
  else if (/^\/media\/[A-Za-z0-9_.-]+\.(?:webp|jpe?g|png)$/i.test(raw)) file = path.join(root, raw.slice(1));
  else return end(404, 'Not found');
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return end(404, 'Not found');
    res.writeHead(200, {'Content-Type':types[path.extname(file).toLowerCase()], 'Content-Length':stat.size});
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(file);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });
});
server.listen(Number(process.env.PORT || 8080), '0.0.0.0');
