/* Vízparti Napló • Parton */
(()=>{
'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const page=$('#page-shore'),banner=$('#shore-banner'),journal=$('#shore-journal');
const uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random();
const E=v=>escAttr(v??'').replace(/>/g,'&gt;').replace(/'/g,'&#39;');
const fmt=n=>Number(n||0).toLocaleString('hu-HU',{maximumFractionDigits:3});
const date=()=>new Date().toLocaleDateString('sv-SE'), now=()=>new Date().toTimeString().slice(0,5);
const read=(key,d=null)=>{try{return JSON.parse(localStorage.getItem('shore-'+key))??d}catch{return d}};
function write(key,x){try{localStorage.setItem('shore-'+key,JSON.stringify(x))}catch{showToast('Kevés a hely, a piszkozat mentése sikertelen.');return false}return true}
const button=(id,label,icon='',primary=false)=>`<button class="wave-action ${primary?'gold':''}" data-sea="${E(id)}">${icon?'<i class="ti ti-'+icon+'"></i>':''}${label}</button>`;
const lines=(...b)=>'<div class="wave-row">'+b.join('')+'</div>';
const panel=(...b)=>'<section class="sea-card">'+b.join('')+'</section>';
const input=(id,title,value='',type='text',extra='')=>`<label class="wave-field">${title}<input id="sea-${id}" type="${type}" value="${E(value)}" ${extra}></label>`;
const val=k=>$('#sea-'+k)?.value.trim()||'';
const choices=list=>[...new Set(list.filter(Boolean))].map(x=>'<option value="'+E(x)+'">'+E(x)+'</option>').join('');
const opt=(k,title,list)=>`<label class="wave-field">${title}<select id="sea-${k}">${choices(list)}</select></label>`;
const img=(src,alt='')=>src?`<img loading="lazy" src="${E(src)}" alt="${E(alt)}" onerror="this.hidden=true">`:'';
const fishImg=c=>img(c.photo||FISH_DB.find(f=>f.name===c.fish)?.img);
const active=d=>d.sessions.find(s=>s.status==='active'&&String(s.id)===String(d.activeSessionId))||d.sessions.find(s=>s.status==='active');
const list=d=>d.sessions.flatMap(s=>(s.catches||[]).map((c,i)=>({s,c,i}))).sort((a,b)=>(b.s.date+b.c.time).localeCompare(a.s.date+a.c.time));
const labels={'new-session':'Új túra',sessions:'Napló',stats:'Napló',gear:'Horgászláda',baits:'Csalik',fish:'Halfajok',spotfinder:'Helyek',locations:'Helyszínek',map:'Térkép',settings:'Beállítások',export:'Adatkezelés','github-sync':'Mentések','session-detail':'Túra','extra-six':'Tervezés',rods:'Botjaim',log:'Kapásnapló',gallery:'Fogásaim',records:'Rekordok',insight:'Elemzés',cost:'Költségeim',trash:'Kuka'};
let mode='',selection=0;
function header(){
 const id=$('.page.active')?.id.slice(5),name=id==='shore'?mode:id;
 document.body.dataset.shore=name||'';
 banner.textContent=labels[name]||'';
 journal.hidden=!['sessions','stats','gallery','records'].includes(name);
 all('#shore-journal button').forEach(b=>b.classList.toggle('chosen',(b.dataset.go||b.dataset.sea)===name));
 if(id==='shore'){
  const dest=journal.hidden?(['rods','log'].includes(mode)?'home':'more'):'sessions';
  all('#lake-tabs button').forEach(b=>b.dataset.go===dest?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 }
}
const watch=new MutationObserver(header);
all('.page').forEach(p=>watch.observe(p,{attributeFilter:['class']}));
for(const k of ['big','night']){
 const el=$('#'+k);el.checked=read(k,false);
 const apply=()=>document.body.classList.toggle('sea-'+k,el.checked);
 el.onchange=()=>{write(k,el.checked);apply()};apply();
}
$('#order').value=localStorage.getItem('shore-order')||'weather';
$('#order').onchange=e=>{localStorage.setItem('shore-order',e.target.value);updateHome()};
header();
function open(name){
 mode=name;showPage('shore');header();render();window.scrollTo(0,0);
}
function render(){
 const d=getDB(),s=active(d);
 if(['rods','log'].includes(mode)&&!s){
  page.innerHTML=panel('Indíts egy túrát a botok használatához.',button('start','Túra indítása','circle-plus',true));return;
 }
 page.innerHTML=({rods,log,gallery,records,insight,cost,trash}[mode])(d,s);
 if(mode==="insight"&&$("#advice"))advice();tick();
}
function modal(title,body,label,action){
 openDataModal(title,`<form id="sea-form">${body}<button class="wave-action gold">${label}</button></form>`);
 $('#sea-form').onsubmit=e=>{e.preventDefault();if(action()!==false){closeDataModal();if(page.classList.contains('active'))render()}};
}
function edit(id,action){
 const db=getDB(),s=active(db);
 if(!s||String(s.id)!==String(id)){showToast('A túra már nem aktív.');return false}
 action(s);s.updatedAt=new Date().toISOString();saveDB(db);updateHome();
 if(page.classList.contains('active'))render();
}
const cast=(s,n)=>s?.casts?.findLast(x=>x.rod===n&&!x.end);
window.shoreStop=s=>(s.casts||[]).forEach(x=>{if(!x.end)x.end=Date.now()});
function note(s,n,type,text){
 (s.rodLog??=[]).unshift({id:uid(),rod:n,at:Date.now(),time:now(),type,text,castId:cast(s,n)?.id});
}
function startCast(s,n,config,type){
 const t=Date.now(),last=cast(s,n);
 if(last)last.end=t;
 (s.casts??=[]).push({...config,id:uid(),rod:n,start:t,end:null});
 note(s,n,type,config.bait);
}
function configure(d,s,n){
 const current=cast(s,n)||s.casts?.findLast(x=>x.rod===n)||{};
 modal(n+'. bot · '+(current.start?'Csalicsere vagy új dobás':'Első dobás'),
 input('rod','Bot',current.name||'','text','list="rods-list" required')+'<datalist id="rods-list">'+choices(d.gear.filter(g=>g.cat==='bot').map(g=>g.name))+'</datalist>'+
 input('bait','Csali',current.bait,'text','list="bait-options" required')+
 input('dist','Távolság (m)',current.distance||s.distance,'number','min="0" step="any"')+
 input('method','Módszer',current.method||s.method)+input('timer','Újradobás jelzése (perc)',current.timer,'number','min="1" max="1440" placeholder="Opcionális"')+
 '<small>A jelzés nyitott appban működik. Lezárt képernyő után visszatéréskor látható.</small>',
 'Dobás indítása',()=>{
 if(!val('rod')||!val('bait'))return false;
 return edit(s.id,x=>startCast(x,n,{name:val('rod'),bait:val('bait'),distance:val('dist'),method:val('method'),timer:+val('timer')},current.bait&&current.bait!==val('bait')?'Csalicsere':'Dobás'));
 });
}
function rods(d,s){
 return lines(button('log','Kapásnapló','notebook'),button('feed','Etetés','bowl'))+
 [1,2].map(n=>{
 const r=cast(s,n),cs=s.catches.filter(c=>c.rod===n),miss=(s.rodLog||[]).filter(e=>e.rod===n&&['Üres kapás','Halvesztés'].includes(e.type)).length;
 const summary=`<h2><em>${n}</em> ${E(r?.name||n+'. bot')}</h2><p>${miss+cs.length} kapás · ${cs.reduce((a,c)=>a+(+c.count||1),0)} hal</p>`;
 if(!r)return panel(summary,button('config'+n,'Dobás indítása','circle-plus',true));
 return panel(summary,`<b>${E(r.bait)} ${r.distance?' · '+E(r.distance)+' m':''}</b><p data-timer="${r.start}" data-mins="${r.timer||0}"></p>`,
 lines(button('miss'+n,'Kapás','ripple'),button('fish'+n,'+ Fogás','',true)),
 lines(button('recast'+n,'Újradobás'),button('config'+n,'Csalicsere'),button('stop'+n,'Kiveszem')));
 }).join('')+button('home','Vissza a partra','arrow-left');
}
function tick(){
 all('[data-timer]').forEach(t=>{
 const sec=Math.max(0,Math.floor((Date.now()-t.dataset.timer)/1000));
 const due=+t.dataset.mins&&sec>=60*t.dataset.mins;
 t.textContent=(due?'Ideje újradobni · ':'Dobás óta ')+Math.floor(sec/60)+' perc '+sec%60+' mp';
 t.classList.toggle('due',!!due);
 });
 const s=$('#shore-alert');
 if(!s)return;
 const t=Date.now(),messages=[];
 for(const a of reminders)if(a.at<=t)messages.push(a.text);
 s.hidden=!messages.length;s.textContent=messages.join(' · ');
}
let reminders=[];
const alert=document.createElement('button');alert.id='shore-alert';alert.hidden=true;alert.dataset.sea='remind';banner.before(alert);
function schedule(){
 const s=active(getDB());reminders=[];
 if(s){
 for(const r of s.casts||[])if(!r.end&&r.timer)reminders.push({at:r.start+60000*r.timer,text:r.rod+'. bot · Újradobás'});
 if(s.feedDue)reminders.push({at:s.feedDue,text:'Etetési emlékeztető'});
 }
 if(mode==="insight"&&$("#advice"))advice();tick();
}
setInterval(tick,1000);document.addEventListener('visibilitychange',schedule);
const save=window.saveDB;
window.saveDB=function(...args){const result=save.apply(this,args);queueMicrotask(schedule);return result};
schedule();
function log(d,s){
 const rows=[...(s.rodLog||[]),...s.catches.map((c,i)=>({type:c.fish||'Fogás',rod:c.rod,text:[c.bait,c.weight?fmt(c.weight)+' kg':''].filter(Boolean).join(' · '),time:c.time,at:Date.parse(c.createdAt||s.date+'T'+c.time),i})),...(s.events||[]).filter(e=>e.type!=='Fogás').map(e=>({...e,text:e.title,at:Date.parse(e.createdAt||s.date+'T'+e.time)}))].sort((a,b)=>b.at-a.at);
 return lines(button('rods','Botjaim','clock'),button('memo','Jegyzet','note'))+
 '<input class="wave-search" placeholder="Keresés az eseményekben">'+(rows.map(e=>`<div class="wave-item" ${e.i!=null?'data-sea="edit'+e.i+'"':''}><b>${E(e.time||'–')}</b><span>${E(e.type)}<small>${e.rod?e.rod+'. bot · ':''}${E(e.text)}</small></span></div>`).join('')||panel('Még nincs esemény.'))+button('detail','Túra részletei','book');
}
window.shoreCatch=s=>{
 const n=+val('select'),r=cast(s,n);
 if(!r)return {};
 const same=r.bait===($('#ac-bait')?.value||'').trim();
 return {rod:n,rodName:r.name,castId:same?r.id:null,distance:r.distance,waitSeconds:same&&$('#ac-time').value===now()?Math.floor((Date.now()-r.start)/1000):null};
};
window.shoreForm=id=>{
 const s=getSessionById(id),root=$('#modal-body'),options=[1,2].filter(n=>cast(s,n));
 const buttons=['Ponty','Amur','Dévérkeszeg'].map(name=>`<button data-species="${name}">${fishImg({fish:name})}${name}</button>`).join('');
 root.insertAdjacentHTML('afterbegin',(options.length?'<label class="wave-field">Bot<select id="sea-select"><option value="">Bot nélkül</option>'+options.map(n=>`<option value="${n}">${n}. · ${E(cast(s,n).name)} · ${E(cast(s,n).bait)}</option>`).join('')+'</select></label>':'')+'<div class="wave-row species">'+buttons+'</div>');
 if(options.length){
 const sel=$('#sea-select');sel.value=options.includes(selection)?selection:'';
 sel.onchange=()=>{const r=cast(s,+sel.value);$('#ac-bait').value=r?.bait||'';$('#ac-method').value=r?.method||s.method||''};
 sel.onchange();
 }
 selection=0;
 all('[data-species]').forEach(b=>b.onclick=()=>{
 const field=$('#ac-fish');field.value=b.dataset.species;field.dispatchEvent(new Event('input',{bubbles:true}));
 all('[data-species]').forEach(x=>x.classList.toggle('chosen',b===x));
 });
 const more=document.createElement('details');more.className='trip-options';
 more.innerHTML='<summary>Módszer és megjegyzés</summary>';
 const footer=root.lastElementChild;footer.classList.add('catch-save');
 more.append($('#ac-method').closest('.form-group'),$('#ac-note').closest('.form-group'));
 root.querySelector('.catch-photo-wrap').before(more);
 offerDraft('catch-'+id,root);
};
function offerDraft(k,root){
 const draft=read(k);if(!draft)return;
 root.querySelector('.wave-draft')?.remove();
 const b=document.createElement('button');b.className='wave-action wave-draft';b.textContent='Piszkozat folytatása · '+draft.time;
 b.onclick=()=>{for(const [id,value] of Object.entries(draft.fields)){const el=document.getElementById(id);if(el&&root.contains(el)&&el.type!=='file')el.value=value}
 if(k==='trip'&&draft.items){catches=draft.items;renderCatches()}b.remove()};
 root.prepend(b);
}
window.shoreDraftClear=k=>localStorage.removeItem('shore-'+k);
document.addEventListener('input',e=>{
 const trip=e.target.closest('#page-new-session'),root=trip||e.target.closest('#modal-body');
 if(!root||(!trip&&!$('#ac-fish')))return;
 const fields={};root.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>{
 if(el.type!=='file'&&el.type!=='hidden'&&/^(ns-|ac-|sea-select)/.test(el.id))fields[el.id]=el.value;
 });
 write(trip?'trip':'catch-'+currentSessionDetailId,{fields,time:now(),items:trip?catches.map(c=>({...c,photo:''})):null});
});
window.shoreNew=()=>{
 const root=$('#page-new-session'),db=getDB(),loc=$('#ns-location');
 root.querySelector('.wave-quick')?.remove();
 const box=document.createElement('div');box.className='wave-quick';
 const places=[...db.locations].sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)).slice(0,3);
 box.innerHTML='<h2>Hol horgászol?</h2>'+places.map((l,i)=>`<button class="wave-action" data-place="${i}"><i class="ti ti-ripple"></i>${E(l.name)} ›</button>`).join('')+lines(button('gps','GPS-hely','current-location'),db.sessions.length?button('prior','Előző túra','refresh'):'');
 root.prepend(box);
 loc.oninput=()=>{if(loc.dataset.chosen){$('#ns-gps').value='';delete loc.dataset.chosen}};
 box.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{
 const l=places[+b.dataset.place];loc.value=l.name;loc.dataset.chosen=l.name;$('#ns-gps').value=l.gps||'';
 box.querySelectorAll('[data-place]').forEach(x=>x.classList.toggle('chosen',x===b));
 });
 offerDraft('trip',root);
};
function fishRow({s,c,i},record=false){
 return `<button class="wave-item" data-fish="${E(s.id)}" data-index="${i}">${fishImg(c)}<span>${E(c.fish||'Halfaj nélkül')}<small>${E(s.location)} · ${E(s.date)}<br>${E([c.rodName,c.bait].filter(Boolean).join(' · '))}</small></span><b>${!record&&c.count>1?c.count+' × ':''}${+c.weight?fmt(c.weight)+' kg':'–'} ›</b></button>`;
}
function gallery(d){
 return '<input class="wave-search" placeholder="Halfaj, csali, hely vagy dátum">'+(list(d).map(x=>fishRow(x)).join('')||panel('Még nincs elmentett fogás.'))+button('start','Túra hozzáadása','circle-plus',true);
}
function records(d){
 const best=new Map(),year=date().slice(0,4);
 for(const x of list(d))if(x.c.fish&&+x.c.weight>(+best.get(x.c.fish)?.c.weight||0))best.set(x.c.fish,x);
 const trips=d.sessions.filter(s=>s.date?.startsWith(year)),goal=d.goals?.filter(x=>x.year===year).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
 const count=trips.reduce((a,s)=>a+s.catchCount,0);
 const hours=trips.reduce((a,s)=>a+(Number(sessionDurationMinutes(s))||0),0)/60;
 const top=trips.sort((a,b)=>b.totalWeight-a.totalWeight)[0];
 return panel(`<h2>${year} · ${count} hal${goal?' / '+goal.count+' db':''}</h2><p>${fmt(Math.round(hours*10)/10)} óra a parton</p>`,top?'<p>Legnagyobb összfogás · '+E(top.location)+' · '+fmt(top.totalWeight)+' kg</p>':'',lines(button('goal','Éves cél','trophy'),button('annual','Évkönyv','camera')))+
 '<h2>Halfajonkénti rekordok</h2>'+([...best.values()].sort((a,b)=>b.c.weight-a.c.weight).map(x=>fishRow(x,true)).join('')||panel('A mérlegelt halak itt jelennek meg.'))+button('share','Rekordok megosztása','star');
}
function rank(rows){
 return [...rows].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>`<p class="sea-pair">${E(k)}<b>${v} db</b></p>`).join('')||'<p>Még nincs adat.</p>';
}
function insight(d,s){
 const waters=[...new Set(d.sessions.map(x=>x.location).filter(Boolean))];
 return opt('water','Helyszín',['Minden víz',...waters])+'<div id="advice"></div>';
}
function advice(){
 const d=getDB(),w=val('water');
 d.sessions=d.sessions.filter(s=>w==='Minden víz'||s.location===w);
 const allFish=list(d),by=new Map(),ts=Date.now();
 for(const s of d.sessions)for(const r of s.casts||[]){
 const sec=((r.end||(s.status==='active'?ts:r.start))-r.start)/1000;
 if(!(sec>0))continue;
 const row=by.get(r.bait)||{sec:0,fish:0};row.sec+=sec;
 row.fish+=s.catches.filter(c=>c.castId===r.id&&c.bait===r.bait).reduce((a,c)=>a+c.count,0);
 by.set(r.bait,row);
 }
 const rates=[...by].map(([bait,v])=>({bait,...v,rate:v.fish*3600/v.sec})).sort((a,b)=>b.rate-a.rate);
 const group=fn=>{const m=new Map();for(const {c,s} of allFish){const k=fn(c,s);if(k)m.set(k,(m.get(k)||0)+c.count)}return m};
 const bucket=(v,n,u)=>v!=null&&v!==''&&isFinite(+v)?Math.floor(v/n)*n+'–<'+(Math.floor(v/n)+1)*n+' '+u:'';
 const times=allFish.map(x=>x.c.waitSeconds).filter(x=>Number.isFinite(x)&&x>=0);
 const weather=window.weatherCache;
 const similar=d.sessions.filter(t=>weather&&weather.source!=='fallback'&&t.windSpeed!=null&&t.pressure!=null&&t.temp!=null&&Math.abs(t.temp-weather.temperature_2m)<=3&&Math.abs(t.pressure-weather.pressure_msl)<=5&&Math.abs(t.windSpeed-weather.wind_speed_10m)<=5);
 const match=similar.length>=5?panel('<h2>Hasonló időjárás</h2>','<p>'+similar.length+' túra · Hőmérséklet ±3 °C, légnyomás ±5 hPa, szél ±5 km/h a jelenlegi adatokhoz képest. Fogások csalinként</p>',rank(group((c,t)=>similar.includes(t)?c.bait:null))):panel('<h3>Hasonló időjárás</h3>',weather&&weather.source!=='fallback'?'Csak '+similar.length+' összehasonlítható túra van. Öt túrától látszik az összesítés.':'Frissítsd a helyi időjárást az összevetéshez.');
 const useful=rates.filter(x=>x.sec>=3600&&x.fish>0);
 const tip=d.sessions.length>=5&&useful.length>=2?'A legalább egy órát használt csalik közül a legjobb eddigi fogási arányt a következő adta: '+E(useful[0].bait)+'.':'Kevés az összehasonlítható adat. Legalább 5 túra és két, egyenként egy órán át használt, eredményes csali kell a javaslathoz.';
 $('#advice').innerHTML=panel('<h2>Mit javasol a naplóm?</h2>',tip,'<p>'+d.sessions.length+' túra · A múltbeli eredmény nem előrejelzés.</p>')+
 panel('<h2>Fogás botóránként</h2><small>Csak időzített dobások. A két bot ideje összeadódik.</small>',rates.map(r=>`<p class="sea-pair">${E(r.bait)}<b>${r.fish} db · ${Math.floor(r.sec/60)} perc · ${r.sec>=60?fmt(Math.round(r.rate*100)/100)+' db/óra':'1 perc alatt'}</b></p>`).join('')||'<p>Indíts dobást a Botjaim menüben.</p>',times.length?'<p>Dobástól fogásig átlagosan '+Math.round(times.reduce((a,b)=>a+b)/times.length/60)+' perc · '+times.length+' mérés</p>':'')+
 match+'<h2>Fogások megoszlása</h2><small>Darabszámok, a horgászattal töltött időtől függetlenül.</small>'+
 [['Napszak',c=>c.time?Math.floor(parseInt(c.time)/3)*3+' órától · 3 óra':''],['Csali',c=>c.bait],['Bot',c=>c.rodName],['Módszer',(c,s)=>c.method||s.method],['Távolság',(c,s)=>bucket(c.distance||s.distance,10,'m')],['Szélirány',(c,s)=>s.windDirection],['Légnyomás',(c,s)=>bucket(s.pressure,5,'hPa')],['Vízhőmérséklet',(c,s)=>bucket(s.waterTemp,2,'°C')]].map(([k,fn])=>panel('<h3>'+k+'</h3>',rank(group(fn)))).join('');
}
function cost(d){
 const year=date().slice(0,4),month=date().slice(0,7);
 const data=(d.expenses||[]).filter(x=>!x.deleted).sort((a,b)=>b.date.localeCompare(a.date));
 const sum=k=>fmt(data.filter(x=>x.date.startsWith(k)).reduce((a,b)=>a+b.amount,0))+' Ft';
 return panel('<h2>'+year+' · '+sum(year)+'</h2><p>Ebben a hónapban '+sum(month)+'</p>',button('expense','Kiadás rögzítése','circle-plus',true))+
 data.map(x=>`<button class="wave-item" data-sea="remove:${E(x.id)}"><span>${E(x.cat)}<small>${E(x.date)} · ${E(x.note)}</small></span>${fmt(x.amount)} Ft <i class="ti ti-trash"></i></button>`).join('');
}
window.shoreTrash=(db,item)=>{(db.bin??=[]).unshift({...item,id:uid(),time:date()})};
function trash(d){
 return '<p>Helyben törölt túrák és fogások</p>'+((d.bin||[]).map((x,i)=>panel('<h3>'+E(x.trip?.location||x.fish?.fish||'Fogás')+'</h3>'+E(x.time),lines(button('restore:'+i,'Visszaállítás'),button('purge:'+i,'Végleges törlés')))).join('')||panel('A kuka üres.'))+button('safety','Összevonás előtti napló','archive');
}
function recover(d,i,purge){
 const x=d.bin[i];if(!x)return;
 if(purge){if(!confirm('Végleg törlöd a kukából?'))return}
 else if(x.trip){
 if(d.sessions.some(s=>s.id===x.trip.id))return showToast('Ez a túra már szerepel a naplóban.');
 if(x.trip.status==='active'){shoreStop(x.trip);x.trip.status='closed'}
 d.sessions.push(x.trip);
 }else{
 const s=d.sessions.find(s=>s.id===x.session);
 if(!s)return showToast('Előbb a túrát állítsd vissza.');
 if(s.catches.some(c=>c.id===x.fish.id))return showToast('A fogás már szerepel.');
 s.catches.push(x.fish);recalcSessionTotals(s);
 }
 d.bin.splice(i,1);rebuildLocationStats(d);saveDB(d);render();updateHome();
}
function command(key){
 const d=getDB(),s=active(d),n=+key.slice(-1),r=cast(s,n);
 if(key==='home')return showPage('home');
 if(key==='start')return showPage('new-session');
 if(key==='setup'){showPage('gear');return setGearFilter('setup')}
 if(['inventory','plan','care'].includes(key)){
 kpExtraSix.show();all('#page-extra-six .lake-tiles button')[{inventory:0,plan:1,care:3}[key]].click();return;
 }
 if(key==='gps'){
 const location=$('#ns-location');delete location.dataset.chosen;
 return Promise.resolve(getLocation()).then(()=>{if(lat&&lon&&!location.value)location.value=placeCache?.name||'GPS-hely'});
 }
 if(key==='prior'){
 const prev=d.sessions[0];const field=$('#ns-location');field.value=field.dataset.chosen=prev.location;
 $('#ns-gps').value=prev.gps||'';$('#ns-target').value=prev.target||'';$('#ns-distance').value=prev.distance||'';
 $('#ns-setup').value=prev.setupId||'';if($('#ns-setup').value)applySetupToNewSession();
 all('#method-chips .chip').find(x=>x.textContent.trim()===prev.method)?.click();showToast('Előző hely és beállítások betöltve.');return;
 }
 if(['rods','log','cost','gallery','records','trash','insight'].includes(key))return open(key);
 if(key==='safety')return kpRestoreLocalSafetyBackup();
 if(key.includes(':')){
 const [action,id]=key.split(':');
 if(action==='remove'){
 if(confirm('Törlöd ezt a kiadást?')){d.expenses=d.expenses.filter(x=>x.id!==id);saveDB(d);render()}return;
 }
 return recover(d,+id,action==='purge');
 }
 if(key==='expense')return modal('Új kiadás',opt('cat','Kategória',['Jegy','Csali és etetőanyag','Felszerelés','Utazás','Egyéb'])+input('amount','Összeg (Ft)','','number','required min="1"')+input('date','Dátum',date(),'date','required')+input('note','Megjegyzés',s?.location),'Mentés',()=>{
 const db=getDB();(db.expenses??=[]).push({id:uid(),cat:val('cat'),amount:+val('amount'),date:val('date'),note:val('note')});saveDB(db);
 });
 if(key==='goal')return modal('Éves cél',input('goal','Kifogott halak (db)','','number','required min="1"'),'Mentés',()=>{const db=getDB();(db.goals??=[]).push({id:uid(),year:date().slice(0,4),count:+val('goal'),updatedAt:new Date().toISOString()});saveDB(db)});
 if(key==='annual'){
 const items=list(d).filter(x=>x.s.date?.startsWith(date().slice(0,4))&&x.c.photo);
 return openDataModal('Éves fotóalbum',items.map(x=>fishRow(x)).join('')||'Idén még nincs fotó.');
 }
 if(key==='share'){
 const text='Vízparti Napló · Rekordjaim\n'+all('#page-shore .wave-item').map(el=>el.innerText).join('\n');
 if(navigator.share)return navigator.share({text}).catch(()=>{});
 return openDataModal('Megosztás · másolható szöveg','<textarea rows="12">'+E(text)+'</textarea>');
 }
 if(!s)return showPage('new-session');
 if(key==='remind'){
 if(s.feedDue&&s.feedDue<=Date.now()){command('feed');return}
 return open('rods');
 }
 if(key==='end'){closeActiveSession(s.id);return}
 if(key==='detail')return openSessionDetail(s.id);
 if(key==='feed'){openFeedingEventModal(s.id);$('#modal-body').insertAdjacentHTML('afterbegin',input('feed','Emlékeztető nyitott appban (perc)','','number','min="1"'));return}
 if(key==='memo')return openEventModal(s.id,'Megjegyzés');
 if(key.startsWith('edit')){currentSessionDetailId=s.id;return editSessionCatch(+key.slice(4))}
 if(key.startsWith('config'))return configure(d,s,n);
 if(!r)return;
 if(key.startsWith('fish')){selection=n;return addActiveCatch(s.id)}
 if(key.startsWith('miss'))return modal(n+'. bot · Kapás',opt('miss','Eredmény',['Üres kapás','Halvesztés'])+input('note','Megjegyzés',r.bait),'Rögzítés',()=>edit(s.id,x=>note(x,n,val('miss'),val('note'))));
 if(key.startsWith('recast'))return edit(s.id,x=>startCast(x,n,r,'Újradobás'));
 if(key.startsWith('stop'))return edit(s.id,x=>{note(x,n,'Kivétel',r.bait);cast(x,n).end=Date.now()});
}
document.addEventListener('click',e=>{
 const item=e.target.closest('[data-fish][data-index]');
 if(item){closeDataModal();currentSessionDetailId=item.dataset.fish;editSessionCatch(+item.dataset.index);return}
 const b=e.target.closest('[data-sea]');
 if(!b)return;
 $('#lake-menu').close();command(b.dataset.sea);
});
page.addEventListener('input',e=>{
 if(e.target.matches('.wave-search'))page.querySelectorAll('.wave-item').forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
 if(e.target.id==='sea-water')advice();
});
document.addEventListener('click',e=>{
 if(!e.target.closest('#modal-body'))return;
 setTimeout(()=>{if(!$('#data-modal').classList.contains('show')&&page.classList.contains('active')&&mode!=='insight')render()},80);
});
})();
