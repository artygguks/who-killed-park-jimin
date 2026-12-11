/* One record boundary for the public build and portable Reader exports. */
'use strict';
(function () {
  const authorTables = new Set(['bible']);
  const forumPrivateFields = new Set(['rel', 'verifiedBy', 'disprovedBy', 'authorNote']);

  // Temporary external reference photos are Writer-only until replaced with cleared assets.
  // Preserve every record ID and source in the author story; do not hotlink these in Reader.
  const privatePhotoReferences = new Set([
    "p_ta_preview_glasses",
    "p_ta_preview_drink",
    "p_ta_preview_rain",
    "p_ta_preview_cafe",
    "p_ta_preview_winter",
    "p_ta_preview_hall",
    "p_ta_preview_read",
    "p_ta_preview_mirror",
    "p_mg_candidate_court",
    "p_feed_jk_self",
    "p_feed_mg_night",
    "p_feed_mg_shoes",
    "p_feed_jk_notes",
    "p_feed_yuna_practice",
    "p_feed_nari_music",
    "p_feed_dahye_robot",
    "p_feed_sy_friends"
  ]);

  function readerRecordJSON(table, record) {
    if (authorTables.has(table)) return undefined;
    if (table === 'photos' && privatePhotoReferences.has(record.id) && /^https?:\/\//i.test(record.src || '')) {
      const publicPhoto = {...record, pending:true};
      delete publicPhoto.src;
      return JSON.stringify(publicPhoto);
    }
    if (table !== 'rposts' && table !== 'reddit') return JSON.stringify(record);
    return JSON.stringify(record, (key, value) => forumPrivateFields.has(key) ? undefined : value);
  }

  if (typeof module === 'object' && module.exports) module.exports = readerRecordJSON;
  else window.NS.readerRecordJSON = readerRecordJSON;
})();
