/* The public discussion board on the work phone. */
'use strict';
(() => {
  const NS = window.NS, ui = NS.ui, esc = NS.esc;
  const PHONE = 'seokjin_work';
  const text = (en, fr, es) => NS.copy ? NS.copy(en,fr,es) : NS.language() === 'fr' ? fr : en;
  const field = (row, key) => NS.catalog?NS.field(row,key):text(row[key], row.fr?.[key] ?? row[key]);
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
  const itemKey = (post, comment) => `rposts:${post.id}${comment ? ':' + comment.id : ''}`;
  const notice = () => text('Unverified Information', 'Informations non vérifiées');
  const community = () => NS.rec('reddit', 'main');
  const communityName = () => 'r/' + community().name;
  const flairNames = { News: 'Actualité', Discussion: 'Discussion', Theory: 'Hypothèse', Megathread: 'Fil principal', Mod: 'Modération' };
  const glyphs = {
    threads: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h7M7 17h4"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    up: '<path d="M12 19V5M7 10l5-5 5 5"/>',
    down: '<path d="M12 5v14m-5-5 5 5 5-5"/>',
    comment: '<path d="M20 11.5A7.5 7.5 0 0 1 12.5 19H5l1.5-3.5A7.5 7.5 0 1 1 20 11.5Z"/>',
    share: '<path d="M11 7h7v7m0-7-8 8M9 10H6v9h9v-3"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    link: '<path d="M10 14l4-4m-5 1-2 2a3.5 3.5 0 0 0 5 5l2-2m-5-8 2-2a3.5 3.5 0 0 1 5 5l-2 2"/>',
    sort: '<path d="M5 6h14M5 12h10M5 18h6"/>',
    plus: '<path d="M5 12h14m-7-7v14"/>',
    minus: '<path d="M5 12h14"/>',
    close: '<path d="m7 7 10 10M17 7 7 17"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m5 17 5-4 3 2 3-4 3 4"/>',
    pin: '<path d="m9 6 8 8m-5-10 8 8-3 1-4 4-5-1-2-2 1-5 4-4zM7 17l-3 3"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
  const emblem = '<svg aria-hidden="true" viewBox="0 0 36 36" fill="none"><path d="M7 23h21v5H7zm0-6 10-9 10 9M12 25v-6h10v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="10" r="2" fill="currentColor"/></svg>';
  const labels = {
    root: ['Community', 'Communauté'],
    search: ['Search', 'Rechercher'],
    about: ['About', 'À propos'],
  };
  const t = pair => text(...pair);
  const numberFormats = new Map();
  const number = value => {
    const lang = NS.language();
    if (!numberFormats.has(lang)) numberFormats.set(lang, new Intl.NumberFormat(lang, { notation: 'compact' }));
    return numberFormats.get(lang).format(value);
  };
  function time(row) {
    const date = NS.pd(row.t), caseDate = NS.pd(NS.caseNow());
    if (!date || !caseDate) return '';
    const minutes = Math.max(0, Math.floor((caseDate - date) / 60000));
    /* compact ages, floored like the real apps do: 12m, 5h, 1d (never "yesterday", which reads as a calendar day) */
    const hours = Math.floor(minutes / 60), days = Math.floor(minutes / 1440);
    const label = minutes < 1 ? text('now', 'à l’instant')
      : minutes < 60 ? text(minutes + 'm', minutes + ' min')
      : hours < 24 ? text(hours + 'h', hours + ' h')
      : days < 30 ? text(days + 'd', days + ' j', days + ' d')
      : days < 365 ? text(Math.floor(days / 30) + 'mo', Math.floor(days / 30) + ' mois', Math.floor(days / 30) + ' mes' + (days < 60 ? '' : 'es'))
      : text(Math.floor(days / 365) + 'y', Math.floor(days / 365) + (days < 730 ? ' an' : ' ans'), Math.floor(days / 365) + (days < 730 ? ' año' : ' años'));
    return `<time datetime="${esc(row.t)}" title="${esc(NS.fullDate(row.t) + ' · ' + NS.hm(row.t, true))}" data-verbatim>${esc(label)}</time>`;
  }
  function flair(row) {
    return row.flair ? `<span class="rd-flair rd-flair-${esc(row.flair.toLowerCase())}" data-verbatim>${esc(text(row.flair, flairNames[row.flair] || row.flair))}</span>` : '';
  }
  const editArt = (key, field) => ` data-w-record="${esc(key)}" data-w-image="${field}"`;
  const editRecord = key => ` data-w-record="${esc(key)}"`;
  function communityArt(field) {
    const image = NS.safeUrl(community()[field]);
    return `<span class="rd-community-${field}"${editArt('reddit:main', field)}>${image ? `<img src="${esc(image)}" alt="">` : field === 'avatar' ? emblem : ''}</span>`;
  }
  const author = name => community().users?.[name];
  /* membership grows with the public story; only steps already reached by the case clock count */
  function memberCount() {
    const steps = (community().members || []).filter(([t]) => t <= NS.caseNow());
    return steps.length ? steps[steps.length - 1][1] : 0;
  }
  function compact(n) { return new Intl.NumberFormat(NS.language(), { notation: 'compact', maximumFractionDigits: 1 }).format(n); }
  function membership() {
    const n = memberCount();
    if (!n) return '';
    const online = Math.max(3, Math.round(n * 0.027));
    return text(`${compact(n)} members · ${compact(online)} online`, `${compact(n)} membres · ${compact(online)} en ligne`, `${compact(n)} miembros · ${compact(online)} en línea`);
  }
  function joined() { return NS.D(PHONE).redditJoined !== false; }
  function joinButton() {
    return `<button class="rd-join" data-a="rdJoin" aria-pressed="${joined()}">${esc(joined() ? text('Joined', 'Membre', 'Miembro') : text('Join', 'Rejoindre'))}</button>`;
  }
  function avatar(name) {
    const image = NS.safeUrl(author(name)?.avatar);
    const color = ['clay', 'plum', 'gold', 'fir', 'steel', 'lilac'][NS.hash(name) % 6];
    return `<span class="rd-avatar rd-avatar-${color}"${editArt('reddit:main:' + name, 'avatar')} aria-hidden="true">${image ? `<img src="${esc(image)}" alt="">` : esc(name.slice(0, 2).toUpperCase())}</span>`;
  }
  function metadata(row, post) {
    const name = row.by;
    const profile = `<button class="rd-profile-link" data-a="rdProfile" data-id="${esc(name)}"${editRecord('reddit:main:' + name)}>${avatar(name)}<strong data-verbatim>u/${esc(name)}</strong></button>`;
    return `<div class="rd-meta">${row.removed ? `<span class="rd-deleted">${icon('minus')}${esc(text('Removed', 'Supprimé'))}</span>` : profile}${row.mod ? '<span class="rd-mod" data-verbatim>MOD</span>' : ''}${post !== row && row.by === post.by && !row.removed ? '<span class="rd-op" data-verbatim>OP</span>' : ''}${time(row)}</div>`;
  }
  function page(title, html, route, detail) {
    const isRoot = route.v === 'root';
    const right = isRoot ? NS.h.icbtn(icon('search'), 'rdSearch', '', t(labels.search)) : '';
    let nav = NS.h.nav({ title, always: true, ...(isRoot ? { right } : { back: '' }) });
    if (isRoot) nav = nav.replace('<div class="nt2">', () => '<div class="nt2 rd-brand"><span aria-hidden="true">' + NS.appIconSvg('reddit') + '</span>');
    const active = route.v === 'post' || route.v === 'profile' ? 'root' : route.v;
    const tabs = [['root', 'threads'], ['search', 'search'], ['about', 'about']];
    const footer = detail ? `<div class="rd-composer"><button data-a="rdOffline">${icon('comment')}<span>${esc(text('Join the discussion', 'Participer à la discussion'))}</span></button></div>`
      : `<nav class="rd-tabs" aria-label="${esc(text('Reddit navigation', 'Navigation Reddit'))}">${tabs.map(([id, svg]) => `<button data-a="rdTab" data-id="${id}"${id === active ? ' aria-current="page"' : ''}>${icon(svg)}<span>${esc(t(labels[id]))}</span></button>`).join('')}</nav>`;
    return NS.view(nav + `<div class="scroll rd-scroll">${html}</div>${footer}`, { cls: 'rd-view' });
  }
  const sourceVisible = source => source && source.t <= NS.caseNow() && NS.okReal(source.req);
  function sourceLinks(row) {
    return (row.cites || []).map(key => {
      const source = publicSource(key);
      if (!sourceVisible(source)) return '';
      const image = NS.rec('photos', source.img);
      const thumb = image?.src && NS.visible(image, PHONE) && NS.safeUrl(image.src);
      const publisher = source.site || String(source.url || '').split('/')[0];
      return `<button class="rd-source" data-a="rdSource" data-id="${esc(source.id)}">
        <span class="rd-source-copy"><small data-verbatim>${esc(publisher)}</small><b data-verbatim>${esc(NS.tr(source.title))}</b></span>
        ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy">` : icon('share')}
      </button>`;
    }).join('');
  }
  function rowImage(post, row = post) {
    const image = NS.safeUrl(row.image);
    if (!image && !NS.preview.studio) return '';
    const key = itemKey(post, row === post ? null : row);
    return `<div class="rd-media"${editArt(key, 'image')}>${image ? `<img src="${esc(image)}" alt="${esc(field(row, 'imageAlt') || '')}" loading="lazy">` : icon('image') + esc(text('Add post image', 'Ajouter une image'))}</div>`;
  }
  function action(kind, label, action, attrs = '', value = '') {
    return `<button class="rd-action rd-action-${kind}" data-a="${action}" ${attrs} aria-label="${esc(label)}">${icon(kind)}${value ? `<span data-verbatim>${esc(value)}</span>` : ''}</button>`;
  }
  function actions(post, row = post, replyCount) {
    const isPost = post === row, key = itemKey(post, isPost ? null : row);
    const vote = NS.S.redditVotes?.[key] || 0;
    const identifiers = `data-id="${esc(post.id)}" data-k="${esc(key)}"`;
    const voteButton = (kind, label, delta) => action(kind, label, 'rdVote', `${identifiers} data-vote="${delta}" aria-pressed="${vote === delta}"`);
    const replies = replyCount === undefined ? '' : action('comment', text('Read comments', 'Lire les commentaires'), 'rdOpen', `data-id="${esc(post.id)}" data-to-comments="true"`, number(replyCount));
    return `<div class="rd-actions"><span class="rd-score">
      ${voteButton('up', text('Upvote', 'Voter pour'), 1)}<b data-verbatim>${esc(number((row.score ?? 0) + vote))}</b>${voteButton('down', text('Downvote', 'Voter contre'), -1)}
      </span>${isPost ? replies + action('share', text('Share', 'Partager'), 'rdShare') : action('comment', text('Reply', 'Répondre'), 'rdOffline')}
      ${action('more', text('More options', 'Plus d’options'), 'rdMenu', identifiers)}
    </div>`;
  }
  function visibleReplies(post) {
    const groups = comments(post), result = [];
    function append(parent) {
      for (const row of groups.get(parent) || []) {
        result.push(row);
        append(row.id);
      }
    }
    append('');
    return result;
  }
  function postCard(post, detail) {
    const key = itemKey(post), title = esc(field(post, 'title'));
    const heading = detail ? `<h1 data-verbatim>${title}</h1>` : `<button class="rd-open" data-a="rdOpen" data-id="${esc(post.id)}" data-verbatim>${title}</button>`;
    const pinned = post.pinned ? `<span class="rd-pinned">${icon('pin')}${esc(text('Pinned', 'Épinglé'))}</span>` : '';
    return `<article class="rd-post${detail ? ' rd-post-full' : ''}"${NS.h.lp(key)}>
      <div class="rd-post-line">${metadata(post, post)}${pinned}</div>
      ${heading}${flair(post)}<p class="rd-copy" data-verbatim>${esc(field(post, 'body'))}</p>${rowImage(post)}
      ${sourceLinks(post)}${actions(post, post, detail ? undefined : visibleReplies(post).length)}
    </article>`;
  }
  const feedSorts = [['hot', 'Hot', 'Populaire'], ['new', 'New', 'Nouveautés'], ['top', 'Top', 'Mieux notés']];
  const commentSorts = [['default', 'Thread order', 'Ordre du fil'], ['new', 'Newest first', 'Plus récents'], ['top', 'Top comments', 'Mieux notés']];
  function thread(post, route) {
    const children = comments(post);
    const sort = route.commentSort || 'default';
    function renderRows(parent) {
      const rows = [...(children.get(parent) || [])];
      if (sort === 'new') rows.sort((a, b) => b.t.localeCompare(a.t));
      if (sort === 'top') rows.sort((a, b) => (b.score || 0) - (a.score || 0) || a.t.localeCompare(b.t));
      return rows.map(row => {
        const replies = renderRows(row.id), key = itemKey(post, row);
        const body = row.removed ? text('[removed by moderators]', '[supprimé par la modération]', '[eliminado por los moderadores]') : field(row, 'body');
        const collapsed = route.collapsed?.includes(row.id);
        return `<div class="rd-comment" data-comment="${esc(row.id)}"${row.removed ? '' : NS.h.lp(key)}>
          <div class="rd-comment-head">${metadata(row, post)}<button class="rd-collapse" data-a="rdCollapse" data-id="${esc(row.id)}" aria-expanded="${!collapsed}" aria-controls="rd-reply-${esc(row.id)}" aria-label="${esc(collapsed ? text('Expand comment', 'Développer le commentaire') : text('Collapse comment', 'Replier le commentaire'))}">${icon(collapsed ? 'plus' : 'minus')}</button></div>
          <div class="rd-reply" id="rd-reply-${esc(row.id)}"${collapsed ? ' hidden' : ''}>
            <p class="rd-copy${row.removed ? ' rd-removed' : ''}" data-verbatim>${esc(body)}</p>
            ${row.removed ? '' : rowImage(post, row) + sourceLinks(row) + actions(post, row)}
            ${replies ? `<div class="rd-branches">${replies}</div>` : ''}
          </div>
        </div>`;
      }).join('');
    }
    return renderRows('') || `<p class="rd-empty">${esc(text('No comments yet', 'Aucun commentaire'))}</p>`;
  }
  function byOrder(order) {
    const hours = row => Math.max(0, (NS.pd(NS.caseNow()) - NS.pd(row.t)) / 3600000);
    const hot = row => (row.score || 0) / Math.pow(2 + hours(row), 0.65);
    return NS.list('rposts', visible).sort((a, b) => {
      const pinned = Number(!!b.pinned) - Number(!!a.pinned);
      const newest = b.t.localeCompare(a.t);
      if (order === 'new') return pinned || newest;
      return pinned || (order === 'top' ? (b.score || 0) - (a.score || 0) : hot(b) - hot(a)) || newest;
    });
  }
  function feed(route) {
    const order = route.sort || 'hot';
    const posts = byOrder(order);
    return page('Reddit', `<header class="rd-community">
      ${communityArt('banner')}<div class="rd-community-identity">${communityArt('avatar')}
      <div><h1 data-verbatim>${esc(communityName())}</h1><p${editRecord('reddit:main')} data-verbatim>${esc(field(community(), 'description'))}</p>
      <div class="rd-community-stats"><span data-verbatim>${esc(membership())}</span>${joinButton()}</div></div></div>
      </header>
      <div class="rd-toolbar" aria-label="${esc(text('Sort posts', 'Trier les publications'))}">${icon('sort')}${feedSorts.map(([id, en, fr]) => `<button data-a="rdSort" data-id="${id}" aria-pressed="${order === id}">${esc(text(en, fr))}</button>`).join('')}</div>
      ${posts.map(post => postCard(post, false)).join('') || `<p class="rd-empty">${esc(text('No posts yet', 'Aucune publication'))}</p>`}`, route);
  }
  function results() {
    return NS.list('rposts', visible).sort((a, b) => b.t.localeCompare(a.t)).flatMap(post => [
      { post, row: post, kind: 'posts' },
      ...visibleReplies(post).filter(row => !row.removed).map(row => ({ post, row, kind: 'comments' })),
    ]);
  }
  function resultCard({ post, row, kind }) {
    const title = field(post, 'title'), body = field(row, 'body');
    const query = NS.norm([title, body, post.title, post.fr?.title, row.body, row.fr?.body, row.by, row.flair].join(' '));
    return `<button class="rd-result" data-a="rdOpen" data-id="${esc(post.id)}"${row === post ? '' : ` data-comment-id="${esc(row.id)}"`} data-rd-kind="${kind}" data-rd-query="${esc(query)}" hidden>
      <span class="rd-result-mark">${icon(row === post ? 'threads' : 'comment')}</span><span><b data-verbatim>${esc(title)}</b><small data-verbatim>u/${esc(row.by)} · ${esc(body)}</small></span>
    </button>`;
  }
  function searchPage(route) {
    const filter = route.filter || 'all';
    const filters = [['all', 'All', 'Tout'], ['posts', 'Posts', 'Publications'], ['comments', 'Comments', 'Commentaires']];
    const recent = (NS.S.redditSearches || []).slice(0, 5);
    const label = text('Search this community', 'Rechercher dans la communauté');
    return page(t(labels.search), `<section class="rd-search-page"><h1 data-verbatim>${esc(t(labels.search))}</h1>
      <div class="rd-search"><label>${icon('search')}<input type="search" value="${esc(route.q || '')}" aria-label="${esc(label)}" placeholder="${esc(label)}" enterkeyhint="search"></label>${action('close', text('Clear search', 'Effacer la recherche'), 'rdClear')}</div>
      <div class="rd-toolbar">${filters.map(([id, en, fr]) => `<button data-a="rdFilter" data-id="${id}" aria-pressed="${filter === id}">${esc(text(en, fr))}</button>`).join('')}</div>
      <section data-rd-recents><h2>${esc(text('Recent searches', 'Recherches récentes'))}</h2>${recent.map(query => `<button class="rd-recent" data-a="rdRecent" data-q="${esc(query)}">${icon('search')}<span data-verbatim>${esc(query)}</span></button>`).join('') || `<p class="rd-empty">${esc(text('No recent searches', 'Aucune recherche récente'))}</p>`}</section>
      <div class="rd-results">${results().map(resultCard).join('')}</div>
      <p class="rd-empty" data-rd-empty hidden>${esc(text('No matching results', 'Aucun résultat'))}</p>
      </section>`, route);
  }
  function profilePage(route) {
    const name = route.id;
    const entries = results().filter(({ row }) => row.by === name);
    if (!entries.length) return page('Reddit', NS.h.empty(text('Profile unavailable', 'Profil indisponible')), route);
    const user = author(name);
    return page(text('Profile', 'Profil'), `<header class="rd-profile">${avatar(name)}<div${editRecord('reddit:main:' + name)}><h1 data-verbatim>u/${esc(name)}</h1>
      ${user?.name ? `<p data-verbatim>${esc(user.name)}</p>` : ''}
      <p data-verbatim>${esc(user && field(user, 'about') || text('Activity cached from this community.', 'Activité conservée dans cette communauté.'))}</p></div></header>
      ${['posts', 'comments'].map(kind => {
        const items = entries.filter(entry => entry.kind === kind);
        if (!items.length) return '';
        const heading = kind === 'posts' ? text('Posts', 'Publications') : text('Comments', 'Commentaires');
        return `<section class="rd-profile-results"><h2>${esc(heading)}</h2>${items.map(resultCard).join('')}</section>`;
      }).join('')}`, route);
  }
  function showTab(id) {
    const stack = ui.navOf('reddit');
    const index = stack.findIndex(route => route.v === id);
    if (index === stack.length - 1) return;
    if (index === -1) ui.push({ v: id });
    else {
      ui.saveScroll();
      stack.splice(index + 1);
      NS.save();
      ui.renderView();
    }
  }
  function rememberSearch(query) {
    const value = String(query || '').trim().slice(0, 180);
    if (!value) return;
    NS.S.redditSearches = [value, ...(NS.S.redditSearches || []).filter(item => item !== value)].slice(0, 5);
    NS.save();
  }
  function findSource(parent, key) {
    const post = NS.rec('rposts', parent);
    return visible(post) && [post, ...visibleReplies(post)].some(row => !row.removed && row.cites?.includes(key));
  }
  // Scroll only the inner Reddit list. scrollIntoView can also scroll the
  // simulated phone and the outer iOS browser viewport.
  const jumpedRoutes = new WeakSet();
  function jumpWithin(view, target, center) {
    const scroll = view.querySelector('.rd-scroll');
    if (!scroll || !target || !scroll.contains(target)) return;
    const area = scroll.getBoundingClientRect(), item = target.getBoundingClientRect();
    const offset = center ? Math.max(0, (scroll.clientHeight - item.height) / 2) : 0;
    scroll.scrollTop += item.top - area.top - offset;
  }
  NS.apps.reddit = {
    render(route, context) {
      if (context.devId !== PHONE) return page('Reddit', NS.h.empty(text('Unavailable', 'Indisponible')), route);
      if (!NS.S.redditNotice) return page('Reddit', '', route);
      if (route.v === 'about') return page('Reddit', `<section class="rd-about"><h1 data-verbatim>${esc(communityName())}</h1>
        <p data-verbatim${editRecord('reddit:main')}>${esc(field(community(), 'description'))}</p>
        <p class="rd-about-meta" data-verbatim>${esc([community().created ? text('Created ', 'Créée le ', 'Creada el ') + NS.fullDate(community().created) : '', membership()].filter(Boolean).join(' · '))}</p>
        <h2>${esc(text('Community rules', 'Règles de la communauté'))}</h2><ol data-verbatim${editRecord('reddit:main')}>${field(community(), 'rules').map(rule => `<li>${esc(rule)}</li>`).join('')}</ol></section>`, route);
      if (route.v === 'search') return searchPage(route);
      if (route.v === 'profile') return profilePage(route);
      if (route.v === 'post') {
        const post = NS.rec('rposts', route.id);
        if (!visible(post)) return page('Reddit', NS.h.empty(text('Post unavailable', 'Publication indisponible')), route);
        const sort = commentSorts.find(([id]) => id === route.commentSort) || commentSorts[0];
        return page(communityName(), postCard(post, true) + `<section class="rd-thread" data-rd-thread>
          <div class="rd-thread-head"><h2>${esc(text('Comments', 'Commentaires'))}</h2><button data-a="rdCommentSort">${icon('sort')}${esc(text(sort[1], sort[2]))}</button></div>
          ${thread(post, route)}</section>`, route, true);
      }
      return feed({ ...route, v: 'root' });
    },
    after(view, route, context) {
      if (context.devId !== PHONE) return;
      if (!NS.S.redditNotice && !document.querySelector('#layer .dlg.on')) {
        ui.dialog({ title: notice(), text: text('People here are speculating. Posts may be misleading or false. Verify what you read before using it as evidence.', 'Les internautes émettent des hypothèses. Certaines publications peuvent être trompeuses ou fausses. Vérifiez ce que vous lisez avant de vous en servir comme preuve.'), buttons: [{
          label: text('I understand', 'J’ai compris'), pri: true,
          fn() { NS.S.redditNotice = true; NS.save(true); ui.rerender(); },
        }] });
      }
      const input = view.querySelector('.rd-search input');
      if (input) {
        const rows = [...view.querySelectorAll('[data-rd-query]')];
        const empty = view.querySelector('[data-rd-empty]');
        const recent = view.querySelector('[data-rd-recents]');
        const filter = () => {
          const query = NS.norm(input.value);
          for (const row of rows) row.hidden = !query || (route.filter && route.filter !== 'all' && row.dataset.rdKind !== route.filter) || !row.dataset.rdQuery.includes(query);
          empty.hidden = !query || rows.some(row => !row.hidden);
          recent.hidden = !!query;
        };
        input.addEventListener('input', () => { route.q = input.value; NS.save(); filter(); });
        input.addEventListener('keydown', event => {
          if (event.key === 'Enter') { rememberSearch(input.value); input.blur(); }
        });
        filter();
      }
      if (route.v === 'profile') for (const row of view.querySelectorAll('[data-rd-kind]')) row.hidden = false;
      if (route.comment) {
        const row = [...view.querySelectorAll('[data-comment]')].find(item => item.dataset.comment === route.comment);
        if (row) {
          for (let branch = row; branch; branch = branch.parentElement.closest('.rd-comment')) {
            if (route.collapsed?.includes(branch.dataset.comment)) route.collapsed = route.collapsed.filter(id => id !== branch.dataset.comment);
            const toggle = branch.querySelector('.rd-collapse');
            if (toggle.getAttribute('aria-expanded') === 'false') {
              toggle.setAttribute('aria-expanded', 'true');
              toggle.setAttribute('aria-label', text('Collapse comment', 'Replier le commentaire'));
              toggle.innerHTML = icon('minus');
              branch.querySelector('.rd-reply').hidden = false;
            }
          }
          row.classList.add('rd-comment-hit');
          if (!jumpedRoutes.has(route)) {
            jumpWithin(view, row, true);
            jumpedRoutes.add(route);
          }
        }
      } else if (route.toComments && !jumpedRoutes.has(route)) {
        jumpWithin(view, view.querySelector('[data-rd-thread]'), false);
        jumpedRoutes.add(route);
      }
    },
    act: {
      rdTab(el) { if (Object.hasOwn(labels, el.dataset.id)) showTab(el.dataset.id); },
      rdSearch() { showTab('search'); },
      rdSort(el) { if (feedSorts.some(([id]) => id === el.dataset.id)) ui.replace({ ...ui.route(), sort: el.dataset.id }); },
      rdFilter(el) { ui.replace({ ...ui.route(), filter: el.dataset.id }); },
      rdClear() {
        const input = document.querySelector('.rd-search input');
        if (input) { input.value = ''; input.dispatchEvent(new Event('input')); input.focus(); }
      },
      rdRecent(el) { ui.replace({ ...ui.route(), q: el.dataset.q }); },
      rdOpen(el) {
        const post = NS.rec('rposts', el.dataset.id);
        if (!visible(post)) return;
        const route = ui.route();
        if (route.v === 'search') rememberSearch(route.q);
        ui.push({ v: 'post', id: post.id, comment: el.dataset.commentId, toComments: el.dataset.toComments === 'true' });
      },
      rdSource(el) {
        const key = 'web:' + el.dataset.id;
        const source = publicSource(key);
        const post = el.closest('[data-lp^="rposts:"]')?.dataset.lp.split(':')[1];
        if (sourceVisible(source) && findSource(post, key)) ui.go({ dev: PHONE, app: 'safari', crumb: true, r: { v: 'page', id: source.id } });
      },
      rdJoin() { const phone = NS.D(PHONE); phone.redditJoined = !joined(); ui.rerender(); NS.save(); },
      rdProfile(el) { ui.push({ v: 'profile', id: el.dataset.id }); },
      rdCollapse(el) {
        const route = ui.route();
        const collapsed = new Set(route.collapsed || []), id = el.dataset.id;
        if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id);
        const expanded = !collapsed.has(id);
        route.collapsed = [...collapsed];
        route.comment = undefined;
        el.setAttribute('aria-expanded', String(expanded));
        el.setAttribute('aria-label', expanded ? text('Collapse comment', 'Replier le commentaire') : text('Expand comment', 'Développer le commentaire'));
        el.innerHTML = icon(expanded ? 'minus' : 'plus');
        document.getElementById(el.getAttribute('aria-controls')).hidden = !expanded;
        NS.save();
      },
      rdCommentSort() {
        ui.sheet({ title: text('Sort comments', 'Trier les commentaires'), html: `<div class="rd-sheet-actions">${commentSorts.map(([id, en, fr]) => `<button data-a="rdChooseCommentSort" data-id="${id}">${esc(text(en, fr))}</button>`).join('')}</div>` });
      },
      rdChooseCommentSort(el) {
        if (!commentSorts.some(([id]) => id === el.dataset.id)) return;
        ui.closeLayer();
        ui.replace({ ...ui.route(), commentSort: el.dataset.id });
      },
      rdShare() { ui.toast(text('External sharing is unavailable in this copy.', 'Le partage externe est indisponible dans cette copie.')); },
      rdOffline() { ui.toast(text('This recovered copy cannot post or reply.', 'Cette copie récupérée ne permet pas de publier ni de répondre.')); },
      rdVote(el) {
        const key = el.dataset.k, vote = Number(el.dataset.vote);
        const info = NS.itemInfo(key);
        if (!info || ![1, -1].includes(vote)) return;
        NS.S.redditVotes ||= {};
        if (NS.S.redditVotes[key] === vote) delete NS.S.redditVotes[key];
        else NS.S.redditVotes[key] = vote;
        const current = NS.S.redditVotes[key] || 0;
        const score = el.closest('.rd-score');
        if (score) {
          score.querySelectorAll('[data-vote]').forEach(button => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.vote) === current));
          });
          score.querySelector('b').textContent = number((info.rec.score ?? 0) + current);
        }
        NS.save(true);
      },
      rdMenu(el) {
        const key = el.dataset.k, item = NS.itemInfo(key);
        if (!item) return;
        const saved = NS.isSaved(key);
        const label = saved ? text('Remove from Evidence', 'Retirer des preuves') : text('Save to Evidence', 'Ajouter aux preuves');
        ui.sheet({ title: text('Options', 'Options'), html: `<div class="rd-sheet-actions"><button data-a="rdSave" data-k="${esc(key)}" aria-pressed="${saved}">${saved ? NS.ic.bookmarkFill : NS.ic.bookmark}${esc(label)}</button></div>` });
      },
      rdSave(el) {
        const key = el.dataset.k;
        if (NS.isSaved(key)) NS.unsaveItem(key);
        else if (!NS.saveItem(key)) return;
        ui.closeLayer();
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
    const row = commentId ? visibleReplies(post).find(reply => reply.id === commentId) : post;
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
