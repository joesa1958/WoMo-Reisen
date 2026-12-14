/* WoMo-Reisen: validierter Import separater KI-Bewertungen. */
'use strict';
const AiReviews = (function reviewTools(){
  const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
  const copy=x=>JSON.parse(JSON.stringify(x));
  const okid=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!["constructor","prototype","__proto__"].includes(x);
  const str=x=>typeof x==="string";
  const fail=m=>{throw Error(m)};
  function canonical(x){
    if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
    if(obj(x))return "{"+Object.keys(x).filter(k=>k!=="_sc"&&k!=="comments"&&x[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
    return JSON.stringify(x===undefined?null:x);
  }
  function basis(d,t){
    const p=d.profile||{};
    const s=canonical({profile:{criteria:p.criteria||[],weights:p.weights||{},info:p.info||[],home:p.home||null},trip:{name:t.name||"",period:t.period||"",start:t.start||"",notes:t.notes||"",weights:t.weights||{},crit:t.crit||{},home:t.home||null,homeLeg:t.homeLeg||null,stations:t.stations||[]}});
    let a=2166136261,b=0x9e3779b9;
    for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b^s.charCodeAt(i),2246822519);}
    return (a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0");
  }
  function safe(x,depth=0){
    if(depth>32)fail("Zu tief verschachtelt");
    if(x===null||typeof x==="boolean"||str(x)||Number.isFinite(x))return;
    if(Array.isArray(x)){if(x.length>1500)fail("Liste zu groß");x.forEach(v=>safe(v,depth+1));return;}
    if(!obj(x))fail("Ungültiger Wert");
    for(const [k,v] of Object.entries(x)){
      if(["__proto__","prototype","constructor"].includes(k))fail("Unzulässiges Feld");
      if(["id","chosen","after"].includes(k)&&v!==null&&!okid(v))fail("Ungültige Kennung");
      if(k==="url"&&(!str(v)||!/^https?:\/\/[^\s]+$/i.test(v)))fail("Ungültige Quellenadresse");
      safe(v,depth+1);
    }
  }
  function only(x,keys){if(!obj(x)||Object.keys(x).some(k=>!keys.includes(k)))fail("Unzulässige Felder");}
  function num(v,min,max){return Number.isFinite(v)&&v>=min&&v<=max}
  function texts(a){return Array.isArray(a)&&a.every(str)}
  function links(a){return Array.isArray(a)&&a.every(l=>obj(l)&&str(l.title)&&str(l.url)&&/^https?:\/\/[^\s]+$/i.test(l.url))}
  function location(x){
    if(x.lat!=null&&!num(x.lat,-90,90)||x.lon!=null&&!num(x.lon,-180,180))fail('Koordinaten ungültig');
    if(x.tags!=null&&!texts(x.tags))fail('Stichworte ungültig');
  }
  function cand(c){
    location(c);
    if(c.hardFail!=null&&typeof c.hardFail!=='boolean')fail('Ausschluss ungültig');
    only(c,["id","name","place","lat","lon","price","scores","hardFail","clarify","checks","summary","links"]);
    if(!okid(c.id)||!str(c.name)||!c.name.trim()||!obj(c.scores)||Object.values(c.scores).some(v=>!num(v,0,10)))fail("Campingplatz ungültig");
    if(c.price!=null&&!num(c.price,0,1e6))fail("Preis ungültig");
    if(c.links!=null&&!links(c.links))fail("Quellen ungültig");
    for(const k of ["checks","clarify"])if(c[k]!=null&&!texts(c[k]))fail("Platzangaben ungültig");
  }
  function leg(l){if(l===null)return;only(l,["km","h","toll","warn","note"]);if(!num(l.km,0,50000)||!num(l.h,0,1000)||(l.toll!=null&&!num(l.toll,0,1e6)))fail("Etappe ungültig")}
  function station(s){
    only(s,["id","name","nights","ort","status","chosen","lat","lon","cc","note","tags","legIn","candidates"]);
    if(!okid(s.id)||!str(s.name)||!s.name.trim()||!Number.isInteger(s.nights)||!num(s.nights,0,366)||!Array.isArray(s.candidates)||!["offen","optional",undefined].includes(s.ort)||!["offen","fav",undefined].includes(s.status))fail("Neue Station ungültig");
    location(s);
    s.candidates.forEach(cand);
    if(new Set(s.candidates.map(c=>c.id)).size!==s.candidates.length)fail('Doppelte Platzkennung');
    if(s.chosen!=null&&!s.candidates.some(c=>c.id===s.chosen&&!c.hardFail))fail('Platz fehlt oder ist ausgeschlossen');
    if(s.legIn!=null)leg(s.legIn);
  }
  function options(T,opts){
    if(!Array.isArray(opts)||opts.length<1||opts.length>20)fail("Alternativen fehlen");
    const keys=new Set();
    for(const o of opts){
      only(o,["k","title","effect","note","rec","ops"]);
      if(!/^[A-Z]$/.test(o.k)||keys.has(o.k)||!str(o.title)||!str(o.effect)||!Array.isArray(o.ops))fail("Alternative ungültig");
      keys.add(o.k);
      const t=copy(T),find=x=>t.stations.find(s=>s.id===x);
      for(const r of o.ops){
        if(!obj(r))fail("Ungültige Routenoperation");
        const s=find(r.id),fixed=s&&(s.status==="fest"||s.ort==="ok");
        if(r.t==="insert"){
          only(r,["t","after","station"]);station(r.station);
          if(find(r.station.id)||(r.after!=null&&!find(r.after)))fail("Einfügeposition ungültig");
          t.stations.splice(r.after==null?0:t.stations.findIndex(s=>s.id===r.after)+1,0,copy(r.station));
        }else if(r.t==="homeLeg"){only(r,["t","leg"]);leg(r.leg);}
        else{
          if(!s)fail("Station fehlt");
          if(r.t==="remove"){only(r,["t","id"]);if(fixed)fail("Bestätigte Station geschützt");t.stations=t.stations.filter(x=>x.id!==s.id);}
          else if(r.t==="replace"){only(r,["t","id","station"]);if(fixed)fail("Bestätigte Station geschützt");station(r.station);if(r.station.id!==s.id&&find(r.station.id))fail("Doppelte Station");t.stations[t.stations.indexOf(s)]=copy(r.station);}
          else if(r.t==="nights"){only(r,["t","id","n"]);if(fixed||!Number.isInteger(r.n)||!num(r.n,0,366))fail("Nächte ungültig oder Station geschützt");s.nights=r.n;}
          else if(r.t==="patch"){only(r,["t","id","patch"]);only(r.patch,["legIn","note","tags","lat","lon","cc"]);if(fixed&&Object.keys(r.patch).some(k=>k!=="legIn"))fail("Bestätigte Station geschützt");if(own(r.patch,"legIn"))leg(r.patch.legIn);location(r.patch);Object.assign(s,copy(r.patch));}
          else if(r.t==="addCand"){only(r,["t","id","cand"]);if(s.status==="fest")fail("Gebuchter Platz geschützt");cand(r.cand);if((s.candidates||[]).some(c=>c.id===r.cand.id))fail("Doppelter Platz");(s.candidates||(s.candidates=[])).push(copy(r.cand));}
          else if(r.t==="choose"){only(r,["t","id","cand"]);if(s.status==="fest"||!(s.candidates||[]).some(c=>c.id===r.cand&&!c.hardFail&&!c.dropped))fail("Platz ungültig oder gebucht");s.chosen=r.cand;}
          else fail("Nicht freigegebene Routenoperation");
        }
      }
    }
  }
  function review(T,R){
    only(R,["id","title","who","ts","verdict","fit","rules","noteBefore","noteAfter","cost","summary","facts","recommendation","sources","options"]);
    if(!okid(R.id)||!str(R.title)||!R.title.trim()||!["A","J","C"].includes(R.who)||!num(R.ts,0,9e15)||!["lohnt","knapp","nein"].includes(R.verdict)||!str(R.summary)||!texts(R.facts)||!str(R.recommendation)||!links(R.sources))fail("Bewertung unvollständig");
    for(const k of ["fit","noteBefore","noteAfter"])if(R[k]!=null&&!num(R[k],0,10))fail("Note ungültig");
    options(T,R.options);
  }
  function superseded(T,p){
    // Only ignore stale packages if every explicitly linked task has already been fulfilled.
    // Unlinked route/candidate suggestions cannot be classified as completed this way.
    return p.reviews.every(e=>Array.isArray(e?.inbox)&&e.inbox.length>0&&e.inbox.every(id=>{
      if(typeof id!=="string")return false;
      const i=T.inbox.find(x=>x.id===id);
      return i?.status==="bewertet"&&typeof i.review==="string"&&T.reviews.some(r=>r.id===i.review);
    }))&&p.replies.every(r=>{
      if(!r||typeof r.after!=="string")return false;
      const target=r.review?T.reviews.find(x=>x.id===r.review):T.stations.find(s=>s.id===r.station)?.candidates?.find(c=>c.id===r.candidate);
      const comments=target?.comments||[];
      const i=comments.findIndex(c=>c.id===r.after&&["J","A"].includes(c.who));
      return i>=0&&comments[i+1]?.who==="C";
    });
  }
  // Ein Paket ist eine einzige atomare, wiederholbare Operation. Keine Route wird importiert.
  function apply(doc,p){
    safe(p);
    only(p,["format","id","trip","basis","reviews","replies"]);
    if(p.format!=="womo-review-v1"||!okid(p.id)||!okid(p.trip)||!str(p.basis)||!Array.isArray(p.reviews)||!Array.isArray(p.replies)||!p.reviews.length&&!p.replies.length)fail("Paket ungültig");
    if(!own(doc.trips,p.trip))throw Object.assign(Error("Reise nicht vorhanden"),{code:"TRIP_ABSENT"});
    const T=doc.trips[p.trip];
    if((T.aiImports||[]).includes(p.id))return "duplicate";
    if(basis(doc,T)!==p.basis){
      if(superseded(T,p))return "superseded";
      fail("Route oder Kriterien geändert – bitte neu bewerten");
    }
    const next=copy(T);
    for(const entry of p.reviews){
      only(entry,["inbox","review"]);
      if(!Array.isArray(entry.inbox)||entry.inbox.some(x=>!okid(x))||new Set(entry.inbox).size!==entry.inbox.length)fail("Eingänge ungültig");
      review(next,entry.review);
      if(next.reviews.some(r=>r.id===entry.review.id))fail("Bewertung bereits vorhanden");
      for(const x of entry.inbox){
        const i=next.inbox.find(i=>i.id===x);
        if(!i||i.status==="bewertet")fail("Eingang inzwischen geändert oder bereits bewertet");
        i.status="bewertet";i.review=entry.review.id;
        const previous=i.re&&next.reviews.find(r=>r.id===i.re);
        if(previous)previous.replacedBy=entry.review.id;
      }
      next.reviews.unshift({...copy(entry.review),aiBasis:p.basis,aiPackage:p.id,votes:{},comments:[]});
    }
    for(const reply of p.replies){
      only(reply,["review","station","candidate","after","item"]);
      if(!okid(reply.after)||!obj(reply.item))fail("Antwort ungültig");
      only(reply.item,["id","who","text","ts"]);
      if(!okid(reply.item.id)||reply.item.who!=="C"||!str(reply.item.text)||!num(reply.item.ts,0,9e15))fail("Antwort ungültig");
      const target=reply.review?next.reviews.find(r=>r.id===reply.review):next.stations.find(s=>s.id===reply.station)?.candidates?.find(c=>c.id===reply.candidate);
      const last=target?.comments?.at(-1);
      if(!last||last.id!==reply.after||last.who==="C")fail("Rückfrage inzwischen geändert");
      target.comments.push(copy(reply.item));
    }
    next.aiImports=[...(next.aiImports||[]),p.id];
    doc.trips[p.trip]=next;
    return "applied";
  }
  function canDecide(doc,T,R,O){
    const affectsRoute=!!O?.ops?.length||String(O?.title||'').includes(',');
    if(!R.aiBasis)return !affectsRoute;
    // A selected alternative without operations records only a human decision.
    if(!Array.isArray(O?.ops))return false;
    if(affectsRoute&&basis(doc,T)!==R.aiBasis)return false;
    try{options(T,[O]);return true}catch(e){return false}
  }
  return {basis,apply,canDecide};
})();
