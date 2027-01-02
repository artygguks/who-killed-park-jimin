'use strict';
/* Recordings: no celebrity or livestream audio; every recording keeps its original bilingual script,
   a Korean recording script and subtitle files until a real recording is supplied in the editor. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const story=require('./story.plain.json');
const src=['locale-data','edition-fr'].map(name=>fs.readFileSync(path.join(root,'src',name+'.js'),'utf8')).join('\n');
const {fr}=vm.runInNewContext(src+';window.NS_LOCALES',{window:{}});
const milliseconds = timestamp => {
  const match = /^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/.exec(timestamp);
  assert(match,'Invalid SRT timestamp '+timestamp);
  return ((Number(match[1])*60+Number(match[2]))*60+Number(match[3]))*1000+Number(match[4]);
};
const original=require('./interview-scripts.sha256.json');
const ko=require('../recording-scripts/ko.json');
const phrase=(line,lang)=>lang==='en'?line.x:line.x==='The true one.'?'La vraie.':fr[line.x]||line.x;
const credits=JSON.stringify(story.meta.main.mediaCredits||[]);
assert.ok(!/weverse|v live|livestream|bts live/i.test(credits),'livestream credits remain');
let turns=0,transcripts=0,recorded=0;
for(const [id,rec] of Object.entries(story.audio)){
  assert.ok(!id.startsWith('a_clip_'),id+' is a livestream clip');
  if(rec.src){
    assert.ok(/^data:audio\/|^media\/[a-z0-9_-]+\.(mp3|m4a|aac|wav|ogg)$/.test(rec.src),id+' bad recording path');
    if(rec.src.startsWith('media/'))assert.ok(fs.existsSync(path.join(root,rec.src)),id+' recording file missing');
    assert.ok(!/^media\/live-/.test(rec.src),id+' uses a livestream mix');
    recorded++;
  } else transcripts++;
  assert.ok(Array.isArray(ko[id])&&ko[id].length===rec.lines.length,id+' Korean script out of step');
  for(const lang of ['ko','en','fr']){
    const file=path.join(root,'recording-scripts/subtitles',id+'.'+lang+'.srt');
    assert.ok(fs.existsSync(file),file);
    const cues=fs.readFileSync(file,'utf8').trim().split(/\n\n+/);
    assert.equal(cues.length,rec.lines.length,id+' '+lang+' subtitle count');
    cues.forEach((cue,i)=>{
      const [start,end] = cue.split('\n')[1].split(' --> ').map(milliseconds);
      assert.equal(start,Math.round(rec.lines[i].s*1000),id+' '+lang+' cue start '+i);
      assert.equal(end,i+1<rec.lines.length ? Math.round(rec.lines[i+1].s*1000)-200 : Math.round(rec.dur*1000),id+' '+lang+' cue end '+i);
      const text=lang==='ko'?ko[id][i]:phrase(rec.lines[i],lang);
      assert.ok(cue.endsWith(text),id+' '+lang+' cue '+(i+1)+' text');
    });
  }
  for(const [i,l] of rec.lines.entries()) assert.ok(i?l.s>rec.lines[i-1].s:l.s===0,id+' line order');
  if(rec.kind==='interview' && Object.hasOwn(original,id)){
    const dialogue=rec.lines.map(line=>[line.who,line.x,phrase(line,'fr')]);
    assert.equal(crypto.createHash('sha256').update(JSON.stringify(dialogue)).digest('hex'),original[id],id+' differs from the original bilingual script');
    turns+=rec.lines.length;
  } else if(rec.kind==='interview') {
    assert.ok(['a_int_jaehyun','a_int_mingyu'].includes(id),id+' unapproved supplemental interview');
    const required=[].concat(rec.req).map(c=>c.split('|')[0]);
    assert.ok(required.includes('req:r_last'));
    assert.ok(required.includes(id==='a_int_jaehyun'?'lead_photo_open':'phase:6'),id+' must wait for its investigation stage');
    assert.ok(!rec.src,id+' must remain silent');
  }
}
assert.equal(Object.keys(original).length,6);
assert.equal(turns,116); // 102 originals;  a_int_jk line 5 corrected with the author's approval, 2 Jan 2027; Yoongi’s recording rewritten at the author’s request (16 → 30 turns), 11 Dec 2026
assert.ok(Object.keys(original).every(id=>story.audio[id]?.kind==='interview'));
assert.ok(['a_int_jaehyun','a_int_mingyu'].every(id=>story.audio[id]?.kind==='interview'));
assert.equal(story.audio.a_int_tae.lines[0].x,'How would you describe your friendship with Jimin now?');
const media=fs.readdirSync(path.join(root,'media'));
assert.ok(!media.some(f=>/^live-.*\.mp3$/.test(f)),'livestream mixes still in media/');
console.log('Verified '+Object.keys(story.audio).length+' recordings ('+transcripts+' transcript-only, '+recorded+' recorded), '+turns+' original bilingual interview turns, Korean scripts and KO/EN/FR subtitle files.');
