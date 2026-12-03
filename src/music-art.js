/* Packaged art with reviewed provenance. Keep permission records privately and retain any required Media credits. */
'use strict';
(function (NS) {
  const personal = new Map([
    ['pl_j_commute', 'media/train.webp'],
    ['pl_t_film', 'media/film.webp'],
    ['pl_t_walk', 'media/river.webp'],
    ['pl_s_study', 'media/shelves.webp'],
    ['pl_j_repeat', 'media/snow.webp'] /* Jimin's own first-snow photo (p_snow), reused as his cover */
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
