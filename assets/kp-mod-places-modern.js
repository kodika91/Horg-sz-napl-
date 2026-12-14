// kp-mod-places-modern.js — Helyek oldal modern térképes nézete
(function(){
'use strict';
if(window.KP_MOD_PLACES_MODERN_V4)return;
window.KP_MOD_PLACES_MODERN_V4=true;

var state={selected:null,q:'',type:'all',quick:'all'};
var lastSignature='',map=null,markers=[];
var fallbackPhotos=[
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80'
];

function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function js(v){return String(v==null?'':v).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,' ')}
function arr(v){return Array.isArray(v)?v:[]}
function num(v){var x=Number(v);return Number.isFinite(x)?x:0}
function getDb(){try{return typeof getDB==='function'?getDB():JSON.parse(localStorage.getItem(window.DB_KEY||'horgaszpro_v0230')||'{}')}catch(e){return {}}}
function saveDb(d){try{if(typeof saveDB==='function')saveDB(d);else localStorage.setItem(window.DB_KEY||'horgaszpro_v0230',JSON.stringify(d));try{if(typeof renderSpotFinder==='function')renderSpotFinder()}catch(_){}}catch(e){console.warn('[places-modern]',e)}}
function toast(m){try{typeof showToast==='function'?showToast(m):console.log('[places-modern]',m)}catch(e){}}
function typeOf(p){return p.type||p.waterType||p.kind||'Hely'}
// Semleges vízparti csempe (nem tengerpart), ha nincs saját és nincs környékbeli kép.
// Zárójel-mentes (a CSS url(...) miatt) semleges vízparti csempe.
var NEUTRAL='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="184"><rect width="260" height="184" fill="#0e3a34"/><rect width="260" height="92" fill="#134b42"/><text x="130" y="104" font-family="sans-serif" font-size="42" fill="#3a8f7e" text-anchor="middle">🎣</text></svg>');
// GPS-alapú környékbeli kép a hely saját koordinátája alapján (Wikimedia Commons), 7 nap cache.
var geoCache=(function(){try{return JSON.parse(localStorage.getItem('kpl_geo_img')||'{}')}catch(e){return {}}})();
var geoBusy=false;
function geoImg(p){
  var lat=num(p.lat),lon=num(p.lon);
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||(lat===0&&lon===0))return '';
  var k=lat.toFixed(3)+','+lon.toFixed(3),hit=geoCache[k];
  if(hit&&hit.url!=null&&(Date.now()-hit.ts)<7*864e5)return hit.url==='none'?'':hit.url;
  if(!geoBusy){
    geoBusy=true;
    var u='https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord='+encodeURIComponent(lat+'|'+lon)+'&ggsradius=8000&ggslimit=20&ggsnamespace=6&prop=imageinfo&iiprop=url%7Csize&iiurlwidth=900';
    fetch(u).then(function(r){return r.json()}).then(function(j){
      geoBusy=false;
      var pages=(j&&j.query&&j.query.pages)||{};
      var urls=Object.keys(pages).map(function(kk){var ii=pages[kk].imageinfo;return ii&&ii[0]}).filter(Boolean)
        .filter(function(ii){var t=ii.thumburl||'';return /\.jpe?g$/i.test(t)&&ii.width>=800&&ii.width>ii.height&&!/[()\s'"]/.test(t);})
        .map(function(ii){return ii.thumburl});
      geoCache[k]={url:urls[0]||'none',ts:Date.now()};
      try{localStorage.setItem('kpl_geo_img',JSON.stringify(geoCache))}catch(e){}
      lastSignature='';render();
    }).catch(function(){geoBusy=false});
  }
  return '';
}
// Saját feltöltött fotó elsődleges; ha nincs, környékbeli GPS-kép; végül semleges csempe.
function placePhoto(p,i){var ps=arr(p.photos);var own=(ps[0]&&(ps[0].data||ps[0].url))||p.coverImage||p.photo||p.image;if(own)return own;return placePhotos(p)[0]||'assets/alkony.webp';}
function distanceKm(a,b,c,d){if(!Number.isFinite(a)||!Number.isFinite(b)||!Number.isFinite(c)||!Number.isFinite(d))return null;var R=6371,r=Math.PI/180,dLat=(c-a)*r,dLon=(d-b)*r,x=Math.sin(dLat/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dLon/2)**2;return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
function sessionsFor(name){var d=getDb();return arr(d.sessions).filter(function(s){var text=[s.location,s.locationName,s.spotName,s.water].join(' ').toLowerCase();return name&&text.indexOf(String(name).toLowerCase())>-1})}
function newestDate(p){return p.last||p.updatedAt||p.createdAt||''}
function placeKey(prefix,p){return prefix+':'+String(p.id||p.name||p.gps||Math.random()).slice(0,160)}
function placePhotos(p){return arr(p.photos).map(function(x){return (x&&(x.data||x.url))||x}).filter(function(x){return typeof x==='string'&&x})}
function topFish(p){var tally={};sessionsFor(p.name).forEach(function(s){arr(s.catches).forEach(function(c){var name=c.fish||c.name||c.species;if(!name)return;tally[name]=(tally[name]||0)+num(c.count||1)})});return Object.keys(tally).map(function(k){return {fish:k,count:tally[k]}}).sort(function(a,b){return b.count-a.count}).slice(0,3)}
function lastCatchDate(p){var best='';sessionsFor(p.name).forEach(function(s){if(arr(s.catches).length||num(s.catchCount)>0){var d=s.date||s.startDate||s.createdAt||'';if(String(d)>String(best))best=d}});return best}
function ratingHtml(p,prefix){return p.rating!=null&&p.rating!==''?(prefix||'')+'⭐ '+esc(p.rating):''}
function topFishHtml(p){var tf=topFish(p);if(!tf.length)return '<div class="kpl-fish-row"><span>—</span><b>Nincs rögzített fogás ezen a helyen.</b><em></em></div>';return tf.map(function(t){return '<div class="kpl-fish-row"><span>🐟</span><b>'+esc(t.fish)+'</b><em>'+t.count+' db</em></div>'}).join('')}
function photosHtml(p){var pics=placePhotos(p);if(!pics.length)return '<div class="kpl-section-title">FOTÓK</div><p>Ehhez a helyhez még nincs feltöltött fotó.</p>';var shown=pics.slice(0,4),extra=pics.length-shown.length;return '<div class="kpl-section-title">FOTÓK</div><div class="kpl-photos">'+shown.map(function(x){return '<img src="'+esc(x)+'" alt="">'}).join('')+(extra>0?'<span>+'+extra+'</span>':'')+'</div>'}

function places(){
  var d=getDb(),out=[],seen={};
  arr(d.locations).forEach(function(l){
    if(!l||l.fromSpotFinder)return;
    var key=placeKey('loc',l);if(seen[key])return;seen[key]=1;
    out.push(Object.assign({},l,{_key:key,_source:'location'}));
  });
  arr(d.scoutSpots).forEach(function(s){
    if(!s)return;
    var key=placeKey('spot',s);if(seen[key])return;seen[key]=1;
    out.push(Object.assign({},s,{_key:key,_source:'spot',type:s.type||'Helykereső'}));
  });
  out.forEach(function(p,i){
    var ss=sessionsFor(p.name);
    if(!p.catchCount)p.catchCount=ss.reduce(function(a,s){return a+num(s.catchCount||arr(s.catches).length)},0);
    if(!p.totalWeight)p.totalWeight=ss.reduce(function(a,s){return a+num(s.totalWeight||s.weight)},0);
    if(!p.sessions)p.sessions=ss.length;
    p._idx=i;p._dist=distanceKm(num(window.lat),num(window.lon),num(p.lat),num(p.lon));
    p._createdMs=Date.parse(p.createdAt||p.updatedAt||'')||0;
  });
  return out.sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''),'hu')});
}

function filtered(list){
  var q=state.q.toLowerCase(),now=Date.now();
  var res=list.filter(function(p){
    var hay=[p.name,p.note,p.description,p.settlement,p.county,p.gps,typeOf(p)].join(' ').toLowerCase();
    if(q&&hay.indexOf(q)<0)return false;
    if(state.type!=='all'&&String(typeOf(p)).toLowerCase().indexOf(state.type)<0)return false;
    if(state.quick==='fav'&&!p.favorite)return false;
    if(state.quick==='near'&&(p._dist==null||p._dist>50))return false;
    if(state.quick==='success'&&num(p.catchCount)<=0)return false;
    if(state.quick==='new'&&p._createdMs<now-1000*60*60*24*45)return false;
    if(state.quick==='archive'&&p._createdMs>=now-1000*60*60*24*365)return false;
    return true;
  });
  if(state.quick==='near')res.sort(function(a,b){return (a._dist==null?99999:a._dist)-(b._dist==null?99999:b._dist)});
  if(state.quick==='new')res.sort(function(a,b){return b._createdMs-a._createdMs});
  return res;
}

function deletePlace(key){
  var p=places().find(function(x){return x._key===key});
  if(!p)return toast('Nem találom a törlendő helyet.');
  if(!confirm('Törlöd ezt a helyet?'))return;
  var d=getDb();
  if(p._source==='spot'){
    d.scoutSpots=arr(d.scoutSpots).filter(function(x){return String(x.id||x.name)!==String(p.id||p.name)});
    d.locations=arr(d.locations).filter(function(x){return String(x.id)!==String('sfloc_'+p.id)&&String(x.name)!==String(p.name)});
  }else{
    d.locations=arr(d.locations).filter(function(x){return String(x.id||x.name)!==String(p.id||p.name)});
  }
  saveDb(d);state.selected=null;lastSignature='';render();toast('Hely törölve.');
}
window.KP_DELETE_PLACE=deletePlace;

function syncPanel(){return '<div class="kpl-label">GITHUB SZINKRON</div><div class="kpl-sync"><button data-gh="save"><i class="ti ti-cloud-upload"></i> GitHub mentés</button><button data-gh="restore"><i class="ti ti-cloud-download"></i> Visszatöltés</button><button data-gh="settings"><i class="ti ti-settings"></i> API beállítás</button></div>'}
function addCss(){
  if(document.getElementById('kpl-css-v4'))return;
  var s=document.createElement('style');s.id='kpl-css-v4';s.textContent='\
.kpl{display:grid;grid-template-columns:280px minmax(0,1fr)330px;gap:24px;color:#f5f8ff}.kpl-panel,.kpl-detail{background:rgba(23,37,62,.82);border:1px solid rgba(162,192,241,.16);border-radius:22px;box-shadow:0 24px 70px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.04);padding:18px}.kpl-left,.kpl-detail{position:sticky;top:86px;height:calc(100vh - 108px);overflow:auto}.kpl h1{font-size:30px;margin:6px 0}.kpl-sub{color:rgba(224,235,255,.72);margin:0 0 18px}.kpl-label{font-size:12px;color:rgba(224,235,255,.62);font-weight:900;letter-spacing:.08em;margin:18px 0 10px}.kpl-search{width:100%;height:42px;background:#17253e;border:1px solid rgba(162,192,241,.24);border-radius:14px;color:#f5f8ff;padding:0 14px}.kpl-search::placeholder{color:rgba(244,255,249,.56)}.kpl-type-row,.kpl-rating,.kpl-tabs{display:flex;gap:8px;flex-wrap:wrap}.kpl-type,.kpl-chip,.kpl-tab{border:1px solid rgba(162,192,241,.16);background:rgba(255,255,255,.06);color:#eaf1ff;border-radius:12px;padding:10px 12px;font-weight:800}.kpl-type.active,.kpl-chip.active,.kpl-tab.active{background:linear-gradient(135deg,rgba(255,144,61,.24),rgba(255,180,99,.12));border-color:rgba(255,144,61,.34);color:#ffcc99}.kpl-range{width:100%;accent-color:#ff963f}.kpl-reset,.kpl-export{width:100%;padding:13px;border-radius:14px;background:rgba(35,201,160,.18);color:#ffcc99;border:1px solid rgba(255,144,61,.20);font-weight:900}.kpl-quick button,.kpl-sync button{width:100%;margin:6px 0;text-align:left;padding:13px;border-radius:14px;background:rgba(255,255,255,.07);color:#eaf1ff;border:1px solid rgba(162,192,241,.13);font-weight:800}.kpl-quick button.active{background:rgba(35,201,160,.24);border-color:rgba(255,144,61,.32);color:#ffcc99}.kpl-sync button{background:rgba(255,180,99,.09)}.kpl-foot{position:static;margin-top:18px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:center;color:rgba(224,235,255,.72);font-size:13px}.kpl-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px}.kpl-stat{background:rgba(23,37,62,.82);border:1px solid rgba(162,192,241,.16);border-radius:17px;padding:16px;min-height:94px}.kpl-stat small{color:rgba(224,235,255,.58);font-size:11px;font-weight:900}.kpl-stat b{display:block;font-size:25px;margin:8px 0 3px}.kpl-stat span{color:rgba(224,235,255,.68);font-size:12px}.kpl-map-wrap{height:280px;border-radius:18px;overflow:hidden;border:1px solid rgba(162,192,241,.18);position:relative;margin-bottom:14px;background:rgba(23,37,62,.72)}#kpl-map{height:100%;width:100%;background:#092724}.kpl-map-search{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:500;background:rgba(13,23,42,.88);border:1px solid rgba(162,192,241,.18);color:#f5f8ff;border-radius:13px;padding:11px 18px;min-width:250px}.kpl-map-ctrl{position:absolute;right:14px;bottom:14px;z-index:500;display:flex;flex-direction:column;gap:7px}.kpl-map-ctrl button{width:38px;height:38px;border-radius:10px;border:1px solid rgba(162,192,241,.16);background:rgba(13,23,42,.88);color:#fff;font-size:20px}.kpl-marker{width:28px;height:28px;border-radius:50% 50% 50% 8px;transform:rotate(-45deg);background:#16c7ad;border:2px solid rgba(255,255,255,.9);box-shadow:0 0 22px rgba(22,199,173,.45)}.kpl-marker span{display:block;transform:rotate(45deg);text-align:center;line-height:24px;font-size:13px}.kpl-marker.fav{background:#ffce3a}.kpl-place-list{display:flex;flex-direction:column;gap:9px}.kpl-place{display:grid;grid-template-columns:130px 1fr 210px 42px;gap:12px;align-items:center;background:rgba(23,37,62,.72);border:1px solid rgba(162,192,241,.13);border-radius:15px;overflow:hidden;min-height:92px;cursor:pointer}.kpl-place.active{border-color:#ff963f;box-shadow:0 0 0 1px rgba(255,144,61,.32),0 0 40px rgba(255,144,61,.13)}.kpl-place img{width:130px;height:92px;object-fit:cover}.kpl-place h3{font-size:16px;margin:0 0 4px}.kpl-place p,.kpl-meta,.kpl-last{color:rgba(224,235,255,.70);font-size:12px}.kpl-meta{display:flex;gap:12px;flex-wrap:wrap;margin-top:8px}.kpl-badge{color:#91ffc0}.kpl-last{border-left:1px solid rgba(162,192,241,.10);padding-left:16px}.kpl-more{width:32px;height:32px;border-radius:10px;background:rgba(255,255,255,.07);color:#fff;border:0;margin-right:8px}.kpl-detail{padding:0;overflow:hidden}.kpl-detail-scroll{height:100%;overflow:auto;padding:0 16px 16px}.kpl-hero{height:172px;background-size:cover;background-position:center;position:relative}.kpl-detail-close{position:absolute;right:14px;top:12px;width:34px;height:34px;border-radius:50%;background:rgba(13,23,42,.65);border:1px solid rgba(255,255,255,.18);color:#fff;font-size:22px}.kpl-heart{position:absolute;right:16px;bottom:14px;width:38px;height:38px;border-radius:50%;background:rgba(255,80,100,.88);display:flex;align-items:center;justify-content:center}.kpl-detail h2{font-size:22px;margin:18px 0 4px}.kpl-detail p{color:rgba(224,235,255,.72);font-size:13px}.kpl-detail-row{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.kpl-pill{background:rgba(255,144,61,.10);border:1px solid rgba(255,144,61,.16);border-radius:12px;padding:8px 11px;color:#ffcc99;font-size:12px}.kpl-info{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:14px 0}.kpl-info div{background:rgba(255,255,255,.045);border:1px solid rgba(162,192,241,.10);border-radius:12px;padding:11px}.kpl-info small{display:block;color:rgba(224,235,255,.58);font-size:11px}.kpl-info b{display:block;margin-top:4px}.kpl-fish-row{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid rgba(162,192,241,.08)}.kpl-section-title{font-size:12px;margin:18px 0 9px;color:rgba(224,235,255,.66);font-weight:900}.kpl-photos{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.kpl-photos img,.kpl-photos span{height:56px;border-radius:9px;width:100%;object-fit:cover;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}.kpl-detail-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}.kpl-detail-actions button{padding:12px;border-radius:12px;background:rgba(255,255,255,.07);color:#fff;border:1px solid rgba(162,192,241,.13);font-weight:900}.kpl-detail-actions .danger{color:#ff8b8b;border-color:rgba(255,90,90,.22)}@media(max-width:1220px){.kpl{grid-template-columns:270px 1fr}.kpl-detail{display:none}.kpl-place{grid-template-columns:116px 1fr 150px 36px}.kpl-place img{width:116px}}@media(max-width:820px){.kpl{display:block}.kpl-left{position:relative;top:auto;height:auto;margin-bottom:14px}.kpl-stats{grid-template-columns:1fr 1fr}.kpl-place{grid-template-columns:96px 1fr}.kpl-place img{width:96px}.kpl-last,.kpl-more{display:none}.kpl-map-wrap{height:230px}}';
  document.head.appendChild(s);
}

function statHtml(list){var fav=list.filter(function(p){return p.favorite}).length,ok=list.filter(function(p){return num(p.catchCount)>0}).length,maxDist=list.reduce(function(a,p){return p._dist!=null?Math.max(a,p._dist):a},0);return '<section class="kpl-stats"><div class="kpl-stat"><small>ÖSSZES HELY</small><b>'+list.length+'</b><span>hely</span></div><div class="kpl-stat"><small>KEDVENC HELYEK</small><b>'+fav+'</b><span>hely</span></div><div class="kpl-stat"><small>SIKERES HELYEK</small><b>'+ok+'</b><span>hely</span></div><div class="kpl-stat"><small>LEGTÁVOLABBI HELY</small><b>'+(maxDist?Math.round(maxDist):'–')+' km</b><span>tőled</span></div></section>'}
function listCard(p,i){return '<article class="kpl-place '+(p._key===state.selected?'active':'')+'" data-key="'+esc(p._key)+'"><img src="'+esc(placePhoto(p,i))+'" alt=""><div><h3>'+esc(p.name||'Névtelen hely')+'</h3><p><i class="ti ti-map-pin"></i> '+esc(p.settlement||p.county||p.gps||'Horgászhely')+'</p><div class="kpl-meta"><span>'+esc(typeOf(p))+'</span><span>'+((p._dist!=null)?p._dist.toFixed(1)+' km':'GPS nélkül')+'</span>'+(ratingHtml(p)?'<span>'+ratingHtml(p)+'</span>':'')+'<span class="kpl-badge">'+(num(p.catchCount)>0?'Sikeres hely':'Mentett hely')+'</span></div></div><div class="kpl-last"><b>Legutóbbi fogás</b><br>'+(lastCatchDate(p)?new Date(lastCatchDate(p)).toLocaleDateString('hu-HU'):'Nincs fogás')+'<br>'+num(p.catchCount)+' fogás</div><button class="kpl-more" data-key="'+esc(p._key)+'">⋮</button></article>'}
function detail(p,i){if(!p)return '<aside class="kpl-detail"><div class="kpl-detail-scroll"><p>Válassz ki egy helyet.</p></div></aside>';return '<aside class="kpl-detail"><div class="kpl-hero" style="background-image:url('+esc(placePhoto(p,i))+')"><button class="kpl-detail-close">×</button><span class="kpl-heart">♡</span></div><div class="kpl-detail-scroll"><h2>'+esc(p.name||'Névtelen hely')+'</h2><p><i class="ti ti-map-pin"></i> '+esc(p.settlement||p.county||p.gps||'Horgászhely')+'</p><div class="kpl-detail-row"><span class="kpl-pill">'+esc(typeOf(p))+'</span><span class="kpl-pill">'+((p._dist!=null)?p._dist.toFixed(1)+' km tőled':'GPS nélkül')+'</span><span class="kpl-pill">'+(p.favorite?'Kedvenc hely':'Mentett hely')+'</span></div><div class="kpl-info"><div><small>Értékelés</small><b>'+(p.rating!=null&&p.rating!==''?'⭐ '+esc(p.rating):'–')+'</b></div><div><small>Státusz</small><b>'+(num(p.catchCount)>0?'Sikeres hely':'Mentett hely')+'</b></div><div><small>Összes fogás</small><b>'+num(p.catchCount)+' db</b></div><div><small>Összsúly</small><b>'+num(p.totalWeight).toLocaleString('hu-HU',{maximumFractionDigits:1})+' kg</b></div></div><div class="kpl-section-title">INFORMÁCIÓK</div><p>Víz típusa: '+esc(typeOf(p))+'<br>GPS koordináták: '+esc(p.gps||((p.lat&&p.lon)?Number(p.lat).toFixed(5)+', '+Number(p.lon).toFixed(5):'Nincs adat'))+'<br>Hozzáadva: '+(p.createdAt?new Date(p.createdAt).toLocaleDateString('hu-HU'):'–')+'</p><div class="kpl-section-title">LEGTÖBB FOGÁS</div>'+topFishHtml(p)+'<div class="kpl-section-title">JEGYZETEK</div><p>'+esc(p.note||p.description||'Ehhez a helyhez még nincs külön jegyzet rögzítve.')+'</p>'+photosHtml(p)+'<div class="kpl-detail-actions"><button onclick="window.spotFinderEdit&&spotFinderEdit(\''+js(p.id||'')+'\')"><i class="ti ti-pencil"></i> Szerkesztés</button><button class="danger" data-delete-place="'+esc(p._key)+'"><i class="ti ti-trash"></i> Törlés</button></div></div></aside>'}
function leftHtml(total){return '<aside class="kpl-left kpl-panel"><div class="kpl-label">HELYEK SZŰRÉSE</div><input id="kpl-q" class="kpl-search" value="'+esc(state.q)+'" placeholder="Keresés helyek között..."><div class="kpl-label">HELY TÍPUSA</div><div class="kpl-type-row"><button class="kpl-type '+(state.type==='all'?'active':'')+'" data-type="all">Mind</button><button class="kpl-type '+(state.type==='tó'?'active':'')+'" data-type="tó">Tó</button><button class="kpl-type '+(state.type==='folyó'?'active':'')+'" data-type="folyó">Folyó</button><button class="kpl-type '+(state.type==='csatorna'?'active':'')+'" data-type="csatorna">Csatorna</button></div><div class="kpl-label">TÁVOLSÁGOMTÓL <b style="float:right">50 km</b></div><input class="kpl-range" type="range" value="50"><div class="kpl-label">ÉRTÉKELÉS</div><div class="kpl-rating"><button class="kpl-chip active">Mind</button><button class="kpl-chip">⭐ 1+</button><button class="kpl-chip">⭐ 2+</button><button class="kpl-chip">⭐ 3+</button></div><button class="kpl-reset">Szűrők alaphelyzetbe állítása</button><div class="kpl-label">GYORS SZŰRŐK</div><div class="kpl-quick"><button data-quick="fav" class="'+(state.quick==='fav'?'active':'')+'">♡ Kedvenc helyeim</button><button data-quick="near" class="'+(state.quick==='near'?'active':'')+'">📍 Legközelebbi helyek</button><button data-quick="success" class="'+(state.quick==='success'?'active':'')+'">🏆 Sikeres helyeim</button><button data-quick="new" class="'+(state.quick==='new'?'active':'')+'">🆕 Újonnan hozzáadottak</button><button data-quick="archive" class="'+(state.quick==='archive'?'active':'')+'">🗓 Archív helyek</button></div>'+syncPanel()+'<div class="kpl-foot"><span>Találatok: '+total+' hely</span><button class="kpl-export">Exportálás</button></div></aside>'}
function mapHtml(){return '<div class="kpl-map-wrap"><div id="kpl-map"></div><div class="kpl-map-ctrl"><button data-map="zin">+</button><button data-map="zout">−</button><button data-map="gps">⌖</button></div></div>'}
function render(){var page=document.getElementById('page-spotfinder');if(!page||!page.classList.contains('active'))return;addCss();var all=places(),list=filtered(all);var sig=JSON.stringify([state,(getDb().sessions||[]).map(t=>t.mapPoints),all.map(function(p){return [p._key,p.name,p.lat,p.lon,p.catchCount,p.favorite,p.updatedAt,p.createdAt]}).slice(0,100)]);if(sig===lastSignature&&page.querySelector('.kpl'))return;lastSignature=sig;if(!state.selected&&list[0])state.selected=list[0]._key;var sel=list.find(function(p){return p._key===state.selected})||list[0];if(sel)state.selected=sel._key;if(map){try{map.remove()}catch(e){}map=null;markers=[]}page.innerHTML='<div class="kpl">'+leftHtml(list.length)+'<main><h1>Helyek</h1><p class="kpl-sub">Kezeld és fedezd fel horgászhelyeidet a térképen.</p><div class="lake-switch"><button data-view="map">Térkép</button><button data-view="list">Lista</button></div>'+mapHtml()+'<div class="kpl-tabs"><button data-quick="all" class="kpl-tab">Összes hely</button><button data-quick="fav" class="kpl-tab">Kedvencek</button></div><section class="kpl-place-list">'+(list.map(listCard).join('')||'<div class="kpl-panel">Még nincs mentett hely.</div>')+'</section>'+statHtml(list)+'</main>'+detail(sel,list.indexOf(sel))+'</div>';window.lakeFilters?.(page,'.kpl-left','Helyek keresése és szűrése');wire(page);
 const pane=page.querySelector('.kpl-map-wrap');
 function switchView(mode){
  page.dataset.mode=mode;pane.hidden=mode==='list';
  page.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===mode));
  if(!pane.hidden){if(!map)initMap(list,sel);else map.invalidateSize()}
 }
 page.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
 page.querySelectorAll('.kpl-tab').forEach(b=>b.classList.toggle('active',b.dataset.quick===state.quick));
 switchView(page.dataset.mode||'map');
 if(!list.length&&all.length)page.querySelector('.kpl-place-list div').textContent='Nincs találat a megadott szűrőkkel.'}
function initMap(list,sel){var el=document.getElementById('kpl-map');if(!el||typeof L==='undefined')return;var start=sel&&sel.lat&&sel.lon?[num(sel.lat),num(sel.lon)]:[47.95,21.38];map=L.map(el,{zoomControl:false}).setView(start,sel?11:8);const wind=window.weatherCache?.wind_direction_10m;
 if(Number.isFinite(wind)){
 const marker=L.control({position:'topleft'});
 marker.onAdd=()=>{const box=L.DomUtil.create('div','wind-marker');box.innerHTML='<b style="display:inline-block;transform:rotate('+(wind+180)+'deg)">↑</b> Szél · '+Math.round(wind)+'° felől';return box};marker.addTo(map);
 }
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 tiles.once('tileerror',()=>{if(el.isConnected&&!el.querySelector('.lake-map-warning'))el.insertAdjacentHTML('beforeend','<small class="lake-map-warning">A térkép egy része nem érhető el. A lista elérhető.</small>')});
 tiles.on('tileload',()=>el.querySelector('.lake-map-warning')?.remove());
 const bounds=new Set(list.map(p=>p.name));
 for(const trip of getDb().sessions||[])if(bounds.has(trip.location)){
  for(const point of trip.mapPoints||[]){
   if(!point.lat||!point.lon||point.type==='Horgászállás')continue;
   const pin=L.circleMarker([+point.lat,+point.lon],{radius:7,color:'#fff',fillColor:'#f6aa00',fillOpacity:1}).addTo(map);
   pin.bindPopup([point.name||point.type,trip.date,point.depth?point.depth+' m':'',point.bottom,point.note].filter(Boolean).map(esc).join('<br>'));
  }
 }
 list.forEach(function(p){if(!p.lat||!p.lon)return;var icon=L.divIcon({className:'',html:'<div class="kpl-marker '+(p.favorite?'fav':'')+'"><span>'+(p.favorite?'★':'⌖')+'</span></div>',iconSize:[30,30],iconAnchor:[15,28]});var m=L.marker([num(p.lat),num(p.lon)],{icon:icon}).addTo(map).bindPopup('<b>'+esc(p.name||'Hely')+'</b><br>'+esc(typeOf(p)));m.on('click',function(){state.selected=p._key;lastSignature='';render()});markers.push(m)});if(markers.length){try{map.fitBounds(L.featureGroup(markers).getBounds().pad(.18),{maxZoom:15})}catch(e){}}}
function wire(page){var q=document.getElementById('kpl-q');if(q)q.oninput=function(){state.q=q.value;lastSignature='';window.lakeSearch(q,render)};page.querySelectorAll('[data-type]').forEach(function(b){b.onclick=function(e){e.preventDefault();state.type=b.dataset.type||'all';lastSignature='';render()}});page.querySelectorAll('[data-quick]').forEach(function(b){b.onclick=function(e){e.preventDefault();state.quick=state.quick===b.dataset.quick?'all':b.dataset.quick;lastSignature='';render()}});var reset=page.querySelector('.kpl-reset');if(reset)reset.onclick=function(e){e.preventDefault();state.q='';state.type='all';state.quick='all';state.selected=null;lastSignature='';render()};page.querySelectorAll('.kpl-place').forEach(function(el){el.onclick=function(){state.selected=el.dataset.key;lastSignature='';render()}});page.querySelectorAll('.kpl-more').forEach(function(el){el.onclick=function(e){e.stopPropagation();state.selected=el.dataset.key;lastSignature='';render()}});var close=page.querySelector('.kpl-detail-close');if(close)close.onclick=function(e){e.preventDefault();state.selected=null;lastSignature='';render()};page.querySelectorAll('[data-delete-place]').forEach(function(b){b.onclick=function(e){e.preventDefault();e.stopPropagation();deletePlace(b.dataset.deletePlace)}});page.querySelectorAll('[data-gh]').forEach(function(b){b.onclick=function(e){e.preventDefault();var a=b.dataset.gh;if(a==='save'){if(typeof githubSyncNow==='function')githubSyncNow();else toast('A GitHub mentés modul nem töltődött be.')}else if(a==='restore'){if(typeof githubRestoreLatest==='function')githubRestoreLatest();else toast('A GitHub visszatöltés modul nem töltődött be.')}else{if(typeof showPage==='function')showPage('settings');else toast('GitHub API beállítás: token, repo és branch a beállításokban.')}}});page.querySelectorAll('[data-map="zin"]').forEach(function(b){b.onclick=function(){if(map)map.zoomIn()}});page.querySelectorAll('[data-map="zout"]').forEach(function(b){b.onclick=function(){if(map)map.zoomOut()}});page.querySelectorAll('[data-map="gps"]').forEach(function(b){b.onclick=function(){if(!navigator.geolocation)return toast('A GPS nem érhető el.');navigator.geolocation.getCurrentPosition(pos=>{window.lat=pos.coords.latitude;window.lon=pos.coords.longitude;map?.setView([window.lat,window.lon],13)},()=>toast('A GPS-hely nem elérhető.'))}})}
window.KP_RENDER_PLACES=render;var oldShow=window.showPage;if(typeof oldShow==='function'&&!oldShow.__kpPlacesModernV4){window.showPage=function(){var r=oldShow.apply(this,arguments);setTimeout(render,100);return r};window.showPage.__kpPlacesModernV4=true}
setTimeout(render,400);setTimeout(render,1200);setInterval(render,1800);
})();