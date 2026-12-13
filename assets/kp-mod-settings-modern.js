// kp-mod-settings-modern.js — menü + főmenü tilalmi kártya, beállítás duplikáció nélkül
(function(){
'use strict';
if(window.KP_MOD_SETTINGS_MODERN_V6)return;
window.KP_MOD_SETTINGS_MODERN_V6=true;

var REPO_RAW='https://raw.githubusercontent.com/kodika91/Horg-sz-napl-/main/assets/tilalom.json';
var banCache=null,banSignature='';
var patchTimer=null;

function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function isActive(tol,ig){var n=new Date(),md=(n.getMonth()+1)*100+n.getDate(),a=String(tol||'').split('-'),b=String(ig||'').split('-'),aa=(+a[0])*100+(+a[1]),bb=(+b[0])*100+(+b[1]);if(!aa||!bb)return false;return aa<=bb?(md>=aa&&md<=bb):(md>=aa||md<=bb)}
function key(v){return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')}
function formatRange(x){var m=['Jan.','Febr.','Már.','Ápr.','Máj.','Jún.','Júl.','Aug.','Szept.','Okt.','Nov.','Dec.'],a=String(x.tol).split('-'),b=String(x.ig).split('-');return (m[+a[0]-1]||'')+' '+(+a[1])+' – '+(m[+b[0]-1]||'')+' '+(+b[1])}
function loadBan(cb){if(banCache){cb(banCache);return;}fetch('assets/tilalom.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).catch(function(){return fetch(REPO_RAW,{cache:'no-store'}).then(function(r){return r.json()})}).then(function(d){banCache=Array.isArray(d)?d:[];cb(banCache)}).catch(function(){banCache=[];cb([])})}
window.currentBanState=function(f){var id=key(f&&f.id),nm=key(f&&(f.name||f.nev||f.hu||f.label));var hit=(banCache||[]).find(function(x){return key(x.id)===id||key(x.nev)===nm||key(x.nev)===id});return !!(hit&&isActive(hit.tol,hit.ig))};
function banCard(x){var img=(Array.isArray(x.kep)?x.kep[0]:x.kep)||'';return '<div class="kps-ban-card">'+(img?'<img src="'+esc(img)+'" alt="">':'<span>🐟</span>')+'<div><b>'+esc(x.nev)+'</b><em>'+esc(formatRange(x))+'</em></div></div>'}
function activeBanHtml(active){return active.length?'<div class="kps-home-ban"><b>⚠️ Aktív tilalom alatt lévő halfajok</b><div class="kps-home-ban-list">'+active.map(banCard).join('')+'</div></div>':'<div class="kps-home-ban"><b>✅ Nincs aktív tilalom alatt lévő halfaj</b><span>Az adatbázis alapján jelenleg nincs megjeleníthető aktív tilalom.</span></div>'}
function findHomeBanCard(){var cards=Array.from(document.querySelectorAll('#page-home .kph-card'));return cards.find(function(c){return ((c.querySelector('h3')||{}).textContent||'').toLowerCase().indexOf('tilalom')>-1})||document.querySelector('#page-home .kph-card.bans')}
function patchHomeBan(force){loadBan(function(list){var active=list.filter(function(x){return isActive(x.tol,x.ig)}),sig=active.map(function(x){return x.id+':'+x.tol+'-'+x.ig}).join('|');var card=findHomeBanCard();if(!card)return;if(!force&&sig===banSignature&&card.querySelector('.kps-home-ban'))return;banSignature=sig;var h=card.querySelector('h3')||document.createElement('h3');h.textContent='Aktuális tilalom alatt álló halak';if(!h.parentNode)card.prepend(h);Array.from(card.children).forEach(function(ch){if(ch!==h)ch.remove()});card.insertAdjacentHTML('beforeend',activeBanHtml(active));})}
function scheduleBanPatch(force){clearTimeout(patchTimer);patchTimer=setTimeout(function(){patchHomeBan(!!force)},120)}
function addCss(){if(document.getElementById('kps-css-v6'))return;var s=document.createElement('style');s.id='kps-css-v6';s.textContent='\
.kps-home-ban-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.kps-ban-card{display:grid;grid-template-columns:58px 1fr;gap:10px;text-align:left;align-items:center;border:1px solid rgba(255,105,105,.22);background:rgba(255,105,105,.08);border-radius:14px;padding:8px;color:#f5f8ff}.kps-ban-card img,.kps-ban-card span{width:58px;height:46px;object-fit:cover;border-radius:10px;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}.kps-ban-card b{display:block;color:#f5f8ff}.kps-ban-card em{display:block;color:#ffb1a7;font-size:12px;font-style:normal;margin-top:3px}.kps-home-ban{width:100%;display:flex;flex-direction:column;gap:6px}.kps-home-ban>b{color:#ffaaa0}.kpl-sync{display:none!important}@media(max-width:820px){.kps-home-ban-list{grid-template-columns:1fr}}';document.head.appendChild(s)}
function ensureSettingsPage(){var p=document.getElementById('page-settings');if(!p){p=document.createElement('div');p.id='page-settings';p.className='page';(document.querySelector('.page-content')||document.body).appendChild(p)}return p}
function wrapShow(){var old=window.showPage;if(typeof old==='function'&&!old.__kpSettingsModernV6){window.showPage=function(id,el){ensureSettingsPage();var r=old.apply(this,arguments);setTimeout(function(){scheduleBanPatch(true)},160);return r};window.showPage.__kpSettingsModernV6=true}}
function observeHome(){var page=document.getElementById('page-home');if(!page||page.__kpBanObserved)return;page.__kpBanObserved=true;try{new MutationObserver(function(){scheduleBanPatch(false)}).observe(page,{childList:true,subtree:false})}catch(e){}}
function boot(){addCss();ensureSettingsPage();wrapShow();observeHome();scheduleBanPatch(true)}
setTimeout(boot,250);setTimeout(boot,900);setTimeout(boot,1800);setTimeout(function(){scheduleBanPatch(true)},3200);
})();