/* Pictures are packed into the page as data: URIs. They work in every browser and in sandboxed previews,
   including iPhone Safari and the claude.ai page, where blob: links made inside the page can fail to load. */
window.NS_EMBEDDED_MEDIA={};
(function () {
  const rollMedia = @@ROLL_MEDIA@@; /* local rolls */
  const embedded = window.NS_EMBEDDED_MEDIA;
  const types = {mp3:'audio/mpeg',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',mp4:'video/mp4',webp:'image/webp'};
  for (const collection of [@@EMBEDDED_MEDIA@@, rollMedia]) {
    for (const [path,bytes] of Object.entries(collection)) {
      const ext = path.split('.').pop().toLowerCase();
      embedded[path] = 'data:' + (types[ext] || 'image/webp') + ';base64,' + bytes;
    }
  }

  // Overlay the case's exact camera IDs, times and qualified initials, including in offline exports.
  // Never apply analysis boxes to the investigator's unannotated copy of the same frame.
  const xml = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  for (const [path,mark] of Object.entries(@@PHOTO_MARKS@@)) {
    const [w,h] = mark.circle ? [481,355] : [762,506];
    let layer = '';
    if (mark.circle) {
      layer = '<ellipse cx="237" cy="188" rx="151" ry="111" transform="rotate(10 237 188)" stroke="#ef2429" stroke-width="6" fill="none"/>';
    } else {
      layer = '<g font-family="monospace" font-size="21" fill="white"><path fill="black" opacity=".62" d="M0 0h762v39H0z"/>' +
        '<text x="12" y="27">' + xml(mark.camera) + '</text><text x="750" y="27" text-anchor="end">' + xml(mark.time) + '</text></g>';
      if (mark.boxes) [[253,125,101,308],[352,168,79,274],[429,146,88,297]].forEach(([x,y,a,b],i) => {
        layer += '<g transform="translate('+x+' '+y+')"><rect width="'+a+'" height="'+b+'" stroke="#baf572" stroke-width="2" fill="none"/>' +
          '<rect y="-27" width="72" height="27" fill="#baf572"/><text x="4" y="-6" font-family="monospace" font-size="20" fill="#101411">'+xml(mark.boxes[i])+'</text></g>';
      });
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><image width="'+w+'" height="'+h+'" xlink:href="'+embedded[path]+'"/>'+layer+'</svg>';
    embedded[path] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
})();
