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
// Pack the reviewed Commons thumbnails into the Reader and Writer, including offline exports.
// Local builds without network access can still render the original URLs online.
// CI refuses to publish a release with a failed image download.
const approvedPhotoUrls = new Set([
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Convenience_store_dosirak.jpg/960px-Convenience_store_dosirak.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Prototype_circuit.jpg/960px-Prototype_circuit.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Homemade_Dosirak.jpg/330px-Homemade_Dosirak.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Hyeopjae.jpg/330px-Hyeopjae.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Jeju_Island_sunset1.jpg/500px-Jeju_Island_sunset1.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Seoul_city_skyline_at_night_from_Namsan_Mountain_(49174548523).jpg/330px-Seoul_city_skyline_at_night_from_Namsan_Mountain_(49174548523).jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Cup_Ramyeon_inside.jpg/500px-Cup_Ramyeon_inside.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Korea-Busan-Haeundae-Beach-02.jpg/330px-Korea-Busan-Haeundae-Beach-02.jpg",
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Coffee_while_working.jpg/500px-Coffee_while_working.jpg"
]);
const {execFileSync} = require('node:child_process');
for (const photo of Object.values(story.photos)) {
  const url = photo.src;
  if (!approvedPhotoUrls.has(url) || assets[url]) continue;
  try {
    const bytes = execFileSync('curl', ['--fail','--silent','--show-error','--proto','=https','--max-time','15','--max-filesize','1000000','--user-agent','WKPJ photo packaging/1.0',url], {maxBuffer: 1000000});
    if (bytes.length < 100 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[bytes.length-2] !== 255 || bytes[bytes.length-1] !== 217) throw new Error('Expected JPEG thumbnail');
    assets[url] = bytes.toString('base64');
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === 'true') throw new Error('Cannot package reviewed photo '+photo.id+': '+error.message);
    console.warn('Photo '+photo.id+' requires network access in this local build');
  }
}
const inlineJSON = object => JSON.stringify(object).replace(/</g,'\\u003c');
const template = read('src/index.template.html');
const render = storyRows => template.replace(/@@FILE:([a-z0-9.-]+)@@/g, (token, file) => {
  let source = read('src/'+file);
  if (file==='story-payload.js') source = source.replace('@@STORY_ROWS@@', () => inlineJSON(storyRows));
  if (file==='embedded-media.js') source = source.replace('@@EMBEDDED_MEDIA@@', () => inlineJSON(assets));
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
