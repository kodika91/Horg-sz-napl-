// kp-mod-extra-six.js — Vízparti Napló extra funkciók v1.2
// Javítás: Extrák mindig a menü végén, automatikus mentésállapot a főoldalon.
(function(){
'use strict';
if(window.KP_EXTRA_SIX_V12)return;
window.KP_EXTRA_SIX_V12=1;

const INV='kp_extra_inventory_v1';
const PL='kp_extra_plans_v1';
const rules={ponty:30,amur:40,sullo:30,kosullo:25,csuka:40,harcsa:60,balin:40,marna:40,compo:25};
const note='Tájékoztató jellegű ellenőrzés. Mindig a területi jegy és az aktuális hivatalos szabály a mérvadó.';

function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function norm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')}
function arr(x){return Array.isArray(x)?x:[]}
function num(x){x=parseFloat(String(x||'').replace(',','.'));return isFinite(x)?x:0}
function v(id){let e=document.getElementById(id);return e?e.value.trim():''}
function jget(k,d){return getDB()[k===PL?'plans':'inventory']||d}
function jset(k,d){const log=getDB();log[k===PL?'plans':'inventory']=d;saveDB(log)}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function db(){try{if(typeof getDB==='function')return getDB()||{}}catch(_){};for(let k of ['kapaspont_db','horgaszpro_db','horgasznaplo_db'])try{let r=localStorage.getItem(k);if(r)return JSON.parse(r)}catch(_){}return {}}
function counts(d){d=d||{};return {tura:arr(d.sessions).length,hely:arr(d.locations).length,csali:arr(d.baits).length,felszereles:arr(d.gear).length,fogas:arr(d.sessions).reduce((a,s)=>a+arr(s.catches).reduce((sum,c)=>sum+(Number(c.count)||1),0),0)}}
function catches(){let o=[];arr(db().sessions).forEach(s=>arr(s.catches).concat(arr(s.fogások),arr(s.fogasok)).forEach(c=>o.push({s,c})));return o}

function css(){
 if(document.getElementById('kp-extra-css'))return;
 let s=document.createElement('style');s.id='kp-extra-css';s.textContent=`
 .kp-extra{padding:16px;max-width:1180px;margin:0 auto;color:#f5f8ff}.kp-extra h2{margin:0 0 4px}.kp-muted{color:rgba(244,255,249,.68);font-size:13px}.kp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:14px}.kp-card{background:rgba(23,37,62,.86);border:1px solid rgba(162,192,241,.16);border-radius:18px;padding:15px}.kp-card h3{margin:0 0 10px}.kp-btn{border:0;border-radius:12px;background:#2c6e7a;color:white;padding:9px 12px;font-weight:800;margin:4px;cursor:pointer}.kp-btn2{background:rgba(255,255,255,.13)}
 #page-extra-six .kp-in,#page-extra-six input.kp-in,#page-extra-six select.kp-in,#page-extra-six textarea.kp-in{width:100%;box-sizing:border-box;background:#223654!important;border:1px solid rgba(162,192,241,.28)!important;border-radius:12px!important;color:#f5f8ff!important;-webkit-text-fill-color:#f5f8ff!important;caret-color:#f5f8ff!important;padding:9px!important;margin:4px 0!important;min-height:44px!important;box-shadow:none!important;appearance:none;-webkit-appearance:none}
 #page-extra-six input.kp-in::placeholder,#page-extra-six textarea.kp-in::placeholder{color:rgba(244,255,249,.58)!important;-webkit-text-fill-color:rgba(244,255,249,.58)!important}
 #page-extra-six input[type=date].kp-in,#page-extra-six input[type=number].kp-in{background:#223654!important;color:#f5f8ff!important;-webkit-text-fill-color:#f5f8ff!important}
 #page-extra-six input[type=date].kp-in::-webkit-date-and-time-value,#page-extra-six input[type=number].kp-in::-webkit-textfield-decoration-container{color:#f5f8ff!important;-webkit-text-fill-color:#f5f8ff!important}
 #page-extra-six select.kp-in option{background:#223654;color:#f5f8ff}
 .kp-row{border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:9px;margin:7px 0;background:rgba(255,255,255,.055)}.kp-pill{display:inline-block;border-radius:999px;background:rgba(255,255,255,.1);padding:4px 8px;margin:2px;font-size:12px}.ok{color:#9cffc7}.warn{color:#ffd36e}.bad{color:#ff9c9c}.kp-table{width:100%;border-collapse:collapse}.kp-table td,.kp-table th{border-bottom:1px solid rgba(255,255,255,.1);padding:7px;text-align:left}.kp-report{white-space:pre-wrap;background:rgba(255,255,255,.07);border-radius:14px;padding:12px;line-height:1.45}
 .kp-auto-backup{background:rgba(23,37,62,.86);border:1px solid rgba(162,192,241,.18);border-radius:18px;padding:14px;margin:12px 0;color:#f5f8ff}.kp-auto-backup b{display:block;margin-bottom:6px}
 @media(max-width:820px){.kp-grid{grid-template-columns:1fr}.kp-extra{padding:10px}}@media print{body *{visibility:hidden!important}.kp-print,.kp-print *{visibility:visible!important}.kp-print{position:absolute!important;left:0;top:0;background:#fff;color:#111;width:100%}}`;
 document.head.appendChild(s);
}

function page(){let p=document.getElementById('page-extra-six');if(!p){p=document.createElement('div');p.id='page-extra-six';p.className='page kp-extra';p.style.display='none';(document.querySelector('.page-content')||document.body).appendChild(p)}return p}
function hideExtra(){let p=document.getElementById('page-extra-six');if(p){p.classList.remove('active');p.style.display='none';p.style.visibility='';p.style.opacity=''}}
function show(){let p=page();document.querySelectorAll('.page').forEach(el=>{if(el===p){el.classList.add('active');el.style.display='block';el.style.visibility='visible';el.style.opacity='1'}else{el.classList.remove('active');el.style.display='';el.style.visibility='';el.style.opacity=''}});render();scrollTo(0,0)}
function wrapShowPage(){if(typeof window.showPage==='function'&&!window.showPage.__kpExtraSixWrapped){const old=window.showPage;window.showPage=function(id,el){hideExtra();let r=old.apply(this,arguments);setTimeout(()=>{hideExtra();autoBackupStatus()},80);return r};window.showPage.__kpExtraSixWrapped=true}}

function autoBackupStatus(){
 const box=document.querySelector('#page-home .kp-auto-backup');
 if(!box)return;
 const c=counts(db());
 const sync=githubLoadConfig().lastSync;
 const label=c.tura+' túra · '+c.fogas+' hal · '+c.csali+' csali · '+c.felszereles+' felszerelés';
 const text='Helyi napló · '+label+(sync?' · Utolsó GitHub-mentés '+new Date(sync).toLocaleString('hu-HU'):'');
 if(box.textContent!==text)box.textContent=text;
}
function render(){page().innerHTML=`<h2>Eszközök</h2><div class="kp-muted">Készlet, túraterv, csali statisztika, halvédelmi ellenőrzés és túrajelentés.</div><div class="kp-grid"><div class="kp-card"><h3>1. Csali/felszerelés készlet</h3><select id="itype" class="kp-in"><option>Csali</option><option>Felszerelés</option><option>Egyéb</option></select><input id="iname" class="kp-in" placeholder="név"><input id="iqty" class="kp-in" placeholder="mennyiség"><input id="iunit" class="kp-in" placeholder="egység: kg/db"><input id="imin" class="kp-in" placeholder="minimum"><button id="iadd" class="kp-btn">Mentés</button><div id="ilist"></div></div><div class="kp-card"><h3>2. Túra-tervező</h3><input id="pdate" class="kp-in" type="date"><input id="pwater" class="kp-in" placeholder="vízterület"><input id="pdays" class="kp-in" type="number" value="3" min="1"><input id="ptarget" class="kp-in" placeholder="célhal"><select id="pmethod" class="kp-in"><option>Method feeder</option><option>Bojlis</option><option>Feeder</option><option>Pergetés</option><option>Vegyes</option></select><input id="pbait" class="kp-in" placeholder="csalik"><button id="padd" class="kp-btn">Terv mentése</button><div id="plist"></div></div><div class="kp-card"><h3>3. Csali–fogás statisztika</h3><div id="stats"></div></div><div class="kp-card"><h3>Halvédelem</h3><button class="wave-action" data-go="fish">Halfajok és tilalmi idők</button><details class="trip-options"><summary>Kíméletes bánásmód</summary>${['Nedves matrac','Merítőháló','Horogszabadító'].map(x=>'<label class="lake-setting">'+x+'<input type="checkbox"></label>').join('')}</details><input id="ffish" class="kp-in" placeholder="halfaj"><input id="flen" class="kp-in" type="number" placeholder="hossz cm"><input id="fdate" class="kp-in" type="date"><button id="fcheck" class="kp-btn">Ellenőrzés</button><div id="fout" class="kp-muted">${esc(note)}</div></div><div class="kp-card kp-print"><h3>5. Automatikus túrajelentés</h3><select id="rs" class="kp-in">${arr(db().sessions).map(s=>`<option value="${esc(String(s.id||s.createdAt||s.date))}">${esc((s.date||'-')+' · '+(s.location||(s.place&&s.place.name)||'-'))}</option>`).join('')}</select><button id="rgen" class="kp-btn">Jelentés</button><button id="rcopy" class="kp-btn kp-btn2">Másolás</button><button onclick="print()" class="kp-btn kp-btn2">PDF/Nyomtatás</button><div id="rout" class="kp-report">Válassz horgászatot.</div></div></div>`;wire();
 const grid=page().querySelector('.kp-grid'),cards=[...grid.querySelectorAll('.kp-card')];
 const tiles=document.createElement('div');tiles.className='lake-tiles';
 grid.before(tiles);
 const options=[['backpack','Készlet'],['calendar','Túraterv'],['chart-bar','Csali statisztika'],['fish','Halvédelem'],['notebook','Túrajelentés']];
 cards.forEach((card,i)=>{
  const button=document.createElement('button'),[icon,label]=options[i];
  button.innerHTML='<i class="ti ti-'+icon+'"></i>'+label;
  button.onclick=()=>{
   cards.forEach(c=>c.hidden=c!==card);
   [...tiles.children].forEach(b=>b.classList.toggle('active',b===button));
   card.scrollIntoView({block:'nearest'});
  };
  tiles.append(button);card.hidden=i!==0;button.classList.toggle('active',!i);
 });
}
function wire(){document.getElementById('iadd').onclick=addInv;document.getElementById('padd').onclick=addPlan;document.getElementById('fdate').value=new Date().toISOString().slice(0,10);document.getElementById('fcheck').onclick=fish;document.getElementById('rgen').onclick=report;document.getElementById('rcopy').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('rout').innerText);drawInv();drawPlans();drawStats()}
function drawInv(){let l=jget(INV,[]),low=l.filter(x=>num(x.q)<=num(x.m));document.getElementById('ilist').innerHTML=(low.length?'<div class="warn">Alacsony: '+low.map(x=>esc(x.n)).join(', ')+'</div>':'<div class="ok">Nincs alacsony készlet.</div>')+l.map(x=>`<div class="kp-row"><b>${esc(x.n)}</b> <span class="kp-pill">${esc(x.t)}</span><br>${esc(x.q)} ${esc(x.u||'db')} · min: ${esc(x.m||0)} <button class="kp-btn kp-btn2" data-deli="${x.id}">Törlés</button></div>`).join('');document.querySelectorAll('[data-deli]').forEach(b=>b.onclick=()=>{jset(INV,jget(INV,[]).filter(x=>x.id!==b.dataset.deli));drawInv()})}
function addInv(){let x={id:uid(),t:v('itype'),n:v('iname'),q:v('iqty'),u:v('iunit')||'db',m:v('imin')||0};if(!x.n)return alert('Adj meg nevet.');jset(INV,[x].concat(jget(INV,[])));drawInv()}
function listFor(p){let d=Math.max(1,num(p.days)||1),m=norm(p.method),t=norm(p.target),l=['Botok és orsók','Merítő','Pontymatrac vagy bölcső','Mérleg','Engedélyek','Csalik','Fejlámpa és powerbank','Esőruha és szemeteszsák'];if(m.includes('method')||m.includes('feeder'))l.push('Method/feeder kosarak, előkék, stopper, tüskék');if(m.includes('bojlis'))l.push('Bojlis előkék, ólom/lead clip, PVA');if(m.includes('perget'))l.push('Pergető csalik, kapcsok, fogó');if(t.includes('amur'))l.push('Kukorica, tigrismogyoró, édes pellet');if(t.includes('ponty'))l.push('Bojli/wafter/pellet, 6–8-as horog');l.push('Csali becslés: kb. '+Math.max(1,Math.round(d*.7*10)/10)+'–'+Math.max(2,Math.round(d*1.4*10)/10)+' kg összesen');return l}
function drawPlans(){let l=jget(PL,[]);document.getElementById('plist').innerHTML=l.map(p=>`<div class="kp-row"><b>${esc(p.water||'Túra')}</b> <span class="kp-pill">${esc(p.days)} nap</span><br>${esc(p.date||'-')} · ${esc(p.target||'-')}<p>${(p.packed||[]).length} / ${listFor(p).length} összekészítve</p>${listFor(p).map(x=>`<label class="lake-setting"><input data-plan="${esc(p.id)}" value="${esc(x)}" type="checkbox" ${p.packed?.includes(x)?'checked':''}>${esc(x)}</label>`).join('')}<button class="kp-btn kp-btn2" data-delp="${p.id}">Törlés</button></div>`).join('')||'<div class="kp-muted">Nincs terv.</div>';document.querySelectorAll('[data-plan]').forEach(box=>box.onchange=()=>{
 const plans=jget(PL,[]),plan=plans.find(x=>String(x.id)===box.dataset.plan);
 if(!plan)return;
 const checked=new Set(plan.packed||[]);
 if(box.checked)checked.add(box.value);else checked.delete(box.value);
 plan.packed=[...checked];plan.updatedAt=new Date().toISOString();jset(PL,plans);drawPlans();
});document.querySelectorAll('[data-delp]').forEach(b=>b.onclick=()=>{jset(PL,jget(PL,[]).filter(x=>x.id!==b.dataset.delp));drawPlans()})}
function addPlan(){if(!v('pwater')||!v('pdate'))return showToast('Add meg a vizet és a dátumot.');let p={id:uid(),date:v('pdate'),water:v('pwater'),days:v('pdays'),target:v('ptarget'),method:v('pmethod'),bait:v('pbait')};jset(PL,[p].concat(jget(PL,[])));drawPlans()}
function drawStats(){let by={};catches().forEach(x=>{let c=x.c,b=c.bait||c.csali||'Nincs megadva';by[b]=(by[b]||0)+(num(c.count)||1)});let rows=Object.entries(by).sort((a,b)=>b[1]-a[1]).map(x=>`<tr><td>${esc(x[0])}</td><td>${x[1]}</td></tr>`).join('')||'<tr><td colspan="2">Nincs adat.</td></tr>';document.getElementById('stats').innerHTML='<table class="kp-table"><tr><th>Csali</th><th>Fogás</th></tr>'+rows+'</table>'}
function md(date){let d=new Date((date||new Date().toISOString().slice(0,10))+'T12:00:00');return (d.getMonth()+1)*100+d.getDate()}function act(a,b,date){a=String(a||'').split('-');b=String(b||'').split('-');let x=+a[0]*100+ +a[1],y=+b[0]*100+ +b[1],m=md(date);return x&&y&&(x<=y?m>=x&&m<=y:m>=x||m<=y)}
async function fish(){let f=v('ffish'),l=num(v('flen')),k=norm(f),out=document.getElementById('fout'),msg=[],bad=0;if(!f)return out.innerHTML='<span class="bad">Adj meg halfajt.</span>';try{let bans=await fetch('assets/tilalom.json',{cache:'no-store'}).then(r=>r.ok?r.json():[]),b=arr(bans).find(x=>norm(x.id||x.nev).includes(k)||k.includes(norm(x.id||x.nev)));if(b&&act(b.tol,b.ig,v('fdate'))){bad=1;msg.push(`<div class="bad"><b>Tilalmi figyelmeztetés:</b> ${esc(b.nev||f)} (${esc(b.tol)} – ${esc(b.ig)})</div>`)}}catch(_){}let r=Object.entries(rules).find(x=>k.includes(x[0])||x[0].includes(k));if(r&&l&&l<r[1]){bad=1;msg.push(`<div class="bad"><b>Méret figyelmeztetés:</b> ${l} cm kisebb, mint a tájékoztató ${r[1]} cm.</div>`)}if(r&&!bad)msg.push(`<div class="ok">Tájékoztató minimum: ${r[1]} cm. Tiltó jelzést nem találtam.</div>`);if(!r)msg.push('<div class="warn">Ehhez a fajhoz nincs beépített méretadat.</div>');out.innerHTML=msg.join('')+'<p class="kp-muted">'+esc(note)+'</p>'}
function report(){let ss=arr(db().sessions),sel=v('rs'),s=ss.find(x=>String(x.id||x.createdAt||x.date)===sel)||ss[0],o=document.getElementById('rout');if(!s)return o.textContent='Nincs horgászat.';let cs=arr(s.catches).concat(arr(s.fogások),arr(s.fogasok)),fish=cs.map(c=>(c.fish||c.hal||'ismeretlen')+' – '+(c.count||1)+' db'+(c.bait?' · '+c.bait:'')).join('\n')||'Nem került fogás rögzítésre.';let weather=[s.weather,s.temp!=null?s.temp+' °C':'',s.wind].filter(Boolean).join(' · ')||'-';o.textContent=`VÍZPARTI NAPLÓ – TÚRAJELENTÉS\n\nDátum: ${s.date||'-'}\nHelyszín: ${s.location||(s.place&&s.place.name)||'-'}\nIdőtartam: ${(s.startTime||'-')} – ${(s.endTime||'-')}\nMódszer: ${s.method||s.setupName||'-'}\nCélhal: ${s.target||'-'}\nIdőjárás: ${weather}\n\nFogások:\n${fish}\n\nMegjegyzés:\n${s.note||'Nincs megjegyzés.'}\n\nKövetkező alkalomra:\n${cs.length?'A fogást adó csalit és módszert érdemes újrapróbálni hasonló körülmények között.':'Rögzíts pontos csalit, távolságot és etetést, hogy legyen összehasonlítás.'}`}
function boot(){css();page();wrapShowPage();autoBackupStatus()}
boot();
window.kpExtraSix={show,hide:hideExtra,backup:autoBackupStatus};
})();
