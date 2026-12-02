/* The public discussion board on the work phone. */
'use strict';
(() => {
  const NS = window.NS, ui = NS.ui, esc = NS.esc;
  const PHONE = 'seokjin_work';
  const text = (en, fr) => NS.language() === 'fr' ? fr : en;
  const field = (row, key) => text(row[key], row.fr?.[key] ?? row[key]);
  const isReddit = key => String(key).startsWith('rposts:');
  const publicWeb = new Set([
    'w_courier_jimin', 'w_hanseong_stmt26', 'w_hanseong_parents', 'w_bamboo',
    'w_courier_cams', 'w_courier_corrections', 'w_hanseong_facilities',
    'w_courier_tip', 'w_courier_resign', 'w_courier_arrest', 'w_courier_trial',
    'w_hanseong_review', 'w_courier_plaque',
    // Public too, but only once the player can reach them: the budget story (9 Feb) and,
    // through their own Safari search gates, the 2025 brief and statement.
    'w_courier_budget', 'w_courier_2025', 'w_hanseong_stmt25',
  ]);
  function publicSource(key) {
    const [table, id] = String(key).split(':');
    return table === 'web' && publicWeb.has(id) ? NS.rec('web', id) : null;
  }
  function visible(row) {
    if (row && NS.preview.studio && NS.preview.all) return true;
    return !!row && row.t <= NS.caseNow() && NS.okReal(row.req) && (row.cites || []).every(key => {
      const source = publicSource(key);
      return source && source.t <= NS.caseNow() && NS.okReal(source.req);
    });
  }
  function comments(post) {
    const children = new Map();
    for (const comment of post.comments || []) {
      if (!visible(comment)) continue;
      const parent = comment.parent || '';
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(comment);
    }
    return children;
  }
  function findComment(post, id) {
    const children = comments(post);
    const visit = rows => {
      for (const row of rows || []) {
        if (row.id === id) return row;
        const reply = visit(children.get(row.id));
        if (reply) return reply;
      }
      return null;
    };
    return visit(children.get(''));
  }
  const itemKey = (post, comment) => `rposts:${post.id}${comment ? ':' + comment.id : ''}`;
  const notice = () => text('Unverified Information', 'Informations non vérifiées');
  const back = () => text('Back', 'Retour');
  const flairNames = { News: 'Actualité', Discussion: 'Discussion', Theory: 'Hypothèse', Megathread: 'Fil principal', Mod: 'Modération' };
  function flair(row) { return row.flair ? `<span class="rd-flair">${esc(text(row.flair, flairNames[row.flair] || row.flair))}</span>` : ''; }
  function page(title, html, previous) {
    return NS.view(NS.h.nav({ title, back: previous }) + `<div class="scroll rd-scroll">${html}</div>`, { cls: 'rd-view' });
  }
  function sourceLinks(row) {
    return (row.cites || []).map(key => {
      const source = publicSource(key);
      return source ? `<button class="rd-source" data-a="rdSource" data-id="${esc(source.id)}">↗ ${esc(NS.tr(source.title))}</button>` : '';
    }).join('');
  }
  function save(key) {
    const saved = NS.isSaved(key);
    const label = saved ? text('Remove from Evidence', 'Retirer des preuves') : text('Save to Evidence', 'Enregistrer dans les preuves');
    return `<button class="rd-save" data-a="rdSave" data-k="${esc(key)}" aria-label="${esc(label)}" aria-pressed="${saved}">${saved ? NS.ic.bookmarkFill : NS.ic.bookmark}</button>`;
  }
  function metadata(row) {
    return `<div class="rd-meta"><b>u/${esc(row.by)}</b>${row.mod ? `<span class="rd-mod">${esc(text('MOD', 'MOD'))}</span>` : ''}<time datetime="${esc(row.t)}">${esc(NS.fullDate(row.t))}</time></div>`;
  }
  function postCard(post, detail) {
    const key = itemKey(post);
    const title = esc(field(post, 'title'));
    const body = esc(field(post, 'body'));
    const query = NS.norm([title, body, post.title, post.body, post.by, post.flair].join(' '));
    const heading = detail ? `<h1 data-verbatim>${title}</h1>` : `<button class="rd-open" data-a="rdOpen" data-id="${esc(post.id)}" data-verbatim>${title}</button>`;
    return `<article class="rd-post" data-rd-query="${esc(query)}"${NS.h.lp(key)}>${metadata(post)}${flair(post)}${heading}` +
      `<p data-verbatim>${body}</p>${detail ? sourceLinks(post) : ''}<div class="rd-actions"><span>↑ ${esc(post.score ?? 0)}</span>${save(key)}</div></article>`;
  }
  function thread(post) {
    const children = comments(post);
    const renderRows = parent => (children.get(parent) || []).map(row => {
      const replies = renderRows(row.id);
      const key = itemKey(post, row);
      const body = row.removed ? text('[removed by moderators]', '[supprimé par la modération]') : field(row, 'body');
      return `<details class="rd-comment" open data-comment="${esc(row.id)}"${row.removed ? '' : NS.h.lp(key)}>` +
        `<summary>${metadata(row)}</summary><div class="rd-reply"><p data-verbatim>${esc(body)}</p> ${row.removed ? '' : sourceLinks(row) + `<div class="rd-actions"><span>↑ ${esc(row.score ?? 0)}</span>${save(key)}</div>`}${replies}</div></details>`;
    }).join('');
    return renderRows('') || `<p class="rd-empty">${esc(text('No comments yet', 'Aucun commentaire'))}</p>`;
  }
  function feed(route, community) {
    const order = route.sort || 'hot';
    const hours = t => Math.max(0, (Date.parse(NS.caseNow() + 'Z') - Date.parse(t + 'Z')) / 3600000);
    const hot = row => (row.score || 0) / Math.pow(2 + hours(row.t), 0.65);
    const posts = NS.list('rposts', visible).sort((a, b) => {
      const newest = b.t.localeCompare(a.t);
      if (order === 'new') return newest;
      return (order === 'top' ? (b.score || 0) - (a.score || 0) : hot(b) - hot(a)) || newest;
    });
    const sorts = [['hot', 'Hot', 'Populaire'], ['new', 'New', 'Nouveautés'], ['top', 'Top', 'Mieux notés']];
    return page('Reddit', `<header class="rd-header"><span class="rd-emblem" aria-hidden="true">#</span>` +
      `<h1>${esc('r/' + community.name)}</h1><p data-verbatim>${esc(field(community, 'description'))}</p>` +
      `<button class="rd-about" data-a="rdAbout">${esc(text('About and rules', 'À propos et règles'))}</button></header>` +
      `<label class="rd-search"><span>${esc(text('Search the community', 'Rechercher dans la communauté'))}</span><input type="search" value="${esc(route.q || '')}"></label>` +
      `<div class="rd-sorts">${sorts.map(([id, en, fr]) => `<button data-a="rdSort" data-id="${id}" aria-pressed="${order === id}">${esc(text(en, fr))}</button>`).join('')}</div>` +
      posts.map(post => postCard(post, false)).join('') + `<p class="rd-empty" data-rd-empty hidden>${esc(text('No matching posts', 'Aucune publication correspondante'))}</p>`);
  }
  NS.apps.reddit = {
    render(route, context) {
      if (context.devId !== PHONE) return page('Reddit', NS.h.empty(text('Unavailable', 'Indisponible')));
      if (!NS.S.redditNotice) return page('Reddit', '');
      const community = NS.rec('reddit', 'main');
      if (route.v === 'about') return page('r/' + community.name, `<section class="rd-post"><h1>${esc(text('Community rules', 'Règles de la communauté'))}</h1>` +
        `<ol data-verbatim>${field(community, 'rules').map(rule => `<li>${esc(rule)}</li>`).join('')}</ol></section>`, back());
      if (route.v === 'post') {
        const post = NS.rec('rposts', route.id);
        return page('r/' + community.name, visible(post) ? postCard(post, true) + `<section class="rd-thread"><h2>${esc(text('Comments', 'Commentaires'))}</h2>${thread(post)}</section>` :
          NS.h.empty(text('Post unavailable', 'Publication indisponible')), back());
      }
      return feed(route, community);
    },
    after(view, route, context) {
      if (context.devId !== PHONE) return;
      if (!NS.S.redditNotice && !document.querySelector('#layer .dlg')) {
        ui.dialog({ title: notice(), text: text('People here are speculating. Posts may be misleading or false. Verify what you read before using it as evidence.', 'Les internautes émettent des hypothèses. Certaines publications peuvent être trompeuses ou fausses. Vérifiez ce que vous lisez avant de vous en servir comme preuve.'), buttons: [{
          label: text('I understand', 'J’ai compris'), pri: true,
          fn() { NS.S.redditNotice = true; NS.save(true); ui.rerender(); },
        }] });
      }
      const input = view.querySelector('.rd-search input');
      if (input) {
        const filter = () => {
          const query = NS.norm(input.value);
          const rows = [...view.querySelectorAll('[data-rd-query]')];
          for (const row of rows) row.hidden = !row.dataset.rdQuery.includes(query);
          view.querySelector('[data-rd-empty]').hidden = rows.some(row => !row.hidden);
        };
        input.addEventListener('input', () => { route.q = input.value; NS.save(); filter(); });
        filter();
      }
      if (route.comment) {
        const row = [...view.querySelectorAll('[data-comment]')].find(item => item.dataset.comment === route.comment);
        row?.scrollIntoView({ block: 'center' });
      }
    },
    act: {
      rdAbout() { ui.push({ v: 'about' }); },
      rdSort(el) { ui.replace({ ...ui.route(), sort: el.dataset.id }); },
      rdOpen(el) { ui.push({ v: 'post', id: el.dataset.id }); },
      rdSource(el) { ui.go({ dev: PHONE, app: 'safari', crumb: true, r: { v: 'page', id: el.dataset.id } }); },
      rdSave(el) {
        const key = el.dataset.k;
        if (NS.isSaved(key)) NS.unsaveItem(key);
        else if (!NS.saveItem(key)) return;
        ui.rerender();
      },
    },
  };
  const oldInfo = NS.itemInfo;
  NS.itemInfo = function (key) {
    if (!isReddit(key)) return oldInfo.apply(this, arguments);
    if (!NS.devAuthorized(PHONE) || !NS.S.dev[PHONE]?.unlocked) return null;
    const [, id, commentId, extra] = String(key).split(':');
    const post = NS.rec('rposts', id);
    if (extra !== undefined || !visible(post)) return null;
    const row = commentId ? findComment(post, commentId) : post;
    if (!row || row.removed) return null;
    return { key, table: 'rposts', rec: row, dev: PHONE, app: 'reddit', id, t: row.t, title: field(post, 'title'), text: field(row, 'body'), optional: true };
  };
  const oldOpen = NS.openItem;
  NS.openItem = function (key) {
    if (!isReddit(key)) return oldOpen.apply(this, arguments);
    if (!NS.itemInfo(key)) { ui.toast(text('Post unavailable', 'Publication indisponible')); return; }
    const [, id, comment] = key.split(':');
    ui.go({ dev: PHONE, app: 'reddit', r: { v: 'post', id, comment } });
  };
  NS.optionalEvidenceResponse = info => info.app === 'reddit'
    ? text('Where’s that from, a forum? I need something we can stand on.', 'Ça vient d’où, d’un forum ? Il nous faut du solide.')
    : text('Listening history doesn’t tell us what happened. What else did you find?', 'L’historique d’écoute ne nous dit pas ce qui s’est passé. Tu as trouvé autre chose ?');
})();
