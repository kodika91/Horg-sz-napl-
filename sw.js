const CACHE = 'kp-naplo-20261214-6';
const FILES = [
  "./assets/fish/ponty.jpg","./assets/fish/amur.jpg","./assets/fish/deverkeszeg.jpg",
  "./assets/viz.js","./assets/viz.css","./assets/part.webp","./assets/ponty.webp",
  "./assets/marker-icon.png","./assets/marker-icon-2x.png","./assets/marker-shadow.png","./assets/leaflet.css","./assets/leaflet.js",
  "./index.html",
  "./manifest.webmanifest",
"./assets/jel.svg","./assets/alkony.css","./assets/navigation.js","./assets/alkony.webp","./assets/ikon.css","./assets/naplo.woff",
  "./assets/kp-mod-bait-photo-fix.css",
  "./assets/v1-image-manager-v18.css",
  "./assets/kp-premium-ui.css",
  "./assets/kp-mod-labels-uniform.css",
  "./assets/kp-mod-theme.js",
  "./assets/kp-mod-brand.js",
  "./assets/v1-image-manager-v18.js",
  "./assets/kp-v27-durable-image-archive.js",
  "./assets/kp-mod-photo-idb.js",
  "./assets/kp-mod-sync.js",
  "./assets/kp-mod-github-restore-button-fix.js",
  "./assets/kp-mod-mobile-layout-center-fix.js",
  "./assets/kp-mod-fish.js",
  "./assets/kp-mod-fish-images.js",
  "./assets/kp-mod-ui.js",
  "./assets/kp-mod-session.js",
  "./assets/kp-mod-catches-canonical.js",
  "./assets/kp-mod-spotfinder.js",
  "./assets/kp-mod-spotfinder-photo-backup.js",
  "./assets/kp-mod-spotfinder-nav.js",
  "./assets/kp-mod-spotfinder-map-nav-button.js",
  "./assets/kp-mod-spotfinder-nav-pagehide.js",
  "./assets/kp-mod-mobile-modal-scroll-fix.js",
  "./assets/kp-mod-bait-form-scroll-fix.js",
  "./assets/kp-mod-bait-form-image-upload-fix.js",
  "./assets/kp-mod-catch-bait-combo.js",
  "./assets/tilalom.json",
  "./assets/kp-mod-fish-detail-scroll-fix.js",
  "./assets/kp-mod-self-test.js",
  "./assets/kp-mod-settings-simple.js",
  "./assets/kp-mod-session-restore.js",
  "./assets/kp-mod-resize-image-fix.js",
  "./assets/kp-mod-setup-scroll-gear-select-fix.js",
  "./assets/kp-mod-statistics-modern.js",
  "./assets/kp-mod-statistics-modern-only.js",
  "./assets/kp-mod-statistics-form-fix.js",
  "./assets/kp-mod-gear-modern.js",
  "./assets/kp-mod-baits-modern.js",
  "./assets/kp-mod-home-modern.js",
  "./assets/kp-mod-home-layout-fix.js",
  "./assets/kp-mod-fish-auto-image.js",
  "./assets/kp-mod-journal-weather-fix.js",
  "./assets/kp-mod-journal-open-date-fix.js",
  "./assets/kp-mod-places-modern.js",
  "./assets/kp-mod-places-actions-fix.js",
  "./assets/kp-mod-places-actions-fix-v2.js",
  "./assets/kp-mod-map-modern-v3.js",
  "./assets/kp-mod-map-navigation-fix.js",
  "./assets/kp-mod-settings-modern.js",
  "./assets/kp-mod-stability-v2.js",
  "./assets/kp-mod-extra-six.js"
];
const paths = new Set(FILES.map(path => new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache =>
    Promise.all(FILES.map(async path=>{
      const url=new URL(path,self.registration.scope);
      url.searchParams.set('kiadas',CACHE);
      const response=await fetch(url,{cache:'reload'});
      if(!response.ok)throw Error(path);
      await cache.put(path,response);
    }))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>key!==CACHE && /^kp-(naplo-|(?:shell|runtime)-kp-sw-)/.test(key))
    .map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(req.mode==='navigate' && url.origin+url.pathname===self.registration.scope)url.pathname+='index.html';
  url.search='';
  if(!paths.has(url.href))return;
  event.respondWith(caches.open(CACHE).then(async cache=>
    (await cache.match(url.href)) || fetch(req)));
});
