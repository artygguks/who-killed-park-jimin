
/* photogen.js — original, procedurally drawn "photographs" and app icons.
   Every photo in the story can instead point at an uploaded image (src). */
'use strict';
(function () {
  var NS = window.NS, esc = NS.esc;
  var cache = {};

  function svg(w, h, body, defs) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice"><defs>' + (defs || '') + '</defs>' + body + '</svg>';
  }
  function lg(id, a, b, c, vertical) {
    var dir = vertical === false ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
    return '<linearGradient id="' + id + '" ' + dir + '><stop offset="0" stop-color="' + a + '"/>' + (c ? '<stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/>' : '<stop offset="1" stop-color="' + b + '"/>') + '</linearGradient>';
  }
  var grain = '<filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>';
  var blur = function (id, n) { return '<filter id="' + id + '" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="' + n + '"/></filter>'; };
  function grainRect(w, h, o) { return '<rect width="' + w + '" height="' + h + '" fill="#888" filter="url(#gr)" opacity="' + (o || .5) + '"/>'; }
  var SKIES = {
    dusk: ['#2b2350', '#b0507a', '#f6a05a'], dawn: ['#3a3a6e', '#c07d9b', '#f1c9a5'], day: ['#3e86d6', '#8cc1ee', '#dcebf6'],
    night: ['#060914', '#0e1a33', '#1d2c4d'], grey: ['#6f7782', '#a5acb5', '#d3d7dc'], gold: ['#4b3b74', '#e0766a', '#ffd38a'], winter: ['#8ea2b8', '#c4d0dc', '#e9eef3']
  };
  function sky(w, h, tone) {
    var c = SKIES[tone] || SKIES.dusk;
    return { d: lg('sk', c[0], c[1], c[2]), b: '<rect width="' + w + '" height="' + h + '" fill="url(#sk)"/>' };
  }
  function clouds(r, w, y0, n, col, op) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var x = r() * w, y = y0 + r() * 60, rw = 40 + r() * 90;
      s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + rw.toFixed(0) + '" ry="' + (8 + r() * 10).toFixed(0) + '" fill="' + col + '" opacity="' + (op || .35) + '"/>';
    }
    return s;
  }
  function windows(x, y, cols, rows, cw, ch, gap, r, litCol, darkCol, litP) {
    var s = '';
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
      var lit = r() < (litP || .35);
      s += '<rect x="' + (x + i * (cw + gap)).toFixed(1) + '" y="' + (y + j * (ch + gap)).toFixed(1) + '" width="' + cw + '" height="' + ch + '" fill="' + (lit ? litCol : darkCol) + '" opacity="' + (lit ? (.7 + r() * .3).toFixed(2) : .9) + '"/>';
    }
    return s;
  }
  function skyline(r, w, base, col, n, maxH) {
    var s = '', x = -10;
    while (x < w + 10) {
      var bw = 18 + r() * 38, bh = 30 + r() * (maxH || 120);
      s += '<rect x="' + x.toFixed(0) + '" y="' + (base - bh).toFixed(0) + '" width="' + bw.toFixed(0) + '" height="' + (bh + 4).toFixed(0) + '" fill="' + col + '"/>';
      x += bw + r() * 4;
    }
    return s;
  }
  function lights(r, w, base, n, cols) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<circle cx="' + (r() * w).toFixed(0) + '" cy="' + (base - r() * 130).toFixed(0) + '" r="' + (.7 + r() * 1.4).toFixed(1) + '" fill="' + cols[i % cols.length] + '" opacity="' + (.5 + r() * .5).toFixed(2) + '"/>';
    return s;
  }
  function silhouette(x, y, sc, col) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')" fill="' + col + '"><circle cx="0" cy="-58" r="17"/><path d="M-40 10c3-30 18-46 40-46s37 16 40 46z"/><rect x="-14" y="-44" width="28" height="12" rx="6"/></g>';
  }
  function hand(t, x, y, size, col, rot, family) {
    var lines = String(t).split('\n');
    return '<g transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')">' + lines.map(function (l, i) {
      return '<text x="' + x + '" y="' + (y + i * size * 1.35) + '" font-size="' + size + '" fill="' + col + '" font-family="' + (family || "'Segoe Print','Bradley Hand','Comic Sans MS',cursive") + '">' + esc(l) + '</text>';
    }).join('') + '</g>';
  }
  function typed(t, x, y, size, col, w, lh, weight) {
    var out = [], lines = String(t).split('\n'), yy = y;
    lines.forEach(function (l) {
      var words = l.split(' '), cur = '';
      var max = Math.floor(w / (size * .52));
      words.forEach(function (wd) { if ((cur + ' ' + wd).trim().length > max) { out.push([cur, yy]); yy += size * (lh || 1.4); cur = wd; } else cur = (cur + ' ' + wd).trim(); });
      out.push([cur, yy]); yy += size * (lh || 1.4);
    });
    return out.map(function (o) { return '<text x="' + x + '" y="' + o[1].toFixed(1) + '" font-size="' + size + '" fill="' + col + '" font-family="-apple-system,Inter,Helvetica,Arial,sans-serif"' + (weight ? ' font-weight="' + weight + '"' : '') + '>' + esc(o[0]) + '</text>'; }).join('');
  }

  var S = {};
  S.sky = function (p, r) { var W = 400, H = 300, k = sky(W, H, p.tone || 'dusk'); return svg(W, H, k.b + clouds(r, W, 40, 9, '#fff', .25) + (p.sun ? '<circle cx="' + (120 + r() * 160) + '" cy="210" r="26" fill="#ffe6b0" opacity=".9"/>' : '') + skyline(r, W, 300, '#1b1530', 0, 50), k.d); };
  S.city = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, p.tone || 'night');
    var b = k.b + skyline(r, W, 220, '#0b1222', 0, 140) + lights(r, W, 220, 160, ['#ffd27a', '#ffffff', '#9fc8ff', '#ff9a7a']);
    b += '<rect y="220" width="400" height="80" fill="#0a1426"/>' + lights(r, W, 300, 40, ['#ffcf7a', '#fff']).replace(/cy="(\d+)"/g, function (m, v) { return 'cy="' + (240 + (+v % 55)) + '"'; });
    b += '<path d="M0 238 Q200 226 400 240 L400 258 Q200 246 0 256z" fill="#13294a" opacity=".9"/>';
    return svg(W, H, b + grainRect(W, H, .35), k.d + grain);
  };
  S.building = function (p, r) {
    var W = 300, H = 400, k = sky(W, H, p.tone || 'dusk');
    var b = k.b + '<rect x="40" y="70" width="220" height="330" fill="#262a36"/><rect x="40" y="70" width="220" height="8" fill="#3a4050"/>';
    b += windows(52, 90, 7, 6, 22, 34, 6, r, '#ffd892', '#39404f', p.tone === 'night' ? .4 : .25);
    b += '<rect x="130" y="350" width="40" height="50" fill="#14161c"/><rect x="0" y="388" width="300" height="12" fill="#1a1c22"/>';
    b += '<rect x="236" y="56" width="18" height="16" fill="#2f3442"/>';
    return svg(W, H, b + grainRect(W, H, .3), k.d + grain);
  };
  S.courtyard = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, p.tone || 'dusk');
    var b = k.b + '<rect x="0" y="60" width="400" height="150" fill="#2a2d38"/>' + windows(14, 76, 14, 4, 18, 22, 9, r, '#ffd892', '#3b4252', .3);
    var stone = '#8f8a83';
    b += '<path d="M0 205 L400 205 L400 300 L0 300z" fill="' + stone + '"/>';
    for (var i = 0; i < 9; i++) b += '<path d="M' + (i * 50 - 40) + ' 300 L' + (i * 50 + 20) + ' 205" stroke="#7a756f" stroke-width="1.2"/>';
    for (var j = 0; j < 4; j++) b += '<path d="M0 ' + (215 + j * 22) + ' L400 ' + (215 + j * 22) + '" stroke="#7a756f" stroke-width="1"/>';
    [60, 340].forEach(function (x) { b += '<rect x="' + (x - 22) + '" y="190" width="44" height="26" fill="#55504a"/><circle cx="' + x + '" cy="165" r="34" fill="#2f4a33"/><circle cx="' + (x - 14) + '" cy="172" r="22" fill="#3a5c3f"/>'; });
    b += '<rect x="150" y="226" width="100" height="8" fill="#5c544c"/><rect x="156" y="234" width="6" height="12" fill="#4a443e"/><rect x="238" y="234" width="6" height="12" fill="#4a443e"/>';
    if (p.tape) {
      b += '<path d="M0 238 L400 222" stroke="#f2c500" stroke-width="9"/><path d="M0 238 L400 222" stroke="#111" stroke-width="9" stroke-dasharray="14 14" opacity=".65"/>';
      b += '<g transform="translate(205 262)"><path d="M-12 14 L0 -12 L12 14z" fill="#f2c500"/><text x="0" y="11" font-size="11" text-anchor="middle" font-weight="700" font-family="Arial">' + esc(p.marker || '1') + '</text></g>';
      b += '<ellipse cx="190" cy="270" rx="42" ry="8" fill="#6f6a64" opacity=".55"/>';
    }
    if (p.flowers) b += '<g transform="translate(200 250)"><path d="M-30 20 Q0 -10 30 20z" fill="#e8e2d6"/><circle cx="-10" cy="4" r="7" fill="#f4f1ea"/><circle cx="6" cy="0" r="7" fill="#f7d9e0"/><circle cx="16" cy="8" r="6" fill="#fff6d2"/><circle cx="-2" cy="10" r="6" fill="#ffffff"/></g>';
    return svg(W, H, b + grainRect(W, H, .35), k.d + grain);
  };
  S.roof = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, p.tone || 'dawn');
    var b = k.b + skyline(r, W, 170, '#3c3550', 0, 70) + '<rect y="160" width="400" height="140" fill="#8b8780"/>';
    for (var i = 0; i < 200; i++) b += '<circle cx="' + (r() * 400).toFixed(0) + '" cy="' + (175 + r() * 125).toFixed(0) + '" r="' + (.6 + r() * 1.3).toFixed(1) + '" fill="' + (r() < .5 ? '#6f6b65' : '#a7a39c') + '"/>';
    b += '<rect x="0" y="140" width="400" height="34" fill="#a49f97"/><rect x="0" y="140" width="400" height="5" fill="#bbb6ae"/>';
    if (p.shoes) {
      b += '<g transform="translate(' + (p.x || 230) + ' 196)">' +
        '<ellipse cx="0" cy="22" rx="46" ry="7" fill="#000" opacity=".25"/>' +
        '<path d="M-38 16 C-38 4 -26 0 -14 2 L-4 4 C2 5 4 10 4 16 L4 20 L-38 20z" fill="#121212"/><path d="M-36 8 Q-24 2 -12 4" stroke="#2b2b2b" stroke-width="2" fill="none"/>' +
        '<path d="M6 16 C6 4 18 0 30 2 L40 4 C46 5 48 10 48 16 L48 20 L6 20z" fill="#121212"/><path d="M8 8 Q20 2 32 4" stroke="#2b2b2b" stroke-width="2" fill="none"/>' +
        '</g>';
      if (p.marker) b += '<g transform="translate(' + ((p.x || 230) - 80) + ' 222)"><path d="M-12 14 L0 -12 L12 14z" fill="#f2c500"/><text x="0" y="11" font-size="11" text-anchor="middle" font-weight="700" font-family="Arial">' + esc(p.marker) + '</text></g>';
    }
    if (p.cam) b += '<g transform="translate(36 120)"><rect x="0" y="0" width="26" height="14" rx="3" fill="#ddd"/><circle cx="20" cy="7" r="4" fill="#222"/><rect x="8" y="14" width="4" height="12" fill="#bbb"/></g>';
    return svg(W, H, b + grainRect(W, H, .35), k.d + grain);
  };
  S.door = function (p, r) {
    var W = 300, H = 400;
    var b = '<rect width="300" height="400" fill="#5b5f66"/><rect x="0" y="0" width="300" height="400" fill="url(#wl)"/>';
    b += '<rect x="70" y="60" width="160" height="300" fill="#6d737c" stroke="#3b3f45" stroke-width="6"/><rect x="88" y="80" width="124" height="70" fill="#7b828c"/>';
    b += '<rect x="194" y="210" width="26" height="10" rx="3" fill="#c9cdd2"/><rect x="200" y="214" width="14" height="40" fill="#b6bbc1"/>';
    b += '<rect x="92" y="170" width="116" height="40" fill="#e6e1d0"/><text x="150" y="188" font-size="11" text-anchor="middle" font-weight="800" font-family="Arial" fill="#a2261b">ROOF ACCESS</text><text x="150" y="202" font-size="8" text-anchor="middle" font-family="Arial" fill="#222">AUTHORIZED PERSONNEL ONLY</text>';
    if (p.cam) b += '<g transform="translate(232 40)"><rect x="0" y="0" width="34" height="18" rx="4" fill="#e2e2e2"/><circle cx="26" cy="9" r="5" fill="#222"/><circle cx="8" cy="5" r="2" fill="' + (p.camOff ? '#555' : '#e33') + '"/></g>';
    b += '<rect x="0" y="360" width="300" height="40" fill="#3e4148"/>';
    return svg(W, H, b + grainRect(W, H, .45), lg('wl', '#6a6e76', '#43474e') + grain);
  };
  S.cctv = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#1d1f1d"/>';
    b += '<path d="M0 300 L120 120 L280 120 L400 300z" fill="#2a2d2a"/><rect x="150" y="60" width="100" height="120" fill="#121412" stroke="#3a3d3a" stroke-width="3"/><rect x="160" y="70" width="80" height="50" fill="#262926"/>';
    b += '<rect x="20" y="100" width="40" height="70" fill="#262826"/><rect x="340" y="100" width="40" height="70" fill="#262826"/>';
    var figs = p.figs || 0;
    for (var i = 0; i < figs; i++) b += silhouette(170 + i * 34 - (figs - 1) * 10, 238 - (i % 2) * 8, .62 - i * .04, '#0c0d0c');
    b += '<rect width="400" height="300" fill="#9aa39a" opacity=".12"/>';
    for (var y = 0; y < 300; y += 3) b += '<rect y="' + y + '" width="400" height="1" fill="#000" opacity=".25"/>';
    b += '<text x="12" y="22" font-size="13" fill="#e8f0e8" font-family="Courier New,monospace">' + esc(p.cam || 'CAM 04  MAIN BLDG E-ENTR') + '</text>';
    b += '<text x="388" y="22" font-size="13" fill="#e8f0e8" text-anchor="end" font-family="Courier New,monospace">' + esc(p.ts || '') + '</text>';
    if (p.label) b += '<text x="12" y="288" font-size="11" fill="#fefe9a" font-family="Courier New,monospace">' + esc(p.label) + '</text>';
    if (p.boxes) p.boxes.forEach(function (bx, i) { var x = 170 + i * 34 - (figs - 1) * 10; b += '<rect x="' + (x - 22) + '" y="180" width="44" height="66" fill="none" stroke="#fefe9a" stroke-width="1.5"/><text x="' + x + '" y="176" font-size="10" fill="#fefe9a" text-anchor="middle" font-family="Courier New,monospace">' + esc(bx) + '</text>'; });
    return svg(W, H, b + grainRect(W, H, .9), grain);
  };
  S.ocean = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, p.tone || 'night');
    var b = k.b + '<rect y="150" width="400" height="150" fill="url(#sea)"/>';
    for (var i = 0; i < 14; i++) b += '<path d="M' + (r() * 400).toFixed(0) + ' ' + (160 + i * 10) + ' h' + (20 + r() * 60).toFixed(0) + '" stroke="#fff" stroke-opacity=".18" stroke-width="1.5"/>';
    if (p.moon !== false) b += '<circle cx="300" cy="70" r="16" fill="#f4f1e4" opacity=".9"/><path d="M300 160 v140" stroke="#f4f1e4" stroke-opacity=".15" stroke-width="18"/>';
    if (p.rail) { b += '<rect y="226" width="400" height="6" fill="#d9d9d9"/><rect y="290" width="400" height="10" fill="#d9d9d9"/>'; for (var x = 10; x < 400; x += 40) b += '<rect x="' + x + '" y="226" width="4" height="70" fill="#cfcfcf"/>'; b += '<rect y="232" width="400" height="58" fill="#9ec3e6" opacity=".12"/>'; }
    if (p.glass) b += '<g transform="translate(120 254)"><path d="M0 0 h18 l-3 30 h-12z" fill="#fff" opacity=".3"/><path d="M3 12 h12 l-1.5 16 h-9z" fill="#c9a04a" opacity=".8"/></g>';
    return svg(W, H, b + grainRect(W, H, .35), k.d + lg('sea', '#14223f', '#050a16') + grain);
  };
  S.house = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, p.tone || 'dusk');
    var b = k.b + '<rect y="230" width="400" height="70" fill="#1b2a2c"/>';
    b += '<rect x="70" y="130" width="260" height="100" fill="#e9e6df"/><rect x="50" y="118" width="300" height="14" fill="#cfcac0"/><rect x="190" y="90" width="150" height="40" fill="#efece6"/>';
    b += '<rect x="86" y="150" width="70" height="66" fill="#ffd98f"/><rect x="166" y="150" width="70" height="66" fill="#ffd98f" opacity=".85"/><rect x="246" y="150" width="70" height="66" fill="#f6c46f"/><rect x="200" y="98" width="130" height="26" fill="#ffd98f" opacity=".8"/>';
    b += '<rect y="232" width="400" height="10" fill="#5fb3c8" opacity=".6"/>';
    if (p.party) b += lights(r, 400, 230, 26, ['#ff6fb5', '#7af0ff', '#fff3a0']);
    return svg(W, H, b + grainRect(W, H, .3), k.d + grain);
  };
  S.party = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#0d0a18"/>';
    for (var i = 0; i < 26; i++) b += '<circle cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 180).toFixed(0) + '" r="' + (8 + r() * 26).toFixed(0) + '" fill="' + ['#ff5fa2', '#6ee7ff', '#ffd36e', '#a98bff'][i % 4] + '" opacity="' + (.18 + r() * .3).toFixed(2) + '" filter="url(#bl)"/>';
    for (var j = 0; j < 6; j++) b += silhouette(40 + j * 66 + r() * 20, 310 - r() * 20, .9 + r() * .4, '#05040a');
    if (p.glass) b += '<g transform="translate(300 220)"><path d="M0 0 h26 l-4 44 h-18z" fill="#fff" opacity=".25"/></g>';
    return svg(W, H, b + grainRect(W, H, .5), blur('bl', 6) + grain);
  };
  S.library = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#2b1e16"/>';
    for (var sh = 0; sh < 4; sh++) {
      var y = 20 + sh * 62; b += '<rect x="0" y="' + (y + 50) + '" width="400" height="8" fill="#4a3324"/>';
      var x = 4; while (x < 396) { var bw = 6 + r() * 12, bh = 34 + r() * 14; b += '<rect x="' + x.toFixed(0) + '" y="' + (y + 50 - bh).toFixed(0) + '" width="' + bw.toFixed(0) + '" height="' + bh.toFixed(0) + '" fill="' + ['#7a2e2a', '#2f4b6e', '#3e5f3a', '#b89150', '#5a3a5f', '#c9c1ad'][Math.floor(r() * 6)] + '"/>'; x += bw + 1; }
    }
    b += '<rect x="0" y="250" width="400" height="50" fill="#5d4130"/><rect x="40" y="236" width="140" height="14" fill="#efe9dc"/><rect x="200" y="226" width="18" height="24" fill="#3a3a3a"/><circle cx="209" cy="222" r="14" fill="#ffe3a0" opacity=".6" filter="url(#bl)"/>';
    if (p.time) b += '<text x="388" y="292" font-size="12" fill="#fff" text-anchor="end" font-family="Arial" opacity=".8">' + esc(p.time) + '</text>';
    return svg(W, H, b + grainRect(W, H, .4), blur('bl', 8) + grain);
  };
  S.classroom = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#d8d2c6"/><rect x="40" y="30" width="320" height="120" fill="#2d4a3e" stroke="#7a6248" stroke-width="6"/>';
    b += typed(p.board || '∫ x² dx = x³/3 + C\nlim (1 + 1/n)ⁿ = e', 60, 66, 16, '#e8efe8', 290, 1.6);
    for (var i = 0; i < 3; i++) for (var j = 0; j < 4; j++) b += '<rect x="' + (30 + j * 92) + '" y="' + (190 + i * 36) + '" width="70" height="22" fill="#9b7b55"/>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  S.cafeteria = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#e8e2d6"/><rect y="0" width="400" height="120" fill="#cfc6b6"/>';
    for (var i = 0; i < 6; i++) b += '<rect x="' + (i * 70) + '" y="10" width="52" height="90" fill="#f6f1e6" opacity=".8"/>';
    b += '<rect x="20" y="170" width="160" height="60" fill="#a8835c"/><rect x="230" y="190" width="160" height="60" fill="#a8835c"/>';
    if (p.alone) b += silhouette(300, 220, .7, '#3b3f4a') + '<rect x="282" y="184" width="40" height="10" fill="#e9e9e9"/>';
    if (p.crowd) for (var c = 0; c < 4; c++) b += silhouette(40 + c * 38, 200, .6, '#4a3e52');
    return svg(W, H, b + grainRect(W, H, .35), grain);
  };
  S.food = function (p, r) {
    var W = 300, H = 300, kinds = { ramen: ['#e9b86a', '#f6e2b8'], bibimbap: ['#c0392b', '#f1c40f'], tteok: ['#d6462e', '#f39c6b'], coffee: ['#6f4e37', '#c69c6d'], kimbap: ['#2d3e2a', '#f4e9d2'], cake: ['#fff', '#f7c6d0'] };
    var kc = kinds[p.kind] || kinds.ramen;
    var b = '<rect width="300" height="300" fill="' + (p.bg || '#c9b79c') + '"/><circle cx="150" cy="150" r="112" fill="#fff"/><circle cx="150" cy="150" r="92" fill="' + kc[0] + '"/>';
    for (var i = 0; i < 16; i++) b += '<circle cx="' + (90 + r() * 120).toFixed(0) + '" cy="' + (90 + r() * 120).toFixed(0) + '" r="' + (6 + r() * 12).toFixed(0) + '" fill="' + [kc[1], '#3e7b3a', '#f7f2e8', '#d35400'][i % 4] + '" opacity=".9"/>';
    b += '<rect x="235" y="40" width="8" height="200" rx="4" fill="#8a6a43" transform="rotate(20 240 140)"/>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  S.cake = function (p, r) {
    var W = 300, H = 300;
    var b = '<rect width="300" height="300" fill="#1a1020"/>';
    b += '<ellipse cx="150" cy="232" rx="110" ry="22" fill="#fff" opacity=".9"/><rect x="62" y="150" width="176" height="80" rx="10" fill="#f8e8ee"/><ellipse cx="150" cy="150" rx="88" ry="18" fill="#fff6f8"/>';
    var n = p.n || 5;
    for (var i = 0; i < n; i++) { var x = 90 + i * (120 / Math.max(1, n - 1)); b += '<rect x="' + (x - 2.5) + '" y="112" width="5" height="34" fill="' + ['#8fd3ff', '#ffb3c7', '#ffe48a'][i % 3] + '"/><ellipse cx="' + x + '" cy="104" rx="4" ry="8" fill="#ffcf5a"/><circle cx="' + x + '" cy="104" r="16" fill="#ffcf5a" opacity=".25" filter="url(#bl)"/>'; }
    if (p.text) b += '<text x="150" y="200" text-anchor="middle" font-size="16" fill="#c2507a" font-family="cursive">' + esc(p.text) + '</text>';
    return svg(W, H, b + grainRect(W, H, .4), blur('bl', 6) + grain);
  };
  S.note = function (p, r) {
    var W = 300, H = 300, col = p.color || '#ffe873';
    var b = '<rect width="300" height="300" fill="' + (p.bg || '#7b6a58') + '"/><g transform="rotate(' + (p.rot || -3) + ' 150 150)"><rect x="38" y="38" width="224" height="224" fill="' + col + '"/><rect x="38" y="38" width="224" height="26" fill="#000" opacity=".05"/>';
    b += hand(p.text || '', 56, 96, p.size || 20, '#2a2a6a', 0) + '</g>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  S.paper = function (p, r) {
    var W = 300, H = 400;
    var b = '<rect width="300" height="400" fill="' + (p.bg || '#4d4f55') + '"/><g transform="rotate(' + (p.rot || 1.5) + ' 150 200)"><rect x="30" y="24" width="240" height="352" fill="#fbfaf6"/>';
    if (p.head) b += '<text x="150" y="58" font-size="9" text-anchor="middle" fill="#555" font-family="Georgia,serif" letter-spacing="1">' + esc(p.head) + '</text><path d="M48 66 H252" stroke="#bbb"/>';
    if (p.title) b += typed(p.title, 48, 90, 13, '#111', 210, 1.3, 700);
    b += typed(p.text || '', 48, p.title ? 124 : 90, 9.5, '#333', 210, 1.55);
    if (p.stamp) b += '<g transform="rotate(-14 200 320)"><rect x="140" y="300" width="124" height="34" fill="none" stroke="#b3261e" stroke-width="3"/><text x="202" y="323" font-size="15" text-anchor="middle" font-weight="800" fill="#b3261e" font-family="Arial">' + esc(p.stamp) + '</text></g>';
    if (p.hand) b += hand(p.hand, 54, 340, 14, '#1f2a7a', -2);
    b += '</g>';
    return svg(W, H, b + grainRect(W, H, .25), grain);
  };
  S.letter = function (p, r) {
    var W = 300, H = 400;
    var b = '<rect width="300" height="400" fill="#3b352f"/><g transform="rotate(-1.5 150 200)"><rect x="26" y="20" width="248" height="360" fill="#f7f3ea"/>';
    for (var i = 0; i < 22; i++) b += '<path d="M40 ' + (60 + i * 14) + ' H262" stroke="#c9d6e6" stroke-width=".8"/>';
    b += hand(p.text || '', 44, 56, 11.5, '#1d2b6b', 0) + '</g>';
    return svg(W, H, b + grainRect(W, H, .25), grain);
  };
  S.screenshot = function (p, r) {
    var W = 300, H = 600;
    var dark = p.dark;
    var bg = dark ? '#000' : '#fff', fg = dark ? '#fff' : '#000', gray = dark ? '#262629' : '#e9e9eb';
    var b = '<rect width="300" height="600" fill="' + bg + '"/><text x="22" y="26" font-size="12" font-weight="600" fill="' + fg + '" font-family="-apple-system,Inter,Arial">' + esc(p.time || '9:41') + '</text>';
    b += '<rect x="0" y="40" width="300" height="56" fill="' + (dark ? '#111' : '#f6f6f6') + '"/><circle cx="150" cy="60" r="14" fill="#9aa"/><text x="150" y="90" font-size="10" text-anchor="middle" fill="' + fg + '" font-family="-apple-system,Inter,Arial">' + esc(p.title || '') + '</text>';
    b += '<path d="M22 60l-6 6 6 6M242 26h3v-4h-3zm5 0h3v-7h-3zm5 0h3v-10h-3z" stroke="#2884e5" fill="none"/><rect x="265" y="17" width="17" height="9" rx="2" fill="'+fg+'"/>';
    if(!p.post) b += '<path d="M144 67q6-10 12 0" fill="#fff"/><circle cx="150" cy="57" r="4" fill="white"/><rect x="46" y="535" height="31" width="239" rx="16" stroke="#aaa" fill="none"/><circle cx="24" cy="550" r="13" fill="'+gray+'"/><path d="M18 550h12m-6-6v12" stroke="#777" stroke-width="2"/>';
    var y = 132;
    (p.lines || []).forEach(function (l) {
      var txt = l.x || '', chars = Math.min(30, txt.length), w = Math.max(40, chars * 6.4 + 22);
      var parts = txt.match(/.{1,30}(?:\s|$)/g) || [txt];
      var h = 14 + parts.length * 14;
      var x = l.me ? 300 - 14 - w : 14;
      b += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="' + (l.me ? '#0a84ff' : gray) + '"/>';

      parts.forEach(function (pt, i) { b += '<text x="' + (x + 11) + '" y="' + (y + 18 + i * 14) + '" font-size="11" fill="' + (l.me ? '#fff' : fg) + '" font-family="-apple-system,Inter,Arial">' + esc(pt.trim()) + '</text>'; });
      if(!l.me) b+='<path d="M14 '+(y+h-14)+'q1 11-5 14l16-2" fill="'+gray+'"/>';
      y += h + 8;
    });
    if (p.post) {
      b += '<rect x="0" y="40" width="300" height="560" fill="' + bg + '"/><circle cx="26" cy="62" r="12" fill="#c48"/><text x="44" y="66" font-size="11" font-weight="700" fill="' + fg + '" font-family="Arial">' + esc(p.post.by) + '</text>';
      var postImage = p.post.img && NS.safeUrl(p.post.img);
      if (postImage) {
        b += '<image xmlns:xlink="http://www.w3.org/1999/xlink" x="0" y="84" width="300" height="300" preserveAspectRatio="xMidYMid slice" xlink:href="' + esc(postImage) + '"/>';
      } else {
        b += '<rect x="0" y="84" width="300" height="300" fill="#9a958d"/>' + silhouette(220, 360, 1.1, '#3b3f4a') + '<rect x="190" y="300" width="60" height="12" fill="#ddd"/>';
      }
      b+='<path d="M22 395c-11-8-4-14 0-9 5-5 11 1 0 9zm17 0a6 6 0 1 1 4 0l-6 2zM56 385h13l-6 11-1-6zM273 385h10v12l-5-4-5 4z" fill="none" stroke="'+fg+'" stroke-width="1.3"/>';
      b += '<text x="12" y="413" font-size="11" font-weight="700" fill="' + fg + '" font-family="Arial">♥ ' + esc(p.post.likes || '') + '</text>';
      b += typed(p.post.cap || '', 12, 432, 11, fg, 264, 1.4);
    }
    b+='<rect x="100" y="588" width="100" height="4" rx="2" fill="'+fg+'"/>';
    return svg(W, H, b);
  };
  S.people = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, p.tone || 'gold');
    var b = k.b;
    if (p.place === 'beach') b += '<rect y="200" width="400" height="100" fill="#e8d8b4"/><rect y="180" width="400" height="24" fill="#3e8fb3"/>';
    else if (p.place === 'night') b += '<rect y="0" width="400" height="300" fill="#0c0f1c" opacity=".6"/>' + lights(r, 400, 200, 40, ['#ffd27a', '#fff']);
    else if (p.place === 'restaurant') b += '<rect y="0" width="400" height="300" fill="#2a1a14" opacity=".75"/>' + lights(r, 400, 160, 30, ['#ffcf7a']) + '<rect y="250" width="400" height="50" fill="#5a3a28"/>';
    var n = p.n || 2;
    for (var i = 0; i < n; i++) {
      var cx = 200 + (i - (n - 1) / 2) * (300 / Math.max(n, 2.5));
      var focus = (p.center === i);
      b += silhouette(cx, 320, focus ? 1.5 : 1.25 - Math.abs(i - (n - 1) / 2) * .05, ['#2c2a3a', '#3a2c34', '#2a3a3a', '#3a352a', '#30303e'][i % 5]);
    }
    if (p.blurEdge) b += '<rect width="400" height="300" fill="url(#vg)"/>';
    return svg(W, H, b + grainRect(W, H, .4), k.d + grain + '<radialGradient id="vg"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>');
  };
  S.desk = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#b9a382"/><rect x="60" y="60" width="200" height="130" rx="8" fill="#2b2d33"/><rect x="70" y="70" width="180" height="108" fill="#cfe2f3"/>';
    b += typed(p.screen || 'Application status: submitted', 80, 92, 9, '#123', 160, 1.4);
    b += '<rect x="40" y="190" width="240" height="12" rx="4" fill="#3a3c43"/><rect x="290" y="80" width="80" height="104" fill="#fff" transform="rotate(8 330 130)"/>';
    b += '<circle cx="330" cy="230" r="26" fill="#fff"/><circle cx="330" cy="230" r="20" fill="#6f4e37"/>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  S.cert = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#5b4a3a"/><rect x="34" y="28" width="332" height="244" fill="#fbf7ec" stroke="#b08d3a" stroke-width="6"/><rect x="46" y="40" width="308" height="220" fill="none" stroke="#d7c08a" stroke-width="1.5"/>';
    b += '<text x="200" y="84" font-size="18" text-anchor="middle" font-family="Georgia,serif" fill="#5a3e12">' + esc(p.title || 'Certificate of Achievement') + '</text>';
    b += '<text x="200" y="134" font-size="24" text-anchor="middle" font-family="Georgia,serif" font-style="italic" fill="#222">' + esc(p.name || '') + '</text>';
    b += typed(p.text || '', 80, 170, 10, '#444', 250, 1.5);
    b += '<circle cx="320" cy="230" r="22" fill="#c9a23a"/><circle cx="320" cy="230" r="15" fill="#e2c063"/>';
    return svg(W, H, b + grainRect(W, H, .25), grain);
  };
  S.plaque = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#d9d4cb"/><rect x="80" y="50" width="240" height="180" rx="6" fill="url(#br)" stroke="#5e4a26" stroke-width="3"/>';
    b += '<text x="200" y="96" font-size="18" text-anchor="middle" font-family="Georgia,serif" fill="#2d2210" font-weight="700">' + esc(p.name || '') + '</text>';
    b += '<text x="200" y="120" font-size="11" text-anchor="middle" font-family="Georgia,serif" fill="#2d2210">' + esc(p.dates || '') + '</text>';
    b += typed(p.text || '', 104, 150, 10, '#2d2210', 200, 1.5);
    if (p.flowers) b += '<g transform="translate(200 262)"><path d="M-40 26 Q0 -14 40 26z" fill="#f0ebe2"/><circle cx="-14" cy="6" r="9" fill="#fff"/><circle cx="6" cy="0" r="9" fill="#f6dbe3"/><circle cx="20" cy="10" r="8" fill="#fff4cc"/></g>';
    return svg(W, H, b + grainRect(W, H, .25), lg('br', '#c9a25c', '#8a6a33') + grain);
  };
  S.car = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#05070c"/><rect x="0" y="0" width="400" height="170" fill="#0e1626"/>' + lights(r, 400, 160, 30, ['#ffd27a', '#fff']);
    b += '<path d="M0 170 Q200 120 400 170 L400 300 L0 300z" fill="#0b0c10"/><rect x="150" y="196" width="100" height="34" rx="6" fill="#111827"/><text x="200" y="219" font-size="16" text-anchor="middle" fill="#7ec8ff" font-family="Arial">' + esc(p.clock || '21:00') + '</text>';
    b += '<circle cx="90" cy="250" r="60" fill="none" stroke="#1e2533" stroke-width="16"/>';
    return svg(W, H, b + grainRect(W, H, .5), grain);
  };
  S.street = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, 'night');
    var b = k.b + '<path d="M0 300 L170 150 L230 150 L400 300z" fill="#1b1b22"/>';
    for (var i = 0; i < 6; i++) { b += '<rect x="' + (10 + i * 22) + '" y="' + (40 + i * 12) + '" width="' + (30 - i * 3) + '" height="' + (60 - i * 6) + '" fill="' + ['#ff5d73', '#5ee0ff', '#ffd25e'][i % 3] + '" opacity=".85" filter="url(#bl)"/>'; b += '<rect x="' + (360 - i * 22) + '" y="' + (40 + i * 12) + '" width="' + (30 - i * 3) + '" height="' + (60 - i * 6) + '" fill="' + ['#7bff9a', '#ff9a5e', '#c49bff'][i % 3] + '" opacity=".8" filter="url(#bl)"/>'; }
    b += lights(r, 400, 300, 40, ['#ffd27a', '#fff']);
    return svg(W, H, b + grainRect(W, H, .45), k.d + blur('bl', 2) + grain);
  };
  S.snow = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, 'winter');
    var b = k.b + skyline(r, 400, 220, '#6a7586', 0, 80) + '<rect y="220" width="400" height="80" fill="#eef2f6"/>';
    for (var i = 0; i < 120; i++) b += '<circle cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 300).toFixed(0) + '" r="' + (1 + r() * 2.2).toFixed(1) + '" fill="#fff" opacity=".85"/>';
    return svg(W, H, b + grainRect(W, H, .25), k.d + grain);
  };
  S.gym = function (p, r) {
    var W = 400, H = 300;
    var b = '<rect width="400" height="300" fill="#c98b4e"/><rect width="400" height="110" fill="#3b4a66"/><path d="M0 300 L200 160 L400 300" fill="none" stroke="#fff" stroke-width="3"/><circle cx="200" cy="220" r="40" fill="none" stroke="#fff" stroke-width="3"/><rect x="170" y="40" width="60" height="40" fill="#fff" opacity=".8"/><circle cx="200" cy="96" r="12" fill="none" stroke="#e35" stroke-width="3"/>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  S.books = function (p, r) {
    var W = 300, H = 300;
    var b = '<rect width="300" height="300" fill="#e5dfd3"/>';
    for (var i = 0; i < 6; i++) b += '<rect x="' + (60 + r() * 10) + '" y="' + (210 - i * 26) + '" width="' + (170 + r() * 20) + '" height="24" fill="' + ['#2f4b6e', '#7a2e2a', '#3e5f3a', '#b89150', '#444', '#c25'][i] + '"/><text x="80" y="' + (227 - i * 26) + '" font-size="10" fill="#fff" font-family="Georgia">' + esc((p.titles || ['Calculus', 'Physics II', 'Statics', 'Linear Algebra', 'SAT Math', 'Engineering Design'])[i] || '') + '</text>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  S.jeju = function (p, r) {
    var W = 400, H = 300, k = sky(W, H, 'day');
    var b = k.b + '<path d="M0 170 Q120 120 240 150 T400 140 L400 300 L0 300z" fill="#4e7d55"/><rect y="200" width="400" height="100" fill="#2d8fb3"/><rect y="250" width="400" height="50" fill="#efe2bf"/>';
    for (var i = 0; i < 5; i++) b += '<circle cx="' + (40 + i * 80) + '" cy="' + (180 - r() * 10) + '" r="16" fill="#2f5d34"/><circle cx="' + (44 + i * 80) + '" cy="' + (176 - r() * 10) + '" r="4" fill="#ff9d2e"/>';
    return svg(W, H, b + grainRect(W, H, .25), k.d + grain);
  };
  S.flowers = function (p, r) {
    var W = 300, H = 300;
    var b = '<rect width="300" height="300" fill="#9aa3ad"/><path d="M100 300 L130 170 L170 170 L200 300z" fill="#efe9de"/>';
    for (var i = 0; i < 9; i++) b += '<circle cx="' + (110 + r() * 80).toFixed(0) + '" cy="' + (120 + r() * 60).toFixed(0) + '" r="' + (12 + r() * 8).toFixed(0) + '" fill="' + ['#fff', '#fbe3ea', '#fff4cc', '#e8f1ff'][i % 4] + '"/>';
    return svg(W, H, b + grainRect(W, H, .3), grain);
  };
  // Lay out localized text as a phone screen or a social post, using the
  // same glyph widths as the browser. Digital originals stay pixel sharp.
  function digital(p, id) {
    const ink = '#17171a', pale = '#f2f2f7', white = '#fff';
    const family = '-apple-system,Helvetica,Arial,sans-serif';
    const ctx = typeof document !== 'undefined' && document.createElement?.('canvas')?.getContext?.('2d');
    function measure(t,n,w) {
      if (!ctx) return Array.from(t).length*n*.58;
      ctx.font = w+' '+n+'px '+family;
      return ctx.measureText(t).width;
    }
    function lines(t,width,n,w) {
      return t.split('\n').flatMap(line => {
        let row='', out=[];
        for (const word of line.split(' ')) {
          const next = row ? row+' '+word : word;
          if(row && measure(next,n,w)>width) {out.push(row);row=word;}
          else row=next;
        }
        return out.concat(row);
      });
    }
    let b='', H=720;
    function rect(x,y,w,h,c,r=0) {
      b+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
    }
    function label(t,x,y,size,c=ink,w=400,max=360,anchor='start') {
      const n=Math.min(size,size*max/Math.max(1,measure(t,size,w)));
      b+='<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="'+family+'" font-size="'+n+'" font-weight="'+w+'" fill="'+c+'">'+esc(t)+'</text>';
    }
    const rows=(p.text || '').split('\n').filter(Boolean), title=rows.shift() || '';
    const bg=p.bg || '#202023';
    if (/^p6_u|^p_unfiltered_extra_/.test(id)) {
      H=400;
      const body=p.text.split('\n').slice(1).join('\n').trim();
      const light=id.startsWith('p_unfiltered');
      const fg=light ? bg : white;
      rect(0,0,400,H,light?'#f6f3ef':bg);
      rect(28,32,31,4,light?bg:'#e4ae99');
      label(title,28,66,15,fg,700,342);
      let n=32;
      while(n>15 && lines(body,342,n,600).length*n*1.17>258) n--;
      const copy=lines(body,342,n,600);
      copy.forEach((s,i)=>label(s,28,217+(i-(copy.length-1)/2)*n*1.17+n*.34,n,fg,600,342));
      b+='<path d="M28 369H372" opacity=".28" stroke="'+fg+'"/>';
    } else if (/^p6_bb/.test(id) || id==='p_mg_score') {
      H=400;rect(0,0,400,H,bg);
      if(id==='p_mg_score') rows.unshift(title); else label(title,24,55,20,white,700);
      rows.forEach((s,i)=>{
        const m=s.match(/^(.*) (\d+)$/), y=175+i*120;
        rect(24,y-88,352,1,'#ffffff55');
        label(m?m[1]:s,24,y-15,26,white,700,205);
        if(m) label(m[2],375,y,85,'#f8deb0',800,138,'end');
      });
    } else if (/^p6_(cl|lb)/.test(id)) {
      H=400;rect(0,0,400,H,bg);
      b+='<path stroke="#fff" opacity=".22" fill="none" stroke-width="12" d="M345 -26l-15 170M265 41l150 31M276 120L398 5M288 0l100 142"/>';
      lines(title,340,43,800).forEach((s,i)=>label(s,25,74+48*i,43,white,800,345));
      rows.forEach((s,i)=>label(s,26,237+51*i,26,i===rows.length-1?'#ffe1a0':white,600,348));
    } else if (id==='p_jae_storage') {
      rect(0,0,400,H,'#000');label(title,200,60,19,white,600,315,'middle');
      label('‹',18,65,39,'#409cff');
      rect(16,102,368,113,'#1c1c1e',15);
      label(rows.shift(),34,143,17,white,500,329);
      let x=34;
      const colors=['#ff453a','#888890','#30d158','#ff9f0a','#48484a'];
      [142,41,18,30.4,24.6].forEach((v,i)=>{rect(x,165,332*v/256,21,colors[i]);x+=332*v/256;});
      rows.forEach((s,i)=>{
        rect(16,243+i*75,368,74,'#1c1c1e',5);
        rect(32,262+i*75,36,36,colors[i],9);
        const parts=s.split(' · ');
        label(parts[0],80,286+i*75,17,white,400,181);
        label(parts[1]||'',363,286+i*75,16,'#bbb',400,94,'end');
      });
    } else if(id==='p_hidden_list') {
      rect(0,0,400,H,'#171718');label('‹',19,57,38,'#ffcc42');
      label('⋯',356,54,24,'#ffcc42');
      lines(p.text,350,21,400).forEach((s,i)=>label(s,23,118+32*i,i?21:28,white,i?400:700,350));
    } else if(id==='p_lego'||id==='p_jae_hoodie') {
      rect(0,0,400,H,pale);rect(0,0,400,80,white);
      label('‹',21,55,34);label('•••',349,49,15);
      rect(17,107,366,395,white,16);
      b+='<circle cx="56" cy="158" r="20" fill="#e1f3eb"/><path d="M47 158l6 6 12-14" stroke="#137950" fill="none" stroke-width="3"/>';
      label(title,36,222,26,ink,700,328);
      rows.forEach((s,i)=>{rect(35,251+i*77,330,1,'#ddd');label(s,35,295+i*77,18,i?'#505053':ink,i?400:600,329);});
    } else return '';
    if(H===720)rect(130,701,140,5,'#888',3);
    return svg(400,H,b);
  }
  S.text = function (p,r,id) {
    const screen=digital(p,id);
    if(screen) return screen;
    var W = 300, H = p.h || 400;
    var b = '<rect width="300" height="' + H + '" fill="' + (p.bg || '#111') + '"/>' + typed(p.text || '', 24, 60, p.size || 18, p.fg || '#fff', 252, 1.45, p.weight || 600);
    return svg(W, H, b);
  };

  /* Hanseong winter fundraiser, 12 December. One scene, so every crop of it agrees with the others. */
  S.fundraiser = function (p, r) {
    var views = { wide: [0, 0, 800, 500], crop: [300, 248, 270, 214], mitten: [250, 372, 200, 128] };
    var v = views[p.view || 'wide'] || views.wide;
    var b = '<rect width="800" height="500" fill="url(#fsky)"/>';
    for (var i = 0; i < 40; i++) b += '<circle cx="' + (r() * 800).toFixed(0) + '" cy="' + (r() * 110).toFixed(0) + '" r=".8" fill="#fff" opacity="' + (.2 + r() * .4).toFixed(2) + '"/>';
    b += '<rect x="0" y="110" width="340" height="330" fill="#3b2b27"/><rect x="0" y="110" width="340" height="10" fill="#4a3a35"/>';
    for (var row = 0; row < 3; row++) for (var col = 0; col < 5; col++) b += '<rect x="' + (20 + col * 64) + '" y="' + (140 + row * 52) + '" width="40" height="30" fill="' + (r() > .35 ? '#ffd892' : '#2a2224') + '" opacity=".85"/>';
    b += '<rect x="60" y="300" width="220" height="26" rx="3" fill="#f4efe6"/><text x="170" y="318" font-size="15" text-anchor="middle" fill="#7a1d2b" font-weight="700" font-family="Apple SD Gothic Neo,Noto Sans KR,Malgun Gothic,sans-serif">한성 겨울 바자회 · 12.12</text>';
    b += '<rect x="190" y="336" width="80" height="104" fill="#ffd892"/><rect x="229" y="336" width="2" height="104" fill="#c9a86a"/>';
    for (var k = 0; k < 7; k++) { var px = 150 + k * 22 + r() * 8; b += '<path d="M' + px + ' 440 q4 -30 0 -42 a8 8 0 1 1 1 0 q-4 12 0 42z" fill="#120f14"/>'; }
    b += '<path d="M0 70 Q200 112 400 82 T800 92" fill="none" stroke="#2a2a30" stroke-width="1.5"/>';
    for (var L = 0; L < 26; L++) { var lx = L * 31 + 8, ly = 70 + Math.sin(L * .55) * 14 + (L > 12 ? 8 : 18); b += '<circle cx="' + lx + '" cy="' + ly.toFixed(1) + '" r="3.2" fill="' + ['#ffd27a', '#ff8a7a', '#9fe0ff', '#fff3c4'][L % 4] + '" filter="url(#fglow)"/>'; }
    b += '<rect x="0" y="440" width="800" height="60" fill="#2b2e35"/><path d="M0 446 Q120 438 260 448 L260 500 L0 500z" fill="#dfe6ee" opacity=".55"/><path d="M640 452 Q720 444 800 450 L800 500 L640 500z" fill="#dfe6ee" opacity=".5"/>';
    b += '<rect x="470" y="246" width="340" height="196" rx="14" fill="#f2b705"/><rect x="470" y="246" width="340" height="18" rx="9" fill="#ffd34a"/>';
    for (var w = 0; w < 6; w++) b += '<rect x="' + (500 + w * 50) + '" y="276" width="38" height="44" rx="4" fill="#1d2331"/>';
    b += '<rect x="470" y="276" width="20" height="96" fill="#1d2331"/><rect x="470" y="388" width="340" height="10" fill="#1b1b1b"/><circle cx="530" cy="442" r="22" fill="#111"/><circle cx="740" cy="442" r="22" fill="#111"/>';
    b += '<circle cx="478" cy="404" r="7" fill="#fff6d0" filter="url(#fglow)"/>';
    b += '<path d="M470 290 L452 290 L452 300" stroke="#111" stroke-width="3" fill="none"/><rect x="440" y="298" width="16" height="26" rx="4" fill="#15171c"/>';
    b += '<path d="M446 298 l-6 -14 l-6 -2 M440 284 l2 -9 M446 298 l2 -16 l6 -5 M448 282 l-4 -7 M452 298 l7 -12 l7 0 M459 286 l1 -8" stroke="#8a5a32" stroke-width="3" stroke-linecap="round" fill="none"/>';
    b += '<path d="M332 440 L338 382 Q346 352 380 348 L432 348 Q458 352 468 380 L472 440z" fill="#0b0d12"/><path d="M350 382 Q356 360 382 358 L428 358 Q448 362 456 382z" fill="#2c3646" opacity=".9"/><path d="M362 378 L392 362" stroke="#8aa4c8" stroke-width="2" opacity=".35"/>';
    b += '<rect x="334" y="404" width="14" height="6" rx="2" fill="#c0242c" opacity=".85"/><circle cx="360" cy="440" r="16" fill="#060708"/><circle cx="448" cy="440" r="16" fill="#060708"/>';
    b += '<rect x="250" y="452" width="300" height="5" fill="#9aa1ab"/><rect x="250" y="468" width="300" height="4" fill="#7d838c"/>';
    for (var q = 0; q < 6; q++) b += '<rect x="' + (256 + q * 58) + '" y="446" width="6" height="54" fill="#8e949c"/>';
    b += '<g transform="translate(318 431)"><path d="M-9 14 Q-11 0 -6 -6 L-6 -12 L-2 -7 Q0 -8 2 -7 L6 -12 L6 -6 Q11 0 9 14z" fill="#a6acb4"/><rect x="-10" y="12" width="20" height="5" rx="2" fill="#7f868f"/><circle cx="-3" cy="-1" r="1.2" fill="#2a2a2a"/><circle cx="3" cy="-1" r="1.2" fill="#2a2a2a"/><path d="M-1.5 2 l1.5 1.2 l1.5 -1.2" stroke="#2a2a2a" stroke-width=".8" fill="none"/></g>';
    if (p.circle) b += '<ellipse cx="318" cy="436" rx="26" ry="22" fill="none" stroke="#ff3040" stroke-width="3.5" transform="rotate(-8 318 436)"/>';
    if (p.view === 'crop') b += '<rect x="0" y="0" width="800" height="500" fill="#06101f" opacity=".38"/>';
    b += '<rect x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '" fill="#888" filter="url(#gr)" opacity="' + (p.view === 'crop' ? .75 : .3) + '"/>';
    var defs = '<linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1020"/><stop offset=".6" stop-color="#1c2740"/><stop offset="1" stop-color="#2a3350"/></linearGradient>' + blur('fglow', 1.6) + grain;
    var W = 800, H = Math.round(800 * v[3] / v[2]);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + v.join(' ') + '" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' + defs + '</defs>' + b + '</svg>';
  };
  NS.genPhoto = function (gen, id) {
    if (!gen) return '';
    // Uploaded src takes priority in h.photoUrl. These optional photographs localize the
    // lettering on physical objects and keep the original typeset document as a fallback.
    var print = gen.print && NS.safeUrl(gen.print[NS.language()]);
    if (print) return print;
    if (NS.tr && NS.language() !== 'en') {
      const source=gen;
      const local=(row,key)=>NS.catalog ? NS.field(row,key) : NS.tr(row[key]);
      gen = Object.assign({},source);
      const keys=['text','title','board','screen'];
      if(NS.catalog)keys.push('label','head','stamp','hand','titles');
      keys.forEach(function(k){
        if(typeof source[k]==='string'||Array.isArray(source[k]))gen[k]=local(source,k);
      });
      if(source.lines)gen.lines=source.lines.map(function(line){return Object.assign({},line,{x:local(line,'x')});});
      if(source.post)gen.post=Object.assign({},source.post,{cap:local(source.post,'cap')});
    }
    var key = JSON.stringify(gen) + '|' + (id || '');
    if (cache[key]) return cache[key];
    var fn = S[gen.s] || S.sky;
    var out;
    try { out = fn(gen, NS.rng(id || key), id); } catch (e) { out = S.sky({}, NS.rng('x')); }
    // Gallery backgrounds use single-quoted CSS URLs. URI encoding alone leaves
    // apostrophes from handwriting font names and contractions in those URLs.
    var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(out).replace(/'/g,'%27');
    cache[key] = url;
    return url;
  };
  NS.photoScenes = Object.keys(S);

  /* ---------- App icons (original artwork, iOS-like proportions) ---------- */
  var IC = {
    messages: ['#5ff07a', '#12c13a', '<path d="M30 14c-10 0-18 6.4-18 14.3 0 4.6 2.7 8.6 6.9 11.2-.4 2.4-1.7 4.5-3.6 6 3.7.2 7-1 9.4-3.2 1.7.4 3.5.6 5.3.6 10 0 18-6.4 18-14.3S40 14 30 14z" fill="#fff"/>'],
    phone: ['#5ff07a', '#12c13a', '<path d="M22.6 15.5c.8-.8 2.1-.7 2.8.2l2.5 3.6c.5.8.5 1.9-.1 2.6l-1.5 1.6a16 16 0 0 0 6.6 6.6l1.6-1.5c.7-.6 1.8-.7 2.6-.1l3.6 2.5c.9.7 1 2 .2 2.8l-1.9 1.9c-1.4 1.3-3.4 1.7-5.2.9A25 25 0 0 1 19.8 23c-.8-1.8-.4-3.8.9-5.2z" fill="#fff"/>'],
    photos: ['#ffffff', '#f2f2f2', '<circle cx="24" cy="25" r="9" fill="#ff9f0a" opacity=".9"/><circle cx="36" cy="25" r="9" fill="#ff375f" opacity=".8"/><circle cx="30" cy="35" r="9" fill="#0a84ff" opacity=".75"/><circle cx="30" cy="22" r="6" fill="#30d158" opacity=".7"/>'],
    notes: ['#ffffff', '#f4f4f4', '<rect x="0" y="0" width="60" height="16" fill="#ffd60a"/><path d="M12 26h36M12 34h36M12 42h26" stroke="#c7c7cc" stroke-width="2"/>'],
    mail: ['#4fb3ff', '#0a6cff', '<rect x="13" y="19" width="34" height="23" rx="4" fill="#fff"/><path d="m14 21 16 12 16-12" fill="none" stroke="#0a6cff" stroke-width="2.4"/>'],
    safari: ['#ffffff', '#ececec', '<circle cx="30" cy="30" r="19" fill="#1ea0ff"/><circle cx="30" cy="30" r="17" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="1.2 2.6"/><path d="M38 22 32.5 32.5 22 38l5.5-10.5z" fill="#fff"/><path d="M38 22 32.5 32.5 27.5 27.5z" fill="#ff453a"/>'],
    files: ['#ffffff', '#efefef', '<path d="M14 20c0-1.6 1.3-3 3-3h8l3 3h15c1.7 0 3 1.3 3 3v15c0 1.7-1.3 3-3 3H17c-1.7 0-3-1.3-3-3z" fill="#1e90ff"/><path d="M14 24h32v14c0 1.7-1.3 3-3 3H17c-1.7 0-3-1.3-3-3z" fill="#4aa8ff"/>'],
    calendar: ['#ffffff', '#f6f6f6', ''],
    voicememos: ['#1c1c1e', '#000000', '<path d="M12 30h2M17 24v12M22 19v22M27 25v10M32 16v28M37 23v14M42 27v6M47 29v2" stroke="#ff453a" stroke-width="2.6" stroke-linecap="round"/>'],
    settings: ['#a8acb3', '#6e7279', '<circle cx="30" cy="30" r="15" fill="none" stroke="#e8e8ea" stroke-width="5" stroke-dasharray="4 3.1"/><circle cx="30" cy="30" r="10" fill="none" stroke="#f4f4f6" stroke-width="3.5"/><circle cx="30" cy="30" r="4" fill="#d0d0d4"/>'],
    contacts: ['#c4c8cf', '#8e939c', '<circle cx="30" cy="25" r="8" fill="#fff"/><path d="M16 44c1.6-7 7-10 14-10s12.4 3 14 10z" fill="#fff"/>'],
    glimpse: ['#ff8a5c', '#7a3cff', '<rect x="15" y="15" width="30" height="30" rx="9" fill="none" stroke="#fff" stroke-width="3.2"/><circle cx="30" cy="30" r="7" fill="none" stroke="#fff" stroke-width="3.2"/><circle cx="39.5" cy="20.5" r="1.9" fill="#fff"/>'],
    chirp: ['#1f2a44', '#0b0f1a', '<path d="M17 36c8 1 14-3 16-10 1.3-.1 2.6-.7 3.4-1.7l-2.4.4c1-.7 1.6-1.8 1.8-2.9-2.6 1.7-5.6.9-7.5 3.1-1.3-1.8-4.6-1.4-4.9 1.6-3-.3-5.6-1.7-7.4-3.8-1 2.8.6 5 2.2 6-1.2 0-2.2-.4-3-.9.2 2.4 2 4 4.3 4.5-1.4.4-2.6.3-3.6.2.7 1.9 2.5 3.2 4.6 3.3-2.6 1.9-6 2.6-3.5.2z" fill="#7fd1ff"/>'],
    reddit: ['#c2593f', '#7a3134', '<path d="M13 15.5c0-2.5 2-4.5 4.5-4.5h25c2.5 0 4.5 2 4.5 4.5v18c0 2.5-2 4.5-4.5 4.5H28l-9 7.5V38h-1.5C15 38 13 36 13 33.5z" fill="#fff8f1"/><path d="M30 18l-7 8h4.6v6.5h4.8V26H37z" fill="#a6463a"/>'],
    evidence: ['#2d3340', '#0f1218', '<path d="M30 13 17 18v10c0 8.4 5.6 15 13 17.5C37.4 43 43 36.4 43 28V18z" fill="none" stroke="#e6ecf5" stroke-width="2.6" stroke-linejoin="round"/><circle cx="29" cy="28" r="5.5" fill="none" stroke="#7fd1ff" stroke-width="2.4"/><path d="m33 32 4.5 4.5" stroke="#7fd1ff" stroke-width="2.6" stroke-linecap="round"/>']
  };
  NS.appIconSvg = function (app, opts) {
    var art = NS.M && NS.M.appIcons && NS.safeUrl(NS.M.appIcons[app]);
    if (art) {
      var img = '<img alt="" class="ai-svg" src="' + esc(art) + '">';
      if (app === 'calendar' && opts && NS.M.appIcons.calendar === 'media/icon-calendar.webp') return '<span class="real-calendar">' + img + '<span><small>' + esc(opts.day) + '</small><b>' + esc(opts.date) + '</b></span></span>';
      return img;
    }
    var d = IC[app] || IC.settings;
    var inner = d[2];
    if (app === 'calendar') {
      var day = (opts && opts.day) || 'WED', date = (opts && opts.date) || '11';
      inner = '<text x="30" y="20" font-size="9" text-anchor="middle" fill="#ff3b30" font-family="-apple-system,Inter,Arial" font-weight="600">' + esc(day) + '</text><text x="30" y="45" font-size="27" text-anchor="middle" fill="#1c1c1e" font-family="-apple-system,Inter,Arial" font-weight="300">' + esc(date) + '</text>';
    }
    return '<svg viewBox="0 0 60 60" class="ai-svg"><defs><linearGradient id="g_' + app + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + d[0] + '"/><stop offset="1" stop-color="' + d[1] + '"/></linearGradient></defs><rect width="60" height="60" fill="url(#g_' + app + ')"/>' + inner + '</svg>';
  };
})();

