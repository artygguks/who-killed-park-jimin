/* The Pages build and the Writer's portable download use this same story projection. */
'use strict';
(function () {
  const fixed = {
  "requests/r_last": [
    "in:jimin"
  ],
  "requests/r_photo": [
    "heard:a_int_jk"
  ],
  "requests/r_yoongi": [
    "heard:a_int_yoongi"
  ],
  "requests/r_hoseok": [
    "heard:a_int_hoseok"
  ],
  "requests/r_alibi": [
    "heard:a_int_tae"
  ],
  "requests/r_sehyun": [
    "in:taehyung",
    "req:r_alibi",
    "heard:a_int_jk",
    "saved:m:c_jt:saw|seen:m:c_jt:saw|saved:m:c_jt:name|seen:m:c_jt:name|saved:notes:n_tae_letter|seen:notes:n_tae_letter|view:n_tae_letter"
  ],
  "requests/r_inst": [
    "saved:mails:ml_s_transfer|seen:mails:ml_s_transfer|view:ml_s_transfer|saved:mails:ml_s_counsel1|seen:mails:ml_s_counsel1|view:ml_s_counsel1|saved:mails:ml_s_counsel2|seen:mails:ml_s_counsel2|view:ml_s_counsel2|saved:notes:n_s_transfer|seen:notes:n_s_transfer|view:n_s_transfer|saved:photos:p_s_transfer|seen:photos:p_s_transfer|view:p_s_transfer"
  ],
  "requests/r_social": [
    "view:d_file2025"
  ],
  "requests/r_contra": [
    "view:d_cctv_2025",
    "view:d_access_log",
    "req:r_yoongi",
    "heard:a_int_kang",
    "heard:a_int_hoseok",
    "heard:a_int_tae",
    "heard:a_int_jk",
    "heard:a_int_yoongi"
  ],
  "requests/r_family": [
    "heard:a_tae_conf",
    "heard:a_sj_vm_s",
    "view:d_tae_conf"
  ],
  "requests/r_night": [
    "heard:a_sj_parking",
    "view:d_registry",
    "view:d_parking",
    "view:d_guard2",
    "saved:m:c_jh:draft|seen:m:c_jh:draft"
  ],
  "requests/r_photo_date": [
    "saved:posts:ch_carcorr|seen:posts:ch_carcorr|view:ch_carcorr|saved:posts:ch_carsalllook|seen:posts:ch_carsalllook|view:ch_carsalllook"
  ],
  "requests/r_duty_copy": [
    "saved:cal:ev_sjw_off|seen:cal:ev_sjw_off|view:ev_sjw_off|saved:cal:ev_desk_rota|seen:cal:ev_desk_rota|view:ev_desk_rota|saved:cal:ev_sj_off|seen:cal:ev_sj_off|view:ev_sj_off|saved:m:c_sjw_chief:extra_rota|seen:m:c_sjw_chief:extra_rota"
  ],
  "docs/d_stmt_tae": [
    "heard:a_int_tae"
  ],
  "docs/d_stmt_jk": [
    "heard:a_int_jk"
  ],
  "docs/d_stmt_hoseok": [
    "heard:a_int_hoseok"
  ],
  "docs/d_stmt_yoongi": [
    "heard:a_int_yoongi"
  ],
  "docs/d_tae_conf": [
    "heard:a_tae_conf"
  ],
  "audio/a_int_kang": [
    "req:r_last"
  ],
  "audio/a_int_tae": [
    "req:r_last"
  ],
  "audio/a_int_jk": [
    "req:r_last"
  ],
  "audio/a_int_yoongi": [
    "req:r_last"
  ],
  "audio/a_int_hoseok": [
    "req:r_last"
  ],
  "deduction/main": [
    "req:r_family",
    "req:r_contra",
    "heard:a_sj_parking",
    "heard:a_tae_conf",
    "view:d_registry",
    "view:d_cctv_2025",
    "view:d_guard2",
    "view:d_parking"
  ]
};
  const firstRecord = {
    // A follow-up needs the witness's first interview, not access to another suspect's phone.
    iv_hoseok: ['heard:a_int_hoseok'], iv_jaehyun: ['heard:a_int_jaehyun'],
    iv_yoongi: ['heard:a_int_yoongi'], iv_taehyung: ['heard:a_int_tae', 'req:r_photo'],
    iv_mingyu: ['in:sehyun', 'view:d_cctv_2025', 'heard:a_int_mingyu']
  };
  const hints = { h_last:'r_last', h_photo:'r_photo', h_yoongi:'r_yoongi', h_alibi:'r_alibi', h_sehyun:'r_sehyun', h_inst:'r_inst',
    h_social:'r_social', h_contra:'r_contra', h_family:'r_family', h_night:'r_night', h_hoseok:'r_hoseok', h_mingyu:'r_mingyu', h_jae_night:'r_jae_night' };
  function add(record, requirements) {
    if (record && requirements.length) record.req = [...new Set([].concat(record.req || [], requirements))];
  }
  function discovered(keys) {
    return keys.flatMap(key => {
      const sep = key.indexOf(':'), type = key.slice(0,sep), id = key.slice(sep+1);
      if (type === 'audio') return ['heard:'+id];
      const flags = ['saved:'+key, 'seen:'+key];
      if (type !== 'm' && type !== 't') flags.push('view:'+id);
      return flags;
    }).join('|');
  }
  function project(source) {
    const story = JSON.parse(JSON.stringify(source));
    for (const [path, req] of Object.entries(fixed)) {
      const [table,id] = path.split('/');
      add(story[table][id],req);
    }
    const required = [];
    for (const iv of Object.values(story.interviews)) {
      if (!iv.optional) required.push('iv:'+iv.id);
      add(iv,firstRecord[iv.id] || []);
      if (iv.recording) add(iv,['heard:'+iv.recording]);
      for (const step of iv.steps || []) {
        if (step.type !== 'press') continue;
        const keys = (step.accept || []).filter(key => key !== 'docs:'+iv.doc && key !== 'docs:d_tae_conf');
        if (!keys.length) throw Error(iv.id + ' requires an independent exhibit for ' + step.id);
        add(iv,[discovered(keys)]);
      }
    }
    add(story.requests.r_contra,required);
    for (const row of Object.values(story.board)) {
      if (['link','slot'].includes(row.type) && row.accept?.length) add(row,[discovered(row.accept)]);
    }
    for (const [hint, lead] of Object.entries(hints)) {
      if (story.requests[lead]) add(story.hints[hint],[].concat(story.requests[lead].req||[]));
    }
    add(story.hints.h_deduce,[].concat(story.deduction.main?.req||[]));
    add(story.timeline.tl_note,[].concat(story.requests.r_contra?.req||[]));
    for (const audio of Object.values(story.audio)) delete audio.src;
    return story;
  }
  if (typeof module === 'object' && module.exports) module.exports = project;
  else window.NS.prepareReleaseStory = project;
})();
