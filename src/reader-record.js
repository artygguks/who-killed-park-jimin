/* One record boundary for the public build and portable Reader exports. */
'use strict';
(function () {
  const authorTables = new Set(['bible']);
  const forumPrivateFields = new Set(['rel', 'verifiedBy', 'disprovedBy', 'authorNote']);

  function readerRecordJSON(table, record) {
    if (authorTables.has(table)) return undefined;
    if (table !== 'rposts' && table !== 'reddit') return JSON.stringify(record);
    return JSON.stringify(record, (key, value) => forumPrivateFields.has(key) ? undefined : value);
  }

  if (typeof module === 'object' && module.exports) module.exports = readerRecordJSON;
  else window.NS.readerRecordJSON = readerRecordJSON;
})();
