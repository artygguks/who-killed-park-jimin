/* Exercise the actual shell dialog and restart callbacks with an isolated DOM fixture. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/os.js'),'utf8');
const start=source.indexOf('function closeLayer()'),end=source.indexOf('  ui.sheet = function',start);
assert.ok(start>=0&&end>start,'dialog source anchors');
const timers=[];let resets=0,reloads=0,language='en';
const layer={children:[],querySelector(sel){return sel==='.dlg'?this.children[0]:null;},
  querySelectorAll(sel){return sel==='.on'?this.children.filter(n=>n.classList.contains('on')):[];}};
Object.defineProperty(layer,'innerHTML',{set(html){
  this.children.forEach(n=>n.parentNode=null);
  const classes=new Set(),handlers={};
  const dialog={parentNode:this,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},
    remove(){this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;},
    querySelector(){return null;}};
  dialog.buttons=[...html.matchAll(/<button class="([^"]*)" data-i="(\d+)">([^<]+)<\/button>/g)].map(m=>({
    dataset:{i:m[2]},label:m[3],addEventListener(type,fn){handlers[m[2]]=fn;},click(){handlers[m[2]]({stopPropagation(){}});}
  }));
  this.children=[dialog];
}});
const ui={},ctx={NS:{language:()=>language,resetGame(){resets++;}},ui,els:{layer},esc:s=>String(s),
  $:(sel,root)=>root.querySelector(sel),$$:(sel,root)=>sel==='.bts button'?root.buttons:root.querySelectorAll(sel),
  requestAnimationFrame:fn=>fn(),setTimeout:fn=>timers.push(fn),location:{reload(){reloads++;}}};
vm.runInNewContext(source.slice(start,end),ctx);
const flush=()=>{while(timers.length)timers.shift()();};
for(const [lang,cancel,restart] of [['en','Cancel','Restart'],['fr','Annuler','Recommencer']]){
  language=lang;ui.confirmRestart();
  let first=layer.children[0];assert.equal(first.classList.contains('on'),true);
  assert.equal(first.buttons[0].label,cancel);assert.equal(first.buttons[1].label,restart);
  first.buttons[0].click();assert.equal(first.classList.contains('on'),false);
  assert.equal(resets,0);assert.equal(reloads,0);
  // Reopening while the old alert fades must not clear the new alert.
  ui.confirmRestart();const second=layer.children[0];flush();assert.equal(layer.children[0],second);
  second.buttons[0].click();flush();assert.equal(layer.children.length,0);
}
ui.confirmRestart();layer.children[0].buttons[1].click();flush();
assert.equal(resets,1);assert.equal(reloads,1);assert.equal(layer.children.length,0);
console.log('Restart dialogs: both languages, Cancel without reset, reopen during fade, confirmed restart passed.');
