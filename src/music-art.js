/* Packaged art with reviewed provenance. Keep permissions in author/ASSET-MANIFEST. */
'use strict';
(function (NS) {
  const personal = new Map([
    ['pl_j_commute', 'media/roll-platform-01e89e69.webp'],
    ['pl_t_film', 'media/roll-last-frame-feb5d054.webp'],
    ['pl_t_walk', 'media/roll-river-winter-a54492aa.webp'],
    ['pl_s_study', 'media/roll-dark-spines-589abdec.webp'],
    ['pl_j_repeat', 'media/roll-first-snow-e0ab8ade.webp'] /* Jimin's own first-snow photo (p_snow), reused as his cover */
  ]);
  const portraits = new Map([
    ['Dua Lipa', 'media/music-dua-lipa.webp'],
    ['Miles Davis', 'media/music-miles-davis.webp']
  ]);
  const covers = new Map([
    [JSON.stringify(['Cannonball Adderley', 'Autumn Leaves', "Somethin' Else", 1958]), 'media/music-somethin-else.webp']
  ]);
  NS.musicArt = {
    playlist: playlist => personal.get(playlist.id) || '',
    artist: name => portraits.get(name) || '',
    track: track => covers.get(JSON.stringify([track.artist, track.title, track.album, track.year])) || ''
  };
})(window.NS);
