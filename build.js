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
/* The story bible holds the solution: it goes into the editor only, never into the players' copy. */
const AUTHOR_ONLY = new Set(['bible']);
const REDDIT_PRIVATE = new Set(['rel', 'verifiedBy', 'disprovedBy', 'authorNote']);
function encodeRows(includeAuthor) {
  const out = [];
  for (const [table, records] of Object.entries(story)) {
    if (!includeAuthor && AUTHOR_ONLY.has(table)) continue;
    for (const [id, record] of Object.entries(records)) {
      const omitPrivate = !includeAuthor && (table === 'rposts' || table === 'reddit');
      const bytes = Buffer.from(JSON.stringify(record, (field, value) => omitPrivate && REDDIT_PRIVATE.has(field) ? undefined : value));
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
