/* The player and offline audio editor share these bilingual reading times. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NSCaptions = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const columns = 77;
  const charsPerSecond = 13;
  const minimum = 2.25;
  const unfinished = /^(a|the|an|my|your|his|her|our|their|to|of|at|with|and|or|but|that|le|la|les|des|de|du|au|aux|un|une|ma|ta|sa|mes|ses|ce|ces|son|ton|mon|nos|vos|leur|leurs|je|tu|il|elle|on|nous|vous|ils|elles|qui|que|à|en|et|ou|mais|pour|par|dans|avec|«)$/i;

  function split(text) {
    // Keep French punctuation with its preceding word, including after line wrapping.
    const normalized = String(text || '').trim().replace(/\s+/gu, ' ').replace(/ ([?!;:»])/gu, '\u00a0$1');
    const words = normalized.split(' ');
    const pages = [];
    let left = normalized.length;
    while (left > columns && words.length > 1) {
      const goal = left / Math.ceil(left / columns);
      let length = 0, best = 0, score = Infinity;
      for (let i=0; i<words.length-1; i++) {
        const word = words[i];
        length += word.length + (i ? 1 : 0);
        if (length > columns && best) break;
        if (length < 16 || left - length < 13) continue;
        const stop = /[.!?…][”»)]?$/u.test(word);
        const clause = /[,—][”»)]?$/u.test(word);
        const cost = Math.abs(length-goal) - (stop ? 28 : clause ? 13 : 0) + (unfinished.test(word) ? 58 : 0);
        if (cost < score) { score = cost; best = i+1; }
      }
      if (!best) break;
      const page = words.splice(0,best).join(' ');
      pages.push(page);
      left -= page.length + 1;
    }
    if (words.length) pages.push(words.join(' '));
    return pages;
  }
  function pageSeconds(page) {
    return Math.max(minimum, [...page].length / charsPerSecond);
  }
  function readingTime(text) {
    return split(text).reduce((total, page) => total + pageSeconds(page), 0);
  }
  function schedule(start, end, text) {
    const pages = split(text);
    const weights = pages.map(pageSeconds);
    const total = weights.reduce((sum, n) => sum+n, 0);
    let elapsed = 0;
    return pages.map((page, i) => {
      const time = start + (end-start) * elapsed / total;
      elapsed += weights[i];
      return {time, text:page};
    });
  }
  return {split, pageSeconds, readingTime, schedule};
});
