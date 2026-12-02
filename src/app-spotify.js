/* Recovered music library. App interactions use local records and never play media. */
'use strict';
(function (NS) {
  const ui = NS.ui, h = NS.h, esc = NS.esc;
  const text = (en, fr) => NS.language() === 'fr' ? fr : en;
  const field = (record, key) => NS.language() === 'fr'
    ? (record.fr?.[key] ?? NS.tr(record[key] || ''))
    : (record[key] || '');
  const playlistKey = (playlist, track) => 'playlists:' + playlist.id + (track ? ':' + track.id : '');
  const listeningKey = (record, entry) => 'listening:' + record.id + ':' + entry.id;
  const character = (device) => NS.char(NS.dev(device).owner);
  const title = (playlist) => field(playlist, 'title');
  const label = (value) => '<span data-verbatim>' + esc(value) + '</span>';

  const icons = {
    home: '<path d="M4 19V9l8-5 8 5v10"/><path d="M8 19v-5m4 5V9m4 10v-7"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    library: '<path d="M4 5h4v14H4zm7 0h4v14h-4zm7 .5 2-1 3 14-2 1z"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    play: '<path d="m9 5 10 7-10 7Z" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    heart: '<path d="M12 20 4.5 12.5c-5-5 2-11 7.5-5 5.5-6 12.5 0 7.5 5Z"/>',
    next: '<path d="m7 5 10 7L7 19z" fill="currentColor" stroke="none"/><path d="M19 6v12"/>',
    previous: '<path d="m17 5-10 7 10 7z" fill="currentColor" stroke="none"/><path d="M5 6v12"/>',
    shuffle: '<path d="M4 7h3c4 0 6 10 10 10h3m-3-3 3 3-3 3M4 17h3c4 0 6-10 10-10h3m-3-3 3 3-3 3"/>',
    repeat: '<path d="M17 3l3 4-3 4m3-4H7a3 3 0 0 0-3 3v2m3 9-3-4 3-4m-3 4h13a3 3 0 0 0 3-3v-2"/>',
    device: '<rect x="3" y="5" width="13" height="10" rx="1"/><path d="M6 19h8"/><rect x="17" y="11" width="5" height="8" rx="1"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 18v2h16v-2"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    clear: '<path d="m7 7 10 10M17 7 7 17"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    sort: '<path d="M4 6h16M4 12h11M4 18h6"/>',
  };

  function icon(name, size = 21) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      icons[name] + '</svg>';
  }
  function attributes(values) {
    return Object.entries(values).filter(([, value]) => value != null)
      .map(([attribute, value]) => ' data-' + attribute + '="' + esc(value) + '"').join('');
  }
  function iconButton(glyph, action, accessibleName, extra = '') {
    return '<button class="sp-icon-button" data-a="' + action + '" aria-label="' + esc(accessibleName) + '"' +
      extra + '>' + icon(glyph) + '</button>';
  }
  function empty(message) {
    return '<p class="sp-empty" data-verbatim>' + esc(message || text('Unavailable on this device', 'Indisponible sur cet appareil')) + '</p>';
  }
  function trackCount(count) {
    return count + ' ' + (count === 1 ? text('song', 'titre') : text('songs', 'titres'));
  }

  const appOn = (id) => typeof id === 'string' && (NS.dev(id).apps || []).includes('spotify');
  function deviceOK(id) {
    return appOn(id) && (NS.preview.all || (NS.devAuthorized(id) && (NS.D(id).unlocked || NS.has('in:' + id))));
  }
  function timeOK(t, id) { return !t || NS.preview.all || t <= NS.devNow(id); }
  function visible(record, id) {
    return !!record && record.device === id && deviceOK(id) && NS.visible(record, id) && timeOK(record.t, id);
  }
  function trackVisible(playlist, track, id) {
    return visible(playlist, id) && !!track && NS.visible(track, id) && timeOK(track.added, id) && timeOK(track.t, id);
  }
  function all(device) { return NS.list('playlists', (playlist) => visible(playlist, device)); }
  function songs(playlist, device) {
    return (playlist.tracks || []).filter((track) => !track.hiddenFromList && trackVisible(playlist, track, device));
  }
  function listening(device) { return NS.list('listening', (record) => visible(record, device))[0]; }
  function resolveEntry(record, entry) {
    if (!entry || !visible(record, record.device) || !NS.visible(entry, record.device) || !timeOK(entry.t, record.device)) return null;
    const playlist = NS.rec('playlists', entry.playlist);
    const track = playlist?.tracks?.find((item) => item.id === entry.track);
    return playlist && trackVisible(playlist, track, record.device) ? { p: playlist, t: track, entry } : null;
  }
  function collect(record, kind) {
    return (record?.[kind] || []).filter((entry) => !entry.hiddenFromList).map((entry) => resolveEntry(record, entry)).filter(Boolean)
      .sort((a, b) => b.entry.t.localeCompare(a.entry.t));
  }
  function entryMatch(key) {
    if (typeof key !== 'string') return null;
    const parts = key.split(':');
    if (parts.length !== 3 || parts[0] !== 'listening') return null;
    const record = NS.rec('listening', parts[1]);
    if (!record || !visible(record, record.device)) return null;
    const kind = (record.liked || []).some((entry) => entry.id === parts[2]) ? 'liked' : 'recent';
    const match = resolveEntry(record, (record[kind] || []).find((entry) => entry.id === parts[2]));
    return match ? { ...match, l: record, kind } : null;
  }
  function prefs(device) {
    const phone = NS.D(device);
    if (!phone.spotifyPrefs || typeof phone.spotifyPrefs !== 'object' || Array.isArray(phone.spotifyPrefs)) phone.spotifyPrefs = {};
    return phone.spotifyPrefs;
  }

  function art(src, seed, kind, extra = '', initials = '') {
    const url = NS.safeUrl(src);
    const hash = NS.hash(seed) >>> 0;
    return '<span class="sp-art sp-art-' + kind + (url ? ' sp-has-image' : '') + '" data-sp-art="' + kind +
      '" style="--art-hue:' + (hash % 360) + '" aria-hidden="true"' + extra + '>' +
      (url ? '<img src="' + esc(url) + '" alt="" loading="lazy">' : '<span class="sp-art-pattern" data-variant="' + (hash % 3) + '">' + esc(initials) + '</span>') +
      '</span>';
  }
  function artistArt(playlist, track) {
    const initial = track.artist.trim().slice(0, 1).toLocaleUpperCase();
    return art(track.artistImage || NS.musicArt?.artist(track.artist), track.artist, 'artist', attributes({ 'w-record': playlistKey(playlist, track), 'w-image': 'artistImage' }), initial);
  }
  function trackArt(playlist, track, editable = true) {
    return art(trackCover(track), track.artist + ' · ' + track.album, 'track', editable
      ? attributes({ 'w-record': playlistKey(playlist, track), 'w-image': 'cover' }) : '');
  }
  function trackCover(track) { return track.cover || NS.musicArt?.track(track); }
  function cover(playlist) {
    const palette = /^#[0-9a-f]{6}$/i.test(playlist.color) ? playlist.color : '#33505d';
    const writer = attributes({ 'w-record': playlistKey(playlist), 'w-image': 'cover' });
    const pinnedCover = playlist.cover || NS.musicArt?.playlist(playlist);
    if (NS.safeUrl(pinnedCover)) return art(pinnedCover, playlist.id, 'playlist', writer);
    const available = songs(playlist, playlist.device).filter((item) => NS.safeUrl(trackCover(item)));
    const uniqueCovers = [...new Map(available.map((item) => [trackCover(item), item])).values()].slice(0, 4);
    if (!uniqueCovers.length) return art('', palette + playlist.id, 'playlist', writer);
    if (uniqueCovers.length < 4) return art(trackCover(uniqueCovers[0]), palette + playlist.id, 'playlist', writer);
    return '<span class="sp-art sp-art-playlist sp-mosaic" aria-hidden="true" data-sp-art="playlist"' + writer + '>' +
      uniqueCovers.map((track) => trackArt(playlist, track, false)).join('') + '</span>';
  }
  function avatar(person, option = {}) {
    const name = option.name || person.name || 'Spotify';
    return art(option.image || person.avatar, person.id || name, 'profile', option.writer,
      name.trim().split(/\s+/).slice(-2).map((part) => part.slice(0, 1)).join('').toLocaleUpperCase());
  }
  function profile(device, record) {
    const owner = character(device);
    const name = record?.profileName || owner.name;
    return { name, picture: avatar(owner, {
      name, image: record?.avatar,
      writer: record ? attributes({ 'w-record': 'listening:' + record.id, 'w-image': 'avatar' }) : '',
    }) };
  }
  function profileButton(account) {
    if (!account) return '';
    return '<button class="sp-profile-button" data-a="spProfile" aria-label="' +
      esc(text('Profile', 'Profil') + ' · ' + account.name) + '">' + account.picture + '</button>';
  }

  function tabs(active) {
    const options = [['home', text('Home', 'Accueil')], ['search', text('Search', 'Rechercher')], ['library', text('Library', 'Bibliothèque')]];
    return '<nav class="sp-tabs" aria-label="' + esc(text('Spotify navigation', 'Navigation Spotify')) + '">' +
      options.map(([key, title]) => '<button data-a="spTab" data-tab="' + key + '"' +
        (active === key ? ' aria-current="page"' : '') + '>' + icon(key, 18) + label(title) + '</button>').join('') + '</nav>';
  }
  function page(title, body, options = {}) {
    const nav = { title: options.label || '', right: profileButton(options.account) };
    if (options.back) nav.back = '';
    return '<div class="view sp-view' + (options.player ? ' sp-player-view' : '') + '">' + h.nav(nav) +
      '<div class="scroll sp-scroll">' + (title ? '<h1 data-verbatim>' + esc(title) + '</h1>' : '') + body + '</div>' +
      (options.mini || '') + tabs(options.tab || 'library') + '</div>';
  }
  function section(title, content, action) {
    if (!content) return '';
    return '<section class="sp-section"><div class="sp-section-heading"><h2 data-verbatim>' + esc(title) + '</h2>' +
      (action || '') + '</div>' + content + '</section>';
  }
  function link(title, action) {
    return '<button class="sp-link" data-a="' + action + '">' + label(title) + icon('chevron', 16) + '</button>';
  }
  function saveName(key) {
    return NS.isSaved(key) ? text('Remove from Evidence', 'Retirer des preuves') : text('Save to Evidence', 'Ajouter aux preuves');
  }
  function row(action, attrs, artwork, name, subtitle, options = {}) {
    return '<button class="sp-row' + (options.track ? ' sp-track' : '') + (options.focus ? ' sp-focus' : '') +
      '" data-a="' + action + '"' + attributes(attrs) + (options.key ? h.lp(options.key) : '') +
      '>' + artwork + '<span class="sp-row-copy"><b data-verbatim>' + esc(name) + '</b><small data-verbatim>' +
      esc(subtitle) + '</small></span>' + (options.liked ? '<span class="sp-liked-marker" aria-label="' +
      esc(text('Liked', 'Aimé')) + '">' + icon('heart', 15) + '</span>' : '') + '</button>';
  }
  function menuButton(key) {
    return iconButton('more', 'spMenu', text('More options', 'Plus d’options') + ' · ' + saveName(key),
      attributes({ key }) + ' aria-haspopup="dialog"');
  }
  function playlistRow(playlist, device, menu = false) {
    const key = playlistKey(playlist);
    return '<div class="sp-item">' + row('spPlaylist', { id: playlist.id }, cover(playlist), title(playlist),
      trackCount(songs(playlist, device).length), { key }) + (menu ? menuButton(key) : '') + '</div>';
  }
  function trackRow(match, options = {}) {
    const { p, t } = match, key = options.key || playlistKey(p, t);
    return '<div class="sp-item">' + row('spTrack', { id: p.id, track: t.id, 'entry-key': options.key },
      trackArt(p, t), t.title, options.sub || t.artist, { key, track: true, focus: options.focus, liked: options.liked }) +
      (options.menu ? menuButton(key) : '') + '</div>';
  }
  function catalogRow(match, kind) {
    const { p, t } = match;
    return '<div class="sp-item">' + (kind === 'artist'
      ? row('spArtist', { id: t.artist }, artistArt(p, t), t.artist, text('Artist', 'Artiste'))
      : row('spAlbum', { id: t.album, artist: t.artist }, trackArt(p, t), t.album, t.artist + ' · ' + t.year)) + '</div>';
  }
  function unique(rows, key) {
    const seen = new Set();
    return rows.filter((item) => {
      const value = key(item);
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }
  const albumKey = ({ t }) => t.album + '\0' + t.artist;
  const recentFor = (recent, entry) => recent.find((item) => item.t.title === entry.t.title && albumKey(item) === albumKey(entry));

  function miniPlayer(match) {
    if (!match) return '';
    const { p, t, l, entry } = match;
    return '<div class="sp-mini"><button class="sp-mini-track" data-a="spTrack"' +
      attributes({ id: p.id, track: t.id, 'entry-key': l && entry ? listeningKey(l, entry) : null }) +
      '>' + trackArt(p, t) + '<span><b data-verbatim>' + esc(t.title) + '</b><small data-verbatim>' + esc(t.artist) +
      '</small></span></button>' + iconButton('device', 'spOutput', text('Output device', 'Appareil de sortie')) +
      iconButton('play', 'spOffline', text('Play', 'Écouter')) + '</div>';
  }
  function selectedTrack(device, last, record) {
    const selected = prefs(device).selected;
    const playlist = selected && NS.rec('playlists', selected.id);
    const track = playlist?.tracks?.find((item) => item.id === selected.track);
    if (trackVisible(playlist, track, device)) {
      const entry = entryMatch(selected.entryKey);
      return entry && entry.p.id === playlist.id && entry.t.id === track.id ? entry : { p: playlist, t: track };
    }
    return last ? { ...last, l: record } : null;
  }

  /* Each character's Home is built from their own habits: different shelves, names and order. */
  const HOME_PLANS = {
    jimin: [
      ['tracks', 'pl_j_practice', ['Back to practice', 'Retour à l’entraînement']],
      ['artists', null, ['Your top artists', 'Tes artistes préférés']],
      ['tracks', 'pl_j_repeat', ['On repeat', 'En boucle']],
      ['history', null, ['Recently played', 'Écoutés récemment']],
      ['tracks', 'pl_j_commute', ['For the commute', 'Pour le trajet']],
    ],
    hoseok: [
      ['tracks', 'pl_h_practice', ['Shared practice playlist', 'Playlist de répétition partagée']],
      ['artists', null, ['Artists in this playlist', 'Artistes de cette playlist']],
    ],
    taehyung: [
      ['albums', 'pl_t_jazz', ['Your Sunday records', 'Tes disques du dimanche']],
      ['tracks', 'pl_t_walk', ['For the walk home', 'Pour rentrer à pied']],
      ['recentAlbums', null, ['Albums you come back to', 'Les albums que tu réécoutes']],
      ['artists', null, ['Your top artists', 'Tes artistes préférés']],
      ['history', null, ['Recently played', 'Écoutés récemment']],
    ],
    sehyun: [
      ['history', null, ['Recently played', 'Écoutés récemment']],
      ['tracks', 'pl_s_study', ['For studying', 'Pour réviser']],
      ['artists', null, ['Your top artists', 'Tes artistes préférés']],
      ['tracks', 'pl_s_bus', ['On the bus', 'Dans le bus']],
    ],
  };
  const HOME_CHIPS = [['all', ['All', 'Tout']], ['music', ['Music', 'Musique']], ['playlists', ['Playlists', 'Playlists']]];
  function home(context) {
    const { device, playlists, recent, record, liked, pageOptions } = context;
    const settings = prefs(device);
    const chip = HOME_CHIPS.some(([key]) => key === settings.homeChip) ? settings.homeChip : 'all';
    const byId = new Map(playlists.map((playlist) => [playlist.id, playlist]));
    const lastHeard = (playlist) => recent.find((item) => item.p.id === playlist.id)?.entry.t || playlist.t || '';
    const rail = (items, kind = 'sp-tile-rail') => items.length ? '<div class="sp-rail ' + kind + '">' + items.join('') + '</div>' : '';
    /* top artists: how many of their tracks this person keeps, then how recently they heard them */
    const tally = new Map();
    for (const playlist of playlists) for (const track of songs(playlist, device)) {
      const seen = tally.get(track.artist) || { n: 0, match: { p: playlist, t: track } };
      seen.n += 1;
      tally.set(track.artist, seen);
    }
    const topArtists = [...tally.values()].sort((a, b) => b.n - a.n || a.match.t.artist.localeCompare(b.match.t.artist)).slice(0, 6);
    const shelf = ([kind, id, names]) => {
      const name = text(names[0], names[1]);
      const playlist = id && byId.get(id);
      if (kind === 'tracks' && playlist) {
        if (chip === 'playlists') return section(name, rail([playlistRow(playlist, device)]));
        return section(name, rail(songs(playlist, device).slice(0, 8).map((t) => trackRow({ p: playlist, t }))),
          '<button class="sp-link" data-a="spPlaylist"' + attributes({ id: playlist.id }) + '>' + label(text('Open', 'Ouvrir')) + icon('chevron', 16) + '</button>');
      }
      if (chip === 'playlists') return '';
      if (kind === 'albums' && playlist) {
        const albums = unique(songs(playlist, device).map((t) => ({ p: playlist, t })), albumKey).slice(0, 8);
        return section(name, rail(albums.map((match) => catalogRow(match, 'album'))));
      }
      if (kind === 'recentAlbums') return section(name, rail(unique(recent, albumKey).slice(0, 6).map((match) => catalogRow(match, 'album'))));
      if (kind === 'artists') return section(name, rail(topArtists.map(({ match }) => catalogRow(match, 'artist')), 'sp-portrait-rail'));
      if (kind === 'history') return section(name, recent.slice(0, 3).map((match) => trackRow(match, { key: listeningKey(record, match.entry) })).join(''),
        link(text('See all', 'Tout voir'), 'spHistory'));
      return '';
    };
    const chips = '<div class="sp-filters sp-home-chips">' + HOME_CHIPS.map(([key, names]) =>
      '<button data-a="spHomeChip" data-chip="' + key + '" aria-pressed="' + (key === chip) + '">' + label(text(names[0], names[1])) + '</button>').join('') + '</div>';
    /* the compact grid at the top: Liked Songs, then what they opened most recently */
    const tiles = ['<button class="sp-recent" data-a="spLiked"><span class="sp-shortcut-art sp-heart">' + icon('heart', 18) + '</span><b data-verbatim>' +
      esc(text('Liked Songs', 'Titres likés')) + '</b></button>'];
    for (const playlist of [...playlists].sort((a, b) => lastHeard(b).localeCompare(lastHeard(a))))
      tiles.push('<button class="sp-recent" data-a="spPlaylist"' + attributes({ id: playlist.id }) + h.lp(playlistKey(playlist)) + '>' + cover(playlist) + '<b data-verbatim>' + esc(title(playlist)) + '</b></button>');
    if (chip !== 'playlists') for (const match of unique(recent, albumKey)) {
      if (tiles.length >= 6) break;
      tiles.push('<button class="sp-recent" data-a="spAlbum"' + attributes({ id: match.t.album, artist: match.t.artist }) + '>' + trackArt(match.p, match.t, false) + '<b data-verbatim>' + esc(match.t.album) + '</b></button>');
    }
    const grid = '<div class="sp-recents">' + tiles.slice(0, 6).join('') + '</div>';
    const offline = '<p class="sp-offline-note" data-verbatim>' + esc(record?.partial ? text('Partial recovery · saved playlist only; listening history and likes were not recovered.', 'Récupération partielle · playlist enregistrée uniquement ; historique et favoris non récupérés.') : text('Offline · showing what’s saved on this phone', 'Hors ligne · contenu enregistré sur ce téléphone')) + '</p>';
    const plan = HOME_PLANS[device] || HOME_PLANS.jimin;
    const order = chip === 'playlists' ? plan.filter(([kind]) => kind === 'tracks') : plan;
    return page(null, '<h1 class="sp-visually-hidden" data-verbatim>Spotify</h1>' + chips + offline + grid + order.map(shelf).join(''), pageOptions);
  }


  function searchField(query, placeholder, action) {
    return '<div class="sp-field">' + icon('search', 20) + '<input class="sp-search" type="search" value="' +
      esc(typeof query === 'string' ? query : '') + '" placeholder="' + esc(placeholder) + '" aria-label="' +
      esc(placeholder) + '">' + iconButton('clear', action, text('Clear search', 'Effacer la recherche')) + '</div>';
  }
  function matchGroup(name, elements) {
    if (!elements.length) return '';
    return '<section class="sp-results-group"><h2 data-verbatim>' + esc(name) + '</h2>' +
      elements.map(([html, query]) => '<div' + attributes({ spquery: NS.norm(query) }) + '>' + html + '</div>').join('') + '</section>';
  }
  function search(context, route) {
    const { device, playlists, catalog, albums, artists, settings, pageOptions } = context;
    const previous = Array.isArray(settings.searchHistory) ? settings.searchHistory.filter((item) => typeof item === 'string').slice(0, 6) : [];
    const browse = '<div class="sp-browse">' +
      [['playlists', text('Playlists', 'Playlists')], ['artists', text('Artists', 'Artistes')], ['albums', text('Albums', 'Albums')]]
        .map(([key, title]) => '<button data-a="spBrowse" data-filter="' + key + '">' + label(title) + icon('chevron', 18) + '</button>').join('') +
      '</div>';
    const recent = previous.length ? section(text('Recent searches', 'Recherches récentes'),
      previous.map((query) => '<button class="sp-recent-query" data-a="spRecall"' + attributes({ query }) + '>' +
        icon('clock', 17) + label(query) + '</button>').join('')) : '';
    const groups = [
      matchGroup(text('Songs', 'Titres'), catalog.map((match) => [trackRow(match),
        [match.t.title, match.t.artist, match.t.album].join(' ')])),
      matchGroup(text('Playlists', 'Playlists'), playlists.map((playlist) =>
        [playlistRow(playlist, device), [title(playlist), field(playlist, 'description')].join(' ')])),
      matchGroup(text('Artists', 'Artistes'), artists.map((match) => [catalogRow(match, 'artist'), match.t.artist])),
      matchGroup(text('Albums', 'Albums'), albums.map((match) => [catalogRow(match, 'album'), match.t.album + ' ' + match.t.artist])),
    ].join('');
    return page(text('Search', 'Rechercher'),
      searchField(route.q, text('Songs, artists or playlists', 'Titres, artistes ou playlists'), 'spClear') +
      '<div class="sp-search-idle">' + recent + section(text('Browse this library', 'Explorer cette bibliothèque'), browse) + '</div>' +
      '<div class="sp-results" hidden>' + groups + '<p class="sp-no-results sp-empty" data-verbatim hidden>' +
      esc(text('No matching results', 'Aucun résultat')) + '</p></div>', pageOptions);
  }
  function library(context, route) {
    const { device, playlists, albums, artists, recent, liked, record, settings, pageOptions } = context;
    const filter = route.filter || settings.filter || 'all';
    const sort = settings.sort || (device === 'taehyung' ? 'title' : 'recent');
    const actions = [
      ['all', text('All', 'Tout')], ['playlists', text('Playlists', 'Playlists')],
      ['artists', text('Artists', 'Artistes')], ['albums', text('Albums', 'Albums')],
    ];
    const filters = '<div class="sp-filters">' + actions.map(([key, name]) =>
      '<button data-a="spFilter" data-filter="' + key + '" aria-pressed="' + (key === filter) + '">' + label(name) + '</button>').join('') + '</div>';
    function sorted(data, title, recentDate) {
      return [...data].sort((a, b) => sort === 'title' ? title(a).localeCompare(title(b), NS.language())
        : recentDate(b).localeCompare(recentDate(a)));
    }
    const playRows = sorted(playlists, title, (playlist) => recent.find((item) => item.p.id === playlist.id)?.entry.t || playlist.t)
      .map((playlist) => [playlistRow(playlist, device, !settings.grid), title(playlist)]);
    const catalogRows = (data, kind) => sorted(data, (match) => match.t[kind],
      (match) => recentFor(recent, match)?.entry.t || match.t.added)
      .map((match) => [catalogRow(match, kind), match.t[kind] + ' ' + match.t.artist]);
    const entries = {
      all: [...playRows, ...catalogRows(albums, 'album'), ...catalogRows(artists, 'artist')],
      playlists: playRows, albums: catalogRows(albums, 'album'), artists: catalogRows(artists, 'artist'),
    };
    const quick = filter === 'all' ? '<div class="sp-library-links">' +
      '<button data-a="spLiked"><span class="sp-shortcut-art sp-heart">' + icon('heart', 21) + '</span><span><b data-verbatim>' +
      esc(text('Liked Songs', 'Titres likés')) + '</b><small data-verbatim>' + esc(record?.partial ? text('Not recovered', 'Non récupérés') : trackCount(liked.length)) + '</small></span></button>' +
      '<button data-a="spHistory"><span class="sp-shortcut-art sp-clock">' + icon('clock', 21) + '</span><span><b data-verbatim>' +
      esc(text('History', 'Historique')) + '</b><small data-verbatim>' + esc(record?.partial ? text('Not recovered', 'Non récupéré') : trackCount(recent.length)) + '</small></span></button></div>' : '';
    const sortLabel = sort === 'title' ? text('A–Z', 'A–Z') : text('Recent', 'Récents');
    const controls = '<div class="sp-library-controls"><button data-a="spSort">' + icon('sort', 18) + label(sortLabel) + '</button>' +
      iconButton(settings.grid ? 'list' : 'grid', 'spGrid', settings.grid ? text('List view', 'Affichage en liste') : text('Grid view', 'Affichage en grille')) + '</div>';
    const rows = (entries[filter] || entries.all).map(([html, query]) =>
      '<div' + attributes({ spquery: NS.norm(query) }) + '>' + html + '</div>').join('');
    return page(text('Your Library', 'Bibliothèque'), filters +
      searchField(route.q, text('Find in your library', 'Chercher dans la bibliothèque'), 'spClear') + quick + controls +
      '<div class="sp-library-items' + (settings.grid ? ' sp-grid' : '') + '">' + rows + '</div>' +
      '<p class="sp-no-results sp-empty" data-verbatim hidden>' + esc(text('No matching results', 'Aucun résultat')) + '</p>', pageOptions);
  }

  function playControl() {
    return '<button class="sp-play-button" data-a="spOffline" aria-label="' + esc(text('Play', 'Écouter')) + '">' + icon('play', 25) + '</button>';
  }
  function playlist(context, route) {
    const { device, likedTitles, account, pageOptions } = context;
    const playlist = NS.rec('playlists', route.id);
    if (!visible(playlist, device)) return page(null, empty(), pageOptions);
    const owner = character(device);
    const tracks = songs(playlist, device);
    const contributors = [owner, ...(playlist.collaborators || []).map((id) => NS.char(id))]
      .filter((person, i, all) => all.findIndex((item) => item.id === person.id) === i);
    const header = '<div class="sp-release-header"' + h.lp(playlistKey(playlist)) + '>' + cover(playlist) +
      '<div class="sp-release-body"><p class="sp-category" data-verbatim>' + esc(playlist.collaborators?.length ? text('Collaborative playlist', 'Playlist collaborative') : text('Playlist', 'Playlist')) +
      '</p><h1 data-verbatim>' + esc(title(playlist)) + '</h1><p class="sp-description" data-verbatim>' +
      esc(field(playlist, 'description')) + '</p><div class="sp-contributors"><div class="sp-avatar-stack">' +
      contributors.map((person) => person.id === owner.id ? account.picture : avatar(person)).join('') + '</div><p data-verbatim>' +
      esc(contributors.map((person) => person.id === owner.id ? account.name : person.name).join(' · ')) + '</p></div>' +
      '<p class="sp-track-count" data-verbatim>' + esc(trackCount(tracks.length)) + '</p></div></div>';
    const controls = '<div class="sp-detail-actions">' + iconButton('download', 'spOffline', text('Download', 'Télécharger')) +
      menuButton(playlistKey(playlist)) + '<span class="sp-fill"></span>' +
      iconButton('shuffle', 'spOffline', text('Shuffle', 'Lecture aléatoire')) + playControl() + '</div>';
    const rows = tracks.map((track) => '<div' + attributes({ spquery: NS.norm(track.title + ' ' + track.artist + ' ' + track.album) }) + '>' +
      trackRow({ p: playlist, t: track }, { menu: true, liked: likedTitles.has(track.title + '\0' + track.artist) }) + '</div>').join('');
    return page(null, header + controls +
      searchField(route.q, text('Find a song in this playlist', 'Chercher un titre dans cette playlist'), 'spClear') +
      '<div class="sp-playlist-tracks">' + rows + '</div><p class="sp-no-results sp-empty" data-verbatim hidden>' +
      esc(text('No matching results', 'Aucun résultat')) + '</p>', { ...pageOptions, label: title(playlist) });
  }
  function albumOrArtist(context, route) {
    const { catalog, pageOptions } = context, kind = route.v;
    const matches = catalog.filter(({ t }) => t[kind] === route.id && (kind === 'artist' || !route.artist || t.artist === route.artist));
    const first = matches[0];
    if (!first) return page(null, empty(), pageOptions);
    const { p, t } = first;
    const portrait = kind === 'artist';
    const header = '<div class="sp-release-header' + (portrait ? ' sp-artist-header' : '') + '">' +
      (portrait ? artistArt(p, t) : trackArt(p, t)) +
      '<div class="sp-release-body"><p class="sp-category" data-verbatim>' +
      esc(portrait ? text('Artist', 'Artiste') : text('Release', 'Parution')) + '</p><h1 data-verbatim>' + esc(route.id) + '</h1>' +
      (portrait ? '' : '<button class="sp-artist-link" data-a="spArtist"' + attributes({ id: t.artist }) + '>' +
        label(t.artist + ' · ' + t.year) + icon('chevron', 16) + '</button>') + '</div></div>';
    const ordered = !portrait && matches.every(({ t }) => Number.isInteger(t.trackNumber))
      ? [...matches].sort((a, b) => (a.t.discNumber || 1) - (b.t.discNumber || 1) || a.t.trackNumber - b.t.trackNumber)
      : matches;
    const albums = portrait ? section(text('Albums in this library', 'Albums dans la bibliothèque'),
      '<div class="sp-rail sp-tile-rail">' + unique(matches, albumKey).map((match) => catalogRow(match, 'album')).join('') + '</div>') : '';
    return page(null, header + '<div class="sp-detail-actions"><span class="sp-fill"></span>' +
      iconButton('shuffle', 'spOffline', text('Shuffle', 'Lecture aléatoire')) + playControl() + '</div>' +
      section(text('Tracks in this library', 'Titres dans la bibliothèque'),
        ordered.map((match) => trackRow(match, { menu: true })).join('')) + albums, { ...pageOptions, label: route.id });
  }
  function history(context, route) {
    const { record, recent, liked, pageOptions } = context, isHistory = route.v === 'history';
    const entries = [...(isHistory ? recent : liked)];
    if (record && route.entry && !entries.some((item) => item.entry.id === route.entry)) {
      const target = entryMatch('listening:' + record.id + ':' + route.entry);
      if (target?.kind === (isHistory ? 'recent' : 'liked')) {
        entries.push(target);
        entries.sort((a, b) => b.entry.t.localeCompare(a.entry.t));
      }
    }
    const groups = new Map();
    for (const match of entries) {
      const group = isHistory ? match.entry.t.slice(0, 10) : '';
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(trackRow(match, {
        key: listeningKey(record, match.entry), menu: true, focus: route.entry === match.entry.id,
      }));
    }
    const body = Array.from(groups, ([day, rows]) => day ? section(NS.fullDate(day), rows.join('')) : rows.join('')).join('');
    return page(isHistory ? text('Recently played', 'Écoutés récemment') : text('Liked Songs', 'Titres likés'),
      body || empty(record?.partial ? text('This information was not recovered from the backup.', 'Ces informations n’ont pas été récupérées dans la sauvegarde.') : undefined), pageOptions);
  }
  function nowPlaying(context, route) {
    const { device, pageOptions } = context;
    const playlist = NS.rec('playlists', route.id);
    const track = playlist?.tracks?.find((item) => item.id === route.track);
    if (!trackVisible(playlist, track, device)) return page(null, empty(), pageOptions);
    const entry = entryMatch(route.entryKey);
    const linked = entry && entry.p.id === playlist.id && entry.t.id === track.id && entry.l.device === device;
    const key = linked ? route.entryKey : playlistKey(playlist, track);
    const status = text('Playback unavailable', 'Lecture indisponible');
    const title = '<div class="sp-player-cover"' + h.lp(key) + '>' + trackArt(playlist, track) + '</div>' +
      '<div class="sp-now-title"><div><h1 data-verbatim>' + esc(track.title) + '</h1><button class="sp-artist-link" data-a="spArtist"' +
      attributes({ id: track.artist }) + '>' + label(track.artist) + icon('chevron', 16) + '</button></div>' + menuButton(key) + '</div>';
    const controls = '<div class="sp-meter" role="progressbar" aria-label="' + esc(status) +
      '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>' +
      '<div class="sp-progress-label"><span>0:00</span><span data-verbatim>' + esc(status) + '</span></div>' +
      '<div class="sp-player-controls">' + iconButton('shuffle', 'spOffline', text('Shuffle', 'Lecture aléatoire')) +
      iconButton('previous', 'spOffline', text('Previous track', 'Titre précédent')) + playControl() +
      iconButton('next', 'spOffline', text('Next track', 'Titre suivant')) +
      iconButton('repeat', 'spOffline', text('Repeat', 'Répéter')) + '</div>';
    const stamp = linked ? '<p class="sp-listen-stamp" data-verbatim>' +
      esc(entry.kind === 'recent' ? text('Played on', 'Écouté le') : text('Liked on', 'Aimé le')) +
      ' ' + esc(NS.fullDate(entry.entry.t)) + ' · ' + esc(NS.hm(entry.entry.t)) + '</p>' : '';
    const adder = track.addedBy ? '<p data-verbatim>' + esc(text('Added by', 'Ajouté par') + ' ' + NS.char(track.addedBy).name) + '</p>' : '';
    const source = '<div class="sp-now-details"><button class="sp-artist-link" data-a="spAlbum"' +
      attributes({ id: track.album, artist: track.artist }) + '>' + label(track.album + ' · ' + track.year) + icon('chevron', 16) +
      '</button>' + stamp + adder + '<p data-verbatim>' + esc(text('Added', 'Ajouté le') + ' ' + NS.fullDate(track.added)) + '</p></div>';
    return page(null, title + controls + source, { ...pageOptions, mini: '', player: true, label: text('Track details', 'Détails du titre') });
  }
  function accountPage(context) {
    const { account, pageOptions } = context;
    return page(text('Profile', 'Profil'), '<div class="sp-account-profile">' + account.picture + '<h2 data-verbatim>' +
      esc(account.name) + '</h2></div><div class="sp-account-links">' + link(text('Your Library', 'Bibliothèque'), 'spLibrary') +
      link(text('Recently played', 'Écoutés récemment'), 'spHistory') + '</div>', pageOptions);
  }

  function rememberSearch() {
    const route = ui.route();
    const query = route?.v === 'root' && route.tab === 'search' && typeof route.q === 'string' ? route.q.trim() : '';
    if (!query) return;
    const settings = prefs(NS.S.active);
    const history = Array.isArray(settings.searchHistory) ? settings.searchHistory : [];
    settings.searchHistory = [query, ...history.filter((item) => typeof item === 'string' && NS.norm(item) !== NS.norm(query))].slice(0, 6);
    NS.save();
  }
  function filterRows(view, route, input) {
    const query = NS.norm(input.value);
    const results = view.querySelector('.sp-results');
    if (results) {
      results.hidden = !query;
      view.querySelector('.sp-search-idle').hidden = !!query;
    }
    let count = 0;
    for (const row of view.querySelectorAll('[data-spquery]')) {
      row.hidden = !row.dataset.spquery.includes(query);
      if (!row.hidden) count++;
    }
    for (const group of view.querySelectorAll('.sp-results-group')) {
      group.hidden = !group.querySelector('[data-spquery]:not([hidden])');
    }
    const none = view.querySelector('.sp-no-results');
    if (none) none.hidden = count > 0;
    const clear = input.parentElement.querySelector('[data-a="spClear"]');
    clear.hidden = !input.value;
    route.q = input.value;
  }
  function openTab(tab, filter) {
    const stack = ui.navOf('spotify');
    const settings = prefs(NS.S.active);
    if (filter) settings.filter = filter;
    const root = { v: 'root', tab };
    if (tab === 'search' && typeof settings.query === 'string') root.q = settings.query;
    stack.splice(0, stack.length, root);
    ui.rerender();
    NS.save();
  }
  function openAlbum(title, artist) {
    ui.push({ v: 'album', id: title, artist, tab: ui.route()?.tab });
  }
  function openTrack(data) {
    const selected = { id: data.id, track: data.track, entryKey: data.entryKey };
    prefs(NS.S.active).selected = selected;
    ui.push({ v: 'track', ...selected, tab: ui.route()?.tab });
  }
  function showMenu(key) {
    const info = musicInfo(key);
    if (!info || info.dev !== NS.S.active) return;
    ui.sheet({
      title: info.title,
      html: '<div class="sp-menu-body"><p data-verbatim>' + esc(info.text) + '</p>' +
        '<button class="sp-menu-action" data-a="spEvidence"' + attributes({ key }) + '>' + NS.ic.bookmark + label(saveName(key)) + '</button></div>',
      after: (sheet) => sheet.classList.add('sp-menu'),
    });
  }

  NS.apps.spotify = {
    render(route, { devId: device }) {
      ui._darkTop = true;
      const tab = route.tab || (route.v === 'root' ? 'home' : 'library');
      if (!deviceOK(device)) return page('Spotify', empty(), { tab });
      const playlists = all(device), record = listening(device), recent = collect(record, 'recent'), liked = collect(record, 'liked');
      const catalog = unique(playlists.flatMap((p) => songs(p, device).map((t) => ({ p, t }))),
        ({ t }) => t.title + '\0' + t.artist + '\0' + t.album);
      const account = profile(device, record);
      const context = {
        device, record, account, playlists, recent, liked, catalog, settings: prefs(device),
        albums: unique(catalog, albumKey), artists: unique(catalog, ({ t }) => t.artist),
        likedTitles: new Set(liked.map(({ t }) => t.title + '\0' + t.artist)),
        pageOptions: { tab, account, back: route.v !== 'root', mini: miniPlayer(selectedTrack(device, recent[0], record)) },
      };
      if (route.v === 'playlist') return playlist(context, route);
      if (route.v === 'track') return nowPlaying(context, route);
      if (route.v === 'album' || route.v === 'artist') return albumOrArtist(context, route);
      if (route.v === 'history' || route.v === 'liked') return history(context, route);
      if (route.v === 'profile') return accountPage(context);
      if (tab === 'search') return search(context, route);
      if (tab === 'library') return library(context, route);
      return home(context);
    },
    after(view, route) {
      const input = view.querySelector('.sp-search');
      if (input) {
        filterRows(view, route, input);
        input.addEventListener('input', () => {
          filterRows(view, route, input);
          if (route.v === 'root' && route.tab === 'search') prefs(NS.S.active).query = input.value;
          NS.save();
        });
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter') { rememberSearch(); input.blur(); }
        });
      }
      if (route.entry) {
        const hit = view.querySelector('.sp-focus');
        if (hit) hit.scrollIntoView({ block: 'center' });
      }
    },
    act: {
      spTab(el) {
        if (['home', 'search', 'library'].includes(el.dataset.tab)) openTab(el.dataset.tab);
      },
      spLibrary() { openTab('library'); },
      spHomeChip(el) {
        prefs(NS.S.active).homeChip = el.dataset.chip;
        ui.rerender();
        NS.save();
      },
      spBrowse(el) { openTab('library', el.dataset.filter); },
      spFilter(el) {
        const route = ui.route();
        route.filter = prefs(NS.S.active).filter = el.dataset.filter;
        ui.rerender();
        NS.save();
      },
      spGrid() {
        const settings = prefs(NS.S.active);
        settings.grid = !settings.grid;
        ui.rerender();
        NS.save();
      },
      spSort() {
        const device = NS.S.active, settings = prefs(device);
        settings.sort = (settings.sort || (device === 'taehyung' ? 'title' : 'recent')) === 'title' ? 'recent' : 'title';
        ui.rerender();
        NS.save();
      },
      spClear(el) {
        const input = el.closest('.sp-field').querySelector('.sp-search');
        input.value = '';
        input.dispatchEvent(new Event('input'));
        input.focus();
      },
      spRecall(el) {
        const input = el.closest('.sp-view').querySelector('.sp-search');
        input.value = el.dataset.query;
        input.dispatchEvent(new Event('input'));
      },
      spPlaylist(el) { rememberSearch(); ui.push({ v: 'playlist', id: el.dataset.id, tab: ui.route()?.tab }); },
      spTrack(el) { rememberSearch(); openTrack(el.dataset); },
      spArtist(el) { rememberSearch(); ui.push({ v: 'artist', id: el.dataset.id, tab: ui.route()?.tab }); },
      spAlbum(el) { rememberSearch(); openAlbum(el.dataset.id, el.dataset.artist); },
      spLiked() { ui.push({ v: 'liked', tab: ui.route()?.tab }); },
      spHistory() { ui.push({ v: 'history', tab: ui.route()?.tab }); },
      spProfile() { if (ui.route()?.v !== 'profile') ui.push({ v: 'profile', tab: ui.route()?.tab }); },
      spOffline() { ui.toast(text('This audio isn’t available offline.', 'Cet audio est indisponible hors ligne.')); },
      spOutput() { ui.toast(text('No audio output is connected.', 'Aucune sortie audio connectée.')); },
      spMenu(el) { showMenu(el.dataset.key); },
      spEvidence(el) {
        const key = el.dataset.key, info = musicInfo(key);
        if (!info || info.dev !== NS.S.active) return;
        if (NS.isSaved(key)) NS.unsaveItem(key);
        else NS.saveItem(key);
        ui.closeLayer();
        ui.rerender();
      },
    },
  };

  function musicInfo(key) {
    const parts = String(key).split(':');
    if (parts.length < 2 || parts.length > 3) return null;
    const [table, id, sub] = parts;
    if (!id || (parts.length === 3 && !sub)) return null;
    if (table === 'playlists') {
      const playlist = NS.rec(table, id);
      if (!playlist || !visible(playlist, playlist.device)) return null;
      const track = sub && (playlist.tracks || []).find((item) => item.id === sub);
      if (sub && !trackVisible(playlist, track, playlist.device)) return null;
      return {
        key, table, id, rec: playlist, dev: playlist.device, app: 'spotify', optional: true,
        t: track ? track.added : playlist.t, title: track ? track.title : title(playlist),
        text: track ? track.artist + ' · ' + track.album : field(playlist, 'description'),
        sub: track ? track.album : title(playlist), musicRoute: { v: track ? 'track' : 'playlist', id, track: track?.id },
      };
    }
    if (table === 'listening') {
      const match = entryMatch(key);
      if (!match) return null;
      const { l: record, kind, entry, t: track } = match;
      return {
        key, table, id, rec: record, dev: record.device, app: 'spotify', optional: true, t: entry.t,
        title: track.title, text: track.artist + ' · ' + track.album,
        sub: kind === 'liked' ? text('Liked Songs', 'Titres likés') : text('Recently played', 'Écoutés récemment'),
        musicRoute: { v: kind === 'liked' ? 'liked' : 'history', entry: sub },
      };
    }
    return null;
  }

  const own = (key) => /^(playlists|listening):/.test(String(key));
  const priorInfo = NS.itemInfo;
  NS.itemInfo = function (key) { return own(key) ? musicInfo(key) : priorInfo.apply(this, arguments); };
  const priorOpen = NS.openItem;
  NS.openItem = function (key) {
    if (!own(key)) return priorOpen.apply(this, arguments);
    const info = musicInfo(key);
    if (!info) { ui.toast(text('Item no longer available', 'Élément indisponible')); return; }
    ui.go({ dev: info.dev, app: 'spotify', stack: [{ v: 'root', tab: 'library' }, info.musicRoute] });
  };
  NS.spotify = { visible, trackVisible, resolveEntry, itemInfo: musicInfo };
  const oldAppName = ui.appName;
  ui.appName = function (app) { return app === 'spotify' ? 'Spotify' : oldAppName.apply(this, arguments); };
  const oldIcon = NS.appIconSvg;
  NS.appIconSvg = function (app) {
    if (app !== 'spotify' || NS.safeUrl(NS.M?.appIcons?.spotify)) return oldIcon.apply(this, arguments);
    return '<svg viewBox="0 0 60 60" class="ai-svg"><defs><linearGradient id="g_sp_ic" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#1d3a40"/><stop offset="1" stop-color="#0d1a1e"/></linearGradient></defs>' +
      '<rect width="60" height="60" fill="url(#g_sp_ic)"/>' +
      '<g fill="#e9bd7a"><rect x="14" y="27" width="5" height="10" rx="2.5"/><rect x="22" y="19" width="5" height="22" rx="2.5"/>' +
      '<rect x="30" y="14" width="5" height="32" rx="2.5"/><rect x="38" y="22" width="5" height="18" rx="2.5"/>' +
      '<rect x="46" y="28" width="5" height="8" rx="2.5" fill="#afdec8"/></g></svg>';
  };
})(window.NS);
