// kp-mod-home-modern.js — Vízparti Napló modern főoldal
// v1 · külön UI réteg, meglévő adatok és mentés módosítása nélkül
(function(){
'use strict';
if(window.KP_MOD_HOME_MODERN_V1)return;
window.KP_MOD_HOME_MODERN_V1=true;

function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function arr(v){return Array.isArray(v)?v:[];}
function n(v){var x=Number(v);return Number.isFinite(x)?x:0;}
function db(){try{return typeof getDB==='function'?getDB():JSON.parse(localStorage.getItem(window.DB_KEY||'horgaszpro_v0230')||'{}')}catch(e){return {};}}
function today(){var d=new Date();return d.toLocaleDateString('hu-HU',{year:'numeric',month:'long',day:'numeric'});}
function weather(){return window.weatherCache||null;}
function forecast(){return arr(window.forecast24Cache);}
function place(){return (window.placeCache&&window.placeCache.name)||'Tiszavasvári környéke';}
function desc(code){try{return typeof wDesc==='function'?wDesc(code):'Változékony';}catch(e){return 'Változékony';}}
function icon(code,dt){try{return typeof wIcon==='function'?wIcon(code,dt||new Date()):'☀️';}catch(e){return '☀️';}}
function lastCatch(){var sessions=arr(db().sessions).slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''));});for(var i=0;i<sessions.length;i++){var s=sessions[i], cs=arr(s.catches);for(var j=cs.length-1;j>=0;j--){var c=cs[j];return {session:s,catch:c};}}return null;}
function activeSession(){var d=db();return arr(d.sessions).find(function(s){return s.status==='active';})||null;}
function moonPhase(date){var d=date||new Date();var lp=2551443;var now=d.getTime()/1000;var newMoon=new Date('2000-01-06T18:14:00Z').getTime()/1000;var phase=((now-newMoon)%lp)/lp;if(phase<0)phase+=1;var pct=Math.round(phase<.5?phase*200:(1-phase)*200);var label=phase<.03||phase>.97?'Újhold':phase<.25?'Növekvő hold':phase<.28?'Első negyed':phase<.50?'Növekvő hold':phase<.53?'Telihold':phase<.75?'Fogyó hold':phase<.78?'Utolsó negyed':'Fogyó hold';return{phase:phase,pct:pct,label:label};}
function moonNext(phase){var lp=29.530588;var toFull=(((0.5-phase)%1)+1)%1*lp;var toNew=(((1-phase)%1)+1)%1*lp;return{full:Math.max(0,Math.round(toFull)),neww:Math.max(0,Math.round(toNew))};}
function daylight(){var d=new Date(),m=d.getMonth()+1;var rise=m>=5&&m<=8?'05:12':m>=3&&m<=10?'06:05':'07:12';var set=m>=5&&m<=8?'20:31':m>=3&&m<=10?'19:10':'16:20';return{rise:rise,set:set};}
function pressureTrend(){var f=forecast().filter(function(x){return x&&x.pressure!=null;});if(f.length<2)return{delta:0,label:'stabil',cls:'stable'};var delta=n(f[Math.min(8,f.length-1)].pressure)-n(f[0].pressure);return{delta:delta,label:delta>1?'emelkedő':delta<-1?'csökkenő':'stabil',cls:delta>1?'up':delta<-1?'down':'stable'};}
function scoreHour(h){var temp=n(h.temp), wind=n(h.wind), pres=n(h.pressure), code=n(h.code);var score=55;if(temp>=16&&temp<=26)score+=14;else if(temp>=10&&temp<=30)score+=6;else score-=8;if(wind>=4&&wind<=18)score+=12;else if(wind>28)score-=16;if(code===0||code===1||code===2)score+=5;else if(code>=51&&code<=67)score-=7;else if(code>=80)score-=12;if(pres>=1008&&pres<=1020)score+=8;var hour=new Date(h.time).getHours();if(hour>=5&&hour<=9)score+=12;if(hour>=17&&hour<=21)score+=12;if(hour>=11&&hour<=15)score-=5;return Math.max(5,Math.min(98,Math.round(score)));}
function activity(){var w=weather();var f=forecast();var base=w?scoreHour({temp:w.temperature_2m,wind:w.wind_speed_10m,pressure:w.surface_pressure,code:w.weather_code,time:new Date()}):70;var pt=pressureTrend();if(pt.cls==='up')base+=5;if(pt.cls==='down')base-=6;return Math.max(5,Math.min(99,Math.round(base)));}
function bestPeriods(){var f=forecast().slice(0,24);if(!f.length){return[{t:'06:00 - 09:30',q:'Kiváló',s:88},{t:'18:00 - 21:30',q:'Jó',s:78}];}var scored=f.map(function(x){return{h:new Date(x.time).getHours(),s:scoreHour(x),x:x};});var morning=scored.filter(function(x){return x.h>=4&&x.h<=11}).sort(function(a,b){return b.s-a.s;})[0];var evening=scored.filter(function(x){return x.h>=16&&x.h<=23}).sort(function(a,b){return b.s-a.s;})[0];function block(o){if(!o)return{t:'–',q:'Nincs adat',s:0};var a=String(o.h).padStart(2,'0')+':00';var b=String(Math.min(23,o.h+3)).padStart(2,'0')+':30';return{t:a+' - '+b,q:o.s>=82?'Kiváló':o.s>=68?'Jó':o.s>=50?'Közepes':'Gyenge',s:o.s};}return[block(morning),block(evening)];}
function bannedFish(){try{if(!Array.isArray(FISH_DB)||typeof currentBanState!=='function')return[];return FISH_DB.filter(function(f){try{return currentBanState(f);}catch(e){return false;}}).slice(0,6);}catch(e){return[];}}
function twoDay(){var f=forecast();var days={};f.forEach(function(x){var d=new Date(x.time);var k=d.toLocaleDateString('sv-SE');if(!days[k])days[k]=[];days[k].push(x);});return Object.keys(days).map(function(k,i){var list=days[k];var hi=Math.max.apply(null,list.map(function(x){return n(x.temp);}));var lo=Math.min.apply(null,list.map(function(x){return n(x.temp);}));var mid=list[Math.floor(list.length/2)]||list[0]||{};return{label:new Date(k+'T12:00').toLocaleDateString('hu-HU',{weekday:'short'}),date:new Date(k).toLocaleDateString('hu-HU',{month:'long',day:'numeric'}),hi:hi,lo:lo,code:mid.code,wind:mid.wind,pressure:mid.pressure};});}
function forecastCards(){var f=forecast().slice(0,72);if(!f.length)return '<div class="kph-empty">Nincs óránkénti előrejelzés. Nyomj GPS frissítést.</div>';return f.map(function(x){var d=new Date(x.time);var p=pressureTrend();return '<div class="kph-hour"><small>'+d.toLocaleDateString('hu-HU',{weekday:'short'})+'</small><b>'+d.toLocaleTimeString('hu-HU',{hour:'2-digit',minute:'2-digit'})+'</b><div class="kph-hour-ico">'+icon(x.code,d)+'</div><strong>'+Math.round(n(x.temp))+'°</strong><span>'+esc(degDir(x.windDir))+' '+Math.round(n(x.wind))+' km/h</span><em>'+Math.round(n(x.pressure))+' hPa</em></div>';}).join('');}
function dayRows(){var d=twoDay();if(!d.length)return '<div class="kph-empty small">Nincs 2 napos adat.</div>';return d.map(function(x){return '<div class="kph-day-row"><div><b>'+x.label+'</b><span>'+x.date+'</span></div><div class="kph-day-icon">'+icon(x.code,new Date())+'</div><strong>'+Math.round(x.hi)+'°<small>'+Math.round(x.lo)+'°</small></strong><ul><li>↗ '+Math.round(n(x.wind))+' km/h</li><li>◌ '+Math.round(n(x.pressure))+' hPa</li></ul></div>';}).join('');}
function bannedHTML(){var list=bannedFish();if(!list.length)return '<div class="kph-ban-empty"><i class="ti ti-circle-check"></i><b>A tilalmakat a helyi horgászrendben ellenőrizd.</b></div>';return '<div class="kph-ban-list">'+list.map(function(f){return '<div><i class="ti ti-fish-off"></i><span>'+esc(f.name||'Halfaj')+'</span><small>Aktív tilalom</small></div>';}).join('')+'</div>';} 
function rateLabel(a){return a>=82?'Kiváló':a>=68?'Jó':a>=50?'Közepes':'Gyenge';}
function advancedText(a,p,w){var bits=[];bits.push('Aktivitás: '+rateLabel(a).toLowerCase()+'.');bits.push('Légnyomás: '+p.label+'.');if(w){bits.push('Szél: '+Math.round(n(w.wind_speed_10m))+' km/h.');bits.push('Érzet: '+Math.round(n(w.apparent_temperature))+'°C.');}return bits.join(' ');}
function clock(){
  const el=document.querySelector('#trip-clock');
  if(!el)return;
  const seconds=Math.floor((Date.now()-Number(el.dataset.start))/1000);
  el.textContent=Number.isFinite(seconds)&&seconds>=0?[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':'):'–';
}
function measure(v,unit){return v!=null&&v!==''&&Number.isFinite(+v)?Math.round(v)+unit:'–'}
function render(){
  const page=document.getElementById('page-home');
  const log=db(), trips=arr(log.sessions), act=activeSession(), recent=lastCatch();
  const data=act?[act]:trips;
  const count=data.reduce((a,t)=>a+n(t.catchCount),0);
  const kg=data.reduce((a,t)=>a+n(t.totalWeight),0);
  const record=data.reduce((a,t)=>arr(t.catches).reduce((m,c)=>Math.max(m,n(c.weight)),a),0);
  const weight=v=>v?v.toLocaleString('hu-HU',{maximumFractionDigits:3})+' kg':'–';
  const w=weather(),moon=moonPhase();
  const open=page.querySelector('details')?.open;
  const pic=recent?.catch.photo||FISH_DB.find(f=>f.name===recent?.catch.fish)?.img;
  const start=act?Date.parse(act.date+'T'+act.startTime):0;
  const placeName=act?.place?.name||act?.watertype||'';
  page.classList.add('kph-home');
  page.innerHTML=`
   <div class="lake-dash">
    <div class="lake-first">
     <button class="lake-cover" id="trip-open">
      <strong>${esc(act?.location||'Horgásznapló')}</strong>
      <span class="surface-temp">${w?measure(w.temperature_2m,' °C')+' · '+esc(desc(w.weather_code)):today()}</span>
      <span class="lake-chip">${act?'Aktív túra &nbsp; <span id="trip-clock" data-start="'+start+'"></span>':'Összes túra · '+trips.length}</span>
      <span class="lake-values">
       <span><b>${count} db</b>Fogás</span>
       <span><b>${weight(kg)}</b>Összsúly</span>
       <span><b>${weight(record)}</b>Legnagyobb</span>
      </span>
     </button>
     ${act?'<div class="shore-fast"><button data-sea="rods"><i class="ti ti-clock-play"></i>Botjaim</button><button data-sea="feed"><i class="ti ti-bowl"></i>Etetés</button><button data-sea="memo"><i class="ti ti-note"></i>Jegyzet</button></div>':''}
     <button id="lake-add"><i class="ti ti-circle-plus"></i>${act?'Fogás rögzítése':'Új túra indítása'}</button>
     ${act?'<div class="shore-fast"><button data-sea="log">Kapásnapló</button><button data-sea="end">Túra lezárása</button></div>':''}
    </div>
    <div class="lake-second">
     ${log.plans?.filter(x=>x.date>=new Date().toLocaleDateString('sv-SE')).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,1).map(p=>'<button class="recover-log" data-sea="plan">Következő túra · '+esc(p.water)+' · '+esc(p.date)+'</button>').join('')||''}
     ${!trips.length?'<button class="recover-log" data-go="github-sync"><i class="ti ti-cloud"></i> Korábbi napló betöltése <i class="ti ti-chevron-right"></i></button>':''}
     <button class="lake-weather" id="lake-forecast" aria-label="Időjárás részletei">
      <span><i class="ti ti-cloud"></i><b id="w-temp">${measure(w?.temperature_2m,'°C')}</b><small id="w-desc">${esc(w?desc(w.weather_code):'Időjárás')}</small></span>
      <span><i class="ti ti-wind"></i><b id="w-wind">${measure(w?.wind_speed_10m,' km/h')}</b><small>Szél</small></span>
      <span><i class="ti ti-gauge"></i><b id="w-pres">${measure(w?.pressure_msl??w?.surface_pressure,' hPa')}</b><small>Légnyomás</small></span>
     </button>
     <div class="lake-title"><b>Legutóbbi fogás</b><button data-go="sessions">Napló <i class="ti ti-chevron-right"></i></button></div>
     <button class="lake-recent" id="last-fish">
      ${typeof pic==='string'&&/^(data:image|https?:|blob:|assets)/.test(pic)?'<img alt="" onerror="this.hidden=true" src="'+esc(pic)+'">':'<i class="ti ti-fish"></i>'}
      <span><b>${esc(recent?.catch.fish|| (recent?'Fogás':'Még nincs fogás'))}</b>
      <small>${recent?esc([recent.catch.time,recent.catch.bait].filter(Boolean).join(' · ')||recent.session.date):'A rögzített halak itt jelennek meg.'}</small></span>
      <b>${recent?weight(n(recent.catch.weight)):''}</b><i class="ti ti-chevron-right"></i>
     </button>
     <details class="lake-info" ${open?'open':''}>
      <summary><i class="ti ti-cloud-sun"></i> 72 órás előrejelzés <i class="ti ti-chevron-down"></i></summary>
      <div id="kp-weather-refresh-indicator"></div>
      <p><span id="w-icon">${w?icon(w.weather_code,new Date()):''}</span> <span id="w-loc">${esc(w?place():'Nincs friss időjárási adat')}</span></p>
      <p>Páratartalom <span id="w-hum">${measure(w?.relative_humidity_2m,'%')}</span> · Hőérzet <span id="w-feel">${measure(w?.apparent_temperature,'°C')}</span></p>
      <button onclick="fetchWeather(true).catch(()=>{})"><i class="ti ti-current-location"></i> GPS és időjárás frissítése</button>
      <div id="forecast-grid">${forecastCards()}</div>${dayRows()}
      ${window.sunToday?'<p>Napkelte '+esc(sunToday.rise)+' · Napnyugta '+esc(sunToday.set)+'</p>':''}
      ${forecast().length>1?'<p>Légnyomás · '+pressureTrend().label+' · '+pressureTrend().delta.toFixed(1)+' hPa / 8 óra</p><div class="pressure-line">'+forecast().map(x=>'<i title="'+esc(x.time)+' · '+x.pressure+' hPa" style="height:'+(10+Math.min(85,Math.max(0,(x.pressure-Math.min(...forecast().map(y=>y.pressure)))*4)))+'%"></i>').join('')+'</div>':''}
      <p>${esc(moon.label)} · ${moon.pct}% · Telihold kb. ${moonNext(moon.phase).full} nap múlva</p>
      <button data-sea="insight">Mit javasol a naplóm?</button>
     </details>
     <button class="recover-log" data-sea="care"><i class="ti ti-fish"></i> Halvédelem és tilalmi idők ›</button>
     <button class="recover-log" data-sea="insight">Mit javasol a naplóm? ›</button><button class="kp-auto-backup" data-go="github-sync"></button>
    </div>
   </div>`;
  page.querySelector('#lake-add').onclick=()=>act?addActiveCatch(act.id):showPage('new-session');
  page.querySelector('#trip-open').onclick=()=>act?openSessionDetail(act.id):showPage('sessions');
  page.querySelector('#last-fish').onclick=()=>recent?openSessionDetail(recent.session.id):showPage('sessions');
  page.querySelector('#lake-forecast').onclick=()=>{
    const info=page.querySelector('details');
    info.open=!info.open;
    if(info.open)info.scrollIntoView({block:'nearest'});
  };
  if(localStorage.getItem('shore-order')==='fish')page.querySelector('#last-fish').after(page.querySelector('#lake-forecast'));
  clock();
  window.kpExtraSix?.backup();
}
window.updateHome=render;
render();
setInterval(clock,1000);
})();
