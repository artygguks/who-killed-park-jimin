'use strict';
// Recovered photographic originals must remain full-resolution source files.
// Existing custom illustrations and intentional evidence are reported separately;
// an author upload may replace a recovered image without breaking the build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
function dims(buf) {
  assert.equal(buf.toString('ascii',0,4),'RIFF','Not a WebP file');
  assert.equal(buf.toString('ascii',8,12),'WEBP','Not a WebP file');
  for(let i=12;i+8<=buf.length;){
    const type=buf.toString('ascii',i,i+4),n=buf.readUInt32LE(i+4),p=i+8;
    assert.ok(p+n<=buf.length,'Truncated WebP');
    if(type==='VP8X'&&n>=10)return [buf.readUIntLE(p+4,3)+1,buf.readUIntLE(p+7,3)+1];
    if(type==='VP8 '&&n>=10)return [buf.readUInt16LE(p+6)&16383,buf.readUInt16LE(p+8)&16383];
    if(type==='VP8L'&&n>=5){const x=buf.readUInt32LE(p+1);return [(x&16383)+1,((x>>>14)&16383)+1];}
    i=p+n+(n%2);
  }
  throw Error('Missing WebP dimensions');
}
const story=JSON.parse(fs.readFileSync(path.join(root,'test/story.plain.json'),'utf8'));
const canon=path.join(root,'docs/canon');
const reports=fs.readdirSync(canon).filter(x=>/^HD-ORIGINALS-BATCH\d+\.json$/.test(x)).sort();
let restored=0;
for(const name of reports){
  for(const row of JSON.parse(fs.readFileSync(path.join(canon,name),'utf8'))){
    // A later explicit Writer upload takes precedence; reports are provenance.
    if(story.photos[row.id]?.src!==row.new)continue;
    const buf=fs.readFileSync(path.join(root,row.new));
    const actual=dims(buf);
    assert.deepEqual(actual,row.outputDimensions,row.id+' recorded dimensions');
    assert.ok(Math.max(...actual)>=1080 && Math.max(...actual)<=Math.max(...row.originalDimensions),row.id+' source quality or unexpected upscale');
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex').slice(0,8),row.new.match(/-([a-f0-9]{8})\.webp$/)[1],row.id+' content hash');
    restored++;
  }
}
assert.ok(reports.length>0,'Missing HD provenance reports');
const refs=new Set();
function walk(v){if(typeof v==='string'){if(/^media\/roll-[a-z0-9-]+-[a-f0-9]{8}\.webp$/.test(v))refs.add(v);}else if(v&&typeof v==='object')for(const x of Object.values(v))walk(x);}
walk(story);
const remaining=[];
for(const file of refs){const d=dims(fs.readFileSync(path.join(root,file)));if(Math.max(...d)<1080)remaining.push({file,dimensions:d});}
console.log('PASS verified HD photographic originals:',restored);
console.log('Photo audit: '+(refs.size-remaining.length)+'/'+refs.size+' referenced roll assets have a long edge of at least 1080 pixels; '+remaining.length+' smaller source files remain (not declared HD).');
