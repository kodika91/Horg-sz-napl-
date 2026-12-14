// kp-mod-sync.js — KapásPont GitHub szinkron és visszatöltés
// v41 · mezőszintű "újabb nyer" merge (mergeCatch/mergeSession) adatvesztés ellen
(function(){
'use strict';
if(window.KP_MOD_SYNC_V39)return;
window.KP_MOD_SYNC_V39=true;

const DEFAULT={owner:'kodika91',repo:'horgasz-naplo-adatok',branch:'main',root:'kapaspont'};
let running=false;
const arr=x=>Array.isArray(x)?x:[];
const toast=m=>{try{typeof showToast==='function'?showToast(m):console.log(m)}catch(e){console.log(m)}};
function status(msg,type){
  const info=document.getElementById('restore-message');
  if(info){info.textContent=msg;info.dataset.kind=type||'busy'}
  let el=document.getElementById('kp-gh-restore-overlay');
  if(!el){
    el=document.createElement('div');
    el.id='kp-gh-restore-overlay';
    el.style.cssText='position:fixed;right:14px;bottom:14px;z-index:999999;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);border-radius:16px;padding:12px 14px;box-shadow:0 6px 18px rgba(0,0,0,.18);border:1px solid rgba(44,110,122,.22);font-size:13px;font-weight:700;color:#2a2018;max-width:320px';
    document.body.appendChild(el);
  }
  el.style.display='block';
  el.textContent=(type==='ok'?'✅ ':type==='err'?'⚠️ ':'☁️ ')+msg;
  if(type==='ok'||type==='err')setTimeout(()=>{if(el)el.style.display='none'},2800);
}
function cfg(){
  let c={};
  try{c=typeof githubLoadConfig==='function'?githubLoadConfig():JSON.parse(localStorage.getItem('kapaspont_github_sync')||localStorage.getItem('horgaszpro_github_sync')||'{}')}catch(e){}
  return {
    owner:c.owner||DEFAULT.owner,
    repo:c.repo||DEFAULT.repo,
    branch:c.branch||DEFAULT.branch,
    root:String(c.root||DEFAULT.root).replace(/^\/+|\/+$/g,'')||DEFAULT.root,
    token:(c.token||localStorage.getItem('v18_github_token')||'').trim()
  };
}
function check(c){
  if(!c.token)throw new Error('Nincs mentett GitHub-kapcsolat ezen az eszközön. Állítsd be lent, vagy válassz egy JSON-mentést.');
  if(!c.owner||!c.repo||!c.branch)throw new Error('Hiányos GitHub-beállítások.');
}
function label(d){
  const n=counts(d);
  return n.sessions+' túra · '+n.catches+' fogás · '+n.locations+' helyszín · '+arr(d.sessions).flatMap(s=>arr(s.catches)).filter(c=>c.photo).length+' fotó';
}
window.kpRecoverySummary=function(){
  document.getElementById('local-counts').textContent=label(getDB());
  const c=cfg();
  const remote=document.getElementById('remote-counts');
  if(remote.dataset.repo!==[c.owner,c.repo,c.branch,c.root,!!c.token].join('/')){
    remote.dataset.repo=[c.owner,c.repo,c.branch,c.root,!!c.token].join('/');
    remote.textContent=c.token?'Betöltéskor ellenőrizzük':'Kapcsolat szükséges';
    document.getElementById('restore-message').textContent=c.token?'A betöltéshez nyomd meg a sárga gombot.':'Ha nincs beállított kapcsolatod, a letöltött JSON-fájlt is használhatod.';
  }
};
function refresh(){['updateHome','renderSpotFinder','renderSessionsList','renderStorageOverview','renderActiveSessionHome','renderLocations','renderSettings'].forEach(fn=>{try{window[fn]&&window[fn]()}catch(e){}})}
const lists=['sessions','locations','scoutSpots','baits','gear','setups','expenses','goals','inventory','plans'];
function validate(data){
  if(!data || !lists.some(k=>Array.isArray(data[k])))throw new Error('Ismeretlen naplóformátum.');
  for(const key of lists){
    if(!(key in data))continue;
    if(!Array.isArray(data[key])||data[key].some(x=>!x||typeof x!=='object'||Array.isArray(x)))
      throw new Error('Hibás lista: '+key);
  }
  for(const s of arr(data.sessions)){
    for(const k of ['catches','fogások','fogasok']){
      if(s[k]!=null && (!Array.isArray(s[k])||s[k].some(x=>!x||typeof x!=='object'||Array.isArray(x))))
        throw new Error('Hibás fogáslista.');
    }
  }
  return data;
}
function counts(d){
  return {...Object.fromEntries(lists.map(k=>[k,arr(d[k]).length])),
    catches:arr(d.sessions).reduce((n,s)=>n+arr(s.catches).reduce((a,c)=>a+(Number(c.count)||1),0),0)};
}
function meaningful(d){return d&&lists.some(k=>arr(d[k]).length)}
function keyOf(o,p){
  if(!o||typeof o!=='object')return p+':'+JSON.stringify(o);
  return p+':'+String(o.id??o.uuid??o.createdAt??o.name??JSON.stringify(o));
}
function mergeArray(a,b,p){const out=[],seen=Object.create(null);arr(a).forEach(x=>{const k=keyOf(x,p);seen[k]=1;out.push(x)});arr(b).forEach(x=>{const k=keyOf(x,p);if(!seen[k]){seen[k]=1;out.push(x)}});return out}
function pickTime(o){return Date.parse(o?.updatedAt||o?.modifiedAt||o?.createdAt)||0;}
function mergeCatch(local,remote){
  local=local||{};remote=remote||{};
  const lt=pickTime(local),rt=pickTime(remote);
  const remoteNewer=rt&&lt&&rt>lt;          // csak ha mindkettő érvényes ÉS a távoli újabb
  const winner=remoteNewer?remote:local;    // egyébként a régi viselkedés: local nyer
  const out={...(remoteNewer?local:remote)};
  for(const k of Object.keys(winner)){const v=winner[k];if(v!==null&&v!==undefined&&v!=='')out[k]=v;}
  return out;
}
function mergeCatchArray(a,b,p){const out=[],map=Object.create(null);arr(a).forEach(x=>{const k=keyOf(x,p);map[k]=out.length;out.push(x)});arr(b).forEach(rc=>{const k=keyOf(rc,p);if(map[k]==null){map[k]=out.length;out.push(rc)}else{out[map[k]]=mergeCatch(out[map[k]],rc);}});return out;}
function mergeArrayWithPhotoFix(a,b,p){const out=[],map=Object.create(null);arr(a).forEach(x=>{const k=keyOf(x,p);map[k]=out.length;out.push({...x})});arr(b).forEach(x=>{const k=keyOf(x,p);if(map[k]==null){map[k]=out.length;out.push(x)}else if(!out[map[k]].photo&&x.photo){out[map[k]]={...out[map[k]],photo:x.photo};}});return out;}
function sessionKey(s){return keyOf(s,'session')}
function mergeSession(localSession,remoteSession){
  const ls=localSession||{},rs=remoteSession||{};
  const lt=pickTime(ls),rt=pickTime(rs);
  const remoteNewer=rt&&lt&&rt>lt;          // skalár mezők: újabb nyer, egyébként local
  const winner=remoteNewer?rs:ls;
  let out={...(remoteNewer?ls:rs)};
  for(const k of Object.keys(winner)){const v=winner[k];if(v!==null&&v!==undefined&&v!=='')out[k]=v;}
  ['catches','fogások','fogasok','events','notes','photos','images','mapPoints','casts','rodLog'].forEach(function(name){
    const l=arr(ls[name]),r=arr(rs[name]);   // belső listák MINDIG uniózva (semmi nem vész el)
    if(l.length||r.length){
      if(name==='catches'||name==='fogások'||name==='fogasok')out[name]=mergeCatchArray(l,r,'session-inner:'+name);
      else if(name==='casts')out[name]=mergeArray(remoteNewer?r:l,remoteNewer?l:r,'session-inner:'+name);
      else out[name]=mergeArray(l,r,'session-inner:'+name);
    }
  });
  return out;
}
function mergeSessions(localSessions,remoteSessions){
  const out=[],map=Object.create(null);
  arr(localSessions).forEach(s=>{const k=sessionKey(s);map[k]=out.length;out.push(s)});
  arr(remoteSessions).forEach(rs=>{
    const k=sessionKey(rs);
    if(map[k]==null){map[k]=out.length;out.push(rs)}
    else out[map[k]]=mergeSession(out[map[k]],rs);
  });
  return out;
}
function mergeDB(local,remote,source){
  const result={...local,sessions:mergeSessions(local.sessions,remote.sessions)};
  if(remote.deletedSpotLocationIds)result.deletedSpotLocationIds=[...new Set([...arr(local.deletedSpotLocationIds),...arr(remote.deletedSpotLocationIds)])];
  for(const key of lists.slice(1))result[key]=mergeArrayWithPhotoFix(local[key],remote[key],key);
  const active=local.activeSessionId??remote.activeSessionId;
  for(const session of result.sessions){
    const live=new Set();
    for(const rod of [...arr(session.casts)].sort((a,b)=>b.start-a.start)){
      if(!rod.end&&(live.has(rod.rod)||session.status!=='active'))rod.end=rod.start;
      live.add(rod.rod);
    }
  }
  result.activeSessionId=result.sessions.some(s=>s.status==='active'&&String(s.id)===String(active))?active:null;
  result._meta={...local._meta,restoredAt:new Date().toISOString(),source};
  return window.kpNormalizeLog(result);
}
function dec(s){s=String(s||'').replace(/\n/g,'');try{return decodeURIComponent(escape(atob(s)))}catch(e){try{return new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))}catch(_){return ''}}}
function apiPath(p){return String(p||'').replace(/^\/+/,'').split('/').map(encodeURIComponent).join('/')}
function fpath(c,p){p=String(p||'').replace(/^\/+/,'');return p.startsWith(c.root+'/')?p:c.root+'/'+p}
async function gh(c,url,opts){const res=await fetch(url,{...(opts||{}),headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+c.token,'X-GitHub-Api-Version':'2022-11-28',...((opts&&opts.headers)||{})}});const txt=await res.text();let data;try{data=txt?JSON.parse(txt):null}catch(e){data={message:txt}};if(res.status===404 && !opts?.method)return null;if(res.status===401)throw new Error('A GitHub elutasította a hozzáférést. Ellenőrizd a mentett tokent.');
 if(res.status===403)throw new Error('A GitHub megtagadta a kérést. Ellenőrizd az adattár jogosultságát és a lekérési korlátot.');
 if(!res.ok)throw new Error((data&&data.message)||('GitHub API hiba: '+res.status));return data}
function endpoint(c,path){
  return 'https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)+'/'+path;
}
function read(c,path){
  return gh(c,endpoint(c,'contents/'+apiPath(path)+'?ref='+encodeURIComponent(c.branch)+'&t='+Date.now()));
}
async function getJson(c,path){
  let d=await read(c,path);
  if(!d)return null;
  if(d.sha&&(d.encoding==='none'||!d.content)){
    const response=await fetch(endpoint(c,'git/blobs/'+d.sha),{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+c.token}});
    if(!response.ok)throw new Error('A nagy mentés nem tölthető le. GitHub HTTP '+response.status);
    const value=await response.json();
    if(value.encoding==='base64'&&value.content)return JSON.parse(dec(value.content));
    if(value.content && !value.sessions && !value.encoding)return JSON.parse(dec(value.content));
    return value;
  }
  if(!d?.content)throw new Error('Nem olvasható: '+path);
  return JSON.parse(dec(d.content));
}
async function put(c,path,data,sha){
  const body={branch:c.branch,message:'Vízparti Napló mentés',content:githubToBase64Utf8(JSON.stringify(data))};
  if(sha)body.sha=sha;
  await gh(c,endpoint(c,'contents/'+apiPath(path)),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
}
async function operation(action){
  if(running){toast('Már folyamatban van egy mentés vagy visszatöltés.');return false}
  running=true;
  const btn=document.getElementById('restore-now');
  if(btn)btn.disabled=true;
  try{
    await window.kpPhotosReady();
    return await action();
  }catch(e){
    status(e.message,'err');toast(e.message);return false;
  }finally{running=false;if(btn)btn.disabled=false}
}
window.githubSyncNow=function(auto=false){
  if(running&&auto){githubScheduleAutoBackup();return Promise.resolve(false)}
  return operation(async()=>{
    const c=cfg();check(c);
    const local=validate(getDB());
    if(!meaningful(local))throw new Error('Nincs menthető adat.');
    status('Mentés a GitHubra…');
    const latest=fpath(c,'latest/full_backup_latest.json'),manifest=fpath(c,'manifest.json');
    const [old,meta]=await Promise.all([read(c,latest),read(c,manifest)]);
    const exported=new Date().toISOString();
    const backup={...local,schemaVersion:5,backupType:'github-sync-full',app:'KapásPont',appVersion:'V6',exported};
    const bp=fpath(c,'backups/full_backup_'+exported.replace(/[:.]/g,'-')+'_'+Math.random().toString(36).slice(2,9)+'.json');
    await put(c,bp,backup);
    if(old&&!local.sessions.length){
      const previous=await getJson(c,latest);
      if(previous?.sessions?.length){
        throw new Error('Külön mentés készült. Üres túralistával nem írtam felül a legutóbbi naplót.');
      }
    }
    await put(c,latest,backup,old?.sha);
    await put(c,manifest,{schemaVersion:3,app:'KapásPont',updated:exported,backup:bp,latestBackup:latest,latest,counts:counts(local)},meta?.sha);
    githubStoreConfig({...githubLoadConfig(),lastSync:exported,lastError:''});
    window.kpExtraSix?.backup();
    status('GitHub mentés kész.','ok');toast('GitHub mentés kész.');return true;
  });
};
async function findBackup(c){
  const path=fpath(c,'latest/full_backup_latest.json');
  const current=await getJson(c,path);
  if(meaningful(current))return {data:current,path};
  const man=await getJson(c,fpath(c,'manifest.json'));
  const files=await read(c,fpath(c,'backups'));
  const candidates=[man?.latestBackup,man?.latest,man?.backup,...arr(files).filter(x=>x.name?.endsWith('.json')).map(x=>x.path).sort().reverse()];
  for(const name of new Set(candidates.filter(Boolean))){
    const p=fpath(c,name);
    if(p===path)continue;
    const data=await getJson(c,p);
    if(meaningful(data))return {data,path:p};
  }
  return null;
}
const safetyKey=DB_KEY+'_safety_restore_latest';
async function restore(data,path,ask=true){
  validate(data);
  const ids=new Map();
  for(const s of arr(data.sessions)){
    if(s.id||s.uuid||s.sessionId)continue;
    const key=JSON.stringify([s.date,s.location,s.startTime,s.createdAt]);
    const n=ids.get(key)||0;ids.set(key,n+1);
    s.id='legacy_session_'+encodeURIComponent(key)+'_'+n;
  }
  const remote=window.kpNormalizeLog(data);
  const local=getDB(),lc=counts(local),rc=counts(remote);
  if(!meaningful(remote))throw new Error('A kiválasztott mentés üres.');
  if(path!=='file-import')document.getElementById('remote-counts').textContent=label(remote);
  const merged=mergeDB(local,remote,path);
  const mc=counts(merged);
  const photos=d=>arr(d.sessions).flatMap(s=>arr(s.catches)).filter(c=>c.photo).length;
  const difference='Új túrák: '+(mc.sessions-lc.sessions)+' · Fogásszám változása: '+(mc.catches-lc.catches)+' · Fotók változása: '+(photos(merged)-photos(local));
  if(ask&&!confirm('Összevonod a naplókat?\nHelyi: '+lc.sessions+' túra, '+lc.catches+' fogás\nMentés: '+rc.sessions+' túra, '+rc.catches+' fogás\n'+difference)){
    status('Visszatöltés megszakítva.','ok');return false;
  }
  const raw=localStorage.getItem(DB_KEY);
  const slim=window.kpSlimDbForStorage(merged);
  await window.kpPhotosReady();
  if(localStorage.getItem(DB_KEY)!==raw)throw new Error('A napló közben megváltozott. Próbáld újra.');
  localStorage.setItem(safetyKey,raw??JSON.stringify(local));
  localStorage.setItem(DB_KEY,JSON.stringify(slim));
  if(data.fishImageAssets?.length)await restoreFishImageAssets(data.fishImageAssets);
  refresh();window.kpRecoverySummary();
  status('Betöltve · '+label(merged),'ok');
  try{showPage('sessions')}catch(error){
    console.error(error);
    status('A mentést betöltöttük. A Napló megjelenítéséhez nyisd újra az oldalt.','ok');
  }
  return true;
}
window.kpRestoreLatestGithubBackup=(auto=false)=>operation(async()=>{
  const c=cfg();
  if(document.querySelector('#page-github-sync.active')){
    const form=githubGetConfigFromForm();
    Object.assign(c,{owner:form.owner,repo:form.repo,branch:form.branch,root:form.root,token:form.token||c.token});
  }
  check(c);status('GitHub-mentés letöltése…');
  const found=await findBackup(c);
  if(found)return restore(found.data,found.path,auto!==true);
  if(!await gh(c,endpoint(c,'' ).replace(/\/$/,'')))throw new Error('Az adattár nem érhető el. Ellenőrizd a fiókot és a privát adattárhoz tartozó jogosultságot.');
  return legacy(c);
});
async function legacy(c){
  const data=await window.kpReadSessionFiles(c,read,getJson);
  return restore(data,'github-sessions');
}
window.kpRestoreFromSessions=()=>operation(()=>{const c=cfg();check(c);return legacy(c)});
window.githubRestoreLatestFromRepo=()=>window.kpRestoreLatestGithubBackup(false);
window.githubDownloadLatestFromRepo=window.githubRestoreLatestFromRepo;
window.kpRestoreLocalSafetyBackup=()=>operation(async()=>{
  const raw=localStorage.getItem(safetyKey)||localStorage.getItem(DB_KEY+'_before_github_restore')||localStorage.getItem(DB_KEY+'_preimport_backup');
  if(!raw)throw new Error('Nincs helyi biztonsági mentés.');
  validate(JSON.parse(raw));
  if(!confirm('Visszaállítod az összevonás előtti naplót?'))return false;
  localStorage.setItem(DB_KEY,raw);
  refresh();window.kpRecoverySummary();status('Helyi mentés visszaállítva.','ok');return true;
});
window.kpImportFromFile=file=>{
  if(file instanceof Blob)return operation(async()=>restore(JSON.parse(await file.text()),'file-import'));
  const input=document.createElement('input');
  input.type='file';input.accept='.json,application/json';
  input.onchange=()=>{if(input.files[0])window.kpImportFromFile(input.files[0])};
  input.click();
};
})();
