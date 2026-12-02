'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const args = process.argv.slice(2);
const lan = args.includes('--lan');
const ports = args.filter(arg=>arg!=='--lan');
if (ports.length>1) throw new Error('Use node serve.js [port] [--lan]');
const port = Number(ports[0] || 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Choose a port from 1 to 65535');
const types = {'.html':'text/html; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg'};
http.createServer((req,res)=>{
  if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
  let pathname;
  try { pathname = new URL(req.url,'http://localhost').pathname; }
  catch { res.writeHead(400);return res.end(); }
  const file = pathname==='/' ? 'index.html' : pathname.slice(1);
  if (file!=='index.html' && (lan || file!=='studio.html') && !/^media\/[a-z0-9-]+\.(?:webp|mp3)$/.test(file)) {res.writeHead(404);return res.end();}
  const full = path.join(__dirname,file);
  let stat;
  try {stat=fs.statSync(full);} catch {res.writeHead(404);return res.end();}
  let start=0,end=stat.size-1,status=200;
  const headers={'Content-Type':types[path.extname(file)],'Accept-Ranges':'bytes','Cache-Control':'no-cache'};
  if (req.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (!match || (!match[1]&&!match[2])) {res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end();}
    start=match[1]?Number(match[1]):Math.max(0,stat.size-Number(match[2]));
    end=match[1]&&match[2]?Math.min(Number(match[2]),end):end;
    if (end<start||start>=stat.size) {res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end();}
    headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;status=206;
  }
  headers['Content-Length']=end-start+1;
  res.writeHead(status,headers);
  if (req.method==='HEAD')return res.end();
  const stream=fs.createReadStream(full,{start,end});
  stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
}).listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log('Game running at http://127.0.0.1:'+port+'/');
  if (!lan) return;
  let interfaces=[];
  try { interfaces=Object.values(os.networkInterfaces()).flat(); } catch { /* Some systems hide network interface details. */ }
  const addresses=interfaces.filter(info=>info && !info.internal && info.family==='IPv4');
  if (addresses.length) {
    for (const info of addresses) console.log('On your phone: http://'+info.address+':'+port+'/');
  } else console.log('On your phone, open http://<computer Wi-Fi IP>:'+port+'/');
});
