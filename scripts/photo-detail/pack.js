/* Rebuild the offline renderer from the repository root with Zig 0.13.0 on PATH.
   node scripts/photo-detail/pack.js /path/to/FSRCNN_x3.pb
   The upstream model from https://github.com/Saafke/FSRCNN_Tensorflow/tree/master/models
   is covered by LICENSE.txt. Only its float constants are needed for display. */
'use strict';
const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const model = fs.readFileSync(process.argv[2]);
assert.equal(crypto.createHash('sha256').update(model).digest('hex'),
  'efd38655a815908c6c8954db6052f128e76a735f1de657894c477d0dc0b64481');
// Parse just the protobuf wire types used by the frozen network.
function fields(b) {
  let index=0;
  const out={};
  function num() {
    let v=0, scale=1;
    while(index<b.length){
      const d=b[index++]; v+=scale*(d&127); scale*=128;
      if(d<128)return v;
    }
    throw Error('short varint');
  }
  while(index<b.length){
    const tag=num(), k=tag>>3, wire=tag&7;
    let value;
    if(!wire)value=num();
    else if(wire===2){const n=num();value=b.subarray(index,index+n);index+=n;}
    else if(wire===5){value=b.subarray(index,index+4);index+=4;}
    else throw Error('wire '+wire);
    (out[k]??=[]).push(value);
  }
  return out;
}
const constants={};
for(const node of fields(model)[1]){
  const n=fields(node);
  if(String(n[2])!=='Const')continue;
  for(const entry of n[5]){
    const attr=fields(entry);
    if(String(attr[1])!=='value')continue;
    const t=fields(fields(attr[2][0])[8][0]);
    constants[n[1]]=(t[4]||t[5])[0];
  }
}
const blocks=[];
for(let i=1;i<=7;i++)blocks.push(constants['f'+i],constants['b'+i],constants['alpha'+i]);
// Pad 9 outputs per channel to 3 SIMD vectors.
for(let i=0;i<56;i++)blocks.push(constants.f8.subarray(i*36,i*36+36),Buffer.alloc(12));
blocks.push(constants.b8);
const file='src/photo-detail.wasm';
require('node:child_process').execFileSync('zig',['cc','-target','wasm32-freestanding','-msimd128','-O3',
  '-ffast-math','-fno-stack-protector','-nostdlib','-Wl,--no-entry','-Wl,--export=input','-Wl,--export=weights',
  '-Wl,--export=render','-Wl,--export-memory','-Wl,--strip-all','scripts/photo-detail/render.c','-o',file]);
const wasm=fs.readFileSync(file);
const net=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
new Uint8Array(net.memory.buffer,net.weights()).set(Buffer.concat(blocks));
assert.equal(net.render(641,1),0);
fs.writeFileSync('src/photo-detail.bin',Buffer.concat(blocks));
