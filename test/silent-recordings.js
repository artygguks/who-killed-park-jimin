'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const dir of ['_site','writer-preview']){
  const html=fs.readFileSync(dir+'/index.html','utf8');
  for(const marker of ['NS_BUNDLED_REFERENCE_PACK','NS_CONTINUOUS_REFERENCE_TRACKS','private-reference-audio','data:audio/mpeg;base64,'])assert.ok(!html.includes(marker),dir+' contains '+marker);
  assert.ok(html.includes('memo-body'),dir+' retains recording captions');
  for(const name of fs.readdirSync(dir,{recursive:true}))assert.ok(!/\.(mp3|wav|m4a|ogg)$/i.test(name),dir+' contains '+name);
}
console.log('PASS: Reader and Writer have no bundled voice audio; timed recording UI retained.');
