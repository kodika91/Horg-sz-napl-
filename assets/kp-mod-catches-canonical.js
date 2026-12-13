// A napló közös fogásmodellje. Olvasáskor nem írunk a tárhelyre.
(function(){
'use strict';
if(window.KP_CATCHES_CANONICAL_V8)return;
window.KP_CATCHES_CANONICAL_V8=true;

var DB_KEY=(function(){try{return window.DB_KEY||'horgaszpro_v0230'}catch(e){return 'horgaszpro_v0230'}})();
var TOMBSTONE_KEY=DB_KEY+'_catch_tombstones_v1';
var BACKUP_KEY=DB_KEY+'_before_canonical_model_v8';
var rawSet=Storage.prototype.setItem;
var rawGet=Storage.prototype.getItem;


function arr(v){return Array.isArray(v)?v:[]}
function text(v){return String(v==null?'':v).trim()}
function num(v){if(v==null||v==='')return 0;var n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:0}
function uid(prefix){try{if(crypto&&crypto.randomUUID)return prefix+'_'+crypto.randomUUID()}catch(e){}return prefix+'_'+Date.now()+'_'+Math.random().toString(36).slice(2,12)}
function stamp(o){var s=text(o&&(o.updatedAt||o.modifiedAt||o.editedAt||o.createdAt));var n=Date.parse(s);return Number.isFinite(n)?n:0}
function catchId(c){return text(c&&(c.id||c.catchId||c.recordId||c.uuid))}
function sessionId(s){return text(s&&(s.id||s.sessionId||s.uuid))}
function fish(c){return text(c&&(c.fish||c.hal||c.fishName||c.halfaj))}
function bait(c){return text(c&&(c.bait!=null?c.bait:c.csali))}
function weight(c){return num(c&&(c.weight!=null?c.weight:(c.weightKg!=null?c.weightKg:c.suly)))}
function length(c){return num(c&&(c.length!=null?c.length:(c.lengthCm!=null?c.lengthCm:c.hossz)))}
function method(c){return text(c&&(c.method!=null?c.method:c.modszer))}
function loadTombstones(){try{return JSON.parse(rawGet.call(localStorage,TOMBSTONE_KEY)||'{}')||{}}catch(e){return {}}}

function normalizeCatch(raw){
  var c=raw&&typeof raw==='object'?Object.assign({},raw):{};
  var id=catchId(c)||uid('catch');
  c.id=id;c.catchId=id;c.recordId=id;c.uuid=id;
  var f=fish(c);c.fish=f;c.hal=f;
  var b=bait(c);c.bait=b;c.csali=b;
  var m=method(c);c.method=m;c.modszer=m;
  var w=weight(c);c.weight=w;c.weightKg=w;
  var l=length(c);c.length=l||'';c.lengthCm=l;
  var n=Number(c.count??c.db??c.quantity);
  c.count=Number.isSafeInteger(n)&&n>0?n:1;
  c.db=c.quantity=c.count;
  if(!c.createdAt)c.createdAt=new Date().toISOString();
  return c;
}
function newer(a,b){return stamp(b)>=stamp(a)?b:a}
function merge(a,b){
  var win=newer(a,b),lose=win===a?b:a,out=Object.assign({},lose,win);
  var id=catchId(a)||catchId(b)||uid('catch');
  out.id=id;out.catchId=id;out.recordId=id;out.uuid=id;
  return normalizeCatch(out);
}
function canonicalCatches(s,tombstones){
  const byId=new Map(),out=[];
  // A régi mentésekben ugyanaz a lista több néven is előfordulhatott.
  for(const list of [s.catches,s['fogások'],s.fogasok]){
    const occurrences=new Map();
    for(const raw of arr(list)){
      if(!raw||typeof raw!=='object')throw new Error('Hibás fogás a naplóban.');
      let id=catchId(raw);
      if(!id){
        const key=JSON.stringify([fish(raw),bait(raw),weight(raw),length(raw),raw.time||raw.ido,raw.note,raw.count,raw.createdAt]);
        const nth=occurrences.get(key)||0;
        occurrences.set(key,nth+1);
        id='legacy_'+encodeURIComponent(s.id)+'_'+encodeURIComponent(key)+'_'+nth;
      }
      if(Object.hasOwn(tombstones,id)&&tombstones[id])continue;
      const c=normalizeCatch({...raw,id});
      if(byId.has(id)){
        const pos=byId.get(id);
        out[pos]=merge(out[pos],c);
      }else{
        byId.set(id,out.length);
        out.push(c);
      }
    }
  }
  return out;
}
function canonicalize(db){
  db=db&&typeof db==='object'?db:{};
  if(!Array.isArray(db.sessions))db.sessions=[];
  var tombstones=loadTombstones(),used=Object.create(null);
  db.sessions=db.sessions.map(function(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Hibás túra.');
    var s=Object.assign({},raw);
    var sid=sessionId(s);if(!sid||used[sid])sid=uid('session');
    used[sid]=true;s.id=sid;s.sessionId=sid;s.uuid=sid;
    s.catches=canonicalCatches(s,tombstones);
    if(Object.prototype.hasOwnProperty.call(s,'fogások'))delete s['fogások'];
    if(Object.prototype.hasOwnProperty.call(s,'fogasok'))delete s.fogasok;
    var total=s.catches.reduce(function(sum,c){return sum+weight(c)*c.count},0);
    s.totalWeight=Math.round(total*1000)/1000;
    s.catchCount=s.catches.reduce((n,c)=>n+c.count,0);
    return s;
  });
  if(db.activeSessionId!=null)db.activeSessionId=String(db.activeSessionId);
  return db;
}
const read=window.getDB,write=window.saveDB;
window.getDB=function(){return canonicalize(read())};
window.saveDB=function(db){
  const clean=canonicalize(db);
  clean._meta={...clean._meta,canonicalModelVersion:9};
  write(clean);
  return clean;
};
window.kpNormalizeLog=canonicalize;
window.kpCanonicalizeCatches=function(){return window.saveDB(window.getDB())};
window.kpCanonicalizeDatabase=window.kpCanonicalizeCatches;
try{
  const initial=rawGet.call(localStorage,DB_KEY);
  if(initial){
    const data=loadDB();
    const clean=canonicalize(data);
    const json=JSON.stringify(clean);
    if(json!==initial){
      if(!rawGet.call(localStorage,BACKUP_KEY))rawSet.call(localStorage,BACKUP_KEY,initial);
      rawSet.call(localStorage,DB_KEY,json);
    }
  }
}catch(e){console.error('A napló átalakítása megszakadt',e)}
})();
