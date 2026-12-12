/* High-density display for the small bundled photographs. Never write into
   NS_EMBEDDED_MEDIA, a record, a draft or a save. Original sources stay usable
   while the worker is busy, on unsupported devices and in portable exports.
   FSRCNN x3, https://github.com/Saafke/FSRCNN_Tensorflow (constant tensors only).
@@DETAIL_LICENSE@@
*/
(function () {
  'use strict';
  if (!window.Worker || !window.WebAssembly || !window.IntersectionObserver) return;

  // This is a fixed list of game media, never a scan of user pictures or external URLs.
  const paths = new Set(@@DETAIL_PATHS@@);
  const inline = new Set([...paths].map(path => window.NS_EMBEDDED_MEDIA[path]).filter(Boolean));
  const bundled = src => paths.has(src) || inline.has(src);
  const cache = new Map(), pending = new Map(), backgrounds = new WeakMap();
  let worker, workerUrl, busy = false, disabled = false, idle;

  // Isolated from the UI thread, no imports, storage or network.
  function run(code, weights) {
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const net = WebAssembly.instantiate(bytes(code)).then(({instance}) => {
      const api = instance.exports;
      new Uint8Array(api.memory.buffer, api.weights()).set(bytes(weights));
      return api;
    }).catch(()=>null);
    self.onmessage = async ({data:{rgba, w, h}}) => {
      try {
        const api = await net;
        new Uint8Array(api.memory.buffer, api.input(), rgba.length).set(rgba);
        const pos = api.render(w,h);
        if (!pos) throw Error();
        const pixels = new Uint8ClampedArray(api.memory.buffer,pos,w*h*36).slice();
        self.postMessage(pixels,[pixels.buffer]);
      } catch { self.postMessage(null); }
    };
  }
  function stop() {
    if (worker) worker.terminate();
    worker = null;
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    workerUrl = null;
  }
  function render(img) {
    const w=img.naturalWidth, h=img.naturalHeight;
    if (!w || !h || Math.max(w,h)>640) return null;
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    const rgba = ctx.getImageData(0,0,w,h).data;
    if (!worker) {
      const js = '(' + run.toString() + ')("@@DETAIL_CODE@@","@@DETAIL_WEIGHTS@@")';
      // WebKit can still be fetching the script after the constructor returns.
      workerUrl = URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
      worker = new Worker(workerUrl);
    }
    return new Promise((resolve,reject) => {
      const deadline=setTimeout(()=>reject(Error()),12000);
      worker.onerror = e => { clearTimeout(deadline); e.preventDefault(); reject(Error()); };
      worker.onmessage = ({data}) => {
        clearTimeout(deadline);
        worker.onmessage = worker.onerror = null;
        if (!data) return reject(Error());
        try {
          canvas.width=w*3; canvas.height=h*3;
          ctx.putImageData(new ImageData(data,w*3,h*3),0,0);
          // Safari falls back to lossless PNG if WebP encoding isn't available.
          canvas.toBlob(blob => {
            if (!blob) return resolve(null);
            // Each live view can outlast the cache (a long feed, app switch,
            // or device rotation). A data URL lives exactly as long as its users.
            const reader=new FileReader();
            reader.onload=()=>resolve({url:reader.result,w});
            reader.onerror=()=>resolve(null);
            reader.readAsDataURL(blob);
          }, 'image/webp', .96);
        } catch (e) { reject(e); }
      };
      worker.postMessage({rgba,w,h},[rgba.buffer]);
    });
  }
  function current(el,src) {
    return el.isConnected && (el instanceof HTMLImageElement ?
      el.getAttribute('src')===src && !el.srcset : backgrounds.get(el)===src);
  }
  function display(el,src,hd) {
    if (!hd || !current(el,src)) return;
    if (el instanceof HTMLImageElement) {
      // Preserve intrinsic CSS size, original src, object-fit, gestures and crop.
      // The evidence filmstrip reuses one image for several different files.
      const watch = new MutationObserver(() => {
        if (el.getAttribute('src')===src) return;
        watch.disconnect();
        el.removeAttribute('sizes');
        el.removeAttribute('srcset');
      });
      watch.observe(el,{attributes:true,attributeFilter:['src']});
      el.sizes=hd.w+'px';
      el.srcset=hd.url+' '+(hd.w*3)+'w';
    } else {
      el.style.backgroundImage='url("'+hd.url+'"), url("'+src+'")';
    }
  }
  async function pump() {
    if (busy || disabled) return;
    busy=true;
    clearTimeout(idle);
    try {
      while (pending.size) {
        const [el,src]=pending.entries().next().value;
        pending.delete(el);
        if (!current(el,src)) continue;
        const rect=el.getBoundingClientRect();
        if (rect.right<=0 || rect.bottom<=0 || rect.left>=innerWidth || rect.top>=innerHeight) continue;
        if (!cache.has(src)) {
          let img=el;
          if (!(el instanceof HTMLImageElement)) {
            img=new Image(); img.src=src;
            try { await img.decode(); } catch { continue; }
            if (!current(el,src)) continue;
          }
          cache.set(src,await render(img));
          if (cache.size>5) cache.delete(cache.keys().next().value);
        }
        display(el,src,cache.get(src));
      }
    } catch {
      stop(); disabled=true; pending.clear();
    } finally {
      busy=false;
      idle=setTimeout(stop,15000);
    }
  }
  function queue(el,src) {
    if (disabled || !bundled(src)) return;
    if (cache.has(src)) return display(el,src,cache.get(src));
    pending.set(el,src);
    pump();
  }
  const visible = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) {
        pending.delete(target);
        if (!target.isConnected) visible.unobserve(target);
        continue;
      }
      if (target.clientWidth>=160 || target.clientHeight>=200) queue(target,target.getAttribute('src'));
    }
  });
  document.addEventListener('load',e => {
    const img=e.target;
    if (!(img instanceof HTMLImageElement) || !bundled(img.getAttribute('src'))) return;
    if (img.srcset) { visible.unobserve(img); return; }
    if (img.naturalWidth<=640 && img.naturalHeight<=640 && (img.clientWidth>=160 || img.clientHeight>=200)) visible.observe(img);
  },true);
  // Story slides and wallpaper use cover backgrounds rather than img elements.
  window.NS.detailBackground = (el,src) => {
    backgrounds.set(el,src);
    queue(el,src);
  };
})();
