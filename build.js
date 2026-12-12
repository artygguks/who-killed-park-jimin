'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = __dirname;
const {story} = require('./content/lib');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
for (const table of Object.keys(story)) {
  const records = JSON.parse(read('content/' + table + '.json'));
  for (const [id, record] of Object.entries(records)) {
    if (record.id !== id) throw new Error(table + '/' + id + ' has a mismatched id');
    story[table][id] = record;
  }
}
require('./content/c_extra');
require('./test/references')(story, root);

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--studio')) {
  throw new Error('Use node build.js or node build.js --studio');
}
const key = Buffer.from('hanseong-roof-0211');
const readerRecordJSON = require('./src/reader-record');
function encodeRows(includeAuthor) {
  const out = [];
  for (const [table, records] of Object.entries(story)) {
    for (const [id, record] of Object.entries(records)) {
      const json = includeAuthor ? JSON.stringify(record) : readerRecordJSON(table, record);
      if (json === undefined) continue;
      const bytes = Buffer.from(json);
      for (let i=0; i<bytes.length; i++) bytes[i] ^= key[i % key.length];
      out.push({k:table+'/'+id, x:bytes.toString('base64')});
    }
  }
  return out;
}
const rows = encodeRows(false);
const media = new Set(fs.readdirSync(path.join(root,'media')).filter(f=>/\.(webp|jpe?g|png)$/i.test(f)).map(f=>'media/'+f));
for (const audio of Object.values(story.audio)) if (audio.trackType==='archive' && audio.src) media.add(audio.src);
const assets = {};
for (const name of media) assets[name] = fs.readFileSync(path.join(root,name)).toString('base64');
// The public site can load local photos and unmodified Writer uploads individually. The standalone
// HTML, private Writer and its portable export also work offline.
const roll = {};
for (const name of Object.keys(assets)) {
  const local = /^media\/roll-[a-z0-9-]+-[a-f0-9]{8}\.webp$/.test(name);
  const upload = /^media\/writer-[a-z0-9_-]+\.(?:webp|jpe?g|png)$/i.test(name);
  if (!local && !upload) continue;
  roll[name] = assets[name];
  delete assets[name];
}
// Read surveillance metadata from the same records as the case, never from a second clock.
// Only these packaged stills get annotations. A later Writer upload owns its pixels.
const plates = {};
for (const {src,gen} of Object.values(story.photos)) {
  if (!src?.startsWith('media/plate-') || !gen) continue;
  if (gen.s === 'cctv') plates[src] = {camera: gen.cam || story.photos.p_sj_cctv.gen.cam, time: gen.ts, boxes: gen.boxes};
  if (gen.s === 'fundraiser' && gen.circle) plates[src] = {circle:true};
}
const inlineJSON = object => JSON.stringify(object).replace(/</g,'\\u003c');
// The review build is deliberately opt-in until editorial and release gates pass.
const review = process.env.WKPJ_TRILINGUAL === '1';
const pack = review ? {
  entries: require('./localization/catalog.cjs').compile(story).entries,
  ui: require('./localization/ui.json'), aliases: require('./localization/aliases.json')
} : null;
const template = read('src/index.template.html');
const render = storyRows => template.replace(/@@FILE:([a-z0-9.-]+)@@/g, (token, file) => {
  let source = read('src/'+file);
  if (file==='localization.js') source = pack ? 'window.NS_LANGUAGE_PACK='+inlineJSON(pack)+';\n'+source : '';
  if (file==='story-payload.js') source = source.replace('@@STORY_ROWS@@', () => inlineJSON(storyRows));
  if (file==='photo-detail.js') source = source
    .replace('@@DETAIL_LICENSE@@', () => read('scripts/photo-detail/LICENSE.txt'))
    .replace('@@DETAIL_PATHS@@', () => inlineJSON([...media].filter(p=>/^media\/(roll-|plate-)/.test(p))))
    .replace('@@DETAIL_CODE@@', () => fs.readFileSync(path.join(root,'src/photo-detail.wasm')).toString('base64'))
    .replace('@@DETAIL_WEIGHTS@@', () => fs.readFileSync(path.join(root,'src/photo-detail.bin')).toString('base64'));
  if (file==='embedded-media.js') source = source
    .replace('@@EMBEDDED_MEDIA@@', () => inlineJSON(assets))
    .replace('@@ROLL_MEDIA@@', () => inlineJSON(roll))
    .replace('@@PHOTO_MARKS@@', () => inlineJSON(plates));
  if (file.endsWith('.js')) {
    new vm.Script(source, {filename:file});
    source = source.replace(/<\/script/gi,'<\\/script');
  }
  return source;
});
const page = render(rows);
fs.writeFileSync(path.join(root,'index.html'),page);
fs.writeFileSync(path.join(root,'test/story.plain.json'),JSON.stringify(story,null,2)+'\n');
if (args.includes('--studio')) {
  const marker = '<script id="ns-story-rows">';
  const studioPage = render(encodeRows(true));
  if (!studioPage.includes(marker)) throw new Error('Missing story entry script');
  fs.writeFileSync(path.join(root,'studio.html'),studioPage.replace(marker,'<script id="local-author-mode">window.NS_LOCAL_STUDIO=true;</script>'+marker));
}
console.log('Built index.html from '+rows.length+' story records'+(args.includes('--studio')?' and studio.html for the author.':'.'));
