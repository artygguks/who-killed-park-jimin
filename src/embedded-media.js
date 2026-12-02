/* Pictures are packed into the page as data: URIs. They work in every browser and in sandboxed previews,
   including iPhone Safari and the claude.ai page, where blob: links made inside the page can fail to load. */
window.NS_EMBEDDED_MEDIA={};
for(const [path,b64] of Object.entries(@@EMBEDDED_MEDIA@@)){
 const ext=path.split(".").pop().toLowerCase(), type={mp3:"audio/mpeg",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",mp4:"video/mp4"}[ext]||"image/webp";
 window.NS_EMBEDDED_MEDIA[path]="data:"+type+";base64,"+b64;
}
