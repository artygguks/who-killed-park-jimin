/* NS_LOCAL_STUDIO = true -- excluded from reader exports */
(function(NS){
'use strict';
if(!NS.author.local)return;
const ST=NS.studio, h=NS.h;
let editing=false, selected=null, undo=[], redo=[];
const clone=NS.clone, rec=NS.rec;
const esc=NS.esc;
const attr=(html,k,v)=>html.replace(/^<([a-z0-9]+)/i,(_,tag)=>'<'+tag+' '+k+'="'+esc(v)+'"');
const oldAv=h.av, oldGroup=h.avGroup;
h.av=function(who,size,cls,contact){let html=oldAv.apply(this,arguments);if(!NS.S||!rec('characters',who))return html;return attr(html,'data-w-contact',who);};
h.avGroup=function(members,size,conv){let html=oldGroup.apply(this,arguments);return conv?attr(html,'data-w-group',conv.id):html;};
function ref(table,id,path=[],field=null){return rec(table,id)?{table,id,path,field}:null;}
function rootRecord(t){return rec(t.table,t.id)||t.seed;}
function objectAt(o,path){return path.reduce((v,k)=>v?.[k],o);}
function contact(who){const dev=NS.S.active;const existing=NS.list('contacts',c=>c.device===dev&&c.char===who)[0];if(existing)return ref('contacts',existing.id,[],'avatar');const c=rec('characters',who);if(!c)return null;const id='k_'+dev+'_'+who;return {table:'contacts',id,path:[],field:'avatar',seed:{id,device:dev,char:who,name:NS.contactName(dev,who)||c.name}};}
function keyTarget(k){if(!k)return null;const [t,id,...rest]=k.split(':');if(t==='m'){const c=rec('convs',id),i=c?.msgs?.findIndex(m=>m.id===rest.join(':'));return i>=0?{...ref('convs',id,['msgs',i]),messageId:rest.join(':')}:null;}
if(t==='reddit'&&rest.length){
  const handle=rest.join(':');
  if(!handle||['__proto__','constructor','prototype'].includes(handle))return null;
  const community=ref(t,id,['users',handle]);
  return community&&{...community,forumUser:handle};
}
if(t==='rposts'&&rest.length){const commentId=rest.join(':');const i=rec(t,id)?.comments?.findIndex(c=>c.id===commentId);return i>=0?{...ref(t,id,['comments',i]),commentId}:null;}
if((t==='playlists'||t==='listening')&&rest.length){const root=rec(t,id),fields=t==='playlists'?['tracks']:['liked','recent'];for(const field of fields){const index=(root?.[field]||[]).findIndex(item=>item.id===rest.join(':'));if(index>=0)return {...ref(t,id,[field,index]),musicId:rest.join(':'),musicField:field};}return null;}
return ref(t,id);}
function storyTarget(el){const slide=el?.closest('.simg[data-story-id]');const t=slide&&ref('posts',slide.dataset.storyId);return t?{...t,index:Number(slide.dataset.storyIndex)}:null;}
function current(){const visibleStory=storyTarget(document.querySelector('#os .story .simg'));if(visibleStory)return visibleStory;const a=NS.D().app;if(!a)return ref('devices',NS.S.active);const r=NS.ui.route();if(a==='spotify'){if(r?.v==='track')return keyTarget(r.entryKey||'playlists:'+r.id+':'+r.track);if(r?.v==='playlist')return ref('playlists',r.id);const l=NS.list('listening',x=>x.device===NS.S.active)[0];if(l)return ref('listening',l.id);}if(a==='reddit')return r?.v==='post'?ref('rposts',r.id):ref('reddit','main');const map={messages:{conv:'convs',info:'convs'},glimpse:{post:'posts',profile:'profiles',dm:'convs'},chirp:{post:'posts',profile:'profiles',dm:'convs'},notes:{note:'notes'},mail:{mail:'mails'},files:{doc:'docs'},safari:{page:'web'},voicememos:{memo:'audio'},phone:{contact:'contacts',call:'calls',vm:'audio'},evidence:{interview:'interviews',request:'requests',doc:'docs',web:'web'},calendar:{event:'cal'}};
return r?.id&&map[a]?.[r.v]?ref(map[a][r.v],r.id):null;}
function fromImage(el){const img=el.closest('img');if(!img)return null;const post=el.closest('[data-lp^="posts:"]');let t=post&&keyTarget(post.dataset.lp);const action=el.closest('[data-a="glOpen"],[data-a="chOpen"],[data-a="sharedPost"]');if(!t&&action)t=ref('posts',action.dataset.id);if(!t&&current()?.table==='posts')t=current();const src=img.getAttribute('src');if(t?.table==='posts'){const p=rootRecord(t), matches=(p.imgs||[]).map((id,i)=>({id,i})).filter(x=>h.photoUrl(x.id)===src);if(matches.length===1)return {...t,field:'postImage',index:matches[0].i,photo:matches[0].id};}
const direct=el.closest('[data-a="openPhoto"]');if(direct&&rec('photos',direct.dataset.id))return ref('photos',direct.dataset.id,[],'src');
const photos=NS.list('photos').filter(p=>h.photoUrl(p.id)===src);if(photos.length===1)return ref('photos',photos[0].id,[],'src');return null;}
function interviewTarget(el) {
  const screen=current();
  if(screen?.table!=='interviews')return null;
  const iv=rootRecord(screen), state=NS.S.iv?.[iv.id];
  if(!state)return null;
  const a=el.closest('[data-a]'), index=Number(a?.dataset.i);
  const step=iv.steps[state.s], path=['steps',state.s];
  if(a?.dataset.a==='ivApproach'&&state.confrontation)
    return {...ref('interviews',iv.id,[...path,'challenge','rounds',state.confrontation.round,index]),type:'approach'};
  if(a?.dataset.a==='ivAsk')return {...ref('interviews',iv.id,[...path,'qs',index]),type:'question'};
  if(a?.dataset.a==='ivPresent'&&step)return {...ref('interviews',iv.id,path),type:'exhibit'};
  if(a?.dataset.a==='ivAddendum'){
    const pos=(iv.addenda||[]).findIndex(row=>row.id===a.dataset.i);
    if(pos>=0)return {...ref('interviews',iv.id,['addenda',pos]),type:'supplement'};
  }
  const spoken=el.closest('.iv-line,.iv-note');
  if(!spoken)return null;
  const displayed=spoken.querySelector('p')?.textContent;
  const matches=[];
  function walk(value,path){
    if(!value||typeof value!=='object')return;
    if(value.w && value.x && (value.x===displayed||NS.tr(value.x)===displayed))
      matches.push({...ref('interviews',iv.id,path),type:'line'});
    for(const [key,child] of Object.entries(value))walk(child,[...path,Array.isArray(value)?Number(key):key]);
  }
  walk(iv,[]);
  return matches.length===1?matches[0]:screen;
}
function target(el){
const story=storyTarget(el);if(story)return story;
const interview=interviewTarget(el);if(interview)return interview;
let n=el.closest('[data-w-record]');
if(n){
  const item=keyTarget(n.dataset.wRecord);
  if(item)return {...item,appImage:n.dataset.wImage||null};
}
n=el.closest('[data-w-profile]');if(n)return ref('profiles',n.dataset.wProfile,[],'avatar');n=el.closest('[data-w-group]');if(n&&(!el.closest('[data-w-contact]')||el===n))return ref('convs',n.dataset.wGroup,[],'avatar');n=el.closest('[data-portrait]');if(n)return ref('characters',n.dataset.portrait,[],'portrait');n=el.closest('[data-w-contact]');if(n)return contact(n.dataset.wContact);n=el.closest('.x-banner');if(n&&current()?.table==='profiles')return {...current(),field:'banner'};
n=el.closest('[data-a="choose"][data-d][data-i]');if(n)return ref('dialogues',n.dataset.d,['opts',Number(n.dataset.i)]);
n=el.closest('[data-lp^="playlists:"],[data-lp^="listening:"]');if(n){const music=keyTarget(n.dataset.lp);if(music)return music;}
const image=fromImage(el);if(image)return image;
n=el.closest('[data-lp]');const k=n&&keyTarget(n.dataset.lp);if(k)return k;
n=el.closest('[data-a][data-id]');if(n){const a=n.dataset.a,id=n.dataset.id;const m={conv:'convs',dm:'convs',info:'convs',glOpen:'posts',chOpen:'posts',sharedPost:'posts',glProfile:'profiles',chProfile:'profiles',contact:'contacts',openPhoto:'photos',openDoc:'docs',openLink:'web',openAudio:'audio'};if(m[a]&&rec(m[a],id))return ref(m[a],id);}
return current();}
function notify(s){NS.ui.toast(s);}
function commit(records){if(!NS.canEdit||!NS.author.local)return;records=NS.linkProfileAvatarEdits(records);const before={};for(const k of Object.keys(records))before[k]=Object.prototype.hasOwnProperty.call(NS.DRAFT,k)?clone(NS.DRAFT[k]):null;undo.push(before);if(undo.length>60)undo.shift();redo=[];apply(records);}
function apply(records){ST.inlineApply(records);update();}
function history(from,to){const p=from.pop();if(!p)return;const inverse={};for(const k of Object.keys(p))inverse[k]=Object.prototype.hasOwnProperty.call(NS.DRAFT,k)?clone(NS.DRAFT[k]):null;to.push(inverse);apply(p);}
const fieldSets={posts:['x','t','place','likes','reposts','views'],profiles:['name','handle','bio','loc','url','followers','followingCount'],contacts:['name','phone','email','birthday','company','note'],characters:['name','full','bio','role'],convs:['name'],notes:['title','body'],docs:['title','body'],web:['title','body','by','section'],mails:['subj','body','fromName','toName'],cal:['title','start','end','place','notes'],audio:['title','desc','subHead'],requests:['title','ask','brief','sendText','fail'],interviews:['title','sub','req','steps','addenda','pauseNote','resumeLabel','resume'],devices:['label','short','passHint','apps','home','lock'],calls:['note','number'],playlists:['title','description','t','color','collaborators'],listening:['profileName'],reddit:['name','description'],rposts:['by','title','body','t','score','flair','mod','cites','rel','authorNote']};
const names={x:'Text / caption',f:'Sender ID',t:'Timestamp',label:'Reply text',body:'Body',avatar:'Profile picture',src:'Picture',banner:'Header picture',cover:'Cover artwork',description:'Description',added:'Date added',artistImage:'Artist picture',profileName:'Profile display name',cites:'Public sources',mod:'Moderator',parent:'Parent comment ID',about:'About',collaborators:'Collaborator IDs'};
const listFields=new Set(['collaborators','cites']);
const textAreas=new Set(['body','x','bio','note','notes','brief','ask','desc','description','authorNote','about']);
function recordListEditor(field, records, candidates, labelFor, onChange){
  const fieldset=document.createElement('fieldset');
  fieldset.className='wi-order';
  const legend=document.createElement('legend');
  legend.textContent={tracks:'Playlist tracks',liked:'Liked songs',recent:'Listening history'}[field];
  fieldset.append(legend);
  const list=document.createElement('div');
  fieldset.append(list);
  let rows=records.slice();
  function updateRows(){
    list.replaceChildren();
    rows.forEach((row,index)=>{
      const item=document.createElement('div');
      item.className='wi-order-row';
      const label=document.createElement('span');
      label.textContent=labelFor(row);
      item.append(label);
      if(field==='tracks'){
        for(const [text,offset] of [['Move up',-1],['Move down',1]]){
          const button=document.createElement('button');
          button.type='button';
          button.textContent=offset<0?'↑':'↓';
          button.setAttribute('aria-label',text+' '+label.textContent);
          const destination=index+offset;
          button.disabled=destination<0||destination>=rows.length;
          button.onclick=()=>{
            [rows[index],rows[destination]]=[rows[destination],rows[index]];
            onChange(rows);
            updateRows();
          };
          item.append(button);
        }
      }
      const visibility=document.createElement('button');
      visibility.type='button';
      visibility.textContent=row.hiddenFromList?'Show':'Hide';
      visibility.setAttribute('aria-label',visibility.textContent+' '+label.textContent);
      visibility.onclick=()=>{
        // Keep the record and saved-item key intact when changing library membership.
        const entry={...row,hiddenFromList:!row.hiddenFromList};
        rows[index]=entry;
        onChange(rows);
        updateRows();
      };
      item.append(visibility);list.append(item);
    });
  }
  updateRows();
  if(!candidates.length)return fieldset;
  const select=document.createElement('select');
  select.setAttribute('aria-label','Track to add');
  for(const [index,candidate] of candidates.entries()){
    const option=document.createElement('option');
    option.value=index;
    option.textContent=candidate.track.title+' · '+candidate.track.artist;
    select.append(option);
  }
  const add=document.createElement('button');
  add.type='button';
  add.textContent='Add track';
  add.onclick=()=>{
    const choice=candidates[Number(select.value)];
    if(!choice)return;
    const id=NS.uid(field==='tracks'?'studio_track':'studio_listen');
    const entry=field==='tracks'?{...clone(choice.track),id}:{id,playlist:choice.playlist.id,track:choice.track.id,t:NS.devNow(choice.playlist.device)};
    rows=[...rows,entry];
    onChange(rows);
    updateRows();
  };
  fieldset.append(select,add);
  return fieldset;
}
function validateComment(comments,id,parent){
  if(!parent)return true;
  const byId=new Map(comments.map(comment=>[comment.id,comment]));
  const visited=new Set([id]);
  for(let key=parent;key;key=byId.get(key).parent){
    if(visited.has(key)||!byId.has(key))return false;
    visited.add(key);
  }
  return true;
}
// Work on the list locally until Save changes. Removing a slide never deletes
// the underlying photo; replacing one creates a separate world photo.
function postPhotosEditor(post,status,setBusy,selectedIndex){
  const original=(post.imgs||[]).slice();
  let rows=original.map(id=>({id})), dirty=false, busy=false;
  const initialSelection=rows[selectedIndex];
  const fieldset=document.createElement('fieldset');
  fieldset.className='wi-order wi-post-photos';
  const legend=document.createElement('legend');legend.textContent=post.story?'Story slides':'Post photos';
  const list=document.createElement('div'),count=document.createElement('p');
  const add=document.createElement('input');add.type='file';add.accept='image/*';add.multiple=true;
  const label=document.createElement('label');label.textContent=post.story?'Add story slides (select multiple)':'Add photos (select multiple)';label.append(add);
  fieldset.append(legend,count,list,label);
  const control=(name,action,disabled=false)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;
    b.disabled=disabled||busy;b.onclick=action;return b;
  };
  async function upload(files,row){
    if(busy||!files.length)return;
    busy=true;setBusy(true);render();
    let failures=0,added=0;
    try{
      for(const file of files){
        try{
          const url=await NS.author.imageFile(file);
          if(row)row.url=url;else rows.push({url});
          dirty=true;added++;
        }catch{failures++;}
      }
      status.textContent=(added?added+' photo(s) ready to save. ':'')+(failures?failures+' could not be read; try JPEG or PNG.':'');
    }finally{busy=false;setBusy(false);render();}
  }
  function render(){
    count.textContent=rows.length+(post.story?' slide':' photo')+(rows.length===1?'':'s')+' · order shown below';
    list.replaceChildren();
    rows.forEach((row,index)=>{
      const item=document.createElement('div');item.className='wi-order-row wi-photo-row';
      const img=document.createElement('img');img.src=row.url||h.photoUrl(row.id);img.alt='Photo '+(index+1);img.loading='lazy';
      const name=document.createElement('span');name.textContent='Photo '+(index+1)+(row.url?' · new upload':'')+(row===initialSelection?' · selected':'');
      const replace=document.createElement('input');replace.type='file';replace.accept='image/*';replace.hidden=true;
      replace.onchange=()=>{const file=replace.files[0];if(file)upload([file],row);};
      const move=offset=>{const i=index+offset;[rows[index],rows[i]]=[rows[i],rows[index]];dirty=true;render();};
      const actions=document.createElement('div');actions.className='wi-photo-actions';
      actions.append(control('↑',()=>move(-1),index===0),control('↓',()=>move(1),index===rows.length-1),
        control('Replace',()=>replace.click()),control('Remove',()=>{rows.splice(index,1);dirty=true;render();}));
      ['Move photo '+(index+1)+' up','Move photo '+(index+1)+' down','Replace photo '+(index+1),'Remove photo '+(index+1)].forEach((a,i)=>actions.children[i].setAttribute('aria-label',a));
      item.append(img,name,actions,replace);list.append(item);
    });
    add.disabled=busy;
  }
  add.onchange=()=>{const files=Array.from(add.files||[]);add.value='';upload(files);};
  render();
  return {element:fieldset,get dirty(){return dirty;},
    apply(fresh,records){
      if(!dirty)return true;
      if(JSON.stringify(fresh.imgs||[])!==JSON.stringify(original)){
        status.textContent='The photo list changed. Reopen this post before saving.';return false;
      }
      const used=new Set();
      fresh.imgs=rows.map(row=>{
        if(!row.url)return row.id;
        let id;do{id=NS.uid('p_studio');}while(used.has(id)||rec('photos',id));used.add(id);
        const old=row.id?rec('photos',row.id):null;
        // The old description belongs to the old picture, so a new one starts with the generic label.
        records['photos/'+id]={id,device:'world',t:fresh.t,cap:old?.cap||'',alt:'Instagram photo',src:row.url,studioReplaced:true};
        return id;
      });
      return true;
    }
  };
}
// Use the same undo stack, draft store and publish/export path as ordinary Writer changes.
function openTranslations(){
  if(!NS.catalog||document.getElementById('wi-dialog'))return;
  const panel=document.createElement('div');
  panel.id='wi-dialog';
  panel.setAttribute('data-verbatim','');
  panel.innerHTML=`<section role="dialog" aria-modal="true" aria-label="Full Story and translations">
    <header><b>Full Story · EN / FR / ES</b><button type="button" data-close aria-label="Close">×</button></header>
    <div class="wi-fields"><label>Find a field<input type="search" data-find placeholder="Text, character, event or record ID"></label>
    <label>Show<select data-filter><option value="">All fields</option><option value="stale">Needs review</option></select></label>
    <label>Record<select data-key></select></label>
    <div class="wi-info" data-path></div>
    <label>English<textarea lang="en" rows="3"></textarea></label>
    <label>Français<textarea lang="fr" rows="3"></textarea></label>
    <label>Español<textarea lang="es" rows="3"></textarea></label>
    </div><div class="wi-status" aria-live="polite"></div>
    <footer><button data-close>Cancel</button><button data-save>Save changes</button></footer></section>`;
  const q=s=>panel.querySelector(s), fields=[...panel.querySelectorAll('textarea')];
  const menu=q('[data-key]'),status=q('.wi-status'),search=q('[data-find]'),filter=q('[data-filter]');
  let entry,changed=new Set();
  function show(){
    changed.clear();entry=NS.catalog.entries().get(menu.value);
    q('[data-path]').textContent=entry?.key||'No matching fields';
    for(const field of fields){field.value=entry?.[field.lang]??'';field.disabled=!entry;}
    q('[data-save]').disabled=!entry;
    status.textContent=entry?.stale.length?'New or changed text. Review '+entry.stale.join(', ')+' before publishing.':'';
  }
  let page=0;
  const paging=document.createElement('div');
  const prev=document.createElement('button'), next=document.createElement('button'), summary=document.createElement('span');
  prev.type=next.type='button';prev.textContent='Previous';next.textContent='Next';
  paging.append(prev,summary,next);menu.after(paging);
  function list(){
    const term=NS.norm(search.value), matches=[];
    for(const r of NS.catalog.entries().values()){
      if(filter.value&&!r.stale.length)continue;
      if(term&&!term.split(/\s+/).every(word=>NS.norm([r.key,r.en,r.fr,r.es].join(' ')).includes(word)))continue;
      matches.push(r);
    }
    const size=150;
    page=Math.max(0,Math.min(page,Math.ceil(matches.length/size)-1));
    menu.replaceChildren(...matches.slice(page*size,(page+1)*size).map(r=>new Option((r.stale.length?'⚠ ':'')+r.key+' · '+r.en.slice(0,100),r.key)));
    summary.textContent=matches.length?' '+(page*size+1)+'–'+Math.min((page+1)*size,matches.length)+' of '+matches.length+' ':' No matches ';
    prev.disabled=page===0;next.disabled=(page+1)*size>=matches.length;
    show();
  }
  prev.onclick=()=>{page--;list();};next.onclick=()=>{page++;list();};
  search.oninput=filter.onchange=()=>{page=0;list();};menu.onchange=show;
  for(const field of fields)field.oninput=()=>{
    changed.add(field.lang);search.disabled=filter.disabled=menu.disabled=prev.disabled=next.disabled=true;
    if(changed.has('en'))status.textContent='Other languages keep their wording and are marked for review unless you edit them here.';
  };
  panel.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>panel.remove());
  q('[data-save]').onclick=()=>{
    if(!entry||!changed.size)return;
    const {key}=entry, current=NS.catalog.entries().get(key);
    if(!current||JSON.stringify(current)!==JSON.stringify(entry)){status.textContent='This record changed. Reopen it before editing.';return;}
    const values=Object.fromEntries(fields.map(f=>[f.lang,f.value]));
    if([...changed].some(lang=>!values[lang].trim())){status.textContent='A translation cannot be blank.';return;}
    const {table,id,record}=NS.catalog.locate(key);
    const meta=clone(NS.M),records={'meta/main':meta};
    const original=table==='meta'?meta:clone(record);
    if(changed.has('en')){
      const target=NS.catalog.locate(key,{[table]:{[id]:original}});
      target.row[target.field]=values.en;
      records[table+'/'+id]=original;
    }
    meta.localizedEdits??={};
    const edits=meta.localizedEdits[key]??={};
    for(const code of ['fr','es']){
      if(changed.has(code))edits[code]={source:values.en,value:values[code]};
      else if(changed.has('en')&&!edits[code]&&entry[code])edits[code]={source:entry.en,value:entry[code]};
    }
    commit(records);panel.remove();notify('Draft updated');
  };
  document.body.append(panel);list();search.focus();
}

function open(t){
if(document.getElementById('wi-dialog'))return;
if(!t)return notify('Open the item you want to edit first');
selected=t;
const base=rootRecord(t),obj=objectAt(base,t.path)||(t.forumUser?{}:null);
if(!obj)return notify('This item is no longer available');
const isMsg=t.table==='convs'&&t.path.length, isOpt=t.table==='dialogues'&&t.path.length;
const musicTrack=t.table==='playlists'&&!!t.musicId,musicEntry=t.table==='listening'&&!!t.musicId,musicPlaylist=t.table==='playlists'&&!t.path.length;
const musicProfile=t.table==='listening'&&!t.musicId, forumCommunity=t.table==='reddit'&&!t.forumUser, forumPost=t.table==='rposts';
const inlineFr=musicPlaylist||forumPost||t.table==='reddit';
const interviewFields={line:['w','x','beat'],question:['q','a'],approach:['label','lines','effect','resolve','pause','minTrust','maxStrain','breakOnRefusal','refusal'],exhibit:['accept','claim','press','skip','ok','revisit'],supplement:['q','sources','lines','req']};
const jsonFields=new Set(['steps','addenda','resume','lines','effect','refusal','claim','press','skip','ok','accept','sources','a','apps','home','lock']);
const boolFields=new Set(['mod','removed','resolve','pause','breakOnRefusal']);
const jsonErrors=new Set();
const fields=t.table==='posts'&&base.story?['x','t','hl']:interviewFields[t.type]|| (t.forumUser?['name','about']:t.commentId?['by','body','t','score','parent','mod','removed','cites','rel','authorNote']:isMsg?['x','f','t']:isOpt?['label']:musicTrack?['title','artist','album','year','added','addedBy']:musicEntry?['playlist','track','t']:fieldSets[t.table]||[]);
const appImages=musicTrack?['cover','artistImage']:musicPlaylist?['cover']:musicProfile||t.forumUser?['avatar']:forumCommunity?['banner','avatar']:forumPost?['image']:[];
const instagramPost=t.table==='posts'&&base.app==='glimpse'&&!t.path.length;
const imageFields=instagramPost?[]:t.appImage&&appImages.includes(t.appImage)?[t.appImage]:appImages.length?appImages:t.field==='postImage'?['postImage']:t.field?['portrait','avatar','banner','src'].includes(t.field)?[t.field]:[]:({contacts:['avatar'],characters:['avatar'],profiles:['avatar','banner'],convs:isMsg?[]:['avatar'],photos:['src'],devices:['wallpaper']}[t.table]||[]);
const modal=document.createElement('div');modal.id='wi-dialog';modal.innerHTML='<section role="dialog" aria-modal="true"><header><b>Edit here</b><button type="button" data-close aria-label="Close">×</button></header><div class="wi-info">'+esc(t.table+' / '+t.id+(isMsg?' / '+t.messageId:''))+'</div><div class="wi-fields"></div><div class="wi-images"></div><div class="wi-status" aria-live="polite"></div><footer><button type="button" data-more>Full record</button><button type="button" data-close>Cancel</button><button type="button" data-save>Save changes</button></footer></section>';
document.body.append(modal);const fieldsBox=modal.querySelector('.wi-fields'),images=modal.querySelector('.wi-images'),status=modal.querySelector('.wi-status');const changes={};let pending=false;
const photoEditor=instagramPost?postPhotosEditor(base,status,busy=>{pending=busy;modal.querySelector('[data-save]').disabled=busy;},t.index):null;
if(photoEditor)images.append(photoEditor.element);
for(const f of fields){
  const label=document.createElement('label');
  label.textContent=base.story&&f==='hl'?'Highlight name (empty = regular story)':base.story&&f==='x'?'Caption (shared across slides)':names[f]||f;
  const input=document.createElement(textAreas.has(f)||jsonFields.has(f)?'textarea':'input');
  if(input.tagName==='TEXTAREA')input.rows=4;
  if(boolFields.has(f)){
    input.type='checkbox';
    input.checked=!!obj[f];
  }else if(jsonFields.has(f)){
    input.value=JSON.stringify(obj[f]??(f==='effect'?{}:[]),null,2);
  }else{
    if(typeof obj[f]==='number'||f==='minTrust'||f==='maxStrain')input.type='number';
    input.value=listFields.has(f)?(obj[f]||[]).join(', '):obj[f]??'';
  }
  label.append(input);
  fieldsBox.append(label);
  input.oninput=()=>{
    if(jsonFields.has(f)){
      try {
        const value=JSON.parse(input.value);
        if(f==='effect' ? !value || Array.isArray(value) || typeof value!=='object' : !Array.isArray(value))throw Error();
        changes[f]=value;jsonErrors.delete(f);
      }catch{jsonErrors.add(f);}
      input.setAttribute('aria-invalid',String(jsonErrors.has(f)));
      status.textContent=jsonErrors.size?'Check the JSON in '+[...jsonErrors].join(', ')+'.':'';
    }else if(input.type==='checkbox')changes[f]=input.checked;
    else if(input.type==='number')changes[f]=input.value===''?null:Number(input.value);
    else if(listFields.has(f))changes[f]=input.value.split(',').map(s=>s.trim()).filter(Boolean);
    else changes[f]=input.value;
  };
}
if(musicPlaylist||musicProfile){
  const catalog=NS.list('playlists',item=>item.device===base.device)
    .flatMap(playlist=>(playlist.tracks||[]).map(track=>({playlist,track})));
  const labelFor=row=>{
    const song=musicPlaylist?row:catalog.find(({playlist,track})=>playlist.id===row.playlist&&track.id===row.track)?.track;
    return song?song.title+' · '+song.artist:row.id;
  };
  for(const field of musicPlaylist?['tracks']:['liked','recent']){
    fieldsBox.append(recordListEditor(field,obj[field]||[],catalog,labelFor,rows=>{changes[field]=rows;}));
  }
}
const localChanges={};
if(NS.catalog){
  for(const f of fields){
    const k=NS.catalog.key(obj,f),entry=NS.catalog.entries().get(k);
    if(!entry)continue;
    for(const lang of ['fr','es']){
      const label=document.createElement('label'),input=document.createElement('textarea');
      label.textContent=NS.catalog.labels[lang]+' — '+(names[f]||f)+(entry.stale.includes(lang)?' · review English change':'');
      input.lang=lang;input.rows=3;input.value=entry[lang];label.append(input);fieldsBox.append(label);
      input.oninput=()=>{(localChanges[f]??={})[lang]=input.value;};
    }
  }
}
let french=[];for(const f of fields.filter(f=>!NS.catalog?.key(obj,f)).filter(f=>['q','resumeLabel','pauseNote','revisit','x','label','body','title','sub','bio','name','subj','notes','note','ask','brief','desc','description','about'].includes(f)&&(typeof obj[f]==='string'||f==='about'&&t.forumUser)&&(obj[f]||musicPlaylist||t.forumUser||base.story&&f==='x')&&!musicTrack&&!musicEntry&&!(forumCommunity&&f==='name')&&!(t.forumUser&&f==='name'))){let label=document.createElement('label');label.textContent='French — '+(names[f]||f);let input=document.createElement('textarea');input.rows=3;input.value=inlineFr?(obj.fr?.[f]??obj[f]??''):(NS.M.frenchEdits?.[obj[f]]??window.NS_LOCALES?.fr?.[obj[f]]??obj[f]);label.append(input);fieldsBox.append(label);input.oninput=()=>{const hit=french.find(x=>x.f===f);if(hit)hit.value=input.value;else french.push({f,value:input.value});};}
if(!fields.length&&!imageFields.length)fieldsBox.textContent='Open the full record to edit this item.';
let uploaded={};for(const f of imageFields){const label=document.createElement('label');label.textContent=names[f]||'Replace '+f;const inp=document.createElement('input');inp.type='file';inp.accept='image/*';label.append(inp);images.append(label);inp.onchange=async()=>{if(!inp.files[0])return;pending=true;modal.querySelector('[data-save]').disabled=true;status.textContent='Reading picture…';try{uploaded[f]=await NS.author.imageFile(inp.files[0]);status.textContent='Picture ready to save';}catch(e){status.textContent='Could not read the image. Try JPEG or PNG.';}finally{pending=false;modal.querySelector('[data-save]').disabled=false;}};}
const close=()=>modal.remove();modal.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);if(t.seed&&base.story)modal.querySelector('[data-more]').hidden=true;modal.querySelector('[data-more]').onclick=()=>{close();ST.editKey(t.table+':'+t.id);document.body.classList.remove('st-phone');};
if(t.table==='convs'){
const add=document.createElement('button');add.type='button';add.textContent='Add message';fieldsBox.append(add);
add.onclick=()=>{const c=clone(rootRecord(t));const old=c.msgs||[];const m=isMsg?obj:old[old.length-1];const sender=m?.f||(c.members||[])[0];const time=m?.t||NS.dev(NS.S.active).now;if(!sender||!time){status.textContent='Use Full record to add a message with sender and date.';return;}const id='studio_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);const msg={id,f:sender,t:time,x:'New message'};const ix=isMsg?old.findIndex(x=>x.id===t.messageId)+1:old.length;c.msgs=old.slice();c.msgs.splice(ix,0,msg);commit({['convs/'+c.id]:c});close();open({...ref('convs',c.id,['msgs',ix]),messageId:id});};
if(isMsg){const del=document.createElement('button');del.type='button';del.textContent='Delete message';fieldsBox.append(del);del.onclick=()=>{const key='m:'+t.id+':'+t.messageId;const c=clone(rootRecord(t));if(JSON.stringify(NS.ST).includes(JSON.stringify(key))||c.msgs.some(m=>m.re===t.messageId)){status.textContent='This message may be referenced by evidence or replies. Keep its ID and edit its text instead.';return;}if(!window.confirm('Delete this message from the draft?'))return;c.msgs=c.msgs.filter(m=>m.id!==t.messageId);commit({['convs/'+c.id]:c});close();};}
}
modal.querySelector('[data-save]').onclick=()=>{if(pending||jsonErrors.size)return;const fresh=clone(rootRecord(t));let dest=objectAt(fresh,t.path);if(t.messageId){dest=fresh.msgs.find(m=>m.id===t.messageId);if(!dest){status.textContent='Message changed; reopen it.';return;}}
if(t.commentId){
  dest=fresh.comments?.find(comment=>comment.id===t.commentId);
  if(!dest){status.textContent='Comment changed; reopen it.';return;}
  if(Object.hasOwn(changes,'parent')&&!validateComment(fresh.comments,t.commentId,changes.parent)){status.textContent='Choose an existing parent outside this reply’s branch.';return;}
}
if(t.forumUser){
  fresh.users={...fresh.users};
  dest=Object.assign({},Object.hasOwn(fresh.users,t.forumUser)?fresh.users[t.forumUser]:null);
  fresh.users[t.forumUser]=dest;
}
if(t.musicId){dest=(fresh[t.musicField]||[]).find(m=>m.id===t.musicId);if(!dest){status.textContent='Music item changed; reopen it.';return;}}
if(forumCommunity&&Object.hasOwn(changes,'name')&&!/^[a-zA-Z0-9_]{3,21}$/.test(changes.name)){
  status.textContent='Use 3–21 letters, digits or underscores for the community name.';
  return;
}
if(t.type && (!dest || JSON.stringify(dest)!==JSON.stringify(obj))){status.textContent='This branch changed. Reopen it before editing.';return;}
Object.assign(dest,changes);const records={};if(inlineFr&&french.length){dest.fr={...dest.fr};for(const item of french)dest.fr[item.f]=item.value;records[t.table+'/'+t.id]=fresh;}for(const [f,url] of Object.entries(uploaded)){if(f==='postImage'){const p=clone(rec('photos',t.photo));if(!p)continue;p.id='p_studio_'+t.id+'_'+t.index;p.device='world';p.src=url;delete p.pending;p.studioReplaced=true;fresh.imgs[t.index]=p.id;records['photos/'+p.id]=p;}else if(f==='wallpaper'){fresh.wallpaper={...fresh.wallpaper,img:url};}else{dest[f]=url;if(t.table==='photos'){delete dest.pending;dest.studioReplaced=true;}}}
if(photoEditor&&!photoEditor.apply(fresh,records))return;
if(t.seed&&fresh.story&&!(fresh.imgs||[]).length&&!fresh.x?.trim()){status.textContent='Add at least one photo or caption before saving.';return;}
if(Object.keys(changes).length||Object.keys(uploaded).length||photoEditor?.dirty||t.seed&&fresh.story)records[t.table+'/'+t.id]=fresh;
if(!inlineFr&&!musicTrack&&!musicEntry&&(french.length||Object.keys(changes).some(f=>!NS.catalog?.key(obj,f)&&typeof obj[f]==='string'&&(NS.M.frenchEdits?.[obj[f]]!==undefined||window.NS_LOCALES?.fr?.[obj[f]]!==undefined)))){const meta=clone(NS.M);meta.frenchEdits={...meta.frenchEdits};for(const f of Object.keys(changes)){if(NS.catalog?.key(obj,f))continue;const original=obj[f];if(typeof original==='string'&&typeof changes[f]==='string'&&changes[f]!==original){const translation=meta.frenchEdits[original]??window.NS_LOCALES?.fr?.[original];if(translation!==undefined)meta.frenchEdits[changes[f]]=translation;}}for(const item of french)meta.frenchEdits[changes[item.f]??obj[item.f]]=item.value;records['meta/'+meta.id]=meta;}
if(NS.catalog){
  for(const f of new Set([...Object.keys(changes),...Object.keys(localChanges)])){
    const k=NS.catalog.key(obj,f),entry=NS.catalog.entries().get(k);
    if(!entry)continue;
    const meta=records['meta/main']??=clone(NS.M);
    const edits=(meta.localizedEdits??={})[k]??={};
    for(const code of ['fr','es']){
      const text=localChanges[f]?.[code];
      if(text!==undefined){
        if(!text.trim()){status.textContent='A translation cannot be blank.';return;}
        edits[code]={source:dest[f],value:text};
      }else if(changes[f]!==undefined&&!edits[code]&&entry[code])edits[code]={source:entry.en,value:entry[code]};
    }
  }
}
if(t.type==='line' && changes.x && NS.S.iv?.[t.id]){
  for(const entry of NS.S.iv[t.id].log)if(entry.w===obj.w && entry.x===obj.x){entry.x=changes.x;if(changes.w)entry.w=changes.w;}
}
if(Object.keys(records).length)commit(records);close();notify('Draft updated');};
}
function addStory(){
  if(NS.D().app!=='glimpse')return notify('Open Instagram to add a story');
  const currentStory=storyTarget(document.querySelector('#os .story .simg'));
  const existing=currentStory&&rootRecord(currentStory), route=NS.ui.route();
  const profile=existing?rec('profiles',existing.by):route?.v==='profile'?rec('profiles',route.id):NS.list('profiles',p=>p.app==='glimpse'&&p.char===NS.dev(NS.S.active).owner)[0];
  if(!profile||profile.app!=='glimpse')return notify('Open the Instagram profile first');
  const id=NS.uid('po_studio_story');
  const seed={id,app:'glimpse',by:profile.id,story:true,t:existing?.t||NS.socialNow(NS.S.active),x:'',imgs:[]};
  // A new slide set created inside a highlight inherits its visibility conditions.
  if(existing)for(const k of ['hl','req','archived','deleted','delReq'])if(existing[k]!==undefined)seed[k]=clone(existing[k]);
  open({table:'posts',id,path:[],seed});
}
let bar;
function movableToolbar(){
  const grip=bar.querySelector('[data-wi-grip]');
  const mobile=()=>window.matchMedia('(max-width:820px)').matches;
  const bounds=()=>({w:window.visualViewport?.width||document.documentElement.clientWidth,h:window.visualViewport?.height||document.documentElement.clientHeight});
  let drag=null, moved=false, placed=false;
  const positionKey='wkpj-writer-toolbar-'+(mobile()?'mobile':'desktop');
  let saved;try{saved=JSON.parse(localStorage.getItem(positionKey)||'null');}catch{}
  function clamp(x,y){
    const {w,h}=bounds(), r=bar.getBoundingClientRect();
    bar.style.left=Math.max(8,Math.min(x,w-r.width-8))+'px';
    bar.style.top=Math.max(8,Math.min(y,h-r.height-8))+'px';
    bar.style.right='auto';bar.style.bottom='auto';bar.style.transform='none';
    placed=true;
  }
  function fit(){
    if(!bar.getClientRects().length)return;
    if(!placed&&saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){clamp(saved.x,saved.y);return;}
    if(!placed)return;
    const r=bar.getBoundingClientRect();clamp(r.left,r.top);
  }
  function setCollapsed(value){
    const r=bar.getBoundingClientRect();
    bar.classList.toggle('wi-collapsed',value);
    grip.setAttribute('aria-expanded',String(!value));
    grip.textContent=value?'✎ Writer ▾':'⠿ Writer ▴';
    if(r.width&&placed)clamp(r.left,r.top);
  }
  grip.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const r=bar.getBoundingClientRect();moved=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};
    grip.setPointerCapture(e.pointerId);
  });
  grip.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved&&Math.hypot(dx,dy)<6)return;
    moved=true;clamp(drag.left+dx,drag.top+dy);
  });
  function stop(e){if(drag?.id!==e.pointerId)return;drag=null;if(moved){const r=bar.getBoundingClientRect();saved={x:r.left,y:r.top};try{localStorage.setItem(positionKey,JSON.stringify(saved));}catch{}}}
  grip.addEventListener('pointerup',stop);grip.addEventListener('pointercancel',stop);grip.addEventListener('lostpointercapture',stop);
  grip.addEventListener('click',e=>{
    if(moved&&e.detail!==0){moved=false;return;}
    moved=false;setCollapsed(!bar.classList.contains('wi-collapsed'));
  });
  bar.addEventListener('click',e=>{
    if(mobile()&&e.target.closest('[data-mode],[data-screen],[data-studio],[data-photo-review],[data-add-story]'))setCollapsed(true);
  });
  bar.querySelector('[data-phone]').addEventListener('change',()=>{if(mobile())setCollapsed(true);});
  window.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('resize',fit);
  new MutationObserver(fit).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.body.classList.add('wi-toolbar-ready');
  if(!mobile())setCollapsed(false);
  requestAnimationFrame(fit);
}
// Private visual overlay. Derive flags from current records and original URLs, never
// from rendered resolution or player evidence state. A draft replacement clears its flag.
let flagFrame=0, flagStory=null, flagSources=new Map();
function sourceFlags(){
  if(flagStory===NS.ST)return flagSources;
  flagStory=NS.ST;flagSources=new Map();
  for(const p of NS.list('photos')){
    const flag=NS.author.photoReview(p);
    if(flag&&!NS.author.photoUnused(p)){const src=h.photoUrl(p.id);if(src)flagSources.set(src,flag);}
  }
  for(const table of ['characters','contacts','profiles','convs']){
    for(const entry of NS.list(table))for(const field of ['portrait','avatar','banner']){
      const flag=NS.author.imageReview(entry[field]),src=flag&&NS.safeUrl(entry[field]);
      if(src)flagSources.set(src,flag);
    }
  }
  for(const d of NS.list('devices')){
    const flag=NS.author.imageReview(d.wallpaper?.img),src=flag&&NS.safeUrl(d.wallpaper.img);
    if(src)flagSources.set(src,flag);
  }
  return flagSources;
}
function paintPhotoFlags(){
  flagFrame=0;
  const os=document.getElementById('os');if(!os)return;
  const enabled=NS.author.photoFlags;
  const sources=enabled?sourceFlags():new Map();
  for(const el of os.querySelectorAll('img,[style*="background-image"],[data-w-photo-status]')){
    let flag='';
    if(enabled){
      const action=el.getAttribute('data-a'),id=el.getAttribute('data-id');
      if(['photo','openPhoto','openPhotoSheet'].includes(action)&&id)flag=NS.author.photoReview(rec('photos',id));
      if(!flag&&el.tagName==='IMG')flag=sources.get(el.getAttribute('src'));
      if(!flag&&el.style.backgroundImage){
        // The detail worker can add a reconstructed layer ahead of the original.
        const urls=el.style.backgroundImage.matchAll(/url\(["']?(.*?)["']?\)(?=,|$)/g);
        for(const m of urls){flag=sources.get(m[1]);if(flag)break;}
      }
    }
    if(flag){el.dataset.wPhotoStatus=flag;el.setAttribute('aria-description',NS.author.reviewLabel(flag));}
    else if(el.hasAttribute('data-w-photo-status')){delete el.dataset.wPhotoStatus;el.removeAttribute('aria-description');}
  }
}
function schedulePhotoFlags(){if(!flagFrame)flagFrame=requestAnimationFrame(paintPhotoFlags);}
NS.author.refreshPhotoFlags=schedulePhotoFlags;
function update(){if(!bar)return;bar.querySelector('[data-mode]').textContent=editing?'Done editing':'Edit on phone';bar.querySelector('[data-undo]').disabled=!undo.length;bar.querySelector('[data-redo]').disabled=!redo.length;document.body.classList.toggle('wi-editing',editing);}
function toggle(){editing=!editing;update();if(editing){NS.preview.all=true;document.body.classList.add('st-phone');if(!document.querySelector('#os .story .simg')){if(NS.D().app)NS.ui.rerender();else NS.ui.renderAll();}NS.ui.fit();notify('Tap the item you want to edit');}}
const init=ST.init;ST.init=function(){
  init.apply(this,arguments);if(bar||!NS.canEdit)return;
  bar=document.createElement('div');bar.id='wi-bar';bar.classList.add('wi-collapsed');
  bar.innerHTML='<button data-wi-grip aria-expanded="false" aria-label="Writer tools, tap to open or drag to move">✎ Writer ▾</button><select data-phone aria-label="Choose phone"></select><button data-studio>Studio</button><button data-full-story>Full Story</button><button data-photo-review title="Red = missing; amber = replace / HD">Photo review</button><button data-mode>Edit on phone</button><button data-undo>Undo</button><button data-redo>Redo</button><button data-screen>Edit screen</button><button data-add-story hidden>Add story</button>';
  if(NS.catalog){
    const button=document.createElement('button');
    button.dataset.translations='';button.textContent='Full Story / Translations';button.onclick=openTranslations;
    bar.querySelector('[data-screen]').after(button);
  }
  document.body.append(bar);
  movableToolbar();
  const phones=bar.querySelector('[data-phone]');
  const syncPhones=()=>{phones.replaceChildren(...NS.list('devices').sort((a,b)=>(a.order||0)-(b.order||0)).map(d=>new Option(d.short||d.label,d.id)));phones.value=NS.S.active;bar.querySelector('[data-add-story]').hidden=NS.D().app!=='glimpse';};
  syncPhones();NS.on('view',syncPhones);
  phones.onchange=()=>{NS.preview.all=true;document.body.classList.add('st-phone');NS.ui.switchDevice(phones.value,()=>{syncPhones();NS.ui.fit();});};
  bar.querySelector('[data-full-story]').onclick=openTranslations;
  bar.querySelector('[data-studio]').onclick=()=>{if(document.body.classList.contains('st-phone'))ST.open();else{document.body.classList.add('st-phone');NS.ui.fit();}};
  bar.querySelector('[data-mode]').onclick=toggle;
  bar.querySelector('[data-photo-review]').onclick=()=>ST.openPhotoReview();
  const phoneRoot=document.getElementById('os');
  if(phoneRoot)new MutationObserver(schedulePhotoFlags).observe(phoneRoot,{childList:true,subtree:true,attributes:true,attributeFilter:['src','style']});
  NS.on('view',schedulePhotoFlags);
  schedulePhotoFlags();
  bar.querySelector('[data-undo]').onclick=()=>history(undo,redo);
  bar.querySelector('[data-redo]').onclick=()=>history(redo,undo);
  bar.querySelector('[data-screen]').onclick=()=>open(current());
  bar.querySelector('[data-add-story]').onclick=addStory;
  document.body.classList.add('st-phone');NS.ui.fit();update();
};
document.addEventListener('click',e=>{if(document.getElementById('wi-dialog')||!editing||!NS.preview.studio||!e.target.closest('#os')||e.target.closest('#layer,.dlg,.nav,.phone-back,.socbar,.homebar,[data-a="restart"],[data-a="back"],[data-a="phoneBack"],[data-a="tab"],[data-a="openApp"],[data-a="switcher"]'))return;if(e.target.closest('[data-a="story"],.story .shd,.story .sbars'))return;const t=target(e.target);if(!t)return;e.preventDefault();e.stopImmediatePropagation();open(t);},true);
const style=document.createElement('style');style.id='writer-inline-style';style.textContent='#wi-bar{display:none;position:fixed;z-index:10001;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);gap:5px;padding:6px;border:1px solid #ffffff35;border-radius:16px;background:#202124ed;color:white;box-shadow:0 6px 25px #0005;white-space:nowrap}body.studio-on #wi-bar{display:flex}#wi-bar{max-width:calc(100vw - 16px);flex-wrap:wrap;justify-content:center;white-space:normal}#wi-bar select{border:1px solid #ffffff35;border-radius:10px;background:#303238;color:white;font:600 13px system-ui;padding:9px;max-width:150px}#wi-bar button,#wi-dialog button{border:0;border-radius:10px;padding:10px;background:#43454b;color:white;font:600 13px system-ui;cursor:pointer}#wi-bar button:disabled{opacity:.35}#wi-bar [data-mode],#wi-dialog [data-save]{background:#1967d2}#wi-dialog{position:fixed;inset:0;z-index:10002;background:#0006;display:grid;place-items:center;padding:12px;font:15px system-ui;color:#eee}#wi-dialog section{width:min(440px,100%);max-height:85dvh;overflow:auto;background:#202124;border:1px solid #53565b;border-radius:20px;padding:15px;box-shadow:0 15px 60px #0008}#wi-dialog header,#wi-dialog footer{display:flex;gap:8px;align-items:center;justify-content:space-between}#wi-dialog .wi-info{font-size:12px;color:#aab1bb;margin:6px 0 12px;overflow-wrap:anywhere}#wi-dialog label{display:block;font-size:13px;font-weight:600;margin:12px 0}#wi-dialog input,#wi-dialog textarea{display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #666;background:#303238;color:white;border-radius:9px;font:16px system-ui;box-sizing:border-box}#wi-dialog .wi-status{font-size:13px;margin:9px 0;color:#a8cdfb}#wi-dialog .wi-order{border:1px solid #666;border-radius:8px;margin:12px 0;padding:8px}#wi-dialog .wi-order-row{display:flex;align-items:center;gap:4px;padding:4px 0}#wi-dialog .wi-order-row span{flex:1;min-width:0;overflow-wrap:anywhere}#wi-dialog .wi-order-row button:disabled{opacity:.35}#wi-dialog .wi-photo-row{flex-wrap:wrap;border-bottom:1px solid #ffffff20;padding:8px 0}#wi-dialog .wi-photo-row img{width:64px;height:64px;object-fit:cover;border-radius:8px}#wi-dialog .wi-photo-actions{display:flex;flex-wrap:wrap;gap:4px}#wi-dialog .wi-photo-row button{padding:7px}#wi-dialog .wi-photo-row input[hidden]{display:none}#wi-dialog .wi-post-photos p{font-size:13px;color:#aab1bb}#wi-dialog input[type=checkbox]{width:auto;margin:8px 0}#wi-dialog select{max-width:100%;margin:8px 5px 8px 0}.wi-editing #os [data-w-record],.wi-editing #os [data-lp],.wi-editing #os [data-w-contact],.wi-editing #os [data-w-profile]{cursor:crosshair}';
style.textContent += `
body.studio-on #wi-bar{border-radius:23px;background:linear-gradient(112deg,#302c28ed,#1c1c22ed);box-shadow:inset 0 1px 0 #fff3,0 6px 26px #19111942;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
body.studio-on #wi-bar :is(button,select){border-radius:16px;transition:transform .16s ease}
body.studio-on #wi-bar button:active{transform:scale(.97)}
body.studio-on #wi-bar [data-wi-grip]{background:#42382f;color:#ffd9ad}
#wi-bar [data-wi-grip]{display:block;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}\n#wi-bar [data-wi-grip]:active{cursor:grabbing}\n#wi-bar.wi-collapsed>:not([data-wi-grip]){display:none!important}\n#wi-bar{width:max-content;max-height:calc(100dvh - 16px);overflow-y:auto}
@media(max-width:820px){
  body.wi-toolbar-ready .st-floater{display:none!important}
  body.studio-on:not(.st-phone) #wi-bar{display:none}
  #wi-bar{left:auto;right:8px;bottom:max(116px,calc(env(safe-area-inset-bottom) + 108px));transform:none;width:max-content;max-width:min(320px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow-y:auto;justify-content:flex-start;align-items:center}
  #wi-bar [data-wi-grip]{display:block;touch-action:none;user-select:none;-webkit-user-select:none;min-height:44px;background:#303238;cursor:grab}
  #wi-bar:not(.wi-collapsed) [data-wi-grip]{flex:1 0 100%;text-align:left}
  #wi-bar.wi-collapsed{padding:3px}
  #wi-bar.wi-collapsed>:not([data-wi-grip]){display:none!important}
  #wi-bar button,#wi-bar select{min-height:44px}
  #wi-bar [hidden]{display:none!important}
}
`;
style.textContent += `
body.studio-on #os [data-w-photo-status="review"]{outline:3px solid #ffbc39!important;outline-offset:-3px!important}
body.studio-on #os [data-w-photo-status="missing"]{outline:3px solid #ff4d55!important;outline-offset:-3px!important}
body.studio-on #wi-bar [data-photo-review]{background:#604415;color:#ffe1a0}
`;
document.head.append(style);
})(window.NS);
