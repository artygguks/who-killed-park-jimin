
/* apps.js — functional iOS-style apps reading from the story database */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc, h = NS.h, ui = NS.ui, $ = NS.$, $$ = NS.$$;
  var A = NS.apps;

  // A blocked control should explain its own action, not pretend every button sends a message.
  function blockedFeedback(kind) {
    var fr = NS.language() === 'fr', recovered = NS.S.active !== NS.mainDev();
    var messages = {
      edit: ['You can’t edit these messages.', 'Tu ne peux pas modifier ces messages.'],
      compose: recovered ? ['You can’t start a conversation from a recovered phone.', 'Tu ne peux pas commencer une conversation depuis un téléphone récupéré.'] : ['You can’t start a new conversation right now. Keep investigating.', 'Tu ne peux pas commencer de nouvelle conversation pour le moment. Poursuis ton enquête.'],
      send: ['You can’t send messages from a recovered phone.', 'Tu ne peux pas envoyer de messages depuis un téléphone récupéré.'],
      attach: ['You can’t add attachments here. Save evidence to report your findings.', 'Tu ne peux pas ajouter de pièces jointes ici. Enregistre les preuves pour transmettre tes conclusions.'],
      draft: ['You can read this recovered draft, but you can’t edit or send it.', 'Tu peux lire ce brouillon récupéré, mais tu ne peux ni le modifier ni l’envoyer.'],
      call: recovered ? ['You can’t make calls from a recovered phone.', 'Tu ne peux pas passer d’appels depuis un téléphone récupéré.'] : ['You can’t make a call right now. Keep investigating.', 'Tu ne peux pas passer d’appel pour le moment. Poursuis ton enquête.'],
      profile: ['You can’t edit this recovered profile.', 'Tu ne peux pas modifier ce profil récupéré.'],
      post: ['You can’t publish posts from this recovered account.', 'Tu ne peux pas publier depuis ce compte récupéré.'],
      story: ['You can’t add a story or highlight to this recovered account.', 'Tu ne peux pas ajouter de story ou de story à la une sur ce compte récupéré.'],
      share: ['You can’t share this profile from the recovered account.', 'Tu ne peux pas partager ce profil depuis le compte récupéré.'],
      camera: ['The camera is unavailable in this recovered copy.', 'L’appareil photo est indisponible dans cette copie récupérée.'],
      settings: ['You can’t change this account’s settings.', 'Tu ne peux pas modifier les paramètres de ce compte.'],
      unavailable: ['This feature isn’t available in the recovered copy.', 'Cette fonctionnalité est indisponible dans la copie récupérée.']
    };
    var pair = messages[kind] || messages.unavailable;
    ui.toast(NS.copy ? NS.copy(...pair) : pair[fr ? 1 : 0]);
  }

  function devHas(devId, rec) { if (!rec.device) return true; return Array.isArray(rec.device) ? rec.device.indexOf(devId) >= 0 : rec.device === devId; }
  function items(table, devId, extra) { return NS.list(table, function (r) { return devHas(devId, r) && NS.visible(r, devId) && (!extra || extra(r)); }); }
  NS.items = items;
  function byT(a, b) { return (a.t || a.start || '').localeCompare(b.t || b.start || ''); }
  function byTd(a, b) { return -byT(a, b); }
  function big(title, sub) { return '<div class="ltitle">' + esc(title) + '</div>' + (sub ? '<div class="lsub">' + esc(sub) + '</div>' : ''); }
  function view(inner, opts) { opts = opts || {}; return '<div class="view' + (opts.grouped ? ' grouped' : '') + (opts.cls ? ' ' + opts.cls : '') + '"' + (opts.bottom ? ' data-bottom="1"' : '') + '>' + inner + '</div>'; }
  NS.view = view; NS.big = big;
  function rowBtn(o) {
    return '<button class="row' + (o.cls ? ' ' + o.cls : '') + '"' + (o.a ? ' data-a="' + o.a + '"' : '') + (o.data || '') + (o.lp ? h.lp(o.lp) : '') + '>' + (o.lead || '') + '<span class="rb"><span class="rt">' + (o.titleHtml || esc(o.title || '')) + '</span>' + (o.sub ? '<span class="rs">' + esc(o.sub) + '</span>' : '') + '</span>' + (o.val !== undefined || o.chev !== false ? '<span class="rv">' + (o.valHtml || esc(o.val || '')) + (o.chev === false ? '' : NS.ic.chev) + '</span>' : '') + '</button>';
  }
  NS.rowBtn = rowBtn;
  function dataR(o) { return ' data-r=\'' + esc(JSON.stringify(o)) + '\''; }
  NS.dataR = dataR;
  function pushFrom(el) { ui.push(JSON.parse(el.dataset.r)); }
  function iconSq(svg, col) { return '<span class="sq" style="background:' + col + '">' + svg + '</span>'; }
  function searchIndex(fields, limit) {
    var original = NS.norm(fields.join(' ')).slice(0, limit);
    var localized = NS.norm(fields.map(NS.tr).join(' ')).slice(0, limit);
    return original === localized ? original : original + ' ' + localized;
  }

  /* ======================== shared audio player ======================== */
  var P = NS.player = { cur: null };
  function spokenLine(line) {
    // The interview asks for a version; the final text asks for a report.
    if (line === 'The true one.') return {fr:'La vraie.',es:'La de verdad.'}[NS.language()] || line;
    return NS.tr(line);
  }
  function waveBars(id, count) {
    var values=NS.rec('audio',id)?.waveform || [];
    return Array.from({length:count},function(_,i){
      var a=Math.floor(i*values.length/count), b=Math.max(a+1,Math.floor((i+1)*values.length/count));
      var height=values.length?Math.max.apply(null,values.slice(a,b)):12;
      return '<i style="height:'+height+'%"></i>';
    }).join('');
  }
  P.dur = function(a) {
    if(!a)return 0;
    var lines=a.lines||[];
    return a.dur || (lines.length?Math.ceil(lines[lines.length-1].s+5):0);
  };
  NS.audioUrl = function(src) {
    if(/^https?:$/.test(location.protocol) && /^media\/[a-z0-9_-]+\.(mp3|m4a|wav|ogg|mp4)$/i.test(src||''))return src;
    return NS.safeUrl(src);
  };

  function timedPages(line,end) {
    return window.NSCaptions.schedule(line.s,end,spokenLine(line.x));
  }
  P.playbackRates = Object.freeze([1,.85,.75,1.25,1.5,1.75,2]);
  P.savedPlaybackRate = function() {
    var rate=Number(NS.S.settings.playbackRate);
    return P.playbackRates.includes(rate)?rate:1;
  };
  function savedPlaybackRate() { return P.savedPlaybackRate(); }
  function applyPlaybackRate(media,rate) {
    media.defaultPlaybackRate=rate;
    media.playbackRate=rate;
    media.preservesPitch=true;
  }
  /* No recording in the case file yet: the transcript stands in for it, and reading it counts as hearing it. */
  function transcriptBody(a) {
    return '<div class="memo-notice">'+NS.ic.doc+'<span><b>'+esc(NS.tr('Transcript'))+'</b>'+esc(NS.tr(a.kind==='interview'?'The interview recording is not in the case file yet.':'The audio file is not in the case file yet.'))+'</span></div>'+
      '<div class="tx tx-open">'+(a.lines||[]).map(function(l,i){
        return '<div data-i="'+i+'"><span>'+NS.dur(l.s)+'</span><p style="margin:0"><b>'+esc(NS.char(l.who).name||l.who||'')+'</b>'+esc(spokenLine(l.x))+'</p></div>';
      }).join('')+'</div>';
  }
  function trackBody(a) {
    if(!NS.audioUrl(a.src))return transcriptBody(a);
    var url=NS.audioUrl(a.src),isArchive=a.trackType==='archive';
    var credit=NS.tr(a.credit||'Recorded audio · subtitles from the case file');
    return '<audio class="memo-media" preload="none" playsinline></audio>'+
      '<div class="wave" data-a="pSeek" role="slider" tabindex="0" aria-label="'+esc(NS.tr('Recording position'))+'" aria-valuemin="0" aria-valuemax="'+P.dur(a)+'" aria-valuenow="0">'+waveBars(a.id,64)+'<span class="ph" style="left:0"></span></div>'+
      '<div class="ptimes"><span class="pc">0:00</span><span class="pr">-'+NS.dur(P.dur(a))+'</span></div>'+
      '<div class="pctl"><button data-a="pBack" aria-label="'+esc(NS.tr('Back 15 seconds'))+'">'+NS.ic.back15+'</button>'+
      '<button class="pp" data-a="pToggle" aria-label="'+esc(NS.tr('Play'))+'">'+NS.ic.play+'</button>'+
      '<button data-a="pFwd" aria-label="'+esc(NS.tr('Forward 15 seconds'))+'">'+NS.ic.fwd15+'</button></div>'+
      '<label class="memo-speed">'+esc(NS.tr('Playback speed'))+
      '<select aria-label="'+esc(NS.tr('Playback speed'))+'">'+
      P.playbackRates.map(rate=>'<option value="'+rate+'"'+(savedPlaybackRate()===rate?' selected':'')+'>'+
        (NS.language()==='en'?(rate===1.5?'1.50':String(rate)):(rate===1.5?'1,50':String(rate).replace('.',',')))+'×</option>').join('')+'</select></label>'+
      '<button class="memo-unmute" data-a="pUnmute" hidden>'+esc(NS.tr('Turn sound on'))+'</button>'+
      '<div class="memo-status" role="status"></div><div class="memo-recovery" hidden>'+
      (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(NS.tr('Open the audio file'))+'</a>':'')+'</div>'+
      '<div class="subs"><div class="who">'+esc(NS.tr(isArchive?'Live broadcast':a.subHead||'SUBTITLES'))+'</div>'+
      '<div class="sx">'+esc(NS.tr('Press play. Subtitles appear here.'))+'</div></div>'+
      '<p class="memo-credit">'+esc(credit)+'</p>'+
      '<button class="row memo-transcript" data-a="pTx" aria-expanded="false"><span class="rb"><span class="rt">'+
      esc(NS.tr(isArchive?'About this clip':a.kind==='interview'?'Read the interview':'Show full dialogue'))+'</span></span></button><div class="tx" hidden>'+
      (a.lines||[]).map(function(l,i){
        return '<div data-i="'+i+'"><span>'+NS.dur(l.s)+'</span><p style="margin:0"><b>'+
          esc(NS.char(l.who).name||l.who||'')+'</b>'+esc(spokenLine(l.x))+'</p></div>';
      }).join('')+'</div>';
  }
  P.available = function(a) { return !!a && (NS.preview.all || (NS.has('heard:'+a.id) || NS.visible(a,a.device))); };
  P.html = function(aid,opts) {
    var a=NS.rec('audio',aid);
    if(!P.available(a))return h.empty('Recording unavailable');
    return '<div class="player" data-aid="'+esc(aid)+'"'+h.lp('audio:'+aid)+'>'+
      (opts?.noTitle?'':'<h3>'+esc(a.title)+'</h3><div class="pm">'+esc([(NS.field?NS.field(a,'place'):a.place),a.t?NS.fullDate(a.t)+' · '+NS.hm(a.t):''].filter(Boolean).join(' · '))+'</div>')+
      '<div class="memo-body">'+trackBody(a)+'</div></div>';
  };
  function mediaVolume() {
    var s=NS.S.settings;
    return {muted:!!s.mute || s.vol===0,volume:Number.isFinite(s.vol)?Math.max(0,Math.min(1,s.vol)):.55};
  }
  function setMediaVolume(media) {
    var v=mediaVolume();
    media.muted=v.muted; media.volume=v.volume;
  }
  P.syncVolume = function () {
    var v=mediaVolume();
    document.querySelectorAll('.memo-unmute').forEach(button=>button.hidden=!v.muted);
    if(P.cur)setMediaVolume(P.cur.media);
  };
  function active(root) {return P.cur && P.cur.root===root;}
  function playIcon(root,on) {
    var button=root.querySelector('.pp');
    button.innerHTML=on?NS.ic.pause:NS.ic.play;
    button.setAttribute('aria-label',NS.tr(on?'Pause':'Play'));
  }
  P.stop=function() {
    var st=P.cur;if(!st)return;
    P.cur=null;
    cancelAnimationFrame(st.frame||0);
    var root=st.root;
    if(!st.media.seeking && st.media.readyState>0 && st.pendingSeek===null)root._pos=st.media.currentTime;
    st.media.pause();
    playIcon(root,false);
    root.querySelector('.memo-status').textContent='';
    ui.island(null);
  };
  P.stopWithin=function(container){if(P.cur && container.contains(P.cur.root))P.stop();};
  ui.stopAudio=P.stop;
  function markHeard(root){NS.flag('heard:'+root.dataset.aid);}
  P.bind=function(root){
    if(!root)return;
    var a=NS.rec('audio',root.dataset.aid);
    if(!a)return;
    var media=root.querySelector('.memo-media');
    if(!media){markHeard(root);return;}
    var wave=root.querySelector('.wave'),bars=wave.querySelectorAll('i');
    if(root._boundMedia===media)return;
    root._boundMedia=media;
    var speed=root.querySelector('.memo-speed select');
    applyPlaybackRate(media,savedPlaybackRate());
    speed.addEventListener('change',function(){
      NS.S.settings.playbackRate=Number(speed.value);
      NS.save();
      var rate=savedPlaybackRate();
      document.querySelectorAll('.player .memo-speed select').forEach(other=>{
        other.value=String(rate);
        applyPlaybackRate(other.closest('.player').querySelector('.memo-media'),rate);
      });
    });
    var playhead=wave.querySelector('.ph'), elapsed=root.querySelector('.pc'), remaining=root.querySelector('.pr');
    var who=root.querySelector('.who'),sub=root.querySelector('.sx'),status=root.querySelector('.memo-status'),recovery=root.querySelector('.memo-recovery');
    var tx=root.querySelectorAll('.tx [data-i]'),lines=a.lines||[],lastCue=-2,lastPage=-2;
    var pages=lines.map((l,i)=>timedPages(l,lines[i+1]?.s||P.dur(a)));
    root._pos=root._pos||0;
    var duration=()=>Number.isFinite(media.duration)&&media.duration>0?media.duration:P.dur(a);
    function paint(seconds,showCaption) {
      var end=duration(),sec=Math.max(0,Math.min(end,seconds||0)),progress=end?sec/end:0;
      elapsed.textContent=NS.dur(sec);remaining.textContent='-'+NS.dur(Math.max(0,end-sec));
      playhead.style.left=progress*100+'%';
      wave.setAttribute('aria-valuenow',String(Math.round(sec)));
      wave.setAttribute('aria-valuetext',NS.dur(sec)+' / '+NS.dur(end));
      bars.forEach((bar,i)=>bar.classList.toggle('p',i/bars.length<progress));
      if(!showCaption)return;
      var index=-1;
      for(var i=0;i<lines.length && lines[i].s<=sec+.025;i++)index=i;
      var page=0,all=pages[index]||[];
      while(page+1<all.length && all[page+1].time<=sec+.025)page++;
      if(index===lastCue && page===lastPage)return;
      if(index!==lastCue){
        var line=lines[index];
        who.textContent=line?(NS.char(line.who).name||line.who||''):NS.tr('SUBTITLES');
        tx.forEach((row,i)=>row.classList.toggle('cur',i===index));
      }
      lastCue=index;lastPage=page;
      sub.textContent=all[page]?.text||'';
    }
    function failed(){
      if(!active(root) || P.cur.media!==media)return;
      P.stop();
      status.textContent=NS.tr('The audio couldn’t play. Tap Play to try again.');
      recovery.hidden=false;
    }
    media.addEventListener('error',failed);
    media.addEventListener('loadedmetadata',function(){
      if(root._boundMedia!==media)return;
      applyPlaybackRate(media,savedPlaybackRate());
      wave.setAttribute('aria-valuemax',String(duration()));
      if(active(root) && P.cur.pendingSeek!==null){
        var requested=P.cur.pendingSeek;P.cur.pendingSeek=null;
        if(requested>0)media.currentTime=Math.min(requested,Math.max(0,duration()-.01));
      }
    });
    media.addEventListener('playing',function(){
      if(!active(root))return;
      var state=P.cur,lastDraw=-100;
      status.textContent='';playIcon(root,true);
      cancelAnimationFrame(state.frame||0);
      function tick(now){
        if(P.cur!==state || media.paused)return;
        if(!media.seeking && state.pendingSeek===null && now-lastDraw>=55){
          root._pos=media.currentTime;paint(root._pos,true);lastDraw=now;
        }
        state.frame=requestAnimationFrame(tick);
      }
      state.frame=requestAnimationFrame(tick);
    });
    media.addEventListener('waiting',function(){if(active(root))status.textContent=NS.tr('Loading audio…');});
    media.addEventListener('timeupdate',function(){
      if(!active(root) || P.cur.media!==media || P.cur.pendingSeek!==null || media.seeking)return;
      root._pos=media.currentTime;paint(root._pos,true);
      if(!media.paused && root._pos>=duration()*.97)markHeard(root);
    });
    media.addEventListener('pause',function(){
      if(active(root) && P.cur.media===media && media.paused && !media.ended)P.stop();
    });
    media.addEventListener('ended',function(){
      if(!active(root) || P.cur.media!==media)return;
      P.stop();root._pos=0;paint(duration(),true);markHeard(root);
    });
    root._seek=function(seconds){
      root._pos=Math.max(0,Math.min(duration(),seconds));
      if(media.readyState>0)media.currentTime=root._pos;
      else if(active(root))P.cur.pendingSeek=root._pos;
      paint(root._pos,true);
    };
    root._duration=duration;
    root._play=function(){
      P.stop();
      var url=NS.audioUrl(a.src);
      if(!url){status.textContent=NS.tr('This recording has a transcript only.');return;}
      document.querySelectorAll('audio[controls]').forEach(other=>{if(!other.paused)other.pause();});
      if(root._pos>=duration()-.05 || media.ended)root._pos=0;
      var state=P.cur={root:root,media:media,pendingSeek:root._pos};
      status.textContent=NS.tr('Loading audio…');recovery.hidden=true;
      playIcon(root,true);ui.island({kind:'audio'});setMediaVolume(media);P.syncVolume();
      try{
        if(media.getAttribute('src')!==url || media.error){media.src=url;media.load();}
        if(media.readyState>0){
          media.currentTime=state.pendingSeek;state.pendingSeek=null;
        }
        // Keep play inside the tap event, so mobile browsers allow sound on the first press.
        var request=media.play();
        if(request)request.catch(function(){if(P.cur===state)failed();});
      }catch(error){if(P.cur===state)failed();}
      NS.viewed('audio',a.id);
    };
    wave.addEventListener('keydown',function(e){
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();root._seek(e.key==='Home'?0:e.key==='End'?duration():root._pos+(e.key==='ArrowRight'?5:-5));
    });
    root.querySelector('.memo-unmute').hidden=!mediaVolume().muted;
    paint(root._pos,root._pos>0);
  };
  function boundPlayer(el){var root=el.closest('.player');P.bind(root);return root;}
  ui.actions.pToggle=function(el){var root=boundPlayer(el);if(active(root))P.stop();else root._play();};
  ui.actions.pBack=function(el){var root=boundPlayer(el);root._seek(root._pos-15);};
  ui.actions.pFwd=function(el){var root=boundPlayer(el);root._seek(root._pos+15);};
  ui.actions.pSeek=function(el,e){var root=boundPlayer(el),rc=el.getBoundingClientRect();if(rc.width)root._seek((e.clientX-rc.left)/rc.width*root._duration());};
  ui.actions.pUnmute=function(){
    var s=NS.S.settings;s.mute=false;if(!s.vol)s.vol=.65;NS.save();P.syncVolume();
  };
  ui.actions.pTx=function(el){
    var root=boundPlayer(el),tx=root.querySelector('.tx'),open=tx.hidden,a=NS.rec('audio',root.dataset.aid);
    tx.hidden=!open;el.setAttribute('aria-expanded',String(open));
    var closed=a.trackType==='archive'?'About this clip':a.kind==='interview'?'Read the interview':'Show full dialogue';
    var expanded=a.trackType==='archive'?'Hide details':'Hide dialogue';
    el.querySelector('.rt').textContent=NS.tr(open?expanded:closed);
    if(open){markHeard(root);NS.viewed('audio',a.id);}
  };
  document.addEventListener('play',function(e){
    if(!e.target.matches?.('audio[controls]'))return;
    P.stop();
    document.querySelectorAll('audio[controls]').forEach(other=>{if(other!==e.target&&!other.paused)other.pause();});
  },true);
  window.addEventListener('pagehide',P.stop);
  ui.openAudioSheet = function (aid) { if(!P.available(NS.rec('audio',aid))) { ui.toast('Recording unavailable'); return; } var sh = ui.sheet({ title: (NS.rec('audio', aid) || {}).title || 'Audio', html: P.html(aid, { noTitle: false }) }); P.bind(sh.querySelector('.player')); NS.viewed('audio', aid); };
  ui.actions.openAudio = function (el) { ui.openAudioSheet(el.dataset.id); };
  ui.actions.openPhotoSheet = function (el) { NS.ui.openPhoto(el.dataset.id); };

  /* ======================== Messages ======================== */
  function convsFor(devId, app) {
    return NS.list('convs', function (c) {
      if ((c.devices || []).indexOf(devId) < 0) return false;
      if ((c.app || 'messages') !== (app || 'messages')) return false;
      if (!NS.visible(c, devId)) return false;
      var fd = c.folder && c.folder[devId];
      if (fd === 'deleted' && !(c.recoverReq && NS.ok(c.recoverReq[devId]))) return false;
      if (c.withheld && c.withheld[devId] !== undefined && !NS.ok(c.withheld[devId])) return false;
      return true;
    });
  }
  NS.convsFor = convsFor;
  /* A conversation with a deletion date waits in Recently Deleted until the player recovers it, then it goes back to Messages. */
  function folderOf(c, devId) { var fd = c.folder && c.folder[devId]; return fd === 'deleted' && c.deletedOn ? '' : fd; }
  function recoverableFor(devId) {
    return NS.list('convs', function (c) { return (c.devices || []).indexOf(devId) >= 0 && c.deletedOn && NS.visible(c, devId) && c.folder && c.folder[devId] === 'deleted' && !NS.ok(c.recoverReq[devId]); });
  }
  /* A recovered conversation is read from its first message, not from its last. */
  function fromTheStart() {
    [0, 80, 250].forEach(function (d) { setTimeout(function () { var chats = document.querySelectorAll('.chatv .chat'), ch = chats[chats.length - 1], s = ch && ch.closest('.scroll'); if (s) s.scrollTop = 0; }, d); });
  }
  function recoverConv(id) {
    var devId = NS.S.active, conv = recoverableFor(devId).filter(function (c) { return c.id === id; })[0]; if (!conv) return;
    var n = conv.msgs.length;
    ui.dialog({
      systemAlert: true,
      title: NS.copy('Recover this conversation?', 'Récupérer cette conversation ?', '¿Recuperar esta conversación?'),
      text: NS.copy(n + ' messages were deleted from this phone on ', n + ' messages ont été supprimés de ce téléphone le ', 'Se eliminaron ' + n + ' mensajes de este teléfono el ') + NS.fullDate(conv.deletedOn) + NS.copy('. They will go back to Messages. Some of them may be hard to read.', '. Ils seront replacés dans Messages. Certains peuvent être difficiles à lire.', '. Volverán a Mensajes. Algunos pueden ser difíciles de leer.'),
      buttons: [
        { label: NS.copy('Cancel', 'Annuler', 'Cancelar') },
        { label: NS.copy('Recover', 'Récupérer', 'Recuperar'), pri: true, fn: function () {
          ui.dialog({ systemAlert: true, title: NS.copy('Recovering messages…', 'Récupération des messages…', 'Recuperando mensajes…'), text: '0 / ' + n, buttons: [] });
          var i = 0, still = function () { return NS.S.active === devId && document.querySelector('.dlg.ios-alert p'); };
          var timer = setInterval(function () {
            var line = still(); if (!line) return clearInterval(timer);
            i = Math.min(n, i + Math.ceil(n / 12)); line.textContent = i + ' / ' + n;
            if (i < n) return;
            clearInterval(timer);
            setTimeout(function () { if (!still()) return; ui.closeLayer(); NS.flag(conv.recoverReq[devId]); ui.replace({ v: 'conv', id: conv.id }); fromTheStart(); }, 450);
          }, 110);
          return false;
        } }
      ]
    });
  }
  NS.on('thread', function (th) { if (!NS.S || NS.S.active !== NS.mainDev()) return; var D = NS.D(); if (D.app !== 'messages') return; var r = ui.route(); if (!r || r.v === 'root' || r.v === 'folder' || (r.v === 'conv' && (NS.rec('convs', r.id) || {}).live === th)) ui.rerender(); });
  NS.on('change', function () { if (!NS.S || NS.S.active !== NS.mainDev()) return; var D = NS.D(); if (D.app !== 'messages') return; var r = ui.route(); if (r && r.v === 'conv' && (NS.rec('convs', r.id) || {}).live) ui.rerender(); });
  function withheldFor(devId) {
    return NS.list('convs', function (c) { return (c.devices || []).indexOf(devId) >= 0 && c.withheld && c.withheld[devId] !== undefined && !NS.ok(c.withheld[devId]); });
  }
  function msgsFor(c, devId) {
    if (!(c.devices || []).includes(devId) || !NS.visible(c,devId) || (c.withheld && !NS.ok(c.withheld[devId]))) return [];
    var base = (c.msgs || []).filter(function (m) {
      if (m.draft) return false;
      if (c.app && c.app !== 'messages' && !NS.preview.all && m.t > NS.socialNow(devId)) return false;
      if (m.req && !NS.ok(m.req)) return false;
      if (m.hide && m.hide.indexOf(devId) >= 0) return false;
      if (m.del && m.del.indexOf(devId) >= 0 && !(m.delReq && NS.ok(m.delReq))) return false;
      if (!NS.preview.all && !NS.timeOk(m.t, devId)) return false;
      return true;
    });
    /* a live conversation: what arrives during play is merged in, in case time */
    if (c.live && devId === NS.mainDev() && NS.S) {
      var owner = NS.dev(devId).owner, lv = [];
      (NS.S.threads[c.live] || []).forEach(function (tm) {
        var f = tm.from === 'me' ? owner : tm.from, tk = 't:' + tm.id, docs = tm.doc ? [].concat(tm.doc) : [];
        if (tm.img) lv.push({ id: tm.id + '_i', f: f, t: tm.t, img: tm.img, tkey: tk, live: true });
        if (tm.x || tm.aud || (!tm.img && !docs.length)) lv.push({ id: tm.id, f: f, t: tm.t, x: tm.x, aud: tm.aud, tkey: tk, live: true });
        docs.forEach(function (d, i) { lv.push({ id: tm.id + '_d' + i, f: f, t: tm.t, doc: d, tkey: tk, live: true }); });
      });
      base = base.concat(lv).map(function (m, i) { return [m, i]; }).sort(function (a, b) { return a[0].t < b[0].t ? -1 : a[0].t > b[0].t ? 1 : a[1] - b[1]; }).map(function (x) { return x[0]; });
    }
    return base;
  }
  NS.msgsFor = msgsFor;
  function lastMsg(c, devId) { var ms = msgsFor(c, devId); return ms[ms.length - 1]; }
  function msgPreview(m) { if (!m) return ''; if (m.x) return m.f === 'sys' ? m.x : NS.textBubbles(m.x,m).slice(-1)[0]; if (m.img) return 'Photo'; if (m.post) return 'Shared a post'; if (m.aud) return 'Audio Message'; if (m.doc) return 'Attachment'; if (m.link) return 'Link'; return ''; }
  function liveUnread(c, devId) { return c.live && devId === NS.mainDev() && NS.S ? (NS.S.unread[c.live] || 0) : 0; }
  function isUnread(c, devId) { return (!!(c.unread && c.unread[devId]) && !NS.D(devId).seen[c.id]) || liveUnread(c, devId) > 0; }
  A.messages = {
    badge: function (devId) { var n = 0; convsFor(devId).forEach(function (c) { if (c.unread && c.unread[devId] && !NS.D(devId).seen[c.id]) n += c.unread[devId]; n += liveUnread(c, devId); }); return n; },
    render: function (r, c) {
      if (r.v === 'conv') return convView(r, c, 'messages');
      if (r.v === 'info') return convInfo(r, c);
      if (r.v === 'folder') return convList(r, c, r.id);
      return convList(r, c, null);
    },
    after: function (v, r, c) { afterConv(v, r, c); },
    act: {
      conv: function (el) { ui.push({ v: 'conv', id: el.dataset.id }); },
      folder: function (el) { ui.push({ v: 'folder', id: el.dataset.id }); },
      info: function (el) { ui.push({ v: 'info', id: el.dataset.id }); },
      ro: function (el) {
        var fr = NS.language() === 'fr', kind = el && el.dataset.block;
        if (kind && kind !== 'reply') { blockedFeedback(kind); return; }
        if (NS.S.active !== NS.mainDev()) { blockedFeedback('send'); return; }
        var route = ui.route(), conv = route && route.v === 'conv' ? NS.rec('convs', route.id) : null;
        if (conv && conv.live && NS.composingFor && NS.composingFor(conv.live)) {
          ui.toast(fr ? 'Attends la fin de l’échange avant de répondre.' : 'Wait for the current exchange to finish.');
          return;
        }
        var dialogue = conv && conv.live ? NS.dialoguesFor(conv.live).slice(-1)[0] : null;
        var canReply = dialogue && (dialogue.opts || []).some(function (option) { return !option.req || NS.okReal(option.req); });
        ui.toast(canReply
          ? (fr ? 'Choisis l’une des réponses proposées.' : 'Choose one of the replies above.')
          : (fr ? 'Tu ne peux pas contacter cette personne pour le moment. Poursuis ton enquête.' : 'You can’t message this person right now. Keep investigating.'));
      },
      choose: function (el) { NS.choose(el.dataset.d, +el.dataset.i); ui.rerender(); },
      recover: function (el) { recoverConv(el.dataset.id); },
      withheld: function () { ui.dialog({ title: 'Restricted record', text: 'This conversation is encrypted. Evidence Lab can release it once the contact has been identified.', buttons: [{ label: 'OK', pri: true }] }); },
      openPhoto: function (el) { ui.openPhoto(el.dataset.id, { list: el.dataset.list ? el.dataset.list.split(',') : null }); },
      openAudio: function (el) { ui.openAudioSheet(el.dataset.id); },
      openDoc: function (el) { ui.openDoc(el.dataset.id); },
      openLink: function (el) { NS.openItem('web:' + el.dataset.id); },
      sharedPost: function (el) { NS.openSharedPost(el); },
      filterConv: function (el) { var q = el.value; }
    }
  };
  function convList(r, c, folder) {
    var devId = c.devId;
    var all = convsFor(devId);
    var list = all.filter(function (x) { var fd = folderOf(x, devId); return folder ? fd === folder : !fd; });
    var lost = recoverableFor(devId);
    list.sort(function (a, b) { var pa = a.pin && a.pin[devId] ? 1 : 0, pb = b.pin && b.pin[devId] ? 1 : 0; if (pa !== pb) return pb - pa; var la = lastMsg(a, devId), lb = lastMsg(b, devId); return (lb ? lb.t : '') > (la ? la.t : '') ? 1 : -1; });
    var arch = all.filter(function (x) { return x.folder && x.folder[devId] === 'archived'; }).length;
    var del = all.filter(function (x) { return folderOf(x, devId) === 'deleted'; }).length + lost.length;
    var title = folder === 'archived' ? 'Archived' : folder === 'deleted' ? 'Recently Deleted' : 'Messages';
    var html = h.nav({ back: folder ? 'Messages' : undefined, left: folder ? undefined : '<button class="nb glass" data-a="ro" data-block="edit">Edit</button>', title: title, right: folder ? '' : h.icbtn(NS.ic.compose, 'ro', ' data-block="compose"', 'Compose') }) +
      '<div class="scroll">' + big(title, folder === 'deleted' ? (lost.length ? NS.copy('Conversations stay here for 30 days after they are deleted. Tap one to recover it.', 'Les conversations restent ici 30 jours après leur suppression. Touche une conversation pour la récupérer.', 'Las conversaciones se guardan aquí 30 días después de eliminarlas. Toca una para recuperarla.') : 'Recovered by forensic extraction. Items here were deleted on the device.') : folder === 'archived' ? 'Conversations hidden from the main list.' : '') +
      '<div class="searchf">' + NS.ic.search + '<input placeholder="Search" data-filter="1" aria-label="Search conversations"></div><div class="grp clist">' +
      (list.length ? list.map(function (x) {
        var m = lastMsg(x, devId), un = isUnread(x, devId), title2 = NS.convTitle(x, devId);
        var other = (x.members || []).filter(function (m2) { return m2 !== c.dev.owner; });
        return '<button class="row" data-a="conv" data-id="' + esc(x.id) + '" data-q="' + esc(NS.norm(title2 + ' ' + NS.tr(title2) + ' ' + msgsFor(x, devId).map(function(y){return (y.x || '')+' '+NS.field(y,'x');}).join(' '))) + '">' + (un ? '<span class="udot"></span>' : '<span style="width:6px"></span>') + (x.group ? h.avGroup(other, 52, x) : h.av(other[0], 52)) +
          '<span class="rb"><span class="rh"><span class="rt">' + esc(title2) + '</span><span>' + esc(m ? NS.rel(m.t, c.now) : '') + NS.ic.chev + '</span></span><span class="rs">' + esc(m && m.f === c.dev.owner ? (x.group ? NS.tr('You') + ': ' : '') : (x.group && m ? NS.contactName(devId, m.f).split(' ')[0] + ': ' : '')) + esc(msgPreview(m)) + '</span></span></button>';
      }).join('') : folder === 'deleted' && lost.length ? '' : h.empty(folder ? 'Nothing here' : 'No Messages')) +
      (folder === 'deleted' ? lost.map(function (x) {
        var who = x.members.filter(function (m2) { return m2 !== c.dev.owner; })[0], left = 30 - Math.max(1, Math.round((NS.pd(c.now) - NS.pd(x.deletedOn)) / 864e5)), name = NS.convTitle(x, devId);
        return '<button class="row" data-a="recover" data-id="' + esc(x.id) + '" data-q="' + esc(NS.norm(name)) + '"><span style="width:6px"></span>' + h.av(who, 52) + '<span class="rb"><span class="rh"><span class="rt">' + esc(name) + '</span><span>' + left + NS.copy(' days', ' jours', ' días') + NS.ic.chev + '</span></span><span class="rs">' + x.msgs.length + ' ' + NS.copy('messages', 'messages', 'mensajes') + '</span></span></button>';
      }).join('') : '') + (!folder ? withheldFor(devId).map(function (x) { return '<button class="row" data-a="withheld"><span style="width:6px"></span><span class="av" style="width:52px;height:52px;background:var(--fill)">' + NS.ic.lock + '</span><span class="rb"><span class="rh"><span class="rt" style="color:var(--label2)">Restricted contact</span><span>' + NS.ic.lock + '</span></span><span class="rs">Encrypted conversation · waiting for lab release.</span></span></button>'; }).join('') : '') + '</div>' +
      (!folder && (arch || del) ? '<div class="grp" style="margin-top:12px">' + (arch ? rowBtn({ a: 'folder', data: ' data-id="archived"', lead: iconSq(NS.ic.inbox, '#8e8e93'), title: 'Archived', val: String(arch) }) : '') + (del ? rowBtn({ a: 'folder', data: ' data-id="deleted"', lead: iconSq(NS.ic.trash, '#ff9500'), title: 'Recently Deleted', val: String(del) }) : '') + '</div>' : '') +
      '</div>';
    return view(html);
  }
  function bubbleInner(m, devId) {
    if (m.post) return { cls: 'share', html: NS.sharedPostCard(m, devId) };
    if (m.img) { var p = NS.rec('photos', m.img); return { cls: 'media', html: '<img src="' + h.photoUrl(m.img) + '" alt="' + esc(p && (p.alt || p.cap) || 'Photo') + '" data-a="openPhoto" data-id="' + esc(m.img) + '">' + (m.x ? '' : '') }; }
    if (m.aud) { return { cls: '', html: '<span class="audiomsg" data-a="openAudio" data-id="' + esc(m.aud) + '"><span class="pb">' + NS.ic.play.replace('width="24"', 'width="14"').replace('height="24"', 'height="14"') + '</span><span class="wv">' + waveBars(m.aud, 26) + '</span><span style="font-size:13px">' + NS.dur(P.dur(NS.rec('audio', m.aud))) + '</span></span>' }; }
    if (m.doc) { var d = NS.rec('docs', m.doc); return { cls: '', html: '<span class="attach" data-a="openDoc" data-id="' + esc(m.doc) + '"><span class="ad">' + NS.ic.doc + '</span><span><b style="display:block;font-size:15px">' + esc(d ? d.title : 'Document') + '</b><span style="font-size:12px;opacity:.7">' + esc(d && d.kind ? String(NS.catalog ? NS.field(d,'kind') : d.kind).toUpperCase() : 'PDF') + '</span></span></span>' + (m.x ? '<div style="margin-top:6px">' + esc(m.x) + '</div>' : '') }; }
    if (m.link) { var w = NS.rec('web', m.link); return { cls: '', html: '<span data-a="openLink" data-id="' + esc(m.link) + '" style="display:block"><b style="display:block">' + esc(w ? w.title : 'Link') + '</b><span style="font-size:13px;opacity:.75">' + esc(w ? (w.url || w.site) : '') + '</span></span>' + (m.x ? '<div style="margin-top:4px">' + esc(m.x) + '</div>' : '') }; }
    var t = m.x || '';
    if (/^(\p{Extended_Pictographic}|‍|️|\s){1,6}$/u.test(t) && t.trim().length <= 8) return { cls: 'emoji', html: esc(t) };
    return { cls: '', html: esc(t) };
  }
  /* One sent message can be a photo or a shared post with words under it: show both, as separate bubbles. */
  function splitMsg(m) {
    if (!m.x || m.f === 'sys') return [m];
    var out = [];
    if (m.img || m.post) { var media = Object.assign({}, m); delete media.x; out.push(media); }
    NS.textBubbles(m.x,m).forEach(function (x, i) {
      var n = out.length;
      var part = Object.assign({}, m, { x: x, id: n ? m.id + '__' + n : m.id, sourceId: m.id });
      delete part.img; delete part.post;
      if (n) { delete part.re; delete part.tb; delete part.aud; delete part.doc; delete part.link; }
      out.push(part);
    });
    return out;
  }
  function convView(r, c, app) {
    var devId = c.devId, conv = NS.rec('convs', r.id);
    if (!conv || convsFor(devId,app).indexOf(conv) < 0) return view(h.nav({ back: '' }) + h.empty('Conversation unavailable'));
    var ms = msgsFor(conv, devId).flatMap(splitMsg);
    var owner = c.dev.owner, sms = conv.sms;
    var others = (conv.members || []).filter(function (m) { return m !== owner; });
    var title = NS.convTitle(conv, devId);
    var out = [], prevT = null, prevF = null;
    if (conv.deletedOn) out.push('<div class="sys" style="margin-top:38px">' + NS.copy('Recovered from Recently Deleted', 'Récupérée dans Supprimés récemment', 'Recuperada de Eliminadas recientemente') + '</div>');
    ms.forEach(function (m, i) {
      if (m.f === 'sys') { out.push('<div class="sys">' + esc(m.x) + '</div>'); prevF = null; return; }
      var gap = !prevT || (NS.pd(m.t) - NS.pd(prevT)) > 3600e3;
      if (gap) out.push('<div class="stamp">' + NS.chatStamp(m.t, c.now) + '</div>');
      var next = ms[i + 1];
      var last = !next || next.f !== m.f || next.f === 'sys' || (NS.pd(next.t) - NS.pd(m.t)) > 3600e3;
      var me = m.f === owner;
      if (conv.group && !me && (prevF !== m.f || gap)) out.push('<div class="sender">' + esc(NS.contactName(devId, m.f)) + '</div>');
      var bi = bubbleInner(m, devId);
      var key = m.tkey || ('m:' + conv.id + ':' + (m.sourceId || m.id));
      var rq = '';
      if (m.re) { var orig = (conv.msgs || []).filter(function (x) { return x.id === m.re; })[0]; if (orig) rq = '<div class="rq">' + esc((orig.f === owner ? 'You' : NS.contactName(devId, orig.f).split(' ')[0]) + ': ' + NS.excerpt((NS.catalog?NS.field(orig,'x'):orig.x) || 'Attachment',70)) + '</div>'; }
      var recovered = m.del && m.del.indexOf(devId) >= 0;
      var tb = m.tb && m.tb.length ? '<span class="tapback">' + m.tb.map(function (t) { return esc(t[1]); }).join('') + '</span>' : '';
      out.push('<div class="mrow' + (me ? ' me' : '') + (sms ? ' sms' : '') + (last ? ' last' : '') + (prevF !== m.f && !gap ? ' gap' : '') + (tb ? ' hastb' : '') + '" id="m_' + esc(m.id) + '">' + (me ? '' : h.av(m.f, 30)) +
        '<div class="bub ' + bi.cls + (recovered ? ' deleted' : '') + h.savedMark(key) + '"' + h.lp(key) + '>' + rq + bi.html + tb + '</div></div>');
      if (recovered) out.push('<div class="recovered-tag">Recovered · deleted on this device' + (m.delAt ? ' ' + esc(NS.rel(m.delAt, c.now)) : '') + '</div>');
      if (me && !next && !conv.group) { var rc = conv.receipt && (NS.catalog?NS.field(conv.receipt,devId):conv.receipt[devId]); out.push('<div class="receipt">' + (rc ? '<b>' + esc(rc.split(' ')[0]) + '</b> ' + esc(rc.split(' ').slice(1).join(' ')) : '<b>Delivered</b>') + '</div>'); }
      prevT = m.t; prevF = m.f;
    });
    if (conv.live && devId === NS.mainDev() && NS.typingFor(conv.live)) out.push('<div class="typing"><i></i><i></i><i></i></div>');
    var chips = '';
    /* only the newest open question gets reply buttons; an older one you never answered just passes */
    var dlOpen = conv.live && devId === NS.mainDev() ? NS.dialoguesFor(conv.live).slice(-1) : [];
    var dlHead = (dlOpen[0] || {}).head || '';
    if (conv.live && devId === NS.mainDev()) chips = dlOpen.map(function (d) { return (d.opts || []).filter(function (o) { return !o.req || NS.okReal(o.req); }).map(function (o) { return '<button class="chip glass' + (o.silent ? ' quiet' : '') + '" data-a="choose" data-d="' + esc(d.id) + '" data-i="' + d.opts.indexOf(o) + '">' + esc(NS.catalog?NS.field(o,'label'):o.label) + '</button>'; }).join(''); }).join('');
    var draft = (conv.msgs || []).filter(function (m) { return m.draft && (!m.req || NS.ok(m.req)) && (!m.on || m.on === devId); })[0];
    var hdr = '<div class="chatfade"></div><button class="chathead" data-a="info" data-id="' + esc(conv.id) + '">' + (conv.group ? h.avGroup(others, 52, conv) : h.av(others[0], 52)) + '<span class="glass">' + esc(title) + ' ›</span></button>';
    var html = h.nav({ back: '', left: undefined, right: conv.group ? '' : h.icbtn(NS.ic.video, 'ro', ' data-block="call"', 'FaceTime') }) + hdr +
      '<div class="scroll notop"><div class="chat"' + (chips ? ' style="padding-bottom:150px"' : '') + '>' + (ms.length ? out.join('') : '<div class="sys">No messages in this backup.</div>') + '</div></div>' +
      (chips ? '<div class="inputbar" style="flex-direction:column;align-items:stretch"><div class="chips">' + (dlHead ? '<div class="chiphead">' + esc(dlHead) + '</div>' : '') + chips + '</div><div style="display:flex;gap:8px">' : '<div class="inputbar">') + '<button class="plus glass" data-a="ro" data-block="attach" aria-label="More">' + NS.ic.plus + '</button>' +
      (draft ? '<button class="fld glass draft"' + h.lp('m:' + conv.id + ':' + draft.id) + ' data-a="ro" data-block="draft"><span>' + esc(NS.catalog?NS.field(draft,'x'):draft.x) + '</span><span class="dlab">UNSENT DRAFT</span></button>' : '<button class="fld glass" data-a="ro" data-block="reply">' + (sms ? 'Text Message' : 'iMessage') + '</button>') + '</div>' + (chips ? '</div>' : '');
    return view(html, { bottom: true, cls: 'chatv' });
  }
  function afterConv(v, r, c) {
    if (r.v === 'conv') {
      var conv = NS.rec('convs', r.id); if (!conv || !(conv.devices || []).includes(c.devId) || !NS.visible(conv,c.devId) || convsFor(c.devId, conv.app).indexOf(conv) < 0) return;
      var D = c.D; if (!D.seen[conv.id]) { D.seen[conv.id] = 1; NS.save(); }
      NS.flag('read:' + conv.id);
      if (conv.live && c.devId === NS.mainDev() && NS.S.unread[conv.live]) { NS.S.unread[conv.live] = 0; NS.save(); }
      if (r.hl) { var m = v.querySelector('#m_' + CSS.escape(r.hl)); if (m) { setTimeout(function () { m.scrollIntoView({ block: 'center' }); var b = m.querySelector('.bub'); if (b) { b.style.transform = 'scale(1.06)'; setTimeout(function () { b.style.transform = ''; }, 500); } }, 60); } }
    }
    var f = v.querySelector('[data-filter]');
    if (f) f.addEventListener('input', function () { var q = NS.norm(f.value); $$('.clist .row', v).forEach(function (row) { row.style.display = !q || (row.dataset.q || '').indexOf(q) >= 0 ? '' : 'none'; }); });
  }
  function convInfo(r, c) {
    var conv = NS.rec('convs', r.id); var devId = c.devId;
    var others = (conv.members || []).filter(function (m) { return m !== c.dev.owner; });
    var ms = msgsFor(conv, devId);
    var media = ms.filter(function (m) { return m.img; });
    var html = h.nav({ back: '', title: 'Details', always: true }) + '<div class="scroll"><div style="text-align:center;padding:4px 0 18px">' + (conv.group ? h.avGroup(others, 86, conv) : h.av(others[0], 86)) + '<div style="font-size:24px;font-weight:700;margin-top:10px">' + esc(NS.convTitle(conv, devId)) + '</div><div style="color:var(--label2);font-size:14px">' + ms.length + ' messages in this copy</div></div>' +
      (conv.group ? '<div class="gh">' + others.length + ' members</div><div class="grp">' + others.map(function (o) { return '<div class="row">' + h.av(o, 36) + '<span class="rb"><span class="rt">' + esc(NS.contactName(devId, o)) + '</span><span class="rs">' + esc(NS.char(o).role || '') + '</span></span></div>'; }).join('') + '</div>' : '<div class="grp">' + others.map(function (o) { var ct = NS.list('contacts', function (x) { return devHas(devId, x) && x.char === o; })[0]; return '<div class="row"><span class="rb"><span class="rt">' + esc(NS.contactName(devId, o)) + '</span><span class="rs">' + esc(ct ? [ct.phone, ct.email].filter(Boolean).join(' · ') : 'Not in contacts') + '</span></span></div>'; }).join('') + '</div>') +
      (media.length ? '<div class="gh">Photos</div><div class="pgrid" style="margin:0 16px 20px;border-radius:14px;overflow:hidden">' + media.map(function (m) { return '<button data-a="openPhoto" data-id="' + esc(m.img) + '" style="background-image:url(\'' + h.photoUrl(m.img) + '\')"></button>'; }).join('') + '</div>' : '') +
      (conv.note ? '<div class="gh">Extraction note</div><div class="grp"><div class="row"><span class="rb"><span class="rs" style="-webkit-line-clamp:20">' + esc(conv.note) + '</span></span></div></div>' : '') + '</div>';
    return view(html, { grouped: true });
  }
  NS.convViewFor = convView; NS.afterConv = afterConv;

  /* ======================== Phone ======================== */
  A.phone = {
    badge: function (devId) { if (NS.D(devId).seen['phone']) return 0; return items('calls', devId, function (x) { return x.dir === 'missed' && x.fresh; }).length; },
    render: function (r, c) {
      var tab = r.tab || 'recents';
      if (r.v === 'call') return callDetail(r, c);
      if (r.v === 'vm') return vmView(r, c);
      if (r.v === 'contact') return contactView(r, c);
      var devId = c.devId, body = '';
      if (tab === 'recents') {
        var calls = items('calls', devId).sort(byTd);
        body = big('Recents') + '<div class="grp">' + (calls.length ? calls.map(function (k) {
          var nm = NS.tr(NS.contactName(devId, k.who));
          return '<button class="row" data-a="call" data-id="' + esc(k.id) + '"' + h.lp('calls:' + k.id) + '>' + h.av(k.who,38) + '<span class="rb"><span class="rt" style="' + (k.dir === 'missed' ? 'color:var(--red)' : '') + '">' + esc(nm) + (k.count > 1 ? ' (' + k.count + ')' : '') + '</span><span class="rs">' + (k.dir === 'out' ? '↗︎ ' : '') + esc(k.kind ? NS.field(k,'kind') : NS.tr(k.dir === 'missed' ? 'Missed' : 'mobile')) + '</span></span><span class="rv">' + esc(NS.rel(k.t, c.now)) + ' ' + NS.ic.info.replace('width="22"', 'width="20"').replace('height="22"', 'height="20"') + '</span></button>';
        }).join('') : h.empty('No Recents')) + '</div>';
      } else if (tab === 'contacts') {
        var cs = items('contacts', devId).sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
        body = big('Contacts') + '<div class="searchf">' + NS.ic.search + '<input placeholder="Search" data-cfilter="1"></div><div class="grp">' + (cs.length ? cs.map(function (k) { return '<button class="row" data-a="contact" data-id="' + esc(k.id) + '" data-q="' + esc(searchIndex([k.name])) + '"' + h.lp('contacts:' + k.id) + '>' + h.av(k.char || k.name, 36, '', k) + '<span class="rb"><span class="rt">' + esc(k.name) + '</span></span></button>'; }).join('') : h.empty('No Contacts')) + '</div>';
      } else {
        var vms = items('audio', devId, function (a) { return a.kind === 'voicemail'; }).sort(byTd);
        body = big('Voicemail') + '<div class="grp">' + (vms.length ? vms.map(function (a) { return '<button class="row" data-a="vm" data-id="' + esc(a.id) + '"' + h.lp('audio:' + a.id) + '>' + h.av(a.who,38) + '<span class="rb"><span class="rt">' + esc(NS.contactName(devId, a.who) || a.title) + '</span><span class="rs">' + esc((a.lines && a.lines[0] ? a.lines[0].x : '')) + '</span></span><span class="rv">' + esc(NS.rel(a.t, c.now)) + NS.ic.chev + '</span></button>'; }).join('') : h.empty('No Voicemail')) + '</div>';
      }
      var tb = '<div class="tabbar glass">' + [['recents', 'Recents', NS.ic.clock], ['contacts', 'Contacts', NS.ic.person], ['vm', 'Voicemail', NS.ic.wave]].map(function (t) { return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + t[2] + t[1] + '</button>'; }).join('') + '</div>';
      return view(h.nav({ title: tab === 'recents' ? 'Recents' : tab === 'contacts' ? 'Contacts' : 'Voicemail' }) + '<div class="scroll">' + body + '</div>' + tb);
    },
    after: function (v, r, c) {
      if (!r.v || r.v === 'root') { c.D.seen['phone'] = 1; NS.save(); }
      if (r.v === 'vm') { P.bind(v.querySelector('.player')); NS.viewed('audio', r.id); }
      if (r.v === 'call') NS.viewed('calls', r.id);
      if (r.v === 'contact') NS.viewed('contacts', r.id);
      var f = v.querySelector('[data-cfilter]'); if (f) f.addEventListener('input', function () { var q = NS.norm(f.value); $$('.grp .row', v).forEach(function (row) { row.style.display = !q || (row.dataset.q || '').indexOf(q) >= 0 ? '' : 'none'; }); });
    },
    act: {
      tab: function (el) { if ((ui.route().tab || 'home') !== el.dataset.t) ui.push({v:'root',tab:el.dataset.t}); },
      call: function (el) { ui.push({ v: 'call', id: el.dataset.id }); },
      vm: function (el) { ui.push({ v: 'vm', id: el.dataset.id }); },
      contact: function (el) { ui.push({ v: 'contact', id: el.dataset.id }); },
      msgContact: function (el) { var conv = NS.rec('convs', el.dataset.id); if (conv) ui.openApp('messages', { reset: true, v: 'conv', id: conv.id }); },
      ro: function () { blockedFeedback('call'); }
    }
  };
  function callDetail(r, c) {
    var k = NS.rec('calls', r.id); var devId = c.devId;
    var rel = items('calls', devId, function (x) { return x.who === k.who; }).sort(byTd).slice(0, 8);
    var vm = k.vm ? NS.rec('audio', k.vm) : null;
    var html = h.nav({ back: 'Recents', title: '', always: false }) + '<div class="scroll"><div style="text-align:center;padding:0 0 18px">' + h.av(k.who, 86) + '<div style="font-size:26px;font-weight:600;margin-top:10px">' + esc(NS.contactName(devId, k.who)) + '</div>' + (k.number ? '<div style="color:var(--label2)">' + esc(k.number) + '</div>' : '') + '</div>' +
      '<div class="gh">' + esc(NS.longDate(k.t)) + '</div><div class="grp">' + rel.map(function (x) { return '<div class="row"' + h.lp('calls:' + x.id) + '><span class="rb"><span class="rt" style="font-size:15px">' + esc(NS.hm(x.t)) + ' · ' + esc(x.dir === 'missed' ? 'Missed Call' : x.dir === 'out' ? 'Outgoing Call' : 'Incoming Call') + '</span><span class="rs">' + esc(NS.shortDate(x.t)) + (x.dur ? ' · ' + NS.durLong(x.dur) : '') + '</span></span></div>'; }).join('') + '</div>' +
      (vm ? '<div class="gh">Voicemail</div>' + P.html(vm.id, { noTitle: true }) : '') + (k.note ? '<div class="gf" style="margin-top:0">' + esc(k.note) + '</div>' : '') + '</div>';
    return view(html, { grouped: true });
  }
  function vmView(r, c) { var a = NS.rec('audio', r.id); return view(h.nav({ back: 'Voicemail', title: a ? a.title : '' }) + '<div class="scroll">' + big(NS.contactName(c.devId, a && a.who) || (a && a.title) || 'Voicemail', a ? NS.fullDate(a.t) + ' · ' + NS.hm(a.t) : '') + P.html(r.id, { noTitle: true }) + '</div>', { grouped: true }); }
  function contactView(r, c) {
    var k = NS.rec('contacts', r.id); var devId = c.devId;
    var conv = k.char ? convsFor(devId).filter(function (x) { return !x.group && (x.members || []).indexOf(k.char) >= 0; })[0] : null;
    var html = h.nav({ back: 'Contacts' }) + '<div class="scroll"><div style="text-align:center;padding:0 0 16px">' + h.av(k.char || k.name, 96, '', k) + '<div style="font-size:28px;font-weight:600;margin-top:10px">' + esc(k.name) + '</div>' + (k.company ? '<div style="color:var(--label2)">' + esc(k.company) + '</div>' : '') + '</div>' +
      '<div class="grp">' + (k.phone ? '<div class="row"><span class="rb"><span class="rs">' + esc(k.phoneLabel || 'mobile') + '</span><span class="rt" style="color:var(--blue)">' + esc(k.phone) + '</span></span></div>' : '') + (k.email ? '<div class="row"><span class="rb"><span class="rs">email</span><span class="rt" style="color:var(--blue)">' + esc(k.email) + '</span></span></div>' : '') + (k.birthday ? '<div class="row"><span class="rb"><span class="rs">birthday</span><span class="rt">' + esc(k.birthday) + '</span></span></div>' : '') + '</div>' +
      (k.note ? '<div class="grp"><div class="row"><span class="rb"><span class="rs">Notes</span><span class="rt" style="white-space:pre-wrap">' + esc(k.note) + '</span></span></div></div>' : '') +
      (conv ? '<div class="grp">' + rowBtn({ a: 'msgContact', data: ' data-id="' + esc(conv.id) + '"', title: 'Open Messages', cls: 'link' }) + '</div>' : '') + '</div>';
    return view(html, { grouped: true });
  }

  /* ======================== Photos ======================== */
  function photosFor(devId, f) {
    return items('photos', devId, function (p) {
      if (p.deleted && !(p.delReq && NS.ok(p.delReq))) return false;
      return !f || f(p);
    }).sort(byT);
  }
  NS.photosFor = photosFor;
  A.photos = {
    render: function (r, c) {
      var devId = c.devId;
      if (r.v === 'album') {
        var ps = albumPhotos(devId, r.id);
        if (r.id === 'Hidden' && !hiddenOpen(devId)) return view(h.nav({ back: 'Albums' }) + '<div class="locked"><span class="lk">' + NS.ic.lock + '</span><b>Hidden album is locked</b>This album is protected on the device. The forensic copy can open it once the lab has the passcode.</div>');
        return view(h.nav({ back: 'Albums', title: photoAlbumLabel(r.id) }) + '<div class="scroll">' + big(photoAlbumLabel(r.id), ps.length + ' item' + (ps.length === 1 ? '' : 's') + (r.id === 'Recently Deleted' ? NS.copy(' · recovered by extraction',' · récupéré par extraction',' · recuperado mediante extracción') : '')) + grid(ps, r.id) + '</div>', { bottom: r.id !== 'Recently Deleted' });
      }
      var tab = r.tab || 'library';
      var body;
      if (tab === 'library') {
        var all = photosFor(devId, function (p) { return !p.hidden && !p.deleted; });
        const years=[...new Set(all.map(p=>String(p.t||'').slice(0,4)).filter(Boolean))].sort();
        const range=years.length>1 ? years[0]+'–'+years[years.length-1] : years[0];
        body = '<div class="ltitle">' + NS.copy('Library','Photothèque','Fototeca') + '</div><div class="lsub">' + all.length + (all.length===1?' photo':' photos') + (range?' · '+esc(range):'') + '</div>' + grid(all, '');
      } else {
        var albums = albumNames(devId);
        body = big('Albums') + '<div class="albums">' + albums.map(function (a) {
          var ps = albumPhotos(devId, a.name); var cover = ps[ps.length - 1];
          var locked = a.name === 'Hidden' && !hiddenOpen(devId);
          return '<button class="album" data-a="album" data-id="' + esc(a.name) + '"><span class="ac" style="' + (cover && !locked ? 'background-image:url(\'' + h.photoUrl(cover.id) + '\')' : '') + '">' + (locked ? NS.ic.lock : (!cover ? NS.ic.grid : '')) + '</span><b>' + esc(photoAlbumLabel(a.name)) + '</b><span>' + (locked ? 'Locked' : ps.length) + '</span></button>';
        }).join('') + '</div>';
      }
      var tb = '<div class="tabbar glass">' + [['library', NS.copy('Library','Photothèque','Fototeca'), NS.ic.grid], ['albums', 'Albums', NS.ic.folder]].map(function (t) { return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + t[2] + t[1] + '</button>'; }).join('') + '</div>';
      return view(h.nav({ title: tab === 'library' ? NS.copy('Library','Photothèque','Fototeca') : 'Albums' }) + '<div class="scroll">' + body + '</div>' + tb, { bottom: tab === 'library' });
    },
    act: {
      tab: function (el) { if ((ui.route().tab || 'home') !== el.dataset.t) ui.push({v:'root',tab:el.dataset.t}); },
      album: function (el) { ui.push({ v: 'album', id: el.dataset.id }); },
      photo: function (el) { ui.openPhoto(el.dataset.id, { list: el.dataset.list ? el.dataset.list.split(',') : null }); }
    }
  };
  function hiddenOpen(devId) { var dv = NS.dev(devId); return NS.ok(dv.hiddenReq || 'never'); }
  function photoAlbumLabel(name) { return name === 'Recents' && NS.copy ? NS.copy('Recents','Récents','Recientes') : name; }
  function albumNames(devId) {
    var set = {}, out = [{ name: 'Recents' }, { name: 'Favorites' }];
    photosFor(devId).forEach(function (p) { (p.albums || []).forEach(function (a) { if (a !== 'Favorites') set[a] = 1; }); });
    Object.keys(set).sort().forEach(function (a) { out.push({ name: a }); });
    if (photosFor(devId, function (p) { return p.shot; }).length) out.push({ name: 'Screenshots' });
    if (NS.list('photos', function (p) { return devHas(devId, p) && p.hidden && NS.visible(p); }).length || NS.dev(devId).hiddenReq) out.push({ name: 'Hidden' });
    if (photosFor(devId, function (p) { return p.deleted; }).length) out.push({ name: 'Recently Deleted' });
    return out;
  }
  function albumPhotos(devId, name) {
    if (name === 'Recents') return photosFor(devId, function (p) { return !p.hidden && !p.deleted; });
    if (name === 'Hidden') return photosFor(devId, function (p) { return p.hidden; });
    if (name === 'Recently Deleted') return photosFor(devId, function (p) { return p.deleted; });
    if (name === 'Screenshots') return photosFor(devId, function (p) { return p.shot && !p.deleted; });
    return photosFor(devId, function (p) { return (p.albums || []).indexOf(name) >= 0 && !p.deleted && (!p.hidden || name === 'Hidden'); });
  }
  function grid(ps, album) {
    var ids = ps.map(function (p) { return p.id; }).join(',');
    return '<div class="pgrid">' + ps.map(function (p) { var k = 'photos:' + p.id; return '<button data-a="photo" data-id="' + esc(p.id) + '" data-list="' + esc(ids) + '" style="background-image:url(\'' + h.photoUrl(p.id) + '\')" aria-label="' + esc(p.alt || p.cap || 'Photo') + '"' + h.lp(k) + '>' + (NS.isSaved(k) ? '<span class="sv">' + NS.ic.bookmarkFill + '</span>' : '') + (p.video ? '<span class="vd">' + esc(p.video) + '</span>' : '') + '</button>'; }).join('') + '</div>' + (ps.length ? '' : h.empty('No Photos'));
  }
  /* Real footage supplied in the editor. CCTV keeps the camera name and a running timestamp over the picture. */
  function cctvStamp(base, sec) {
    var m = String(base || '').match(/(\d{4})[-\/](\d\d)[-\/](\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/); if (!m) return '';
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) + Math.floor(sec) * 1000);
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getUTCFullYear() + '/' + z(d.getUTCMonth() + 1) + '/' + z(d.getUTCDate()) + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()) + ':' + z(d.getUTCSeconds());
  }
  function videoBlock(p) {
    var cctv = NS.isCctv(p), g = p.gen || {};
    return '<div class="pimg pvid' + (cctv ? ' cctv' : '') + '"><div class="vwrap"><video src="' + esc(NS.safeUrl(p.video)) + '" poster="' + esc(h.photoUrl(p.id)) + '" controls playsinline preload="metadata"' + (cctv ? ' data-ts="' + esc(g.ts || '') + '"' : '') + '></video>' +
      (cctv ? '<div class="cctv-ov"><span>' + esc(g.cam || 'CAM 04  MAIN BLDG') + '</span><span class="ts">' + esc(cctvStamp(g.ts, 0)) + '</span></div>' + (g.label ? '<div class="cctv-lb">' + esc(g.label) + '</div>' : '') : '') + '</div></div>';
  }
  /* A photo the extraction lists but could not recover: the record, not a picture. */
  function missingCard(p, pid) {
    var m = p.meta || {}, cctv = NS.isCctv(p), g = p.gen || {};
    var file = m.file || (cctv ? 'CAM' + String(1000 + NS.hash(pid) % 8999) + '.H264' : 'IMG_' + (1000 + NS.hash(pid) % 8999) + '.HEIC');
    var rows = cctv ? [['Camera', g.cam || 'CAM 04  MAIN BLDG'], ['Timestamp', String(g.ts || '').replace(/-/g, '/')], ['File', file]]
      : [['Date', NS.longDate(p.t)], ['Time', NS.hm(p.t)], p.place ? ['Location', p.place] : null, ['File', file], ['Device', m.cam || 'iPhone · Main camera']];
    return '<div class="pimg pmiss"><div class="pmiss-card"><div class="pmiss-ic">' + (cctv ? NS.ic.video : NS.ic.photo || NS.ic.grid) + '</div>' +
      '<b>' + esc(cctv ? 'Video frame not exported' : 'Image not recovered') + '</b>' +
      '<span class="pmiss-why">' + esc(cctv ? 'The extraction logged this frame; the video itself is not in the case file yet.' : 'The extraction found this photo’s record but not the image file.') + '</span>' +
      (p.cap ? '<p class="pmiss-cap">“' + esc(p.cap) + '”</p>' : '') +
      '<dl>' + rows.filter(Boolean).map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (p.alt ? '<div class="pmiss-desc"><span>Examiner’s description</span><p>' + esc(p.alt) + '</p></div>' : '') + '</div></div>';
  }
  /* full-screen photo viewer (layer inside app window) */
  ui.openPhoto = function (id, opts) {
    opts = opts || {};
    var list = opts.list || [id];
    var idx = Math.max(0, list.indexOf(id));
    var host = document.querySelector('#os .appwin.on .stack') || document.querySelector('#layer');
    var wrap = document.createElement('div'); wrap.className = 'pview';
    host.appendChild(wrap);
    var zoom = 1;
    ui._darkTop = true; ui.renderStatus();
    function draw() {
      var pid = list[idx], p = NS.rec('photos', pid) || {};
      var key = 'photos:' + pid;
      NS.viewed('photos', pid);
      wrap.dataset.evidenceSource=key;
      wrap.innerHTML = '<div class="phead"><button class="nb glass-dark" data-pv="close" aria-label="Close" style="height:44px;min-width:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;padding:0 12px">' + NS.ic.back + '</button><div class="pt"><b>' + esc(NS.fullDate(p.t)) + '</b>' + esc(NS.hm(p.t)) + '</div><button class="nb glass-dark" data-pv="info" aria-label="Info" style="height:44px;width:44px;border-radius:22px;display:flex;align-items:center;justify-content:center">' + NS.ic.info + '</button></div>' +
        (NS.photoPending(p) ? missingCard(p, pid) : p.video && NS.safeUrl(p.video) ? videoBlock(p) : '<div class="pimg"><img src="' + h.photoUrl(pid) + '" alt="' + esc(p.alt || p.cap || 'Photo') + '" style="transform:scale(' + zoom + ')"></div>') +
        '<div class="pfoot"><button class="glass-dark" data-pv="prev" style="height:44px;width:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;opacity:' + (idx > 0 ? 1 : .3) + '" aria-label="Previous">' + NS.ic.back + '</button>' +
        '<button class="glass-dark" data-pv="save" style="height:44px;padding:0 16px;border-radius:22px;display:flex;align-items:center;gap:6px;font-weight:600;font-size:15px">' + (NS.isSaved(key) ? NS.ic.bookmarkFill + ' Saved' : NS.ic.bookmark + ' Save to Evidence') + '</button>' +
        '<button class="glass-dark" data-pv="next" style="height:44px;width:44px;border-radius:22px;display:flex;align-items:center;justify-content:center;opacity:' + (idx < list.length - 1 ? 1 : .3) + ';transform:scaleX(-1)" aria-label="Next">' + NS.ic.back + '</button></div>';
    }
    draw();
    wrap.addEventListener('timeupdate', function (e) {
      var v = e.target; if (!v.dataset || !v.dataset.ts) return;
      var ts = wrap.querySelector('.cctv-ov .ts'); if (ts) ts.textContent = cctvStamp(v.dataset.ts, v.currentTime);
    }, true);
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pv]'); if (!b) return; e.stopPropagation();
      var a = b.dataset.pv, pid = list[idx];
      if (a === 'close') { wrap.remove(); ui._darkTop = false; ui.renderStatus(); }
      if (a === 'prev' && idx > 0) { idx--; zoom = 1; draw(); }
      if (a === 'next' && idx < list.length - 1) { idx++; zoom = 1; draw(); }
      if (a === 'save') { var k = 'photos:' + pid; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } draw(); }
      if (a === 'info') {
        var p = NS.rec('photos', pid) || {};
        var m = p.meta || {};
        ui.sheet({ title: 'Info', html: '<div class="pinfo"><div class="cap">' + esc(p.cap || 'No caption') + '</div><div class="meta">' +
          '<div><span>Date</span><b>' + esc(NS.longDate(p.t)) + '</b></div><div><span>Time</span><b>' + esc(NS.hm(p.t)) + '</b></div>' +
          (p.place ? '<div><span>Location</span><b>' + esc(p.place) + '</b></div>' : '') +
          '<div><span>Device</span><b>' + esc(m.cam || 'iPhone · Main camera') + '</b></div><div><span>File</span><b>' + esc(m.file || ('IMG_' + (1000 + NS.hash(pid) % 8999) + '.HEIC')) + '</b></div>' +
          (m.extra || []).map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') +
          (p.deleted ? '<div><span>Status</span><b style="color:var(--orange)">Deleted · recovered</b></div>' : '') + (p.hidden ? '<div><span>Album</span><b>Hidden</b></div>' : '') +
          '</div>' + (p.alt ? '<p style="font-size:13px;color:var(--label2);margin-top:12px">Description: ' + esc(p.alt) + '</p>' : '') + '</div>' });
      }
    });
    var img = wrap.querySelector('.pimg');
    wrap.addEventListener('dblclick', function (e) { if (e.target.closest('.pimg') && !e.target.closest('.pmiss') && !e.target.closest('.pvid')) { zoom = zoom > 1 ? 1 : 2.4; wrap.querySelector('.pimg img').style.transform = 'scale(' + zoom + ')'; } });
    wrap.addEventListener('wheel', function (e) { if (!e.target.closest('.pimg')) return; e.preventDefault(); zoom = Math.max(1, Math.min(4, zoom * (e.deltaY < 0 ? 1.12 : .89))); wrap.querySelector('.pimg img').style.transform = 'scale(' + zoom + ')'; }, { passive: false });
    var sx = null;
    wrap.addEventListener('pointerdown', function (e) { if (e.target.closest('.pimg') && !e.target.closest('.pvid')) sx = e.clientX; });
    wrap.addEventListener('pointerup', function (e) { if (sx === null || zoom > 1) { sx = null; return; } var dx = e.clientX - sx; sx = null; if (dx < -50 && idx < list.length - 1) { idx++; draw(); } else if (dx > 50 && idx > 0) { idx--; draw(); } });
  };

  /* ======================== Notes ======================== */
  A.notes = {
    render: function (r, c) {
      var devId = c.devId;
      if (r.v === 'note') return noteView(r, c);
      var ns = items('notes', devId, function (n) { return !(n.deleted && !(n.delReq && NS.ok(n.delReq))); });
      if (r.v === 'folder') {
        var list = ns.filter(function (n) { return r.id === 'All' ? !n.deleted : r.id === 'Recently Deleted' ? n.deleted : (n.folder || 'Notes') === r.id && !n.deleted; });
        list.sort(function (a, b) { if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1; return (b.t || '') > (a.t || '') ? 1 : -1; });
        return view(h.nav({ back: 'Folders', title: r.id }) + '<div class="scroll">' + big(r.id) + '<div class="searchf">' + NS.ic.search + '<input placeholder="Search" data-nfilter="1"></div><div class="grp">' +
          (list.length ? list.map(function (n) { return '<button class="row" data-a="note" data-id="' + esc(n.id) + '" data-q="' + esc(searchIndex([n.title, n.lock ? '' : n.body])) + '"' + (n.lock && !noteOpen(n) ? '' : h.lp('notes:' + n.id)) + '><span class="rb"><span class="rt" style="font-weight:600">' + (n.pinned ? '<span aria-hidden="true">📌</span> ' : '') + esc(NS.catalog?NS.field(n,'title'):n.title) + '</span><span class="rs"><span>' + esc(NS.rel(n.t, c.now)) + '</span>  <span>' + esc(n.lock ? 'Locked' : NS.tr(n.body || '').replace(/[#*\[\]=]/g, '').split('\n').filter(Boolean)[0] || 'No additional text') + '</span></span></span>' + (n.lock ? '<span class="rv">' + NS.ic.lock + '</span>' : '') + '</button>'; }).join('') : h.empty('No Notes')) + '</div></div>', { grouped: true });
      }
      var folders = {}; ns.forEach(function (n) { if (!n.deleted) folders[n.folder || 'Notes'] = (folders[n.folder || 'Notes'] || 0) + 1; });
      var del = ns.filter(function (n) { return n.deleted; }).length;
      return view(h.nav({ title: 'Folders' }) + '<div class="scroll">' + big('Folders') + '<div class="gh">iCloud</div><div class="grp">' + rowBtn({ a: 'folder', data: ' data-id="All"', lead: iconSq(NS.ic.folder, '#ffcc00'), title: 'All iCloud', val: String(ns.filter(function (n) { return !n.deleted; }).length) }) +
        Object.keys(folders).sort().map(function (f) { return rowBtn({ a: 'folder', data: ' data-id="' + esc(f) + '"', lead: iconSq(NS.ic.folder, '#ffcc00'), title: f, val: String(folders[f]) }); }).join('') +
        (del ? rowBtn({ a: 'folder', data: ' data-id="Recently Deleted"', lead: iconSq(NS.ic.trash, '#ff9500'), title: 'Recently Deleted', val: String(del) }) : '') + '</div></div>', { grouped: true });
    },
    after: function (v, r, c) {
      if (r.v === 'note') { var n = NS.rec('notes', r.id); if (n && (!n.lock || noteOpen(n))) NS.viewed('notes', r.id); }
      var f = v.querySelector('[data-nfilter]'); if (f) f.addEventListener('input', function () { var q = NS.norm(f.value); $$('.grp .row', v).forEach(function (row) { row.style.display = !q || (row.dataset.q || '').indexOf(q) >= 0 ? '' : 'none'; }); });
    },
    act: {
      folder: function (el) { ui.push({ v: 'folder', id: el.dataset.id }); },
      note: function (el) { ui.push({ v: 'note', id: el.dataset.id }); },
      noteHelp: function (el) { NS.S.lockHelp = NS.S.lockHelp || {}; NS.S.lockHelp[el.dataset.id] = (NS.S.lockHelp[el.dataset.id] || 0) + 1; NS.save(); ui.rerender(); },
      unlockNote: function (el) {
        var n = NS.rec('notes', el.dataset.id);
        ui.dialog({ title: 'Enter Password', text: n.lock.hint ? NS.tr('Hint:') + ' ' + NS.field(n.lock,'hint') : 'This note is locked.', input: { ph: 'Password', type: 'password' }, buttons: [{ label: 'Cancel' }, { label: 'OK', pri: true, fn: function (v) {
          var ok = [].concat(n.lock.pw).some(function (p) { return NS.norm(p) === NS.norm(v); });
          if (ok) { NS.flag('solved:' + n.id); ui.sound('unlock'); ui.toast('Note unlocked', NS.ic.unlock); ui.rerender(); } else { ui.sound('err'); ui.toast('Incorrect password'); NS.flag('notefail:' + n.id); }
        } }] });
      }
    }
  };
  function noteOpen(n) { return !n.lock || NS.has('solved:' + n.id) || NS.preview.all; }
  function noteView(r, c) {
    var n = NS.rec('notes', r.id);
    if (!n) return view(h.nav({ back: '' }) + h.empty('Note unavailable'));
    if (!noteOpen(n)) {
      var helpN = (NS.S.lockHelp || {})[n.id] || 0, helps = n.lock.help || [];
      return view(h.nav({ back: 'Notes' }) + '<div class="locked"><span class="lk">' + NS.ic.lock + '</span><b>This note is locked.</b>' + (n.lock.hint ? '<span><span>Password hint:</span> <span>' + esc(NS.field(n.lock,'hint')) + '</span></span>' : esc('Enter the note password to view.')) +
        '<button data-a="unlockNote" data-id="' + esc(n.id) + '">View Note</button>' +
        (helps.length ? '<div class="lkhelp">' + helps.slice(0, helpN).map(function (x,i) { return '<p>💡 ' + esc(NS.catalog?NS.field(helps,i):x) + '</p>'; }).join('') + (helpN < helps.length ? '<button class="lkforgot" data-a="noteHelp" data-id="' + esc(n.id) + '">Forgot password?</button>' : '') + '</div>' : '') + '</div>');
    }
    return view(h.nav({ back: 'Notes', title: '', right: h.icbtn(NS.isSaved('notes:' + n.id) ? NS.ic.bookmarkFill : NS.ic.bookmark, 'saveNote', ' data-id="' + esc(n.id) + '"', 'Save to Evidence') }) + '<div class="scroll notop"><div class="note-view"' + h.lp('notes:' + n.id) + '><div class="nd">' + esc(NS.fullDate(n.t) + NS.copy(' at ',' à ',' a las ') + NS.hm(n.t)) + (n.created ? ' · ' + NS.copy('created ','créée le ','creada el ') + esc(NS.fullDate(n.created)) : '') + (n.deleted ? ' · <span style="color:var(--orange)">recovered</span>' : '') + '</div><h1>' + esc(NS.catalog?NS.field(n,'title'):n.title) + '</h1>' + NS.md(NS.catalog?NS.field(n,'body'):n.body) + '</div></div>');
  }
  ui.actions.saveNote = function (el) { var k = 'notes:' + el.dataset.id; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } ui.rerender(); };

  /* ======================== Mail ======================== */
  var BOXES = [['inbox', 'Inbox', NS.ic.inbox, '#0a84ff'], ['sent', 'Sent', NS.ic.send, '#0a84ff'], ['archive', 'Archive', NS.ic.folder, '#0a84ff'], ['recovered', 'Recovered', NS.ic.trash, '#ff9500']];
  function mailedDocument(mail, id, devId) {
    var doc = NS.rec('docs', id);
    return !!(mail && devHas(devId, mail) && NS.visible(mail, devId) &&
      (mail.att || []).some(function (key) { return key === 'd:' + id || key === id; }) &&
      NS.visible(doc, devId) && !NS.docLocked?.(id));
  }
  A.mail = {
    badge: function (devId) { var D = NS.D(devId); return items('mails', devId, function (m) { return m.unread && !D.seen['mail:' + m.id] && (m.box || 'inbox') === 'inbox'; }).length; },
    render: function (r, c) {
      var devId = c.devId;
      if (r.v === 'mail') return mailView(r, c);
      if (r.v === 'attachment') {
        if (mailedDocument(NS.rec('mails', r.mail), r.id, devId)) return docView(r, c, 'Mail');
        return view(h.nav({ back: 'Mail' }) + h.empty('Document unavailable'));
      }
      var ms = items('mails', devId);
      if (r.v === 'box') {
        var list = ms.filter(function (m) { return (m.box || 'inbox') === r.id; }).sort(byTd);
        var nm = (BOXES.filter(function (b) { return b[0] === r.id; })[0] || [0, r.id])[1];
        return view(h.nav({ back: 'Mailboxes', title: nm }) + '<div class="scroll">' + big(nm) + '<div class="searchf">' + NS.ic.search + '<input placeholder="Search" data-mfilter="1"></div><div class="grp clist">' + (list.length ? list.map(function (m) {
          var un = m.unread && !c.D.seen['mail:' + m.id];
          return '<button class="row" data-a="mail" data-id="' + esc(m.id) + '" data-q="' + esc(searchIndex([m.fromName, m.from, m.subj, m.body], 3000)) + '"' + h.lp('mails:' + m.id) + ' style="--sepx:28px">' + (un ? '<span class="udot"></span>' : '<span style="width:6px"></span>') + '<span class="rb"><span class="rh"><span class="rt">' + esc(r.id === 'sent' ? NS.tr('To:') + ' ' + NS.tr(m.toName || m.to) : (m.fromName || m.from)) + '</span><span>' + esc(NS.rel(m.t, c.now)) + NS.ic.chev + '</span></span><span class="rt" style="font-size:15px;font-weight:400">' + esc(m.subj) + '</span><span class="rs">' + esc(NS.excerpt(m.body,140)) + '</span></span></button>';
        }).join('') : h.empty('No Mail')) + '</div></div>');
      }
      return view(h.nav({ title: 'Mailboxes' }) + '<div class="scroll">' + big('Mailboxes') + '<div class="grp">' + BOXES.filter(function (b) { return b[0] === 'inbox' || ms.some(function (m) { return (m.box || 'inbox') === b[0]; }); }).map(function (b) {
        var n = ms.filter(function (m) { return (m.box || 'inbox') === b[0]; }).length;
        return rowBtn({ a: 'box', data: ' data-id="' + b[0] + '"', lead: '<span style="color:' + b[3] + '">' + b[2] + '</span>', title: b[1], val: String(n) });
      }).join('') + '</div>' + (NS.dev(devId).mailAccount ? '<div class="gf" style="margin-top:-10px">' + esc(NS.dev(devId).mailAccount) + '</div>' : '') + '</div>', { grouped: true });
    },
    after: function (v, r, c) {
      if (r.v === 'mail' && v && v.querySelector('.mail-h')) { c.D.seen['mail:' + r.id] = 1; NS.viewed('mails', r.id); NS.save(); }
      if (r.v === 'attachment' && v.querySelector('.docwrap > .paper')) { NS.viewed('docs', r.id); bindZoom(v); }
      var f = v.querySelector('[data-mfilter]'); if (f) f.addEventListener('input', function () { var q = NS.norm(f.value); $$('.clist .row', v).forEach(function (row) { row.style.display = !q || (row.dataset.q || '').indexOf(q) >= 0 ? '' : 'none'; }); });
    },
    act: {
      box: function (el) { ui.push({ v: 'box', id: el.dataset.id }); },
      mail: function (el) { ui.push({ v: 'mail', id: el.dataset.id }); },
      att: function (el) {
        var t = el.dataset.t, id = el.dataset.id, route = ui.route();
        if (t === 'doc') {
          var doc = NS.rec('docs', id), mail = route.v === 'mail' && NS.rec('mails', route.id);
          if (doc && doc.device && doc.device !== 'evidence' && !devHas(NS.S.active, doc) && mailedDocument(mail, id, NS.S.active)) {
            ui.push({ v: 'attachment', id: id, mail: mail.id });
          } else ui.openDoc(id);
        } else if (t === 'photo') ui.openPhoto(id);
        else if (t === 'audio') ui.openAudioSheet(id);
      },
      saveMail: function (el) { var k = 'mails:' + el.dataset.id; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } ui.rerender(); }
    }
  };
  function attHtml(list) {
    return (list || []).map(function (a) {
      var t = a.indexOf('p:') === 0 ? 'photo' : a.indexOf('a:') === 0 ? 'audio' : 'doc', id = a.replace(/^[pad]:/, '');
      var rec = t === 'photo' ? NS.rec('photos', id) : t === 'audio' ? NS.rec('audio', id) : NS.rec('docs', id);
      if (!rec) return '';
      return '<button class="attch" data-a="att" data-t="' + t + '" data-id="' + esc(id) + '"><span class="ad">' + (t === 'photo' ? 'JPG' : t === 'audio' ? 'M4A' : 'PDF') + '</span><span><b style="display:block;font-size:15px">' + esc(rec.title || rec.cap || id) + '</b><span style="font-size:12px;color:var(--label2)">' + (t === 'audio' ? NS.dur(P.dur(rec)) : 'Tap to open') + '</span></span></button>';
    }).join('');
  }
  NS.attHtml = attHtml;
  function mailView(r, c) {
    var m = NS.rec('mails', r.id); if (!m || (!NS.preview.all && (!devHas(c.devId, m) || !NS.visible(m, c.devId)))) return view(h.nav({ back: '' }) + h.empty('Message unavailable'));
    var html = h.nav({ back: '', right: h.icbtn(NS.isSaved('mails:' + m.id) ? NS.ic.bookmarkFill : NS.ic.bookmark, 'saveMail', ' data-id="' + esc(m.id) + '"', 'Save to Evidence') }) + '<div class="scroll notop"><div class="mail-h"' + h.lp('mails:' + m.id) + '><div class="fr">' + h.av(m.fromChar || m.fromName || m.from, 40) + '<div><b>' + esc(m.fromName || m.from) + '</b><div class="mt">' + esc(NS.tr('To:')) + ' ' + esc(NS.tr(m.toName || m.to || '')) + (m.cc ? ' · Cc: ' + esc(m.cc) : '') + '</div></div></div><h2>' + esc(m.subj) + '</h2><div class="mt">' + esc(NS.fullDate(m.t) + NS.copy(' at ',' à ',' a las ') + NS.hm(m.t)) + (m.box === 'recovered' ? ' · '+NS.tr('recovered') : '') + '</div></div><div class="mail-b"' + h.lp('mails:' + m.id) + '>' + NS.md(NS.catalog?NS.field(m,'body'):m.body) + attHtml(m.att) + '</div></div>';
    return view(html);
  }

  /* ======================== Files / documents ======================== */
  NS.docHtml = function (d) {
    return '<div class="paper"' + h.lp('docs:' + d.id) + '>' + (d.conf ? '<div class="conf">' + esc(d.conf) + '</div>' : '') + '<div class="hd"><span>' + esc((NS.catalog?NS.field(d,'org'):d.org) || '') + '</span><span>' + esc((NS.catalog?NS.field(d,'ref'):d.ref) || '') + '</span></div><h1>' + esc((NS.catalog?NS.field(d,'title'):d.title)) + '</h1>' + NS.md(NS.catalog?NS.field(d,'body'):d.body) +
      (d.imgs ? d.imgs.map(function (p) { return '<img src="' + h.photoUrl(p) + '" style="margin:10px 0;border-radius:2px" data-a="openPhotoSheet" data-id="' + esc(p) + '" alt="' + esc((NS.rec('photos', p) || {}).cap || '') + '">'; }).join('') : '') +
      (d.audio ? '<div style="font-family:var(--font)">' + attHtml(d.audio.map(function (x) { return 'a:' + x; })) + '</div>' : '') + '</div>';
  };
  ui.openDoc = function (id) {
    var d = NS.rec('docs', id); if (!d) return;
    var D = NS.D();
    if (D.app === 'files' || D.app === 'evidence') ui.push({ v: 'doc', id: id });
    else NS.openItem('docs:' + id);
  };
  function docView(r, c, backLabel) {
    var d = NS.rec('docs', r.id);
    // Restored routes bypass ui.openDoc; the renderer must enforce the same gates.
    // Filed follow-ups belong to the shared case, not to the active phone's frozen snapshot.
    // The filing flag is authoritative, even if a scripted event later moves the case clock back.
    var filedCaseStatement = d && backLabel === 'Case Files' && d.device === 'evidence' && d.filedBy;
    var unavailable = d && (filedCaseStatement
      ? !NS.has('iv:' + d.filedBy) || !NS.visible(d, 'evidence')
      : !NS.visible(d, c.devId) || !NS.visible(d, typeof d.device === 'string' ? d.device : c.devId));
    if (!d || (!NS.preview.all && (unavailable || NS.docLocked?.(r.id)))) return view(h.nav({ back: backLabel || '' }) + h.empty('Document unavailable'));
    if (!NS.preview.all && backLabel === 'Files' && !devHas(c.devId, d)) return view(h.nav({ back: 'Files' }) + h.empty('Document unavailable'));
    if (!NS.preview.all && backLabel === 'Case Files' && d.device && d.device !== 'evidence' && !devHas(c.devId, d) && ![].concat(d.device).some(function (id) { return NS.devAuthorized(id) && NS.D(id).unlocked; })) return view(h.nav({ back: 'Case Files' }) + h.empty('Document unavailable'));
    return view(h.nav({ back: backLabel || '', title: d.title, right: h.icbtn(NS.ic.search, 'docFind', '', 'Find in document') + h.icbtn(NS.isSaved('docs:' + d.id) ? NS.ic.bookmarkFill : NS.ic.bookmark, 'saveDoc', ' data-id="' + esc(d.id) + '"', 'Save to Evidence') }) +
      '<div class="scroll notop"><div class="docwrap">' + NS.docHtml(d) + '</div></div>');
  }
  NS.docView = docView;
  ui.actions.saveDoc = function (el) { var k = 'docs:' + el.dataset.id; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } ui.rerender(); };
  ui.actions.docFind = function (el) {
    var v = el.closest('.view'); if (v.querySelector('.findbar')) return;
    var bar = document.createElement('div'); bar.className = 'findbar glass'; bar.innerHTML = NS.ic.search + '<input placeholder="Find in document" aria-label="Find"><span class="fc" style="font-size:13px;color:var(--label2)"></span><button class="circbtn" aria-label="Close">' + NS.ic.close + '</button>';
    v.appendChild(bar);
    var paper = v.querySelector('.paper'), orig = paper.innerHTML, inp = bar.querySelector('input');
    inp.focus();
    inp.addEventListener('input', function () {
      paper.innerHTML = orig; var q = inp.value.trim(); if (q.length < 2) { bar.querySelector('.fc').textContent = ''; return; }
      var n = 0, walker = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT), nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (t) { var i = t.data.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return; var span = document.createElement('span'); span.innerHTML = esc(t.data).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), function (x) { n++; return '<mark class="find">' + x + '</mark>'; }); t.parentNode.replaceChild(span, t); });
      bar.querySelector('.fc').textContent = n + ' found';
      var first = paper.querySelector('mark.find'); if (first) first.scrollIntoView({ block: 'center' });
      NS.searched(q);
    });
    bar.querySelector('button').addEventListener('click', function () { paper.innerHTML = orig; bar.remove(); });
  };
  A.files = {
    render: function (r, c) {
      var devId = c.devId;
      if (r.v === 'doc') return docView(r, c, 'Files');
      var ds = items('docs', devId);
      if (r.v === 'folder') {
        var list = ds.filter(function (d) { return (d.folder || 'Documents') === r.id; }).sort(byTd);
        return view(h.nav({ back: 'Browse', title: r.id }) + '<div class="scroll">' + big(r.id) + '<div class="grp">' + (list.length ? list.map(function (d) { return '<button class="row" data-a="doc" data-id="' + esc(d.id) + '"' + h.lp('docs:' + d.id) + '>' + iconSq(NS.ic.doc, d.conf ? '#b3261e' : '#5e5ce6') + '<span class="rb"><span class="rt">' + esc(d.title) + '</span><span class="rs">' + esc((d.t ? NS.shortDate(d.t) + ' · ' : '') + (d.kind || 'PDF Document')) + '</span></span></button>'; }).join('') : h.empty('Empty folder')) + '</div></div>', { grouped: true });
      }
      var folders = {}; ds.forEach(function (d) { folders[d.folder || 'Documents'] = (folders[d.folder || 'Documents'] || 0) + 1; });
      var recent = ds.slice().sort(byTd).slice(0, 4);
      return view(h.nav({ title: 'Browse' }) + '<div class="scroll">' + big('Browse') + '<div class="gh">Locations</div><div class="grp">' + Object.keys(folders).sort().map(function (f) { return rowBtn({ a: 'folder', data: ' data-id="' + esc(f) + '"', lead: '<span style="color:#1e90ff">' + NS.ic.folder + '</span>', title: f, val: String(folders[f]) }); }).join('') + (Object.keys(folders).length ? '' : '<div class="empty">No files on this device</div>') + '</div>' +
        (recent.length ? '<div class="gh">Recents</div><div class="grp">' + recent.map(function (d) { return '<button class="row" data-a="doc" data-id="' + esc(d.id) + '"' + h.lp('docs:' + d.id) + '>' + iconSq(NS.ic.doc, d.conf ? '#b3261e' : '#5e5ce6') + '<span class="rb"><span class="rt">' + esc(d.title) + '</span><span class="rs">' + esc(d.folder || 'Documents') + '</span></span></button>'; }).join('') + '</div>' : '') + '</div>', { grouped: true });
    },
    after: function (v, r) { if (r.v === 'doc' && v && v.querySelector('.docwrap > .paper')) { NS.viewed('docs', r.id); bindZoom(v); } },
    act: { folder: function (el) { ui.push({ v: 'folder', id: el.dataset.id }); }, doc: function (el) { ui.push({ v: 'doc', id: el.dataset.id }); } }
  };
  function bindZoom(v) {
    var p = v.querySelector('.paper'); if (!p) return; var z = 1;
    v.querySelector('.docwrap').addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); z = Math.max(.8, Math.min(2.2, z * (e.deltaY < 0 ? 1.08 : .93))); p.style.zoom = z; }, { passive: false });
    v.querySelector('.docwrap').addEventListener('dblclick', function () { z = z > 1 ? 1 : 1.5; p.style.zoom = z; });
  }
  NS.bindZoom = bindZoom;

  /* ======================== Calendar ======================== */
  A.calendar = {
    render: function (r, c) {
      var devId = c.devId;
      var evs = items('cal', devId);
      if(r.v === 'agenda') {
        var sorted=evs.slice().sort(byT);
        return view(h.nav({back:'Calendar',title:'Agenda',always:true})+'<div class="scroll">'+big('Agenda')+'<div class="grp">'+sorted.map(function(e){return rowBtn({a:'evt',data:' data-id="'+esc(e.id)+'"',lp:'cal:'+e.id,title:e.title,sub:NS.fullDate(e.start)+(e.allDay?'':' · '+NS.hm(e.start))});}).join('')+'</div></div>',{grouped:true});
      }
      var base = NS.pd(r.m || c.now.slice(0, 7) + '-01');
      var y = base.getUTCFullYear(), mo = base.getUTCMonth();
      var sel = r.d || (c.now.slice(0, 7) === (y + '-' + String(mo + 1).padStart(2, '0')) ? c.now.slice(0, 10) : y + '-' + String(mo + 1).padStart(2, '0') + '-01');
      var first = new Date(Date.UTC(y, mo, 1)), startDow = first.getUTCDay(), days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      var cells = [];
      for (var i = 0; i < startDow; i++) cells.push('<button class="o"></button>');
      for (var d = 1; d <= days; d++) {
        var ds = y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        var has = evs.some(function (e) { return (e.start || '').slice(0, 10) <= ds && ((e.end || e.start) || '').slice(0, 10) >= ds; });
        cells.push('<button data-a="day" data-d="' + ds + '" class="' + (ds === sel ? 'sel ' : '') + (ds === c.now.slice(0, 10) ? 'today' : '') + '"><span>' + d + '</span>' + (has ? '<i></i>' : '<i style="opacity:0"></i>') + '</button>');
      }
      var dayEvs = evs.filter(function (e) { return (e.start || '').slice(0, 10) <= sel && ((e.end || e.start) || '').slice(0, 10) >= sel; }).sort(byT);
      var prev = new Date(Date.UTC(y, mo - 1, 1)), next = new Date(Date.UTC(y, mo + 1, 1));
      var html = h.nav({ title: NS.MONTHS[mo] + ' ' + y, right: h.icbtn(NS.ic.back, 'mon', ' data-m="' + NS.iso(prev).slice(0, 10) + '"', 'Previous month') + h.icbtn('<span style="transform:scaleX(-1);display:flex">' + NS.ic.back + '</span>', 'mon', ' data-m="' + NS.iso(next).slice(0, 10) + '"', 'Next month') }) +
        '<div class="scroll"><div class="calm"><button class="agenda-button" data-a="agenda">Agenda</button><div class="mh"><b>' + NS.MONTHS[mo] + ' ' + y + '</b><button data-a="mon" data-m="' + c.now.slice(0, 7) + '-01" style="color:var(--red);font-weight:600;font-size:15px">Today</button></div><div class="wk">' + Array.from({length:7}, function(_,i){return new Intl.DateTimeFormat(NS.language(),{weekday:'narrow',timeZone:'UTC'}).format(new Date(Date.UTC(2025,5,1+i)));}).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="dg">' + cells.join('') + '</div></div>' +
        '<div class="gh" style="padding-top:14px">' + esc(NS.longDate(sel + 'T00:00')) + '</div><div class="evl">' + (dayEvs.length ? dayEvs.map(function (e) { return '<button class="ev" style="--c:' + esc(e.color || '#ff3b30') + '" data-a="evt" data-id="' + esc(e.id) + '"' + h.lp('cal:' + e.id) + '><span class="eb"></span><span><b>' + esc(e.title) + '</b><span>' + esc(e.allDay ? 'All-day' : NS.hm(e.start) + (e.end ? ' – ' + NS.hm(e.end) : '')) + (e.place ? ' · ' + esc(e.place) : '') + '</span></span></button>'; }).join('') : '<div style="color:var(--label2);padding:10px 4px">No Events</div>') + '</div></div>';
      return view(html);
    },
    act: {
      agenda:function(){ui.push({v:'agenda'});},
      day: function (el) { var r = ui.route(); r.d = el.dataset.d; NS.save(); ui.rerender(); },
      mon: function (el) { var r = ui.route(); r.m = el.dataset.m; r.d = null; NS.save(); ui.rerender(); },
      evt: function (el) {
        var e = NS.rec('cal', el.dataset.id); NS.viewed('cal', e.id);
        ui.sheet({ title: 'Event', html: '<div style="padding:4px 4px 10px"' + h.lp('cal:' + e.id) + '><div style="font-size:24px;font-weight:700;line-height:1.2">' + esc(e.title) + '</div>' + (e.place ? '<div style="color:var(--label2);margin-top:4px">' + esc(e.place) + '</div>' : '') + '<div style="margin-top:12px;font-size:15px">' + esc(NS.longDate(e.start)) + '<br>' + esc(e.allDay ? 'All-day' : NS.copy('from ','de ','de ') + NS.hm(e.start) + (e.end ? NS.copy(' to ',' à ',' a ') + NS.hm(e.end) : '')) + '</div>' + (e.notes ? '<div style="margin-top:14px;padding:12px;border-radius:14px;background:var(--fill2);white-space:pre-wrap;font-size:15px">' + esc(e.notes) + '</div>' : '') + '<button class="bigbtn sec" style="margin:16px 0 0;width:100%" data-a="evSave" data-id="' + esc(e.id) + '">' + (NS.isSaved('cal:' + e.id) ? 'Remove from Evidence' : 'Save to Evidence') + '</button></div>' });
      }
    }
  };
  ui.actions.evSave = function (el) { var k = 'cal:' + el.dataset.id; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.sound('save'); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } ui.closeLayer(); };

  /* ======================== Voice Memos ======================== */
  A.voicememos = {
    render: function (r, c) {
      var devId = c.devId;
      if (r.v === 'memo') { var a = NS.rec('audio', r.id); if(!P.available(a))return view(h.nav({back:'All Recordings'})+h.empty('Recording unavailable')); return view(h.nav({ back: 'All Recordings', title: a ? a.title : '' }) + '<div class="scroll">' + big(a ? a.title : 'Recording', a ? NS.fullDate(a.t) + ' · ' + NS.hm(a.t) + (a.place ? ' · ' + (NS.field?NS.field(a,'place'):a.place) : '') : '') + P.html(r.id, { noTitle: true }) + (a && a.desc ? '<div class="gf" style="margin-top:-6px">' + esc(a.desc) + '</div>' : '') + '</div>', { grouped: true }); }
      var list = items('audio', devId, function (a) { return !a.id.startsWith('a_clip_') && a.kind !== 'voicemail' && a.kind !== 'call' && !(a.deleted && !(a.delReq && NS.ok(a.delReq))); }).sort(byTd);
      var normal = list.filter(function (a) { return !a.deleted; }), del = list.filter(function (a) { return a.deleted; });
      function rowsOf(l) { return l.map(function (a) { return '<button class="row" data-a="memo" data-id="' + esc(a.id) + '"' + h.lp('audio:' + a.id) + '><span class="vm-symbol" aria-hidden="true">' + NS.ic.wave + '</span><span class="rb"><span class="rt" style="font-weight:600">' + esc(a.title) + '</span><span class="rs">' + esc(NS.shortDate(a.t)) + ' · ' + esc((NS.field?NS.field(a,'place'):a.place) || '') + '</span></span><span class="rv">' + NS.dur(P.dur(a)) + NS.ic.chev + '</span></button>'; }).join(''); }
      return view(h.nav({ title: 'All Recordings' }) + '<div class="scroll vm">' + big('All Recordings') + '<div class="grp">' + (normal.length ? rowsOf(normal) : h.empty('No Recordings')) + '</div>' + (del.length ? '<div class="gh">Recently Deleted · recovered</div><div class="grp">' + rowsOf(del) + '</div>' : '') + '</div>', { grouped: true });
    },
    after: function (v, r) { if (r.v === 'memo' && P.available(NS.rec('audio',r.id))) { P.bind(v.querySelector('.player')); NS.viewed('audio', r.id); } },
    act: { memo: function (el) { ui.push({ v: 'memo', id: el.dataset.id }); } }
  };

  /* ======================== Settings ======================== */
  A.settings = {
    render: function (r, c) {
      var dv = c.dev, D = c.D, s = NS.S.settings, owner = NS.char(dv.owner);
      if (r.v === 'about') {
        return view(h.nav({ back: 'Settings', title: 'About' }) + '<div class="scroll">' + big('About') + '<div class="grp">' + [['Name', (dv.label || '')], ['Owner', owner.full || owner.name], ['Model', dv.model || 'iPhone'], ['iOS Version', dv.os || '27.0'], ['Capacity', dv.capacity || '256 GB'], ['Available', dv.free || '41.2 GB'], ['Source', dv.source || 'Recovered device'], ['Examination', dv.exam || 'Read-only forensic image']].map(function (x) { return '<div class="row"><span class="rb"><span class="rt">' + esc(x[0]) + '</span></span><span class="rv">' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' + (dv.aboutNote ? '<div class="gf" style="margin-top:-10px">' + esc(dv.aboutNote) + '</div>' : '') + '</div>', { grouped: true });
      }
      if (r.v === 'storage') {
        var counts = [['Messages', NS.convsFor(c.devId).length + ' conversations'], ['Photos', NS.photosFor(c.devId).length + ' items'], ['Notes', items('notes', c.devId).length + ' notes'], ['Mail', items('mails', c.devId).length + ' messages'], ['Voice Memos', items('audio', c.devId).length + ' recordings']];
        return view(h.nav({ back: 'General', title: 'Storage' }) + '<div class="scroll">' + big(NS.copy('iPhone Storage','Stockage iPhone','Almacenamiento del iPhone')) + '<div class="grp"><div class="row"><span class="rb"><span class="rt">' + esc(dv.capacity || '256 GB') + '</span><span class="rs">' + esc(dv.used || '214.8 GB used') + '</span></span></div></div><div class="grp">' + counts.map(function (x) { return '<div class="row"><span class="rb"><span class="rt">' + x[0] + '</span></span><span class="rv">' + x[1] + '</span></div>'; }).join('') + '</div></div>', { grouped: true });
      }
      if (r.v === 'general') return view(h.nav({ back: 'Settings', title: 'General' }) + '<div class="scroll">' + big('General') + '<div class="grp">' + rowBtn({ a: 'go', data: ' data-v="about"', title: 'About' }) + rowBtn({ a: 'go', data: ' data-v="storage"', title: 'iPhone Storage' }) + '</div><div class="grp"><div class="row"><span class="rb"><span class="rt">Backup</span><span class="rs">' + esc(dv.backup || 'Imaged by Evidence lab · read-only') + '</span></span></div></div></div>', { grouped: true });
      if (r.v === 'display') {
        var t = D.theme || dv.theme || 'light';
        return view(h.nav({ back: 'Settings', title: 'Display' }) + '<div class="scroll">' + big('Display & Brightness') + '<div class="gh">Appearance · this device</div><div class="grp"><div style="display:flex;justify-content:space-around;padding:16px">' + ['light', 'dark', 'auto'].map(function (m) { return '<button data-a="theme" data-t="' + m + '" style="display:flex;flex-direction:column;align-items:center;gap:8px;font-size:15px"><span style="width:62px;height:120px;border-radius:12px;border:2px solid ' + (t === m ? 'var(--blue)' : 'var(--sep)') + ';background:' + (m === 'light' ? '#f2f2f7' : m === 'dark' ? '#1c1c1e' : 'linear-gradient(90deg,#f2f2f7 50%,#1c1c1e 50%)') + '"></span>' + (m === 'auto' ? 'Automatic' : m[0].toUpperCase() + m.slice(1)) + '<span style="width:22px;height:22px;border-radius:11px;border:1.5px solid ' + (t === m ? 'var(--blue)' : 'var(--label3)') + ';background:' + (t === m ? 'var(--blue)' : 'none') + '"></span></button>'; }).join('') + '</div></div>' +
          '<div class="gh">Text size · all devices</div><div class="grp"><div class="row" style="gap:14px"><span style="font-size:13px">A</span><input type="range" class="sl" min="0.85" max="1.4" step="0.05" value="' + (s.text || 1) + '" data-set="text" aria-label="Text size"><span style="font-size:22px">A</span></div></div></div>', { grouped: true });
      }
      if (r.v === 'sound') return view(h.nav({ back: 'Settings', title: 'Sounds' }) + '<div class="scroll">' + big('Sounds & Haptics') + '<div class="gh">Volume</div><div class="grp"><div class="row" style="gap:14px">' + NS.ic.speaker + '<input type="range" class="sl" min="0" max="1" step="0.05" value="' + (s.vol || 0) + '" data-set="vol" aria-label="Volume"></div>' +
        '<div class="row"><span class="rb"><span class="rt">Silent Mode</span></span><button class="tgl' + (s.mute ? ' on' : '') + '" data-a="tg" data-k="mute" aria-label="Silent mode"></button></div><div class="row"><span class="rb"><span class="rt">Haptics</span></span><button class="tgl' + (s.haptics ? ' on' : '') + '" data-a="tg" data-k="haptics" aria-label="Haptics"></button></div></div><div class="gf">Notification, keyboard and call sounds play through the game. Silent mode mutes all of them.</div></div>', { grouped: true });
      if (r.v === 'access') return view(h.nav({ back: 'Settings', title: 'Accessibility' }) + '<div class="scroll">' + big('Accessibility') + '<div class="grp"><div class="row"><span class="rb"><span class="rt">Reduce Motion</span></span><button class="tgl' + (!s.motion ? ' on' : '') + '" data-a="tg" data-k="motion" data-inv="1" aria-label="Reduce motion"></button></div>' + rowBtn({ a: 'go', data: ' data-v="display"', title: 'Display & Text Size' }) + '</div><div class="gf">Every recording has a full written transcript (tap “Show full transcript”). No puzzle needs sound or colour to solve.</div></div>', { grouped: true });
      if (r.v === 'wall') { var w = dv.wallpaper || {}; var url = NS.wallUrl(w); return view(h.nav({ back: 'Settings', title: 'Wallpaper' }) + '<div class="scroll">' + big('Wallpaper') + '<div style="display:flex;gap:14px;justify-content:center;padding:10px"><div style="width:150px;height:300px;border-radius:24px;background:' + (url ? 'url(\'' + url + '\') center/cover' : (w.css || '#333')) + ';position:relative;box-shadow:0 6px 20px rgba(0,0,0,.25)"><div style="position:absolute;top:40px;left:0;right:0;text-align:center;color:#fff;font-size:40px;font-weight:600">' + NS.clockTxt(NS.caseNow()) + '</div></div></div><div class="gf" style="margin-top:6px;text-align:center">' + esc(w.label || 'Wallpaper set by the owner') + '</div></div>', { grouped: true }); }
      if (r.v === 'game') return gameSettings(r, c);
      if (r.v === 'credits') return view(h.nav({back:'Settings',title:'Media credits',always:true})+'<div class="scroll credits">'+big('Media credits')+'<p>Photos have been resized for the phone. Contact portraits are crops. Each image retains its source licence.</p>'+NS.M.mediaCredits.map(function(m){return '<article><b data-verbatim>'+esc(m.title)+'</b><div data-verbatim>'+esc(m.artist)+'</div><small>'+esc(m.license)+'</small><div><a href="'+esc(m.source)+'" target="_blank" rel="noopener noreferrer">Source</a>'+(m.licenseUrl?'<a href="'+esc(m.licenseUrl)+'" target="_blank" rel="noopener noreferrer">Licence</a>':'')+'</div></article>';}).join('')+'</div>');
      var studio = NS.canEdit ? '<div class="grp">' + rowBtn({ a: 'studio', lead: iconSq(NS.ic.edit, '#5e5ce6'), title: 'Story Studio', sub: 'Author tools · visible only to you' }) + '</div>' : '';
      return view(h.nav({ title: 'Settings' }) + '<div class="scroll">' + big('Settings') + '<div class="grp"><div class="row">' + h.av(dv.owner, 62) + '<span class="rb"><span class="rt" style="font-size:20px">' + esc(owner.full || owner.name) + '</span><span class="rs">' + esc(dv.account || 'Account, iCloud, Media & Purchases') + '</span></span></div></div>' +
        '<div class="grp">' + rowBtn({ a: 'go', data: ' data-v="general"', lead: iconSq(NS.ic.sliders, '#8e8e93'), title: 'General' }) + rowBtn({ a: 'go', data: ' data-v="access"', lead: iconSq(NS.ic.person, '#0a84ff'), title: 'Accessibility' }) + rowBtn({ a: 'go', data: ' data-v="display"', lead: iconSq(NS.ic.sun, '#0a84ff'), title: 'Display & Brightness' }) + rowBtn({ a: 'go', data: ' data-v="wall"', lead: iconSq(NS.ic.grid, '#30b0c7'), title: 'Wallpaper' }) + rowBtn({ a: 'go', data: ' data-v="sound"', lead: iconSq(NS.ic.speaker, '#ff2d55'), title: 'Sounds & Haptics' }) + '</div>' +
        '<div class="grp">'+rowBtn({a:'language',lead:iconSq(NS.ic.globe,'#3278aa'),title:'Language',val:NS.languageLabel()})+rowBtn({a:'tutorial',lead:iconSq(NS.ic.bookmark,'#6557a0'),title:'How to play'})+rowBtn({a:'go',data:' data-v="credits"',lead:iconSq(NS.ic.grid,'#66767a'),title:'Media credits'})+'</div>'+'<div class="grp">' + rowBtn({ a: 'go', data: ' data-v="game"', lead: iconSq(NS.ic.shield, '#1c2433'), title: 'Investigation', sub: 'Save, restore or restart the case' }) + '</div>' + studio + '</div>', { grouped: true });
    },
    after: function (v) {
      $$('[data-set]', v).forEach(function (inp) { inp.addEventListener('input', function () { NS.S.settings[inp.dataset.set] = +inp.value; if (inp.dataset.set === 'vol') NS.player?.syncVolume(); NS.save(); ui.applyTheme(); }); });
      var ta = v.querySelector('#importSave'); if (ta) { }
    },
    act: {
      go: function (el) { ui.push({ v: el.dataset.v }); },
      theme: function (el) { NS.D().theme = el.dataset.t; NS.save(); ui.applyTheme(); ui.rerender(); },
      tg: function (el) { var s = NS.S.settings, k = el.dataset.k; s[k] = !s[k]; NS.save(); ui.applyTheme(); ui.rerender(); },
      language:function(){NS.pickLanguage(function(){ui.rerender();});},
      tutorial:function(){NS.showTutorial(function(){ui.rerender();},true);},
      studio: function () { if (NS.studio) NS.studio.open(); },
      exportSave: function () { var code = NS.exportSave(); var box = document.querySelector('#saveCode'); if (box) { box.value = code; box.select(); } try { navigator.clipboard.writeText(code); ui.toast('Save code copied'); } catch (e) { ui.toast('Select and copy the code'); } },
      exportRecovery: function () {
        var code = NS.recoveryCode(), box = document.querySelector('#saveCode');
        if (code && box) { box.value = code; box.focus(); box.select(); }
      },
      importSave: function () { var box = document.querySelector('#saveCode'); try { NS.importSave(box.value); ui.toast('Investigation restored'); setTimeout(function () { location.reload(); }, 600); } catch (e) { ui.toast(e.message); } },
      restart: function () { ui.confirmRestart(); }
    }
  };
  function gameSettings(r, c) {
    var M = NS.M || {};
    return view(h.nav({ back: 'Settings', title: 'Investigation' }) + '<div class="scroll">' + big('Investigation') + '<div class="gh">Progress</div><div class="grp"><div class="row"><span class="rb"><span class="rt">Devices authorized</span></span><span class="rv">' + NS.devList().length + '</span></div><div class="row"><span class="rb"><span class="rt">Evidence saved</span></span><span class="rv">' + NS.S.savedOrder.length + '</span></div><div class="row"><span class="rb"><span class="rt">Autosave</span></span><span class="rv">On · this browser</span></div></div>' +
      '<div class="gh">Help</div><div class="grp"><div class="row"><span class="rb"><span class="rt">Offer help when I’m stuck</span></span><button class="tgl' + (!NS.S.settings.noStuckOffer ? ' on' : '') + '" data-a="tg" data-k="noStuckOffer" aria-label="Offer help when I’m stuck"></button></div></div><div class="gf">If the case doesn’t move for about ten minutes, the game offers a clue. You can always ask with Stuck? in Evidence.</div>' +
      '<div class="gh">Save code</div><div class="grp" style="padding:12px"><textarea id="saveCode" style="width:100%;height:80px;border-radius:12px;border:1px solid var(--sep);background:var(--bg);color:var(--label);padding:8px;font-size:12px" placeholder="Paste a save code here to restore, or tap Export"></textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="bigbtn sec" style="margin:0;flex:1" data-a="exportSave">Export</button><button class="bigbtn" style="margin:0;flex:1" data-a="importSave">Restore</button></div></div>' +
      (NS.recoveryCode() ? '<div class="gh">' + esc(NS.language() === 'fr' ? 'Récupération' : 'Recovery') + '</div><div class="grp">' + rowBtn({ a: 'exportRecovery', title: NS.language() === 'fr' ? 'Exporter la sauvegarde précédente' : 'Export earlier save', chev: false }) + '</div><div class="gf">' + esc(NS.language() === 'fr' ? 'Une sauvegarde illisible a été conservée. Ce code peut servir à la récupération, mais sa restauration n’est pas garantie. Un nouveau départ supprime aussi cette copie.' : 'An unreadable save was retained. This copy may help with recovery, but restoring it is not guaranteed. Starting over also erases this copy.') + '</div>' : '') +
      '<div class="grp">' + rowBtn({ a: 'restart', title: 'Start a New Investigation', cls: 'destructive', chev: false }) + '</div>' +
      '<div class="gh">About this game</div><div class="grp"><div class="row"><span class="rb"><span class="rs" style="-webkit-line-clamp:30">' + esc(M.credits || '') + '</span></span></div></div></div>', { grouped: true });
  }

  /* ======================== Social: Instagram (glimpse) & X (chirp) ======================== */
  /* A phone only knows what its apps had loaded the last time someone opened them.
     socialNow is that moment for each extraction; Messages keeps its own clock. */
  NS.socialNow = function (devId) { var d = NS.dev(devId); return (d && d.socialNow) || NS.devNow(devId); };
  function sNow(devId) { return NS.socialNow(devId); }
  /* Labels ("17 hours ago") are read against the phone's own clock, like a stale feed opened
     later. A forensic image never shows a dead owner's post as "8 min ago". */
  function lNow(devId) { var d = NS.dev(devId), n = NS.devNow(devId), c = sNow(devId); return n && c && n < c ? c : n; }
  function myProfile(app, devId) { var ow = NS.dev(devId).owner; return NS.list('profiles', function (p) { return p.app === app && p.char === ow; })[0]; }
  function canSeeProfile(pid, devId) { var p = NS.rec('profiles', pid); if (!p || !p.private) return true; var me = myProfile(p.app, devId); return (me && (me.id === pid || (me.following || []).indexOf(pid) >= 0)) || NS.preview.all; }
  function postVisible(p, devId, ownerView) {
    if (!p || !NS.visible(p, devId) || !canSeeProfile(p.by, devId)) return false;
    if (!NS.preview.all && p.t && p.t > sNow(devId)) return false;
    if (p.deleted && !(p.delReq && NS.ok(p.delReq))) return false;
    if (p.archived && !ownerView) return false;
    return true;
  }
  function profPosts(pid, devId, ownerView, opts) {
    opts = opts || {};
    return NS.list('posts', function (p) { return p.by === pid && !p.story === !opts.story && !p.replyTo && postVisible(p, devId, ownerView) && (opts.archived === undefined || !!p.archived === opts.archived); }).sort(byTd);
  }
  function feed(app, devId) {
    var me = myProfile(app, devId); var fol = me ? (me.following || []).concat([me.id]) : [];
    return NS.list('posts', function (p) { return p.app === app && !p.story && fol.indexOf(p.by) >= 0 && postVisible(p, devId, me && p.by === me.id) && !p.archived && !p.replyTo; }).sort(byTd);
  }
  function profAv(pid, size) { var p = NS.rec('profiles', pid); if (p && p.avatar === 'none') return '<span class="av" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .38) + 'px;background:linear-gradient(#a7acb4,#7d828a)">' + esc(NS.initials(p.name || p.handle)) + '</span>'; var src = p && NS.safeUrl(p.avatar); return src ? '<span class="av" style="width:' + size + 'px;height:' + size + 'px">' + h.avImg(src) + '</span>' : h.av(p ? (p.char || p.name) : pid, size, '', { avatar: '' }); }
  function socialComments(p, devId) { return (p.cmts || []).filter(function (cm) { return NS.ok(cm.req) && (NS.preview.all || !cm.t || cm.t <= sNow(devId)); }); }
  function directPost(p, devId) { var me = p && myProfile(p.app, devId); return p && postVisible(p, devId, me && p.by === me.id); }
  function profName(pid) { var p = NS.rec('profiles', pid); return p ? p.handle : pid; }
  function nfmt(n) { n = +n || 0; if (n >= 10000) return new Intl.NumberFormat(NS.language(), { notation: 'compact', maximumFractionDigits: 1 }).format(n); return n.toLocaleString(NS.language()); }
  function profAct(app) { return app === 'chirp' ? 'chProf' : 'prof'; }
  function handleTo(app, handle) {
    var hnd = String(handle || '').replace(/[.,!?:;)]+$/, '').toLowerCase();
    return NS.list('profiles', function (p) { return p.app === app && String(p.handle).toLowerCase() === hnd && NS.ok(p.req); })[0];
  }
  /* Captions and replies stay translatable; only @handles become links to that app's profile. */
  function richText(text, app) {
    var s = text || '';
    if (s.indexOf('@') < 0) return esc(s);
    var tr = NS.tr(s);
    return '<span data-verbatim>' + esc(tr).replace(/@([A-Za-z0-9_.]+)/g, function (all, hnd) {
      var p = handleTo(app, hnd); if (!p) return all;
      return '<span class="mention" data-a="' + profAct(app) + '" data-id="' + esc(p.id) + '">@' + esc(hnd.replace(/[.]+$/, '')) + '</span>' + (/[.]$/.test(hnd) ? '.' : '');
    }) + '</span>';
  }
  function socialName(app, who) {
    var p = NS.list('profiles', function (x) { return x.app === app && x.char === who; })[0];
    return p ? (p.name || p.handle) : (NS.char(who).name || who);
  }
  function socialProfileOf(app, who) { return NS.list('profiles', function (x) { return x.app === app && x.char === who; })[0]; }
  function curTab(app) { var st = ui.navOf(app); return (st[0] && st[0].tab) || 'home'; }
  /* Each tab keeps its own stack, like the real apps: switching tabs never adds a Back step. */
  function switchTab(app, t) {
    var D = NS.D(); D.tabs = D.tabs || {}; var T = D.tabs[app] = D.tabs[app] || {};
    var st = ui.navOf(app), cur = curTab(app);
    ui.saveScroll();
    if (cur === t) {
      if (st.length > 1) { st.length = 1; NS.save(); ui.renderView('pop'); }
      else { var sc = document.querySelector('#os .appwin.on .view .scroll'); if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' }); }
      return;
    }
    T[cur] = NS.clone(st);
    var next = T[t] && T[t].length ? T[t] : [{ v: 'root', tab: t }];
    st.length = 0; next.forEach(function (r) { st.push(NS.clone(r)); });
    NS.save(); ui.renderView();
  }
  function sharedPostCard(m, devId) {
    var p = NS.rec('posts', m.post), ok = p && directPost(p, devId), app = p ? p.app : 'glimpse';
    if (!ok) return '<span class="sharecard gone" data-a="noop"><b>' + esc(app === 'chirp' ? 'This post is unavailable.' : 'Post unavailable') + '</b><span>' + esc(p && p.deleted ? 'It may have been deleted.' : 'This account may be private.') + '</span></span>';
    var img = (p.imgs || [])[0];
    return '<span class="sharecard ' + (app === 'chirp' ? 'x' : 'ig') + '" data-a="sharedPost" data-id="' + esc(p.id) + '"><span class="sc-h">' + profAv(p.by, 22) + '<b>' + esc(app === 'chirp' ? (NS.rec('profiles', p.by) || {}).name || '' : profName(p.by)) + '</b>' + (app === 'chirp' ? '<span>@' + esc(profName(p.by)) + '</span>' : '') + '</span>' +
      (img ? '<img loading="lazy" src="' + h.photoUrl(img) + '" alt="' + esc((NS.rec('photos', img) || {}).alt || '') + '">' : '') +
      '<span class="sc-x">' + esc(NS.excerpt(p.x || '', 120)) + '</span><span class="sc-app">' + esc(ui.appName(app)) + '</span></span>';
  }
  NS.sharedPostCard = sharedPostCard;
  function openShared(el) {
    var p = NS.rec('posts', el.dataset.id); if (!p) return;
    var D = NS.D();
    if (D.app === p.app) ui.push({ v: 'post', id: p.id });
    else ui.go({ app: p.app, r: { v: 'post', id: p.id }, crumb: true });
  }
  NS.openSharedPost = openShared;

  /* ---------- the two social apps: shared look ---------- */
  /* The screens follow how the real apps are laid out. The icons are simple line drawings made for this game; no logos are used. */
  function sv(p, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 24) + '" height="' + (w || 24) + '" aria-hidden="true">' + p + '</svg>'; }
  var ST = ' fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var FILL = ' fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"';
  var HOUSE = 'M3.6 10.4 12 3.6l8.4 6.8v10H14.8v-6.2H9.2v6.2H3.6z';
  var SI = {
    home: sv('<path d="' + HOUSE + '"' + ST + '/>', 26), homeOn: sv('<path d="' + HOUSE + '"' + FILL + '/>', 26),
    reels: sv('<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"' + ST + '/><path d="M10 8.7v6.6l5.3-3.3z" fill="currentColor"/>', 26),
    send: sv('<path d="M21 3 3.2 10.1l7.1 2.9 2.9 7.3z"' + ST + '/><path d="m10.3 13 5.4-5.3"' + ST + '/>', 26),
    search: sv('<circle cx="10.5" cy="10.5" r="6.8"' + ST + '/><path d="m15.6 15.6 5 5"' + ST + '/>', 26),
    searchOn: sv('<circle cx="10.5" cy="10.5" r="6.8" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="m15.6 15.6 5 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>', 26),
    plus: sv('<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.5"' + ST + '/><path d="M12 8v8M8 12h8"' + ST + '/>', 26),
    heart: sv('<path d="M12 20.2s-7.6-4.5-9.1-9.4C1.8 7 4.3 4.2 7.3 4.2c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3 0 5.5 2.8 4.4 6.6-1.5 4.9-9.1 9.4-9.1 9.4z"' + ST + '/>', 24),
    comment: sv('<path d="M20.4 11.6a8.4 8.4 0 0 1-12.3 7.4L3.6 20.4l1.4-4.3A8.4 8.4 0 1 1 20.4 11.6z"' + ST + '/>', 24),
    repost: sv('<path d="M4.5 10.5V8.8a3.3 3.3 0 0 1 3.3-3.3h11l-3-3M19.5 13.5v1.7a3.3 3.3 0 0 1-3.3 3.3h-11l3 3"' + ST + '/>', 24),
    bookmark: sv('<path d="M6 3.6h12v17.2l-6-4.6-6 4.6z"' + ST + '/>', 24),
    bookmarkOn: sv('<path d="M6 3.6h12v17.2l-6-4.6-6 4.6z"' + FILL + '/>', 24),
    dots: sv('<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>', 20),
    menu: sv('<path d="M4 6.5h16M4 12h16M4 17.5h16"' + ST + '/>', 26),
    down: sv('<path d="m7 10 5 5 5-5"' + ST + '/>', 16),
    left: sv('<path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>', 24),
    personAdd: sv('<circle cx="9.5" cy="8" r="3.8"' + ST + '/><path d="M2.8 20c.6-3.8 3.4-6 6.7-6s6.1 2.2 6.7 6M18.5 7.5v6M15.5 10.5h6"' + ST + '/>', 18),
    grid: sv('<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"' + ST + '/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"' + ST + '/>', 24),
    tagged: sv('<rect x="3.5" y="3.5" width="17" height="17" rx="4"' + ST + '/><circle cx="12" cy="10" r="2.8"' + ST + '/><path d="M7 17.5c.8-2.2 2.7-3.4 5-3.4s4.2 1.2 5 3.4"' + ST + '/>', 24),
    camera: sv('<path d="M4 8.2h3l1.6-2.4h6.8L17 8.2h3v11H4z"' + ST + '/><circle cx="12" cy="13.4" r="3.4"' + ST + '/>', 22),
    phone: sv('<path d="M6.6 3.5h2.6l1.4 4.3-2 1.4a11 11 0 0 0 6.2 6.2l1.4-2 4.3 1.4v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"' + ST + '/>', 24),
    video: sv('<rect x="2.8" y="6" width="13.2" height="12" rx="2.5"' + ST + '/><path d="m16 10.4 5.2-3v9.2l-5.2-3z"' + ST + '/>', 24),
    compose: sv('<path d="M12.5 4H6a2.5 2.5 0 0 0-2.5 2.5v11.5A2.5 2.5 0 0 0 6 20.5h11.5A2.5 2.5 0 0 0 20 18v-6.5"' + ST + '/><path d="m10 14 .6-3 7.9-7.9a1.6 1.6 0 0 1 2.3 2.3l-7.9 7.9z"' + ST + '/>', 24),
    bell: sv('<path d="M6 16.5v-5.7a6 6 0 0 1 12 0v5.7l1.7 1.8H4.3zM9.8 20.6a2.4 2.4 0 0 0 4.4 0"' + ST + '/>', 26),
    bellOn: sv('<path d="M6 16.5v-5.7a6 6 0 0 1 12 0v5.7l1.7 1.8H4.3z"' + FILL + '/><path d="M9.8 20.6a2.4 2.4 0 0 0 4.4 0"' + ST + '/>', 26),
    mail: sv('<rect x="3" y="5.2" width="18" height="13.6" rx="2.2"' + ST + '/><path d="m3.6 7 8.4 6.1L20.4 7"' + ST + '/>', 26),
    mailOn: sv('<rect x="3" y="5.2" width="18" height="13.6" rx="2.2"' + FILL + '/><path d="m3.6 7 8.4 6.1L20.4 7" fill="none" stroke="var(--bg)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', 26),
    views: sv('<path d="M5 20v-8M10 20V5M15 20v-9M20 20V8"' + ST + '/>', 18),
    share: sv('<path d="M12 3.5v11M7.5 8 12 3.5 16.5 8M5 13v6.5h14V13"' + ST + '/>', 18),
    cal: sv('<rect x="3.5" y="5" width="17" height="15" rx="2.5"' + ST + '/><path d="M3.5 9.5h17M8 3v4M16 3v4"' + ST + '/>', 16),
    link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"' + ST + '/>', 16),
    badge: sv('<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.5 12.2 3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>', 15),
    write: sv('<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>', 24),
    lock: sv('<rect x="5" y="10.5" width="14" height="10" rx="2.2"' + ST + '/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"' + ST + '/>', 14),
    gear: sv('<circle cx="12" cy="12" r="3.2"' + ST + '/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"' + ST + '/>', 22),
    mic: sv('<rect x="9" y="3.5" width="6" height="11" rx="3"' + ST + '/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"' + ST + '/>', 22),
    image: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="3"' + ST + '/><circle cx="9" cy="10" r="1.8"' + ST + '/><path d="m4.5 18 5-5 3.5 3.5 2.5-2.5 4 4"' + ST + '/>', 22),
    archive: sv('<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4v4h4M12 7.5V12l3 2"' + ST + '/>', 22)
  };
  function sz(svg, n) { return svg.replace(/width="\d+" height="\d+"/, 'width="' + n + '" height="' + n + '"'); }
  function lang2() { return NS.language ? NS.language() : 'en'; }
  function fr() { return lang2() === 'fr'; }
  function fmtD(t, o) { var d = NS.pd(t); return d ? new Intl.DateTimeFormat(lang2(), Object.assign({ timeZone: 'UTC' }, o)).format(d) : ''; }
  function secsBetween(t, now) { var a = NS.pd(t), b = NS.pd(now); return a && b ? (b - a) / 1000 : 0; }
  /* 5m · 3h · 2d · 1w, as in comment threads */
  function agoShort(t, now) {
    var s = Math.max(0, secsBetween(t, now));
    if (s < 60) return NS.copy('now','à l’instant','ahora');
    if (s < 3600) return Math.floor(s / 60) + (NS.copy('m',' min',' min'));
    if (s < 86400) return Math.floor(s / 3600) + (NS.copy('h',' h',' h'));
    if (s < 604800) return Math.floor(s / 86400) + (NS.copy('d',' j',' d'));
    return Math.floor(s / 604800) + (NS.copy('w',' sem.',' sem'));
  }
  function sameYear(t, now) { var a = NS.pd(t), b = NS.pd(now); return a && b && a.getUTCFullYear() === b.getUTCFullYear(); }
  /* X rows: 3h, then "Feb 10", then "Feb 10, 2025" */
  function xWhen(t, now) {
    var s = secsBetween(t, now);
    if (s >= 0 && s < 86400) return agoShort(t, now);
    return fmtD(t, sameYear(t, now) ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
  }
  /* Instagram posts: "2 days ago", then "February 10", then "February 10, 2025" */
  function igWhen(t, now) {
    var s = secsBetween(t, now);
    if (s >= 0 && s < 604800) {
      var rtf = new Intl.RelativeTimeFormat(lang2(), { numeric: 'always' });
      if (s < 3600) return rtf.format(-Math.max(1, Math.floor(s / 60)), 'minute');
      if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour');
      return rtf.format(-Math.floor(s / 86400), 'day');
    }
    return fmtD(t, sameYear(t, now) ? { month: 'long', day: 'numeric' } : { month: 'long', day: 'numeric', year: 'numeric' });
  }
  function clock(t) { return fmtD(t, { hour: 'numeric', minute: '2-digit' }); }
  function xFull(t) { return clock(t) + ' · ' + fmtD(t, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function vb(s) { return '<span data-verbatim>' + esc(s) + '</span>'; }
  /* Words whose French depends on the app (Instagram « Suivi(e) », X « Abonné »). */
  function L2(en, frs) { return vb(NS.copy(en,frs)); }
  function hnum(s) { var x = 7; s = String(s); for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; }
  function xViews(p) { return p.views || Math.max(14, Math.round((p.likes || 0) * 27 + (p.reposts || 0) * 55 + hnum(p.id) % 260)); }
  function cnt(n) { return n ? '<b>' + esc(nfmt(n)) + '</b>' : ''; }
  function badge(pr) { return pr && pr.verified ? '<span class="vbadge" aria-label="Verified">' + SI.badge + '</span>' : ''; }
  function lockMark(pr) { return pr && pr.private ? '<span class="lockm">' + SI.lock + '</span>' : ''; }
  /* Flat top bar used by both apps. The phone's own Home button is added in front of it on top-level screens. */
  function socNav(o) {
    var left = o.back ? '<button class="sn-back" data-a="back" aria-label="Back">' + SI.left + '</button>' : (o.left || '<span></span>');
    return '<div class="nav always socnav' + (o.cls ? ' ' + o.cls : '') + '">' + left + '<div class="nt2">' + (o.titleHtml || esc(o.title || '')) + '</div>' + (o.right ? '<div class="nbs">' + o.right + '</div>' : '<span></span>') + '</div>';
  }
  function icb(icon, act, label, extra) { return '<button class="sn-ic" data-a="' + act + '" aria-label="' + esc(label) + '"' + (extra || '') + '>' + icon + '</button>'; }
  function dmWith(app, pid) {
    var devId = NS.S.active, pr = NS.rec('profiles', pid); if (!pr) return;
    var conv = convsFor(devId, app).filter(function (x) { return !x.group && (x.members || []).indexOf(pr.char) >= 0 && msgsFor(x, devId).length; })[0];
    if (conv) ui.push({ v: 'dm', id: conv.id }); else ui.toast('No messages with this account in this backup');
  }
  function mentionsOf(app, handle, devId) {
    var re = new RegExp('@' + String(handle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9_])', 'i');
    return NS.list('posts', function (p) { return p.app === app && !p.story && re.test(p.x || '') && postVisible(p, devId, false); });
  }

  /* ---------- Instagram ---------- */
  function igBar(tab, devId) {
    var me = myProfile('glimpse', devId);
    var n = convsFor(devId, 'glimpse').filter(function (x) { return isUnread(x, devId); }).length;
    function b(t, ic, label, extra) { return '<button class="' + (tab === t ? 'on' : '') + '" data-a="tab" data-t="' + t + '" aria-label="' + label + '">' + ic + (extra || '') + '</button>'; }
    return '<nav class="socbar igbar">' + b('home', tab === 'home' ? SI.homeOn : SI.home, 'Home') + b('reels', SI.reels, 'Reels') +
      b('dms', SI.send, 'Messages', n ? '<i class="sb-badge">' + n + '</i>' : '') + b('search', tab === 'search' ? SI.searchOn : SI.search, 'Search') +
      b('me', '<span class="sb-me">' + (me ? profAv(me.id, 26) : SI.tagged) + '</span>', 'Profile') + '</nav>';
  }
  // A picture uploaded in the Writer starts with a generic label. Say whose photo it is instead.
  function photoAlt(id, by) {
    var photo = NS.rec('photos', id) || {}, name = (NS.rec('profiles', by) || {}).name;
    return photo.alt && (photo.alt !== 'Instagram photo' || !name) ? NS.field(photo, 'alt') : name ? NS.copy('Photo by ', 'Photo de ', 'Foto de ') + name : '';
  }
  function igMedia(p) {
    var imgs = p.imgs || [];
    if (!imgs.length) return '';
    return '<div class="igp-media"><div class="pimgs' + (imgs.length > 1 ? ' multi' : '') + '" data-a="glOpen" data-id="' + esc(p.id) + '">' + imgs.map(function (i) { return '<img loading="lazy" src="' + h.photoUrl(i) + '" alt="' + esc(photoAlt(i, p.by)) + '">'; }).join('') + '</div>' +
      (imgs.length > 1 ? '<span class="igp-count">1/' + imgs.length + '</span>' : '') + '</div>' +
      (imgs.length > 1 ? '<div class="pdots2">' + imgs.map(function (x, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>' : '');
  }
  function glPost(p, devId, full) {
    var key = 'posts:' + p.id, now = lNow(devId), cmts = socialComments(p, devId), by = esc(p.by), pr = NS.rec('profiles', p.by) || {};
    var saved = NS.isSaved(key);
    return '<article class="post igp"' + h.lp(key) + '>' +
      '<div class="ph2"><button class="ph2-av" data-a="prof" data-id="' + by + '" aria-label="' + esc(profName(p.by)) + '">' + profAv(p.by, 32) + '</button><div><button class="ph2-name" data-a="prof" data-id="' + by + '">' + esc(profName(p.by)) + badge(pr) + '</button>' + (p.place ? '<span>' + esc(p.place) + '</span>' : '') + '</div><button class="igp-more" data-a="ro" aria-label="More">' + SI.dots + '</button></div>' +
      igMedia(p) +
      '<div class="pact"><span class="ia">' + SI.heart + cnt(p.likes) + '</span><button class="ia" data-a="glOpen" data-id="' + esc(p.id) + '" aria-label="Comments">' + SI.comment + cnt(cmts.length) + '</button><span class="ia">' + SI.repost + '</span><span class="ia">' + SI.send + '</span><span class="sp"></span><span class="ia' + (saved ? ' saved' : '') + '">' + (saved ? SI.bookmarkOn : SI.bookmark) + '</span></div>' +
      (p.x ? '<div class="cap"><button class="cap-name" data-a="prof" data-id="' + by + '">' + esc(profName(p.by)) + '</button> ' + richText(NS.catalog?NS.field(p,'x'):p.x, 'glimpse') + '</div>' : '') +
      (cmts.length && !full ? '<button class="when" data-a="glOpen" data-id="' + esc(p.id) + '">' + (cmts.length === 1 ? 'View 1 comment' : 'View all ' + cmts.length + ' comments') + '</button>' : '') +
      '<div class="ptime"><time datetime="' + esc(p.t) + '">' + vb(igWhen(p.t, now) + (full ? ' · ' + clock(p.t) : '')) + '</time></div>' +
      (p.deleted ? '<div class="rec">RECOVERED · DELETED BY ACCOUNT</div>' : p.archived ? '<div class="rec" style="color:var(--label2)">ARCHIVED · ONLY VISIBLE TO OWNER</div>' : '') +
      (full ? '<section class="igc"><div class="igc-grab"></div><h3>Comments</h3>' + (cmts.length ? cmts.map(function (cm) {
        return '<div class="igcm"><button aria-label="' + esc(profName(cm.by)) + '" data-a="prof" data-id="' + esc(cm.by) + '">' + profAv(cm.by, 32) + '</button><div class="cmt-b"><div class="cmt-h"><button class="cmt-name" data-a="prof" data-id="' + esc(cm.by) + '">' + esc(profName(cm.by)) + '</button><span class="cmt-t">' + (cm.t ? vb(agoShort(cm.t, now)) : '') + '</span></div><div class="cmt-x">' + richText(NS.catalog?NS.field(cm,'x'):cm.x, 'glimpse') + '</div><div class="cmt-f"><span>Reply</span>' + (cm.likes ? '<span>' + cm.likes + ' likes</span>' : '') + '</div></div><span class="cmt-l">' + sz(SI.heart, 14) + '</span></div>';
      }).join('') : '<div class="igc-none"><b>No comments yet</b><span>Start the conversation.</span></div>') + '</section>' : '') +
      '</article>';
  }
  function igStoriesRow(devId, me) {
    if (!me) return '';
    var fol = (me.following || []);
    var others = NS.list('profiles', function (p) { return p.app === 'glimpse' && p.id !== me.id && fol.indexOf(p.id) >= 0 && profPosts(p.id, devId, false, { story: true }).filter(function (s) { return !s.hl; }).length; });
    var mine = profPosts(me.id, devId, true, { story: true }).filter(function (s) { return !s.hl; }).length;
    return '<div class="stories"><button data-a="' + (mine ? 'story' : 'ro') + '" data-id="' + esc(me.id) + '"><span class="ring' + (mine ? '' : ' none') + '">' + profAv(me.id, 62) + (mine ? '' : '<i class="st-plus">+</i>') + '</span><span class="st-n">Your story</span></button>' +
      others.map(function (p) { return '<button data-a="story" data-id="' + esc(p.id) + '"><span class="ring">' + profAv(p.id, 62) + '</span><span class="st-n" data-verbatim>' + esc(p.handle.length > 11 ? p.handle.slice(0, 10) + '…' : p.handle) + '</span></button>'; }).join('') + '</div>';
  }
  function igActivity(c) {
    var devId = c.devId, me = myProfile('glimpse', devId), now = lNow(devId); if (!me) return view(socNav({ back: true, title: 'Notifications' }) + h.empty('No activity'), { cls: 'igv' });
    var items = [];
    profPosts(me.id, devId, true, {}).forEach(function (p) { socialComments(p, devId).forEach(function (cm) { if (cm.by !== me.id) items.push({ t: cm.t || p.t, by: cm.by, post: p, x: cm.x, kind: 'c' }); }); });
    mentionsOf('glimpse', me.handle, devId).forEach(function (p) { if (p.by !== me.id) items.push({ t: p.t, by: p.by, post: p, x: p.x, kind: 'm' }); });
    items.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    var week = items.filter(function (x) { return secsBetween(x.t, now) < 604800; }), older = items.filter(function (x) { return secsBetween(x.t, now) >= 604800; });
    function row(x) {
      var img = (x.post.imgs || [])[0];
      return '<button class="ig-act" data-a="glOpen" data-id="' + esc(x.post.id) + '">' + profAv(x.by, 44) + '<span class="ig-act-x"><b>' + esc(profName(x.by)) + '</b> ' + (x.kind === 'c' ? 'commented:' : 'mentioned you:') + ' <span data-verbatim>' + esc(NS.excerpt(NS.tr(x.x), 70)) + '</span> <small>' + vb(agoShort(x.t, now)) + '</small></span>' + (img ? '<span class="ig-act-img" style="background-image:url(\'' + h.photoUrl(img) + '\')"></span>' : '') + '</button>';
    }
    return view(socNav({ back: true, title: 'Notifications' }) + '<div class="scroll ig">' + (week.length ? '<h4 class="ig-sec">This week</h4>' + week.map(row).join('') : '') + (older.length ? '<h4 class="ig-sec">Earlier</h4>' + older.map(row).join('') : '') + (items.length ? '' : h.empty('No activity yet', 'When people comment on or mention your posts, you’ll see it here.')) + '</div>' + igBar(curTab('glimpse'), devId), { cls: 'igv' });
  }
  function igMenu(c) {
    var rows = [['archive', SI.archive, 'Archive'], ['ro', SI.bookmark, 'Saved'], ['ro', SI.heart, 'Your activity'], ['ro', SI.lock, 'Account privacy'], ['ro', SI.tagged, 'Close Friends']];
    return view(socNav({ back: true, title: 'Settings and activity' }) + '<div class="scroll ig"><div class="ig-menu">' + rows.map(function (r) { return '<button data-a="' + r[0] + '">' + r[1] + '<span>' + esc(r[2]) + '</span>' + NS.ic.chev + '</button>'; }).join('') + '</div></div>' + igBar('me', c.devId), { cls: 'igv' });
  }
  A.glimpse = {
    render: function (r, c) {
      var devId = c.devId, me = myProfile('glimpse', devId), tab = curTab('glimpse');
      if (r.v === 'post') {
        var p = NS.rec('posts', r.id), ok = directPost(p, devId);
        return view(socNav({ back: true, titleHtml: ok ? '<small>' + esc(profName(p.by)) + '</small><b>Posts</b>' : esc('Post') }) + '<div class="scroll ig">' + (ok ? glPost(p, devId, true) : h.empty('Post unavailable', p && p.deleted ? 'This post may have been deleted.' : 'This account is private.')) + '</div>' + igBar(tab, devId), { cls: 'igv' });
      }
      if (r.v === 'profile') return glProfile(r.id, r, c, false, tab);
      if (r.v === 'dms') return dmList('glimpse', c, true);
      if (r.v === 'dm') return socialThread(r, c, 'glimpse');
      if (r.v === 'activity') return igActivity(c);
      if (r.v === 'menu') return igMenu(c);
      if (r.v === 'story') return view('<div></div>');
      if (r.v === 'archive') { var ap = me ? profPosts(me.id, devId, true, { archived: true }) : []; return view(socNav({ back: true, title: 'Archive' }) + '<div class="scroll ig">' + (ap.length ? ap.map(function (x) { return glPost(x, devId); }).join('') : h.empty('No archived posts')) + '</div>' + igBar(tab, devId), { cls: 'igv' }); }
      if (tab === 'me' && me) return glProfile(me.id, r, c, true, 'me');
      if (tab === 'dms') return dmList('glimpse', c, false);
      if (tab === 'reels') return view(socNav({ titleHtml: '<b>Reels</b>', right: icb(SI.camera, 'ro', 'Camera', ' data-block="camera"') }) + '<div class="scroll ig reels-empty"><div>' + sz(SI.reels, 54) + '<b>Reels aren’t in this backup</b><span>Videos weren’t saved when the phone was copied.</span></div></div>' + igBar('reels', devId), { cls: 'igv igdark' });
      if (tab === 'search') {
        var profs = NS.list('profiles', function (x) { return x.app === 'glimpse' && NS.ok(x.req); }).sort(function (a, b) { return a.handle.localeCompare(b.handle); });
        var explore = NS.list('posts', function (x) { return x.app === 'glimpse' && !x.story && !x.archived && (x.imgs || []).length && (!me || x.by !== me.id) && postVisible(x, devId, false); }).sort(byTd);
        return view(socNav({ left: '<span></span>' }) + '<div class="scroll ig igsearch"><div class="searchf">' + NS.ic.search + '<input placeholder="Search" data-pfilter="1" value="' + esc(r.q || '') + '"></div>' +
          '<div class="grp ig-accts">' + profs.map(function (x) { return '<button class="row" data-a="prof" data-id="' + esc(x.id) + '" data-q="' + esc(NS.norm(x.handle + ' ' + x.name + ' ' + NS.tr(x.name || ''))) + '">' + profAv(x.id, 44) + '<span class="rb"><span class="rt" style="font-weight:600">' + esc(x.handle) + badge(x) + lockMark(x) + '</span><span class="rs">' + esc(x.name || '') + '</span></span></button>'; }).join('') + '</div>' +
          '<div class="ig-explore">' + explore.map(function (x, i) { return '<button class="' + (i % 10 === 2 || i % 10 === 5 ? 'tall' : '') + '" data-a="glOpen" data-id="' + esc(x.id) + '" style="background-image:url(\'' + h.photoUrl(x.imgs[0]) + '\')"' + h.lp('posts:' + x.id) + ' aria-label="' + esc(NS.excerpt(x.x || 'Post', 60)) + '"></button>'; }).join('') + '</div></div>' + igBar('search', devId), { cls: 'igv' });
      }
      var f = feed('glimpse', devId);
      return view(socNav({ left: '<span class="sn-lead">' + icb(SI.plus, 'ro', 'New post', ' data-block="post"') + '</span>', titleHtml: '<span class="sn-app" data-verbatim><svg viewBox="0 0 126 41" width="119" height="39" role="img" aria-label="Instagram"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" transform="translate(6 0) skewX(-9)"><path stroke-width="3.1" d="M1 17C-1 12 4 5 10 5V21Q10 30 4 28M16 14V27Q21 9 23 15V24Q24 31 30 20L33 13Q31 18 36 21C42 28 31 31 29 26M44 7V24Q45 32 51 21M40 14H49M60 16C53 7 47 28 54 27Q58 27 60 17M60 14V24Q61 31 66 21M75 16C67 7 61 28 69 27Q73 27 75 17M75 14V31C75 42 62 37 71 31L81 23L84 14Q80 13 81 17L89 16C85 25 88 32 94 21M103 16C95 7 89 28 97 27Q101 27 103 17M103 14V24Q104 31 109 21M109 14V27Q115 5 115 18V27Q121 5 121 18V24Q121 30 125 24"/></g></svg></span>', right: icb(sz(SI.heart, 26), 'activity', 'Notifications') }) + '<div class="scroll ig">' +
        igStoriesRow(devId, me) +
        '<div class="feed-asof">' + esc((NS.copy?NS.copy('Last loaded','Dernier chargement','Última actualización'):'Last loaded') + ' · ' + NS.fullDate(sNow(devId)) + ' · ' + NS.hm(sNow(devId), true)) + '</div>' +
        (f.length ? f.map(function (x) { return glPost(x, devId); }).join('') + '<div class="ig-caught"><span>✓</span><b>You’re all caught up</b>Nothing newer was saved on this phone.</div>' : h.empty('Nothing new', 'Follow accounts to see their posts.')) + '</div>' + igBar('home', devId), { cls: 'igv' });
    },
    after: function (v, r, c) {
      if (r.v === 'post' && directPost(NS.rec('posts', r.id), c.devId)) NS.viewed('posts', r.id);
      if (r.v === 'dm') afterConv(v, { v: 'conv', id: r.id, hl: r.hl }, c);
      $('.igp-media .pimgs.multi', v).forEach(function (pm) {
        function syncSlide() {
          if (!pm.clientWidth || !pm.children.length) return;
          var i = Math.max(0, Math.min(pm.children.length - 1, Math.round(pm.scrollLeft / pm.clientWidth)));
          var cEl = pm.parentNode.querySelector('.igp-count');
          if (cEl) cEl.textContent = (i + 1) + '/' + pm.children.length;
          var dots = pm.parentNode.nextElementSibling;
          if (dots && dots.classList.contains('pdots2')) Array.prototype.forEach.call(dots.children, function (d, j) { d.classList.toggle('on', j === i); });
        }
        pm.addEventListener('scroll', syncSlide, { passive: true });
        syncSlide();
      });
      var f = v.querySelector('[data-pfilter]');
      if (f) {
        var accts = v.querySelector('.ig-accts'), ex = v.querySelector('.ig-explore');
        var run = function () { var q = NS.norm(f.value); if (accts) accts.style.display = q ? '' : 'none'; if (ex) ex.style.display = q ? 'none' : ''; $$('.grp .row', v).forEach(function (row) { row.style.display = !q || (row.dataset.q || '').indexOf(q) >= 0 ? '' : 'none'; }); };
        f.addEventListener('input', function () { r.q = f.value; run(); }); run();
      }
    },
    act: {
      tab: function (el) { switchTab('glimpse', el.dataset.t); },
      glOpen: function (el) { var r = ui.route(); if (r && r.v === 'post' && r.id === el.dataset.id) return; ui.push({ v: 'post', id: el.dataset.id }); },
      prof: function (el) { var r = ui.route(); if (r && r.v === 'profile' && r.id === el.dataset.id) return; ui.push({ v: 'profile', id: el.dataset.id }); },
      chProf: function (el) { ui.push({ v: 'profile', id: el.dataset.id }); },
      dms: function () { switchTab('glimpse', 'dms'); },
      dm: function (el) { ui.push({ v: 'dm', id: el.dataset.id }); },
      conv: function (el) { ui.push({ v: 'dm', id: el.dataset.id }); },
      dmWith: function (el) { dmWith('glimpse', el.dataset.id); },
      activity: function () { ui.push({ v: 'activity' }); },
      menu: function () { ui.push({ v: 'menu' }); },
      sharedPost: openShared,
      info: function (el) { if (el.dataset.id) ui.push({ v: 'profile', id: el.dataset.id }); },
      ro: function (el) { blockedFeedback(el && el.dataset.block); },
      noop: function () { },
      story: function (el) { openStory(el.dataset.id, el.dataset.hl); },
      archive: function () { ui.push({ v: 'archive' }); },
      ptab: function (el) { var r = ui.route(); ui.saveScroll(); r.ptab = el.dataset.t; NS.save(); ui.renderView(); },
      openPhoto: function (el) { ui.openPhoto(el.dataset.id); }, openAudio: function (el) { ui.openAudioSheet(el.dataset.id); }, openDoc: function (el) { ui.openDoc(el.dataset.id); }
    }
  };
  function glProfile(pid, r, c, isTab, tab) {
    var p = NS.rec('profiles', pid); var devId = c.devId;
    if (!p) return view(socNav({ back: true }) + h.empty('Account unavailable'), { cls: 'igv' });
    var me = myProfile('glimpse', devId), own = me && me.id === pid;
    var visible = canSeeProfile(pid, devId);
    var posts = visible ? profPosts(pid, devId, own, { archived: false }) : [];
    var hls = {}; if (visible) profPosts(pid, devId, own, { story: true }).forEach(function (s) { if (s.hl) hls[s.hl] = hls[s.hl] || s; });
    var hasStory = visible && profPosts(pid, devId, own, { story: true }).filter(function (s) { return !s.hl; }).length;
    var ptab = r.ptab === 'reels' || r.ptab === 'tagged' ? r.ptab : 'grid';
    var gridPosts = posts.filter(function (x) { return (x.imgs || []).length; });
    var tagged = visible ? mentionsOf('glimpse', p.handle, devId).filter(function (x) { return x.by !== pid && (x.imgs || []).length; }).sort(byTd) : [];
    var follows = me && !own && (me.following || []).indexOf(pid) >= 0;
    var mutual = me && !own ? NS.list('profiles', function (x) { return x.app === 'glimpse' && x.id !== me.id && x.id !== pid && (me.following || []).indexOf(x.id) >= 0 && (x.following || []).indexOf(pid) >= 0; }) : [];
    function tiles(list) { return list.length ? '<div class="pgrid ig-grid">' + list.map(function (x) { return '<button data-a="glOpen" data-id="' + esc(x.id) + '" style="background-image:url(\'' + h.photoUrl(x.imgs[0]) + '\')"' + h.lp('posts:' + x.id) + ' aria-label="' + esc(NS.excerpt(x.x || 'Post', 60)) + '">' + ((x.imgs || []).length > 1 ? '<span class="multi-ic">❐</span>' : '') + (NS.isSaved('posts:' + x.id) ? '<span class="sv">' + sz(SI.bookmarkOn, 14) + '</span>' : '') + '</button>'; }).join('') + '</div>' : ''; }
    var body = '<div class="gl-head"><button class="gl-av' + (hasStory ? ' ring' : '') + '" data-a="' + (hasStory ? 'story' : 'noop') + '" data-id="' + esc(pid) + '">' + profAv(pid, 86) + '</button><div class="gl-right"><b class="gl-name">' + esc(p.name || p.handle) + '</b><div class="gl-stats"><div><b>' + posts.length + '</b><span>' + L2('posts', 'publications') + '</span></div><div><b>' + nfmt(p.followers) + '</b><span>' + L2('followers', 'abonnés') + '</span></div><div><b>' + nfmt(p.followingCount || (p.following || []).length) + '</b><span>' + L2('following', 'suivi(e)s') + '</span></div></div></div></div>' +
      (p.bio ? '<div class="gl-bio">' + richText(NS.catalog?NS.field(p,'bio'):p.bio, 'glimpse') + '</div>' : '') +
      (mutual.length ? '<div class="gl-mutual"><span class="mav2">' + mutual.slice(0, 2).map(function (x) { return profAv(x.id, 20); }).join('') + '</span><span data-verbatim>' + (NS.copy('Followed by ','Suivi par ','Le siguen ')) + '<b>' + esc(mutual.slice(0, 2).map(function (x) { return x.handle; }).join(', ')) + '</b>' + (mutual.length > 2 ? (NS.copy(' and ',' et ',' y ') + (mutual.length - 2) + NS.copy(' others',' autres personnes',' más')) : '') + '</span></div>' : '') +
      (own ? '<div class="gl-btns"><button class="gl-b" data-a="ro" data-block="profile">Edit profile</button><button class="gl-b" data-a="ro" data-block="share">Share profile</button><button class="gl-b sq" data-a="ro" aria-label="Suggested people">' + SI.personAdd + '</button></div>'
        : me ? '<div class="gl-btns"><span class="gl-b' + (follows ? '' : ' blue') + '">' + (follows ? L2('Following', 'Suivi(e)') : L2('Follow', 'Suivre')) + (follows ? ' ' + SI.down : '') + '</span><button class="gl-b" data-a="dmWith" data-id="' + esc(pid) + '">Message</button><button class="gl-b sq" data-a="ro" aria-label="Suggested people">' + SI.personAdd + '</button></div>' : '') +
      (Object.keys(hls).length || own ? '<div class="gl-hl">' + Object.keys(hls).map(function (k) { var s = hls[k]; return '<button data-a="story" data-id="' + esc(pid) + '" data-hl="' + esc(k) + '"><span class="hc"><div style="background-image:url(\'' + (s.imgs && s.imgs[0] ? h.photoUrl(s.imgs[0]) : '') + '\')"></div></span>' + esc(k) + '</button>'; }).join('') + (own ? '<button data-a="ro" data-block="story"><span class="hc new">+</span>New</button>' : '') + '</div>' : '') +
      (visible ? '<div class="gl-tabs"><button class="' + (ptab === 'grid' ? 'on' : '') + '" data-a="ptab" data-t="grid" aria-label="Posts">' + SI.grid + '</button><button class="' + (ptab === 'reels' ? 'on' : '') + '" data-a="ptab" data-t="reels" aria-label="Reels">' + sz(SI.reels, 24) + '</button><button class="' + (ptab === 'tagged' ? 'on' : '') + '" data-a="ptab" data-t="tagged" aria-label="Tagged">' + SI.tagged + '</button></div>' +
        (ptab === 'grid' ? (tiles(gridPosts) || h.empty(own ? 'Share your first photo' : 'No posts yet')) : ptab === 'reels' ? h.empty('No reels yet') : (tiles(tagged) || h.empty(own ? 'Photos of you' : 'No photos', own ? 'When people tag you in photos, they’ll appear here.' : '')))
        : '<div class="lockpriv">' + NS.ic.lock + '<b>This account is private</b>Follow this account to see their photos and videos.</div>');
    var handleHtml = '<b class="sn-handle">' + lockMark(p) + '<span data-verbatim>' + esc(p.handle) + '</span>' + badge(p) + (isTab ? SI.down : '') + '</b>';
    var nav = isTab ? socNav({ left: '<span class="sn-lead">' + icb(SI.plus, 'ro', 'New post', ' data-block="post"') + '</span>', titleHtml: handleHtml, right: icb(SI.menu, 'menu', 'Settings and activity') })
      : socNav({ back: true, titleHtml: handleHtml, right: icb(SI.dots, 'ro', 'More') });
    return view(nav + '<div class="scroll ig">' + body + '</div>' + igBar(tab || 'home', devId), { cls: 'igv' });
  }
  function dmList(app, c, pushed) {
    var devId = c.devId;
    var list = convsFor(devId, app).filter(function (conv) { return msgsFor(conv, devId).length; });
    list.sort(function (a, b) { var la = lastMsg(a, devId), lb = lastMsg(b, devId); return (lb ? lb.t : '') > (la ? la.t : '') ? 1 : -1; });
    var me = myProfile(app, devId), now = lNow(devId), ig = app === 'glimpse';
    var rows = list.map(function (x) {
      var m = lastMsg(x, devId); var other = (x.members || []).filter(function (m2) { return m2 !== c.dev.owner; });
      var op = !x.group && socialProfileOf(app, other[0]);
      var title = x.name || (op ? op.name : socialName(app, other[0]));
      var unread = isUnread(x, devId);
      var who = m && m.f === c.dev.owner ? NS.copy('You: ','Vous : ','Tú: ') : (x.group && m ? socialName(app, m.f).split(' ')[0] + ': ' : '');
      var av = x.group ? h.avGroup(other, ig ? 56 : 48, x) : (op ? profAv(op.id, ig ? 56 : 48) : h.av(other[0], ig ? 56 : 48));
      if (ig) return '<button class="row dmrow' + (unread ? ' unread' : '') + '" data-a="dm" data-id="' + esc(x.id) + '">' + av +
        '<span class="rb"><span class="rh"><span class="rt">' + esc(title) + '</span></span><span class="rs"><span class="dm-prev">' + esc(who + msgPreview(m)) + '</span><span class="dm-t"> · ' + (m ? vb(agoShort(m.t, now)) : '') + '</span></span></span>' + (unread ? '<i class="dmdot"></i>' : '<span class="dm-cam">' + SI.camera + '</span>') + '</button>';
      return '<button class="row dmrow' + (unread ? ' unread' : '') + '" data-a="dm" data-id="' + esc(x.id) + '">' + av +
        '<span class="rb"><span class="rh"><span class="rt">' + esc(title) + (op ? ' <small>@' + esc(op.handle) + '</small>' : '') + '<small class="dm-d"> · ' + (m ? vb(xWhen(m.t, now)) : '') + '</small></span></span><span class="rs">' + esc(who + msgPreview(m)) + '</span></span>' + (unread ? '<i class="dmdot"></i>' : '') + '</button>';
    }).join('');
    if (!ig) return view(socNav({ left: me ? '<span class="sn-lead"><button class="xn-me" data-a="chProf" data-id="' + esc(me.id) + '" aria-label="Profile">' + profAv(me.id, 32) + '</button></span>' : '<span></span>', titleHtml: '<b>Messages</b>', right: icb(SI.gear, 'ro', 'Settings', ' data-block="settings"') + icb(SI.compose, 'ro', 'New message', ' data-block="compose"') }) +
      '<div class="scroll chirp xdms"><div class="searchf x-pill">' + NS.ic.search + '<span>Search Direct Messages</span></div><div class="grp clist dmlist">' + (rows || h.empty('Welcome to your inbox!', 'Messages you send and receive on X will show up here.')) + '</div></div>' + chTabs('dms', devId), { cls: 'xv' });
    return view(socNav({ back: !!pushed, left: pushed ? undefined : '<span></span>', titleHtml: '<b class="sn-handle"><span data-verbatim>' + esc(me ? me.handle : 'Messages') + '</span>' + SI.down + '</b>', right: icb(SI.compose, 'ro', 'New message', ' data-block="compose"') }) +
      '<div class="scroll ig igdms"><div class="searchf">' + NS.ic.search + '<span>Search</span></div><div class="ig-dmtabs"><b>Messages</b><span>Requests</span></div><div class="grp clist dmlist">' + (rows || h.empty('No messages')) + '</div></div>' + igBar('dms', devId), { cls: 'igv' });
  }
  function socialThread(r, c, app) {
    var devId = c.devId, conv = NS.rec('convs', r.id);
    if (!conv || convsFor(devId, app).indexOf(conv) < 0) return view(socNav({ back: true }) + h.empty('Conversation unavailable'));
    var owner = c.dev.owner, others = (conv.members || []).filter(function (m) { return m !== owner; });
    var op = !conv.group && socialProfileOf(app, others[0]);
    var title = conv.name || (op ? (op.name || op.handle) : socialName(app, others[0]));
    var now = lNow(devId), ig = app === 'glimpse';
    var ms = msgsFor(conv, devId).flatMap(splitMsg);
    var out = [], prevT = null, prevF = null;
    ms.forEach(function (m, i) {
      if (m.f === 'sys') { out.push('<div class="sys">' + esc(m.x) + '</div>'); prevF = null; return; }
      var gap = !prevT || (NS.pd(m.t) - NS.pd(prevT)) > 3600e3;
      if (gap) out.push('<div class="stamp">' + NS.chatStamp(m.t, now) + '</div>');
      var next = ms[i + 1];
      var last = !next || next.f !== m.f || next.f === 'sys' || (NS.pd(next.t) - NS.pd(m.t)) > 3600e3;
      var me = m.f === owner;
      if (conv.group && !me && (prevF !== m.f || gap)) out.push('<div class="sender">' + esc(socialName(app, m.f)) + '</div>');
      var key = 'm:' + conv.id + ':' + (m.sourceId || m.id);
      var bi = m.post ? { cls: 'share', html: sharedPostCard(m, devId) } : bubbleInner(m, devId);
      var recovered = m.del && m.del.indexOf(devId) >= 0;
      var sp = socialProfileOf(app, m.f);
      var av = me ? '' : (last ? (sp ? '<button class="mav" data-a="' + profAct(app) + '" data-id="' + esc(sp.id) + '" aria-label="' + esc(sp.handle) + '">' + profAv(sp.id, 28) + '</button>' : h.av(m.f, 28)) : '<span class="mav-sp"></span>');
      out.push('<div class="mrow' + (me ? ' me' : '') + (last ? ' last' : '') + (prevF !== m.f && !gap ? ' gap' : '') + '" id="m_' + esc(m.id) + '">' + av +
        '<div class="bub ' + bi.cls + (recovered ? ' deleted' : '') + h.savedMark(key) + '"' + h.lp(key) + '>' + bi.html + '</div></div>');
      if (recovered) out.push('<div class="recovered-tag">Recovered · deleted on this device</div>');
      prevT = m.t; prevF = m.f;
    });
    var lastMine = ms.length && ms[ms.length - 1].f === owner;
    if (lastMine && !conv.group) { var rc = conv.receipt && (NS.catalog?NS.field(conv.receipt,devId):conv.receipt[devId]); out.push('<div class="receipt">' + esc(rc ? rc : (ig ? 'Sent' : 'Sent')) + '</div>'); }
    var headAv = conv.group ? h.avGroup(others, ig ? 32 : 30, conv) : (op ? profAv(op.id, ig ? 32 : 30) : h.av(others[0], ig ? 32 : 30));
    var head = '<div class="nav always socnav dmnav"><button class="sn-back" data-a="back" aria-label="Back">' + SI.left + '</button>' +
      '<button class="dmhead"' + (op ? ' data-a="' + profAct(app) + '" data-id="' + esc(op.id) + '"' : ' data-a="noop"') + '>' + headAv + '<span><b>' + esc(title) + badge(op) + '</b>' + (op ? '<small data-verbatim>' + esc(ig ? op.handle : '@' + op.handle) + '</small>' : '<small>' + esc(others.length + 1 + ' members') + '</small>') + '</span></button>' +
      (ig ? '<span class="nbs">' + SI.phone + SI.video + '</span>' : '<span class="nbs">' + NS.ic.info + '</span>') + '</div>';
    var intro = '<div class="dm-intro">' + (conv.group ? h.avGroup(others, 88, conv) : (op ? profAv(op.id, 88) : h.av(others[0], 88))) + '<b>' + esc(title) + '</b>' +
      (op ? '<span data-verbatim>' + esc(ig ? op.handle + ' · Instagram' : '@' + op.handle) + '</span>' + (op.bio ? '<span class="dm-bio">' + richText(NS.excerpt(op.bio, 90), app) + '</span>' : '') + '<button class="dm-view" data-a="' + profAct(app) + '" data-id="' + esc(op.id) + '">View profile</button>' : '<span>' + esc(others.map(function (w) { return socialName(app, w).split(' ')[0]; }).join(', ')) + '</span>') + '</div>';
    var composer = ig ? '<div class="dm-compose ig"><span class="dm-cam">' + SI.camera + '</span><button class="dm-fld" data-a="ro" data-block="send">Message…</button><span class="dm-tools">' + SI.mic + SI.image + '</span></div>'
      : '<div class="dm-compose x"><span class="dm-tools">' + SI.image + '</span><button class="dm-fld" data-a="ro" data-block="send">Start a message</button></div>';
    return view(head + '<div class="scroll notop"><div class="chat">' + intro + (out.length ? out.join('') : '<div class="sys">No messages in this backup.</div>') + '</div></div>' + composer, { bottom: true, cls: (ig ? 'igdm' : 'xdm') + ' sdm' });
  }
  // A story record retains its evidence identity across its individual photo slides.
  NS.storySlides = function (stories) {
    return stories.flatMap(function (s) {
      var ids = s.imgs && s.imgs.length ? s.imgs : [null];
      return ids.map(function (id, index) { return { story: s, photo: id, index: index }; });
    });
  };
  function openStory(pid, hl) {
    var devId = NS.S.active, me = myProfile('glimpse', devId);
    var ss = profPosts(pid, devId, me && me.id === pid, { story: true }).filter(function (s) { return hl ? s.hl === hl : !s.hl; }).sort(byT);
    var slides = NS.storySlides(ss);
    if (!slides.length) return;
    var host = document.querySelector('#os .appwin.on .stack');
    if (!host) return;
     var w = document.createElement('div'); w.className = 'story'; host.appendChild(w);
    var i = 0, t0 = 0, timer = null;
    ui._darkTop = true; ui.renderStatus();
    function draw() {
      var slide = slides[i], s = slide.story; NS.viewed('posts', s.id);
      w.innerHTML = '<div class="sbars">' + slides.map(function (x, j) { return '<i class="' + (j < i ? 'done' : '') + '"><b' + (j === i ? ' class="cur"' : '') + '></b></i>'; }).join('') + '</div><div class="shd">' + profAv(pid, 32) + '<span data-verbatim>' + esc(profName(pid)) + '</span><span style="opacity:.6;font-weight:400;margin-left:6px">' + vb(agoShort(s.t, NS.socialNow(devId))) + '</span><span style="flex:1"></span><button data-sv="1" style="padding:6px">' + (NS.isSaved('posts:' + s.id) ? NS.ic.bookmarkFill : NS.ic.bookmark) + '</button><button data-x="1" style="padding:6px">' + NS.ic.close + '</button></div><div class="simg" data-story-id="' + esc(s.id) + '" data-story-index="' + slide.index + '" style="background-image:url(\'' + (slide.photo ? h.photoUrl(slide.photo) : '') + '\')"' + h.lp('posts:' + s.id) + '>' + (s.x ? '<div class="stext">' + esc(s.x) + '</div>' : '') + '</div>';
      NS.detailBackground?.(w.querySelector('.simg'),slide.photo && h.photoUrl(slide.photo));
      t0 = Date.now();
    }
    function close() { clearInterval(timer); w.remove(); ui._darkTop = false; ui.renderStatus(); }
    timer = setInterval(function () {
      if (!w.isConnected) { clearInterval(timer); if (!document.querySelector('#os .story')) { ui._darkTop = false; ui.renderStatus(); } return; }
      // Authors need time to select and edit a slide; normal readers retain timed playback.
      if (NS.canEdit && document.body.classList.contains('wi-editing')) { t0 = Date.now(); return; }
      var b = w.querySelector('b.cur'); var p = (Date.now() - t0) / 6000;
      if (b) b.style.width = Math.min(100, p * 100) + '%';
      if (p >= 1) { if (i < slides.length - 1) { i++; draw(); } else close(); }
    }, 60);
    w.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) { close(); return; }
      if (e.target.closest('[data-sv]')) { var k = 'posts:' + slides[i].story.id; if (NS.isSaved(k)) NS.unsaveItem(k); else { NS.saveItem(k); ui.toast('Saved to Evidence', NS.ic.bookmarkFill); } draw(); return; }
      var rc = w.getBoundingClientRect(); if (e.clientX - rc.left < rc.width / 3) { if (i > 0) { i--; draw(); } } else { if (i < slides.length - 1) { i++; draw(); } else close(); }
    });
    draw();
  }

  /* ---------- X ---------- */
  function chTweet(p, devId, opts) {
    opts = opts || {};
    var key = 'posts:' + p.id, now = lNow(devId), q = p.quote ? NS.rec('posts', p.quote) : null;
    if (q && !directPost(q, devId)) q = { gone: true };
    var parent = p.replyTo ? NS.rec('posts', p.replyTo) : null;
    var nReplies = opts.isComment ? 0 : socialComments(p, devId).length + NS.list('posts', function (child) { return child.replyTo === p.id && directPost(child, devId); }).length;
    var pr = NS.rec('profiles', p.by) || {};
    var saved = !opts.isComment && NS.isSaved(key);
    var name = '<button class="tw-name" data-a="chProf" data-id="' + esc(p.by) + '"><b>' + esc(pr.name || '') + '</b>' + badge(pr) + lockMark(pr) + '</button>';
    var handle = '<span class="tw-h" data-verbatim>@' + esc(profName(p.by)) + '</span>';
    var reply = parent ? '<span class="tw-re">Replying to <span class="mention" data-a="chProf" data-id="' + esc(parent.by) + '">@' + esc(profName(parent.by)) + '</span></span>' : '';
    var text = p.x ? '<span class="tx2" style="display:block">' + richText(NS.catalog?NS.field(p,'x'):p.x, 'chirp') + '</span>' : '';
    var media = (p.imgs || []).length ? '<img loading="lazy" src="' + h.photoUrl(p.imgs[0]) + '" alt="' + esc(photoAlt(p.imgs[0], p.by)) + '" data-a="openPhoto" data-id="' + esc(p.imgs[0]) + '">' : '';
    var quote = q ? (q.gone ? '<span class="quote gone">This post is unavailable.</span>' : '<span class="quote" data-a="chOpen" data-id="' + esc(q.id) + '"><span class="qh">' + profAv(q.by, 20) + '<b>' + esc((NS.rec('profiles', q.by) || {}).name || '') + '</b>' + badge(NS.rec('profiles', q.by)) + ' <span data-verbatim>@' + esc(profName(q.by)) + ' · ' + esc(xWhen(q.t, now)) + '</span></span><span class="qx">' + esc(NS.excerpt(q.x, 180)) + '</span>' + ((q.imgs || []).length ? '<img loading="lazy" src="' + h.photoUrl(q.imgs[0]) + '" alt="">' : '') + '</span>') : '';
    var acts = '<span class="ta"><span>' + sz(SI.comment, 18) + cnt(nReplies) + '</span><span>' + sz(SI.repost, 18) + cnt(p.reposts) + '</span><span>' + sz(SI.heart, 18) + cnt(p.likes) + '</span>' + (opts.isComment ? '' : '<span>' + SI.views + cnt(xViews(p)) + '</span>') + '<span class="ta-r"><span' + (saved ? ' class="saved"' : '') + '>' + sz(saved ? SI.bookmarkOn : SI.bookmark, 18) + '</span><span>' + SI.share + '</span></span></span>';
    var gone = p.deleted ? '<span class="tw-rec">RECOVERED · DELETED BY ACCOUNT</span>' : '';
    if (opts.focus) {
      return '<div class="tw focus" data-id="' + esc(p.id) + '"' + h.lp(key) + ' role="article"><div class="twf-h"><button class="tw-av" data-a="chProf" data-id="' + esc(p.by) + '" aria-label="' + esc(pr.name || '') + '">' + profAv(p.by, 42) + '</button><span class="twf-who">' + name + handle + '</span><button class="tw-more" data-a="ro" aria-label="More">' + SI.dots + '</button></div>' +
        reply + text + media + quote + linkCard(p) +
        '<div class="tw-when">' + vb(xFull(p.t)) + ' · <b>' + esc(nfmt(xViews(p))) + '</b> <span>Views</span></div>' + acts + gone + '</div>';
    }
    return '<div class="tw"' + (opts.isComment ? '' : ' data-a="chOpen" data-id="' + esc(p.id) + '"' + h.lp(key)) + ' role="article">' +
      '<button class="tw-av" data-a="chProf" data-id="' + esc(p.by) + '" aria-label="' + esc(pr.name || '') + '">' + profAv(p.by, 40) + '</button>' +
      '<span class="tb"><span class="th">' + name + handle + '<span class="tw-dot">·</span><span class="tw-t">' + vb(xWhen(p.t, now)) + '</span><button class="tw-more" data-a="ro" aria-label="More">' + SI.dots + '</button></span>' +
      reply + text + media + quote + linkCard(p) + acts + gone + '</span></div>';
  }
  function linkCard(p) {
    var w = p.link && NS.rec('web', p.link);
    if (!w || !NS.browserAllows(w, NS.S.active)) return '';
    var dom = String(w.url || '').split('/')[0];
    return '<span class="tw-link" data-a="postLink" data-id="' + esc(w.id) + '"><b>' + esc(w.title) + '</b><small>' + SI.link + '<span data-verbatim>' + esc(dom) + '</span></small></span>';
  }
  function openLink(el) {
    var dv = NS.dev();
    if ((dv.apps || []).indexOf('safari') < 0 && !NS.preview.all) { ui.toast('Safari isn’t on this device'); return; }
    ui.go({ app: 'safari', r: { v: 'page', id: el.dataset.id }, crumb: true });
  }
  function chTabs(tab, devId) {
    devId = devId || NS.S.active;
    var n = convsFor(devId, 'chirp').filter(function (x) { return isUnread(x, devId); }).length;
    function b(t, off, on, label, extra) { return '<button class="' + (tab === t ? 'on' : '') + '" data-a="tab" data-t="' + t + '" aria-label="' + label + '">' + (tab === t ? on : off) + (extra || '') + '</button>'; }
    return '<nav class="socbar xbar">' + b('home', SI.home, SI.homeOn, 'Home') + b('search', SI.search, SI.searchOn, 'Search') + b('notifs', SI.bell, SI.bellOn, 'Notifications') + b('dms', SI.mail, SI.mailOn, 'Messages', n ? '<i class="sb-badge x">' + n + '</i>' : '') + '</nav>';
  }
  function xFab() { return '<button class="x-fab" data-a="ro" data-block="post" aria-label="Post">' + SI.write + '</button>'; }
  function xHomeLead(me) { return me ? '<span class="sn-lead"><button class="xn-me" data-a="chProf" data-id="' + esc(me.id) + '" aria-label="Profile">' + profAv(me.id, 32) + '</button></span>' : '<span></span>'; }
  /* A reply left under someone's post, shown as its own post */
  function asReply(parent, cm, i) { return { id: parent.id + '_c' + i, by: cm.by, t: cm.t || parent.t, x: cm.x, likes: cm.likes, replyTo: parent.id }; }
  function joinedOf(pr) {
    if (pr.joined) return pr.joined;
    var first = NS.list('posts', function (x) { return x.by === pr.id; }).sort(byT)[0];
    var base = NS.pd(first ? first.t : '2024-01-01T00:00');
    var d = new Date(base.getTime() - (45 + hnum(pr.id) % 420) * 864e5);
    return NS.iso(d);
  }
  function xProfile(pid, r, c, isTab) {
    var devId = c.devId, me = myProfile('chirp', devId), pr = NS.rec('profiles', pid), tab = curTab('chirp');
    if (!pr) return view(socNav({ back: true }) + h.empty('Account unavailable'), { cls: 'xv' });
    var own = me && me.id === pid, vis = canSeeProfile(pid, devId);
    var follows = me && !own && (me.following || []).indexOf(pid) >= 0;
    var followsYou = me && !own && (pr.following || []).indexOf(me.id) >= 0;
    var mutual = me && !own ? NS.list('profiles', function (x) { return x.app === 'chirp' && x.id !== me.id && x.id !== pid && (me.following || []).indexOf(x.id) >= 0 && (x.following || []).indexOf(pid) >= 0; }) : [];
    var ptab = r.ptab === 'replies' || r.ptab === 'media' ? r.ptab : 'posts';
    var posts = vis ? NS.list('posts', function (x) { return x.by === pid && x.app === 'chirp' && !x.replyTo && postVisible(x, devId, own) && !x.story; }).sort(byTd) : [];
    var content = '';
    if (!vis) content = '<div class="lockpriv">' + NS.ic.lock + '<b>These posts are protected</b>Only approved followers can see these posts.</div>';
    else if (ptab === 'posts') content = posts.map(function (x) { return chTweet(x, devId); }).join('') || '<div class="x-empty"><b>No posts yet</b></div>';
    else if (ptab === 'replies') {
      var reps = NS.list('posts', function (x) { return x.by === pid && x.replyTo && postVisible(x, devId, own); });
      NS.list('posts', function (x) { return x.app === 'chirp' && x.by !== pid && postVisible(x, devId, false); }).forEach(function (par) { socialComments(par, devId).forEach(function (cm, i) { if (cm.by === pid) reps.push(Object.assign(asReply(par, cm, i), { _c: true })); }); });
      reps.sort(byTd);
      content = reps.map(function (x) { return chTweet(x, devId, { isComment: !!x._c }); }).join('') || '<div class="x-empty"><b>No replies yet</b></div>';
    } else {
      var media = posts.filter(function (x) { return (x.imgs || []).length; });
      content = media.length ? '<div class="pgrid x-media">' + media.map(function (x) { return '<button data-a="chOpen" data-id="' + esc(x.id) + '" style="background-image:url(\'' + h.photoUrl(x.imgs[0]) + '\')"' + h.lp('posts:' + x.id) + '></button>'; }).join('') + '</div>' : '<div class="x-empty"><b>No photos or videos yet</b></div>';
    }
    var banner = NS.safeUrl(pr.banner);
    var btn = own ? '<span class="x-btn ghost">Edit profile</span>' : me ? '<span class="x-btn' + (follows ? ' ghost' : '') + '">' + (follows ? L2('Following', 'Abonné') : L2('Follow', 'Suivre')) + '</span>' : '';
    var joined = (NS.copy('Joined ','Inscrit en ','Se unió en ')) + fmtD(joinedOf(pr), { month: 'long', year: 'numeric' });
    var meta = (pr.loc ? '<span>' + NS.ic.pin + esc(pr.loc) + '</span>' : '') + (pr.url ? '<span class="x-url">' + SI.link + '<span data-verbatim>' + esc(pr.url) + '</span></span>' : '') + '<span>' + SI.cal + vb(joined) + '</span>';
    var mutualLine = mutual.length ? '<div class="x-mutual"><span class="mav2">' + mutual.slice(0, 3).map(function (x) { return profAv(x.id, 20); }).join('') + '</span><span>' + vb((NS.copy('Followed by ','Suivi par ','Le siguen ')) + mutual.slice(0, 2).map(function (x) { return x.name; }).join(', ') + (mutual.length > 2 ? (NS.copy(', and ',' et ',' y ') + (mutual.length - 2) + NS.copy(' others you follow',' autres personnes que vous suivez',' más')) : '')) + '</span></div>' : '';
    var nav = '<div class="nav always socnav xpnav">' + (isTab ? '<span></span>' : '<button class="xp-btn" data-a="back" aria-label="Back">' + SI.left + '</button>') + '<div class="nt2"></div><div class="nbs"><span class="xp-btn">' + sz(SI.search, 20) + '</span><span class="xp-btn">' + SI.dots + '</span></div></div>';
    return view(nav + '<div class="scroll notop chirp"><div class="x-banner"' + (banner ? ' style="background-image:url(\'' + esc(banner) + '\')"' : '') + '></div>' +
      '<div class="x-pf"><div class="x-pf-top">' + profAv(pid, 80) + btn + '</div><h2>' + esc(pr.name) + badge(pr) + lockMark(pr) + '</h2><div class="hn"><span data-verbatim>@' + esc(pr.handle) + '</span>' + (followsYou ? ' <span class="fy">Follows you</span>' : '') + '</div>' +
      (pr.bio ? '<p>' + richText(NS.catalog?NS.field(pr,'bio'):pr.bio, 'chirp') + '</p>' : '') + '<div class="x-meta">' + meta + '</div>' +
      '<div class="fl"><span><b>' + nfmt(pr.followingCount || (pr.following || []).length) + '</b> ' + L2('Following', 'abonnements') + '</span><span><b>' + nfmt(pr.followers) + '</b> ' + L2('Followers', 'abonnés') + '</span></div>' + mutualLine + '</div>' +
      '<div class="x-ptabs">' + [['posts', 'Posts'], ['replies', 'Replies'], ['media', 'Media']].map(function (t) { return '<button class="' + (ptab === t[0] ? 'on' : '') + '" data-a="ptab" data-t="' + t[0] + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>' +
      content + '</div>' + (isTab || own ? xFab() : '') + chTabs(isTab ? 'me' : tab, devId), { cls: 'xv' });
  }
  function xNotifs(r, c) {
    var devId = c.devId, me = myProfile('chirp', devId), now = lNow(devId);
    var only = r.nt === 'mentions';
    var items = [];
    if (me) {
      NS.list('posts', function (x) { return x.by === me.id && x.app === 'chirp' && postVisible(x, devId, true); }).forEach(function (p) {
        socialComments(p, devId).forEach(function (cm, i) { if (cm.by !== me.id) items.push({ t: cm.t || p.t, html: chTweet(asReply(p, cm, i), devId, { isComment: true }) }); });
        NS.list('posts', function (x) { return (x.replyTo === p.id || (!only && x.quote === p.id)) && x.by !== me.id && directPost(x, devId); }).forEach(function (x) { items.push({ t: x.t, html: chTweet(x, devId) }); });
      });
      mentionsOf('chirp', me.handle, devId).forEach(function (x) { if (x.by !== me.id && !items.some(function (it) { return it.id === x.id; })) items.push({ t: x.t, id: x.id, html: chTweet(x, devId) }); });
    }
    items.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    return view(socNav({ left: xHomeLead(me), titleHtml: '<b>Notifications</b>', right: icb(SI.gear, 'ro', 'Settings', ' data-block="settings"') }) +
      '<div class="x-ftabs2 top">' + [['all', 'All'], ['mentions', 'Mentions']].map(function (t) { return '<button class="' + ((r.nt || 'all') === t[0] ? 'on' : '') + '" data-a="xNt" data-t="' + t[0] + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>' +
      '<div class="scroll chirp xtabbed">' + (items.length ? items.map(function (x) { return x.html; }).join('') : '<div class="x-empty"><b>Nothing to see here yet</b>Likes, mentions, reposts and a whole lot more: when it comes from a post, you’ll find it here.</div>') + '</div>' + chTabs('notifs', devId), { cls: 'xv' });
  }
  A.chirp = {
    render: function (r, c) {
      var devId = c.devId, me = myProfile('chirp', devId), tab = curTab('chirp');
      if (r.v === 'post') {
        var p = NS.rec('posts', r.id); if (!directPost(p, devId)) return view(socNav({ back: true, title: 'Post' }) + '<div class="scroll chirp">' + '<div class="x-empty"><b>This post is unavailable.</b>' + esc(p && p.deleted ? 'It may have been deleted.' : 'This account’s posts are protected.') + '</div></div>' + chTabs(tab, devId), { cls: 'xv' });
        var chain = []; var up = p.replyTo ? NS.rec('posts', p.replyTo) : null;
        while (up && chain.length < 6) { if (directPost(up, devId)) chain.unshift(up); up = up.replyTo ? NS.rec('posts', up.replyTo) : null; }
        var replies = NS.list('posts', function (x) { return x.replyTo === p.id && directPost(x, devId); }).sort(byT);
        var quotes = NS.list('posts', function (x) { return x.quote === p.id && directPost(x, devId); }).sort(byT);
        var cm = socialComments(p, devId).map(function (cm2, i) { return chTweet(asReply(p, cm2, i), devId, { isComment: true }); }).join('');
        return view(socNav({ back: true, title: 'Post' }) + '<div class="scroll chirp">' + chain.map(function (x) { return chTweet(x, devId); }).join('') + chTweet(p, devId, { focus: true }) +
          '<div class="x-replybar">' + (me ? profAv(me.id, 32) : '') + '<span>Post your reply</span></div>' +
          (quotes.length ? '<div class="x-sub">Quotes</div>' + quotes.map(function (x) { return chTweet(x, devId); }).join('') + ((cm || replies.length) ? '<div class="x-sub">Replies</div>' : '') : '') +
          cm + replies.map(function (x) { return chTweet(x, devId); }).join('') + ((cm || replies.length || quotes.length) ? '' : '<div class="x-empty">No replies loaded</div>') + '</div>' + chTabs(tab, devId), { cls: 'xv' });
      }
      if (r.v === 'profile') return xProfile(r.id, r, c, false);
      if (tab === 'me' && me && r.v === 'root') return xProfile(me.id, r, c, true);
      if (r.v === 'dms' || (tab === 'dms' && r.v === 'root')) return dmList('chirp', c);
      if (r.v === 'dm') return socialThread(r, c, 'chirp');
      if (tab === 'notifs') return xNotifs(r, c);
      if (tab === 'search') {
        var q = r.q || '';
        var res = q ? NS.list('posts', function (x) { return x.app === 'chirp' && postVisible(x, devId, false) && NS.norm((x.x || '') + ' ' + NS.tr(x.x) + ' ' + profName(x.by) + ' ' + ((NS.rec('profiles', x.by) || {}).name || '')).indexOf(NS.norm(q)) >= 0; }).sort(byTd) : [];
        var profs = NS.list('profiles', function (x) { return x.app === 'chirp' && NS.ok(x.req) && (!me || x.id !== me.id) && (!q || NS.norm(x.handle + ' ' + x.name).indexOf(NS.norm(q)) >= 0); });
        var acct = function (x) { var fol = me && (me.following || []).indexOf(x.id) >= 0; return '<button class="row x-acct" data-a="chProf" data-id="' + esc(x.id) + '">' + profAv(x.id, 42) + '<span class="rb"><span class="rt"><b>' + esc(x.name) + '</b>' + badge(x) + lockMark(x) + '</span><span class="rs" data-verbatim>@' + esc(x.handle) + '</span>' + (x.bio ? '<span class="x-acct-bio">' + esc(NS.excerpt(x.bio, 90)) + '</span>' : '') + '</span><span class="x-btn sm' + (fol ? ' ghost' : '') + '">' + (fol ? L2('Following', 'Abonné') : L2('Follow', 'Suivre')) + '</span></button>'; };
        return view(socNav({ left: xHomeLead(me), titleHtml: '<span class="searchf x-pill">' + NS.ic.search + '<input placeholder="Search" value="' + esc(q) + '" data-chq="1" enterkeyhint="search"></span>', right: icb(SI.gear, 'ro', 'Settings', ' data-block="settings"'), cls: 'xsearchnav' }) +
          '<div class="scroll chirp">' + (q ? (profs.length ? '<div class="x-sub">People</div>' + profs.slice(0, 4).map(acct).join('') : '') + '<div class="x-sub">Latest</div>' + (res.map(function (x) { return chTweet(x, devId); }).join('') || '<div class="x-empty"><b>No results for “' + esc(q) + '”</b>Try searching for something else.</div>')
            : '<div class="x-sub big">Who to follow</div>' + profs.map(acct).join('')) + '</div>' + chTabs('search', devId), { cls: 'xv' });
      }
      var feedTab = r.feed === 'foryou' ? 'foryou' : 'following';
      var f = feedTab === 'following' ? feed('chirp', devId) : NS.list('posts', function (x) { return x.app === 'chirp' && !x.story && !x.replyTo && !x.archived && postVisible(x, devId, me && x.by === me.id); }).sort(byTd);
      return view(socNav({ left: xHomeLead(me), titleHtml: '<svg width="26" height="26" viewBox="0 0 24 24" role="img" aria-label="X"><path fill="currentColor" fill-rule="evenodd" d="M1.5 2h6.4l5.35 7.16L19.6 2h2.3l-7.6 8.56L22.8 22h-6.4l-5.8-7.76L3.7 22H1.4l8.16-9.16ZM4.83 3.65l12.43 16.7h2.21L7.06 3.65Z"/></svg>', right: '<span></span>' }) +
        '<div class="x-ftabs2 top">' + [['foryou', 'For you', 'Pour vous'], ['following', 'Following', 'Abonnements']].map(function (t) { return '<button class="' + (feedTab === t[0] ? 'on' : '') + '" data-a="xFeed" data-t="' + t[0] + '"><span>' + L2(t[1], t[2]) + '</span></button>'; }).join('') + '</div>' +
        '<div class="scroll chirp xtabbed"><div class="feed-asof">' + esc((NS.copy?NS.copy('Last loaded','Dernier chargement','Última actualización'):'Last loaded') + ' · ' + NS.fullDate(sNow(devId)) + ' · ' + NS.hm(sNow(devId), true)) + '</div>' + (f.length ? f.map(function (x) { return chTweet(x, devId); }).join('') : '<div class="x-empty"><b>Welcome to X!</b>This is the best place to see what’s happening in your world.</div>') + '</div>' + xFab() + chTabs('home', devId), { cls: 'xv' });
    },
    after: function (v, r, c) {
      if (r.v === 'post' && directPost(NS.rec('posts', r.id), c.devId)) NS.viewed('posts', r.id);
      if (r.v === 'dm') afterConv(v, { v: 'conv', id: r.id, hl: r.hl }, c);
      var q = v.querySelector('[data-chq]'); if (q) q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { NS.searched(q.value); var rt = ui.route(); rt.q = q.value; NS.save(); ui.renderView(); } });
    },
    act: {
      tab: function (el) { switchTab('chirp', el.dataset.t); },
      postLink: openLink,
      xFeed: function (el) { var r = ui.route(); ui.saveScroll(); r.feed = el.dataset.t; NS.save(); ui.renderView(); },
      xNt: function (el) { var r = ui.route(); r.nt = el.dataset.t; NS.save(); ui.renderView(); },
      ptab: function (el) { var r = ui.route(); ui.saveScroll(); r.ptab = el.dataset.t; NS.save(); ui.renderView(); },
      chOpen: function (el) { var r = ui.route(); if (r && r.v === 'post' && r.id === el.dataset.id) return; ui.push({ v: 'post', id: el.dataset.id }); },
      chProf: function (el) { var r = ui.route(); if (r && r.v === 'profile' && r.id === el.dataset.id) return; ui.push({ v: 'profile', id: el.dataset.id }); },
      prof: function (el) { ui.push({ v: 'profile', id: el.dataset.id }); },
      dm: function (el) { ui.push({ v: 'dm', id: el.dataset.id }); },
      sharedPost: openShared,
      info: function (el) { if (el.dataset.id) ui.push({ v: 'profile', id: el.dataset.id }); },
      noop: function () { },
      ro: function (el) { blockedFeedback(el && el.dataset.block); },
      openPhoto: function (el) { ui.openPhoto(el.dataset.id); }, openAudio: function (el) { ui.openAudioSheet(el.dataset.id); }, openDoc: function (el) { ui.openDoc(el.dataset.id); }
    }
  };

  /* ======================== open any item at its source ======================== */
  NS.openItem = function (key) {
    var info = NS.itemInfo(key); if (!info) { ui.toast('Item no longer available'); return; }
    var p = key.split(':'), t = p[0];
    var cur = NS.S.active;
    function devFor(rec) {
      if (!rec) return cur;
      var dv = rec.devices || rec.device; if (!dv) return cur;
      if (Array.isArray(dv)) { if (dv.indexOf(cur) >= 0) return cur; var auth = dv.filter(function (x) { return NS.devAuthorized(x); }); return auth[0] || dv[0]; }
      return dv;
    }
    if (t === 't') { if (info.conv) { ui.go({ dev: info.dev, app: 'messages', r: { v: 'conv', id: info.conv, hl: info.id } }); return; } ui.openEvidence({ v: 'thread', id: info.thread }); return; }
    if (t === 'docs' && (!info.rec.device || info.rec.device === 'evidence')) { ui.openEvidence({ v: 'doc', id: info.id }); return; }
    if (t === 'docs') {
      var docDev = devFor(info.rec);
      if (!NS.devAuthorized(docDev) || !NS.D(docDev).unlocked) {
        for (var phone of NS.devList()) {
          if (!phone.apps.includes('mail') || !NS.D(phone.id).unlocked) continue;
          var mail = NS.list('mails').find(function (m) { return mailedDocument(m, info.id, phone.id); });
          if (!mail) continue;
          ui.go({ dev: phone.id, app: 'mail', stack: [{ v: 'root' }, { v: 'mail', id: mail.id }, { v: 'attachment', id: info.id, mail: mail.id }] });
          return;
        }
      }
    }
    if (t === 'posts') {
      var app = info.rec.app || 'glimpse';
      var dvs = NS.devList().filter(function (d) { return (d.apps || []).indexOf(app) >= 0 && directPost(info.rec,d.id); });
      if (!dvs.length) {
        if (NS.pressHas && NS.pressHas(info.id,NS.mainDev())) ui.go({dev:NS.mainDev(),app:'safari',r:{v:'page',id:'w_courier_updates',post:info.id}});
        else ui.toast('Post unavailable');
        return;
      }
      var d = dvs.filter(function (x) { return x.id === cur; })[0] || dvs[0];
      ui.go({ dev: d ? d.id : cur, app: app, r: { v: 'post', id: info.id } });
      return;
    }
    var map = { m: 'messages', photos: 'photos', notes: 'notes', mails: 'mail', docs: 'files', web: 'safari', cal: 'calendar', calls: 'phone', contacts: 'phone' };
    if (t === 'm') { var conv = NS.rec('convs', p[1]); var dv2 = devFor(conv); if (conv.app === 'glimpse') { ui.go({ dev: dv2, app: 'glimpse', stack: [{ v: 'root', tab: 'dms' }, { v: 'dm', id: conv.id, hl: p[2] }] }); return; } if (conv.app === 'chirp') { ui.go({ dev: dv2, app: 'chirp', stack: [{ v: 'root', tab: 'dms' }, { v: 'dm', id: conv.id, hl: p[2] }] }); return; } ui.go({ dev: dv2, app: 'messages', r: { v: 'conv', id: conv.id, hl: p[2] } }); return; }
    if (t === 'audio') { var a = NS.rec('audio', info.id); if (!a.device || a.device === 'evidence') { ui.openAudioSheet(a.id); return; } ui.go({ dev: devFor(a), app: a.kind === 'voicemail' ? 'phone' : 'voicememos', r: a.kind === 'voicemail' ? { v: 'vm', id: a.id } : { v: 'memo', id: a.id } }); return; }
    if (t === 'photos') { var ph = NS.rec('photos', info.id); var dvp = devFor(ph); if (!ph.device || ph.device === 'evidence') { ui.openPhoto(ph.id); return; } ui.go({ dev: dvp, app: 'photos', r: { v: 'root' } }); setTimeout(function () { ui.openPhoto(ph.id); }, 520); return; }
    var r = { notes: { v: 'note', id: info.id }, mails: { v: 'mail', id: info.id }, docs: { v: 'doc', id: info.id }, web: { v: 'page', id: info.id }, cal: { v: 'root' }, calls: { v: 'call', id: info.id }, contacts: { v: 'contact', id: info.id } }[t];
    ui.go({ dev: devFor(info.rec), app: map[t], r: r });
  };

  /* ======================== Spotlight ======================== */
  NS.spotlightHtml = function (q) {
    var devId = NS.S.active, dv = NS.dev(devId), n = NS.norm(q);
    if (!n || n.length < 2) {
      var sugg = (dv.apps || []).slice(0, 8);
      return '<div class="sgh">Siri Suggestions</div><div class="favs" style="grid-template-columns:repeat(4,1fr);margin:0 4px">' + sugg.map(function (a) { return '<button data-a="openApp" data-app="' + a + '" style="color:var(--label)"><span class="fi" style="overflow:hidden;padding:0">' + NS.appIconSvg(a) + '</span>' + esc(ui.appName(a)) + '</button>'; }).join('') + '</div>';
    }
    var groups = [];
    function add(title, rows) { if (rows.length) groups.push('<div class="sgh">' + esc(title) + '</div><div class="sgrp">' + rows.slice(0, 6).join('') + '</div>'); }
    function hit(row, ...fields) {
      return fields.some(field=>field && row[field] && (NS.norm(row[field]).includes(n) || NS.norm(NS.field(row,field)).includes(n)));
    }
    function r2(key, app, title, sub) { return '<button class="row" data-a="spotOpen" data-k="' + esc(key) + '"><span class="ai">' + NS.appIconSvg(app) + '</span><span class="rb"><span class="rt">' + esc(title) + '</span><span class="rs">' + esc(sub || '') + '</span></span></button>'; }
    add('Contacts', items('contacts', devId, function (k) { return hit(k,'name','phone','email'); }).map(function (k) { return r2('contacts:' + k.id, 'contacts', k.name, k.phone || k.email); }));
    var mrows = [];
    convsFor(devId).forEach(function (c) { msgsFor(c, devId).forEach(function (m) { if (m.x && hit(m,'x')) mrows.push(r2('m:' + c.id + ':' + m.id, 'messages', NS.convTitle(c, devId), NS.field(m,'x'))); }); });
    add('Messages', mrows);
    add('Notes', items('notes', devId, function (x) { return !x.deleted && hit(x,'title',(!x.lock||NS.has('solved:'+x.id))&&'body'); }).map(function (x) { return r2('notes:' + x.id, 'notes', x.title, x.lock ? 'Locked note' : NS.excerpt(x.body,80)); }));
    add('Mail', items('mails', devId, function (x) { return hit(x,'subj','fromName','from','body'); }).map(function (x) { return r2('mails:' + x.id, 'mail', x.subj, x.fromName || x.from); }));
    add('Files', items('docs', devId, function (x) { return hit(x,'title','body'); }).map(function (x) { return r2('docs:' + x.id, 'files', x.title, x.folder || 'Documents'); }));
    add('Photos', NS.photosFor(devId, function (x) { return !x.hidden && hit(x,'cap','place','alt'); }).map(function (x) { return r2('photos:' + x.id, 'photos', x.cap || 'Photo', NS.fullDate(x.t)); }));
    add('Calendar', items('cal', devId, function (x) { return hit(x,'title','notes','place'); }).map(function (x) { return r2('cal:' + x.id, 'calendar', x.title, NS.fullDate(x.start)); }));
    add('Voice Memos', items('audio', devId, function (x) { return hit(x,'title') || (NS.has('heard:'+x.id) && (x.lines || []).some(l=>hit(l,'x'))); }).map(function (x) { return r2('audio:' + x.id, x.kind === 'voicemail' ? 'phone' : 'voicememos', x.title, NS.fullDate(x.t)); }));
    add('Safari History', NS.list('web', function (w) { return w.hist && w.hist[devId] && NS.browserAllows(w,devId) && w.hist[devId] <= NS.devNow(devId) && hit(w,'title','body'); }).map(function (w) { return r2('web:' + w.id, 'safari', w.title, w.url || w.site); }));
    var web = '<div class="sgh">Search the web</div><div class="sgrp"><button class="row" data-a="spotWeb" data-q="' + esc(q) + '"><span class="ai">' + NS.appIconSvg('safari') + '</span><span class="rb"><span class="rt">' + esc(q) + '</span><span class="rs">Search in Safari</span></span></button></div>';
    return (groups.length ? groups.join('') : '<div class="empty" style="padding:30px 10px">No results on this device.</div>') + ((dv.apps || []).indexOf('safari') >= 0 ? web : '');
  };
  ui.actions.spotOpen = function (el) { NS.searched(document.querySelector('#spotq') ? document.querySelector('#spotq').value : ''); ui.closeOverlays(); NS.openItem(el.dataset.k); };
  ui.actions.spotWeb = function (el) { var q = el.dataset.q; NS.searched(q); ui.closeOverlays(); ui.openApp('safari', { reset: true, v: 'search', id: q }); };
})();

