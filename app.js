/* WoMo-Reisen – Reiseplanung. Daten nur in der Dropbox (App-Ordner der Wohnmobil-Checkliste), Seite auf GitHub Pages.
   Im Code stehen keine persönlichen Daten. Datenformat: siehe DATENFORMAT.md */
'use strict';

const NUDGE_TXT = "Bitte bearbeite den Eingang von WoMo-Reisen (Projekt Reisen & Events App). Auch wenn dieser Chat neu ist oder außerhalb des Projekts geöffnet wurde: Lies zuerst PROJEKTSTATUS.md und version.json sowie den aktuellen Stand von main im GitHub-Repository joesa1958/WoMo-Reisen. Lies anschließend dort DATENFORMAT.md, KI-BEWERTUNGEN.md und die relevanten aktuellen Funktionen in app.js und ai-reviews.js. Lies die aktuelle Reisedatei /Apps/Wohnmobil-Checkliste/womo-reisen.json direkt in Dropbox. Bearbeite offene Eingänge (einschließlich automatisch angelegter erster Routenplanung), Gegenvorschläge, fehlende Kartenlagen, Übernachtungspreise, Campingplatzbewertungen und unberechnete Etappen gemäß den Vorgaben, vermeide doppelte Bewertungen und berechne den exakten Basis-Hash. Erzeuge separate validierte Bewertungspakete im vorgesehenen Dropbox-Ordner, prüfe den Upload durch Rücklesen und melde konkrete Fehler. Keine Hauptdatei, Route, Stimmen, Entscheidungen oder Programmdateien ändern. Kein Mac und keine separat abgerechnete KI-API. Wenn nichts zu bewerten ist, keine Dateien erstellen.";
const NUDGE_URL = 'https://chatgpt.com/';
const DROPBOX_APP_KEY = '9wwhq5jwa3tjcf4';
const DATA_PATH = '/womo-reisen.json';
const FILES_DIR = '/womo-reisen';
const LS = 'wreisen.';   // eigener Präfix – 'womo.' benutzt die Wohnmobil-Checkliste auf derselben Domain
const APP_VERSION = 39;

/* ---------- Hilfen ---------- */
/* Was steht für KI-Assistent an? (neue Einträge, unbeantwortete Kommentare, Stationen ohne Campingplatz, neu zu rechnende Etappen) */
function legNeedsWork(L){
  return !L||!Number.isFinite(L.km)||L.km<0||!Number.isFinite(L.h)||L.h<0||/neu$/.test(L.note||'');
}
function routeCandidate(doc,T,S){return chosenOf(S)||bestCands(doc,T,S).find(c=>!c.hardFail)||null;}
function routeDataGaps(doc,T,S){
  const C=routeCandidate(doc,T,S), gaps=[];
  if(!C)gaps.push('Campingplatz fehlt');
  if(!stationCoords(S,C))gaps.push('Kartenlage fehlt');
  else if(C&&!validCoords([C.lat,C.lon]))gaps.push('Genaue Campingplatzlage fehlt');
  if(C&&(!Number.isFinite(C.price)||C.price<0))gaps.push('Übernachtungspreis fehlt');
  if(C&&candScore(doc,T,C)==null)gaps.push('Campingplatzbewertung fehlt');
  if(legNeedsWork(S.legIn))gaps.push('Fahretappe neu zu berechnen');
  return gaps;
}
function routeGapsHtml(doc,T,S){
  const gaps=routeDataGaps(doc,T,S);
  return gaps.length?'<div class="tiny" style="color:var(--warn)">'+gaps.map(g=>'⚠ '+esc(g)).join(' · ')+'</div>':'';
}
function initialPlanItem(op){
  return {id:'in-plan-'+op.id,who:op.who,ts:op.ts,status:'neu',text:'Bitte einen vollständigen ersten Routenvorschlag für diese neu angelegte Reise erstellen. Reiseziel und Zeitraum aus den aktuellen Reisedaten, Stammprofil, Wohnmobil, Reisende und Hund berücksichtigen. Sinnvolle Reihenfolge, Campingplätze mit Quellen und GPS, Aufenthaltsdauer, Termine, Fahrstrecken und Fahrzeiten, Maut, Übernachtungskosten und Tour-Note vorbereiten. Unbekannte Angaben kennzeichnen; sinnvolle, ausführbare Routenoperationen als Alternative zur Entscheidung liefern. Keine Route direkt ändern.'};
}
function needsInitialPlan(T){
  return !!T&&!T.initialPlanRequested&&['inbox','stations','reviews','history'].every(k=>Array.isArray(T[k])&&!T[k].length);
}
function enqueueInitialPlanRepairs(){
  const who=me();if(!who)return 0;
  let n=0;const d=computeView();
  for(const id of d.order||[]){
    if(needsInitialPlan(d.trips[id])){
      store.pending.push({t:'repairInitialPlan',trip:id,id,who,ts:Date.now()});n++;
    }
  }
  if(n)persist();
  return n;
}
function aiTodo(T) {
  const out = [];
  const lastNotC = cs => { const c = (cs || []).filter(Boolean); return c.length && c[c.length - 1].who !== 'C'; };
  const nNeu = (T.inbox || []).filter(x => x.status !== 'bewertet').length; if (nNeu) out.push(`${nNeu} neu`);
  const nCom = (T.reviews || []).filter(r => !r.done && lastNotC(r.comments)).length
    + (T.stations || []).reduce((a, s) => a + (s.candidates || []).filter(c => !c.dropped && lastNotC(c.comments)).length, 0);
  if (nCom) out.push(`${nCom} Rückfrage${nCom > 1 ? 'n' : ''}`);
  const nLeer = (T.stations || []).filter(s => !(s.candidates || []).some(c => !c.dropped)).length; if (nLeer) out.push(`${nLeer} ohne Platz`);
  const gaps=(T.stations||[]).map(s=>routeDataGaps(view,T,s));
  const nDetails=gaps.filter(g=>g.some(x=>x!=='Campingplatz fehlt'&&x!=='Fahretappe neu zu berechnen')).length;
  if(nDetails)out.push(nDetails+' Ort'+(nDetails===1?'':'e')+' mit fehlenden Angaben');
  const nLeg = (T.stations || []).filter(s => legNeedsWork(s.legIn)).length + ((T.stations||[]).length && legNeedsWork(T.homeLeg) ? 1 : 0); if (nLeg) out.push(`${nLeg} Etappe${nLeg > 1 ? 'n' : ''} neu rechnen`);
  return out;
}
const aiTodoAll = () => (view.order || []).some(i => view.trips[i] && aiTodo(view.trips[i]).length);

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
function lsGet(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} }
function lsDel(k) { try { localStorage.removeItem(LS + k); } catch (e) {} }
/* Einmalige Übernahme aus dem alten, mit der Wohnmobil-Checkliste geteilten Präfix 'womo.' */
(function migrateStorage() {
  try {
    if (localStorage.getItem(LS + 'migrated')) return;
    const old = k => localStorage.getItem('womo.' + k);
    let ours = false; try { const j = JSON.parse(old('base') || 'null'); ours = !!(j && j.trips); } catch (e) {}
    const keys = ['refresh', 'me', 'routeMode', 'profTab'].concat(ours ? ['base', 'rev', 'pending', 'lastSync'] : []);
    keys.forEach(k => { const v = old(k); if (v != null && localStorage.getItem(LS + k) == null) localStorage.setItem(LS + k, v); });
    Object.keys(localStorage).filter(k => k.startsWith('womo.draft-')).forEach(k => localStorage.setItem(LS + k.slice(5), localStorage.getItem(k)));
    localStorage.setItem(LS + 'migrated', '1');
  } catch (e) {}
})();
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }
const PEOPLE = { J: 'Jörg', A: 'Anne', C: 'KI-Assistent' };
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const fmtTime = ts => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
function fmtWhen(ts) {
  const d = new Date(ts), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return 'heute ' + fmtTime(ts);
  if (d.toDateString() === y.toDateString()) return 'gestern ' + fmtTime(ts);
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }) + ' ' + fmtTime(ts);
}
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const dShort = iso => { const d = new Date(iso + 'T12:00:00'); return `${WD[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
const num1 = x => x == null || isNaN(x) ? '–' : (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const eur = x => 'EUR ' + Math.round(x).toLocaleString('de-DE') + ',-';
const hrs = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const me = () => lsGet('me', null);

/* ---------- Icons ---------- */
const sv = p => `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  pen: sv('<path d="M4 20h4l10-10-4-4L4 16zM13 7l4 4"/>'),
  star: sv('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
  route: sv('<path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
  paste: sv('<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>'),
  cam: sv('<path d="M4 8h3l2-2.5h6L17 8h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/>'),
  van: sv('<path d="M3 16V9h11l3 3h4v4M3 16h18M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>'),
  chev: '<svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" fill="none" stroke="#A3ACA7" stroke-width="2"/></svg>',
  refresh: sv('<path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"/>')
};

/* ---------- Datenmodell ---------- */
function emptyDoc() { return { v: 1, profile: { weights: {}, criteria: [], info: [] }, trips: {}, order: [] }; }
function ensure(doc) {
  doc = doc || emptyDoc();
  doc.profile = doc.profile || {}; doc.profile.weights = doc.profile.weights || {}; doc.profile.criteria = doc.profile.criteria || []; doc.profile.info = doc.profile.info || [];
  // neue Kriterien einmalig ergänzen (standardmäßig aus, pro Reise einschaltbar)
  const P = doc.profile; if (P.criteria.length && !P.criteria.some(c => c.k === 'oepnv')) { const i = P.criteria.findIndex(c => c.k === 'stadt'); P.criteria.splice(i < 0 ? P.criteria.length : i + 1, 0, { k: 'oepnv', label: 'Bus/Bahn am Platz (Haltestelle in Gehweite)', group: 'Umgebung', off: true }); if (P.weights.oepnv == null) P.weights.oepnv = 8; }
  doc.trips = doc.trips || {}; doc.order = (doc.order || []).filter(id => doc.trips[id]);
  Object.keys(doc.trips).forEach(id => {
    if (!doc.order.includes(id)) doc.order.push(id);
    const T = doc.trips[id];
    ['inbox', 'reviews', 'stations', 'history'].forEach(k => { T[k] = T[k] || []; });
    T.weights = T.weights || {}; T.crit = T.crit || {};
  });
  return doc;
}
function reviewState(T,R) {
  if(R.done)return 'done';
  const linked=(T.inbox||[]).filter(i=>i.re===R.id);
  if(linked.some(i=>i.status!=='bewertet'))return 'waiting';
  if(linked.some(i=>i.status==='bewertet'&&i.review&&i.review!==R.id&&T.reviews.some(x=>x.id===i.review)))return 'replaced';
  return 'open';
}
function reviewStateHtml(T,R){
  const state=reviewState(T,R);
  if(state==='waiting')return '<div class="pill p-warn">Gegenvorschlag / erneute Prüfung · wartet auf KI-Bewertung</div>';
  if(state==='replaced')return '<div class="pill p-grey">Durch neuere Bewertung ersetzt</div>';
  if(state==='open'&&R.aiBasis&&AiReviews.basis(view,T)!==R.aiBasis)return '<div class="tiny muted">Planungsgrundlage geändert; frühere Kosten, Noten und Termine können abweichen.</div>';
  return '';
}
const findSt = (T, id) => T.stations.find(s => s.id === id);
const ORT = { offen: 'Ort offen', ok: 'Ort bestätigt', optional: 'optional' };
/* Zuhause: Start und Ende jeder Route (Adresse nur in der Dropbox, Stammprofil profile.home; pro Reise abweichend T.home) */
function homeOf(doc, T) { const H = (T && T.home) || doc.profile.home; return H && H.lat != null ? H : null; }
/* Länder der Route (für die Flaggen auf der Startseite). Station.cc (z. B. "SE") hat Vorrang, sonst grobe Zuordnung über Koordinaten. */
function ccOf(lat, lon) {
  if (lat == null || lon == null) return null;
  if (lon >= 20.9 && lat > 57.9 && lat < 59.8 && lon < 28.3) return 'EE';
  if (lon >= 20.9 && lat >= 56.15 && lat <= 57.9 && lon < 28.3) return 'LV';
  if ((lon >= 21 && lat > 54.35 && lat < 56.15) || (lon > 23.5 && lat > 53.9 && lat < 56.15)) return 'LT';
  if (lat > 59 && lon < 11.8) return 'NO';
  if (lon > 20.5 && lat >= 59.8) return 'FI';
  if ((lat > 54.5 && lat <= 56.2 && lon < 12.7) || (lat > 56.2 && lat < 57.8 && lon < 11)) return 'DK';
  if (lat > 55.3 && lon < 24.2) return 'SE';
  if (lat >= 49 && lat <= 54.9 && lon >= 14.15 && lon < 24.2) return 'PL';
  if (lat >= 47 && lat <= 55.1 && lon >= 5.8 && lon < 15.1) return 'DE';
  return null;
}
const flagOf = cc => cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '';
function tripCountries(doc, T) {
  const out = []; const add = cc => { if (cc && !out.includes(cc)) out.push(cc); };
  const H = homeOf(doc, T); if (H) add(H.cc || ccOf(H.lat, H.lon));
  (T.stations || []).forEach(S => add(S.cc || ccOf(S.lat, S.lon)));
  return out;
}


/* Routen-Änderungen, die KI-Assistent in einer Alternative hinterlegt (op.ops) */
function applyRouteOp(T, r) {
  const i = T.stations.findIndex(s => s.id === r.id);
  switch (r.t) {
    case 'insert': { if (findSt(T, r.station.id)) return; const at = r.after == null ? 0 : T.stations.findIndex(s => s.id === r.after) + 1; T.stations.splice(at < 0 ? T.stations.length : at, 0, clone(r.station)); return; }
    case 'remove': if (i >= 0) T.stations.splice(i, 1); return;
    case 'replace': if (i >= 0) T.stations[i] = clone(r.station); return;
    case 'patch': if (i >= 0) Object.assign(T.stations[i], clone(r.patch)); return;
    case 'nights': if (i >= 0) T.stations[i].nights = r.n; return;
    case 'choose': if (i >= 0) T.stations[i].chosen = r.cand; return;
    case 'addCand': if (i >= 0) { const S = T.stations[i]; S.candidates = S.candidates || []; if (!S.candidates.some(c => c.id === r.cand.id)) S.candidates.push(clone(r.cand)); } return;
    case 'weight': T.weights[r.key] = r.val; return;
    case 'homeLeg': T.homeLeg = r.leg ? clone(r.leg) : null; return;
  }
}
/* Nur menschliche Reihenfolgeänderung; keine KI-Anfrage. */
function moveStation(T,op){
  if(op.dir!==-1&&op.dir!==1)return false;
  const i=T.stations.findIndex(s=>s.id===op.s),j=i+op.dir;
  if(i<0||j<0||j>=T.stations.length||T.stations[j].id!==op.neighbor)return false;
  const historyId='h-'+op.ts+'-before-move';
  if(T.history.some(h=>h.id===historyId))return false;
  const old=T.stations.map(s=>s.id);
  const oldPrev=new Map(old.map((id,k)=>[id,k?old[k-1]:null]));
  const before={id:historyId,ts:op.ts,who:op.who,title:'Vor Verschieben: '+T.stations[i].name,lines:[],stations:clone(T.stations),weights:clone(T.weights),homeLeg:T.homeLeg?clone(T.homeLeg):null};
  const moved=T.stations[i];
  [T.stations[i],T.stations[j]]=[T.stations[j],T.stations[i]];
  const pendingLeg=()=>({warn:true,note:'Reihenfolge geändert – KI-Assistent rechnet neu'});
  T.stations.forEach((s,k)=>{if(oldPrev.get(s.id)!==(k?T.stations[k-1].id:null))s.legIn=pendingLeg();});
  if(old.at(-1)!==T.stations.at(-1).id)T.homeLeg=pendingLeg();
  T.history.unshift(before);
  pushHistory(T,op,moved.name+' verschoben',[String(i+1)+' → '+String(j+1),'Betroffene Etappen werden neu berechnet']);
  return true;
}
/* Deterministic local completion for unstructured, named campsite choices.
   Never infer deletion, a booking, prices, coordinates or ratings from prose. */
function locationName(s){return String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ł/g,'l').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
function stationAliases(s){return [...new Set([s.name,...String(s.name||'').split(/[\/|]/),String(s.name||'').replace(/\s*\([^)]*\)\s*$/,'')].map(locationName).filter(n=>n.length>=4))];}
function comparisonAnchor(T,O){
  const context=' '+locationName([O.effect,O.note].join(' '))+' ';
  const found=(T.stations||[]).filter(s=>stationAliases(s).some(n=>context.includes(' '+n+' ')));
  return found.length===1?found[0]:null;
}
function campDecisionPlan(T,R,O){
  if(!Array.isArray(O?.ops)||O.ops.length)return null;
  const title=String(O.title||'').trim();
  if(/\b(?:nicht\s+übernehmen|unverändert|verzichten|auslassen|ablehnen)\b/i.test(title))return null;
  const parts=title.split(',').map(s=>s.trim());
  if(parts.length!==2||parts.some(s=>!s||s.length>160)||!/[\p{L}]/u.test(parts[1]))return null;
  const [camp,place]=parts;
  const norm=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ł/g,'l').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const links=optionSources(T,R,O).filter(s=>(' '+norm(s.title)+' ').includes(' '+norm(camp)+' '));
  if(!links.length||!/(camp|stellplatz|wohnmobilpark|pincamp|caravan|camper)/i.test(camp+' '+links.map(s=>s.title+' '+s.url).join(' ')))return null;
  const same=(T.stations||[]).filter(s=>stationAliases(s).includes(norm(place))||norm(s.name)===norm(place)||(s.candidates||[]).some(c=>norm(c.name)===norm(camp)));
  const existing=same.find(s=>s.status!=='fest')||null;
  const booked=same.find(s=>s.status==='fest'&&(s.candidates||[]).some(c=>c.id===s.chosen&&norm(c.name)===norm(camp)));
  if(booked)return {mode:'already',station:booked.id,camp,place,links};
  if(existing){
    const c=(existing.candidates||[]).find(c=>norm(c.name)===norm(camp));
    if(c?.hardFail||c?.dropped)return {mode:'conflict'};
    return {mode:'choose',station:existing.id,candidate:c?.id||null,camp,place,links};
  }
  // Prefer a named existing comparison point, otherwise append; no existing stop is removed.
  const anchor=comparisonAnchor(T,O);
  return {mode:'insert',before:anchor?.id||same[0]?.id||null,camp,place,links};
}
function completeCampDecision(T,R,O,op,plan){
  if(!plan||plan.mode==='conflict')return false;
  if(plan.mode==='already')return true;
  const idPart=String(op.ts)+'-'+String(op.who)+'-'+R.id.slice(-20)+'-'+O.k;
  const sid='s-decision-'+idPart,cid='c-decision-'+idPart;
  if(!/^[a-zA-Z0-9_-]+$/.test(idPart)||T.stations.some(s=>s.id===sid||(s.candidates||[]).some(c=>c.id===cid)))return false;
  const unknown=()=>({warn:true,note:'Campingplatzentscheidung – KI-Assistent rechnet neu'});
  const cand={id:cid,name:plan.camp,place:plan.place,price:null,scores:{},summary:[O.effect,O.note].filter(Boolean).join('\n'),clarify:['Lage, Stellplatz, Zufahrt und Preis prüfen'],links:plan.links.map(s=>({title:s.title,url:s.url}))};
  const old=clone(T.stations),oldHome=T.homeLeg?clone(T.homeLeg):null;
  if(plan.mode==='choose'){
    const s=findSt(T,plan.station);
    if(!s||s.status==='fest')return false;
    const c=plan.candidate&&(s.candidates||[]).find(c=>c.id===plan.candidate);
    if(plan.candidate&&(!c||c.hardFail||c.dropped))return false;
    if(!c)(s.candidates||(s.candidates=[])).push(cand);
    s.chosen=c?c.id:cid;s.status='fav';
    if(s.ort!=='ok')s.ort='ok';
    const i=T.stations.indexOf(s);s.legIn=unknown();
    if(T.stations[i+1])T.stations[i+1].legIn=unknown();else T.homeLeg=unknown();
  }else if(plan.mode==='insert'){
    const i=plan.before?T.stations.findIndex(s=>s.id===plan.before):T.stations.length;
    if(i<0)return false;
    T.stations.splice(i,0,{id:sid,name:plan.place,nights:1,ort:'ok',status:'fav',chosen:cid,note:'Aufenthaltsdauer vorläufig: 1 Nacht. Aus Entscheidung übernommen; frei anpassbar.',legIn:unknown(),candidates:[cand]});
    if(T.stations[i+1])T.stations[i+1].legIn=unknown();else T.homeLeg=unknown();
  }else return false;
  T.history.unshift({id:'h-'+op.ts+'-before-decision',ts:op.ts,who:op.who,title:'Vor Campingplatzentscheidung',lines:[],stations:old,weights:clone(T.weights),homeLeg:oldHome});
  return true;
}
function validCoords(p){return Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;}
function stationCoords(S,C){const p=C&&[C.lat,C.lon];if(validCoords(p))return p;const q=[S.lat,S.lon];return validCoords(q)?q:null;}
function parseCoords(v){
  const m=String(v||'').trim().match(/^([+-]?\d+(?:\.\d+)?)\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)$/);
  const p=m?[Number(m[1]),Number(m[2])]:null;return validCoords(p)?p:null;
}
function stationPlacement(T,op){
  const S=findSt(T,op.s);if(!S||!Array.isArray(op.order)||JSON.stringify(op.order)!==JSON.stringify(T.stations.map(s=>s.id))||(S.chosen||null)!==op.chosen)return false;
  if(op.before===S.id||op.before!==null&&!findSt(T,op.before)||op.coords!==null&&!validCoords(op.coords))return false;
  const C=op.chosen&&(S.candidates||[]).find(c=>c.id===op.chosen);if(op.chosen&&!C)return false;
  const old=clone(T.stations),oldHome=T.homeLeg?clone(T.homeLeg):null,oldIds=T.stations.map(s=>s.id);
  const previous=new Map(oldIds.map((id,i)=>[id,i?oldIds[i-1]:null]));
  const prevCoords=stationCoords(S,C),changed=op.coords!==null&&JSON.stringify(op.coords)!==JSON.stringify(prevCoords);
  const next=T.stations.filter(s=>s.id!==S.id),i=op.before===null?next.length:next.findIndex(s=>s.id===op.before);
  next.splice(i,0,S);
  const moved=JSON.stringify(oldIds)!==JSON.stringify(next.map(s=>s.id));
  if(!changed&&!moved)return true;
  T.stations=next;
  if(changed){const target=C||S;[target.lat,target.lon]=op.coords;}
  const pending=()=>({warn:true,note:'Position / Lage geändert – KI-Assistent rechnet neu'});
  next.forEach((s,k)=>{if(previous.get(s.id)!==(k?next[k-1].id:null)||(changed&&(s.id===S.id||next[k-1]?.id===S.id)))s.legIn=pending();});
  if(oldIds.at(-1)!==next.at(-1)?.id||changed&&next.at(-1)?.id===S.id)T.homeLeg=pending();
  T.history.unshift({id:'h-'+op.ts+'-before-placement',ts:op.ts,who:op.who,title:'Vor Positions-/Lagekorrektur',lines:[],stations:old,weights:clone(T.weights),homeLeg:oldHome});
  pushHistory(T,op,S.name+': Position / Lage geändert',[]);
  return true;
}
function pushHistory(T, op, title, lines) {
  T.history.unshift({ id: 'h-' + op.ts, ts: op.ts, who: op.who, title, lines, stations: clone(T.stations), weights: clone(T.weights), homeLeg: T.homeLeg ? clone(T.homeLeg) : null });
  if (T.history.length > 60) T.history.length = 60;
}
function applyOp(doc, op) {
  if (op.t === 'aiImport') { try { AiReviews.apply(doc, op.package); } catch (e) { /* Stale packages are never applied on conflict replay. */ } return; }
  if (op.t === 'addTrip') { if (!doc.trips[op.id]) { doc.trips[op.id] = { name: op.name, period: op.period || '', start: op.start || '', inbox: op.plan===true?[initialPlanItem(op)]:[], ...(op.plan===true?{initialPlanRequested:true}:{}), reviews: [], stations: [], history: [], weights: {} }; doc.order.unshift(op.id); } return; }
  if (op.t === 'setWeight' && !op.trip) { doc.profile.weights[op.key] = op.val; return; }
  if (op.t === 'setCritOff') { const c = doc.profile.criteria.find(x => x.k === op.key); if (c) { if (op.off) c.off = true; else delete c.off; } return; }
  if (op.t === 'setInfo') { doc.profile.info = op.info; return; }
  const T = doc.trips[op.trip]; if (!T) return;
  switch (op.t) {
    case 'repairInitialPlan': { if(needsInitialPlan(T)){T.inbox.push(initialPlanItem({...op,id:op.trip}));T.initialPlanRequested=true;} return; }
    case 'setTrip': Object.assign(T, op.patch); return;
    case 'delTrip': delete doc.trips[op.trip]; doc.order = doc.order.filter(x => x !== op.trip); return;
    case 'setWeight': T.weights[op.key] = op.val; return;
    case 'resetWeight': delete T.weights[op.key]; return;
    case 'setCrit': T.crit = T.crit || {}; if (op.on == null) delete T.crit[op.key]; else T.crit[op.key] = !!op.on; return;
    case 'addInbox': if (!T.inbox.some(x => x.id === op.item.id)) T.inbox.unshift(op.item); return;
    case 'delInbox': if(T.inbox.some(x=>x.id===op.id&&x.id==='in-plan-'+op.trip))T.initialPlanRequested=true; T.inbox = T.inbox.filter(x => x.id !== op.id); return;
    case 'vote': { const R = T.reviews.find(x => x.id === op.r); if (R && reviewState(T,R)==='open') { R.votes = R.votes || {}; R.votes[op.who] = op.k; } return; }
    case 'decide': {
      const R = T.reviews.find(x => x.id === op.r); if (!R || reviewState(T,R)!=='open') return;
      const O = (R.options || []).find(o => o.k === op.k); if (!O || !AiReviews.canDecide(doc, T, R, O)) return;
      const plan=campDecisionPlan(T,R,O);
      if(plan){
        if(!completeCampDecision(T,R,O,op,plan))return;
      }else (O.ops || []).forEach(r => applyRouteOp(T, r));
      R.done = { k: op.k, who: op.who, ts: op.ts };
      pushHistory(T, op, `${R.title}: ${op.k} übernommen`, [O.title + (O.effect ? ' · ' + O.effect : ''),...(plan?.mode==='insert'?['Campingplatz in Route eingefügt; zunächst 1 Nacht.']:plan?['Campingplatz in Route übernommen.']:[])]);
      return;
    }
    case 'moveStation': { moveStation(T,op); return; }
    case 'stationPlacement': { stationPlacement(T,op); return; }
    case 'setStation': { const S = findSt(T, op.s); if (!S) return; const before = clone(S); Object.assign(S, op.patch);
      const what = op.patch.ort ? `${S.name}: ${ORT[op.patch.ort]}` : op.patch.status ? `${S.name}: ${({ fest: 'fest', fav: 'Favorit', offen: 'offen' })[op.patch.status]}` : op.patch.nights != null ? `${S.name}: ${op.patch.nights} Nächte (vorher ${before.nights})` : op.patch.chosen ? `${S.name}: Platz gewählt` : `${S.name} geändert`;
      pushHistory(T, op, what, []); return; }
    case 'delStation': { const i = T.stations.findIndex(x => x.id === op.s); if (i < 0) return; const [S] = T.stations.splice(i, 1); const N = T.stations[i];
      if (N) { N.legIn = Object.assign({}, N.legIn || {}, { warn: true, note: `Etappe geändert (${S.name} entfernt) – KI-Assistent rechnet beim nächsten Anstoß neu` }); }
      else if (T.homeLeg) T.homeLeg = Object.assign({}, T.homeLeg, { warn: true, note: `Rückfahrt geändert (${S.name} entfernt) – KI-Assistent rechnet neu` });
      pushHistory(T, op, `${S.name} aus der Route entfernt`, [`${S.nights} ${S.nights === 1 ? 'Nacht' : 'Nächte'}`]); return; }
    case 'clarified': { const S = findSt(T, op.s); const C = S && (S.candidates || []).find(c => c.id === op.c); if (C) { C.clarify = (C.clarify || []).filter(x => x !== op.item); if (!C.clarify.length) delete C.clarify; } return; }
    case 'dropCand': { const S = findSt(T, op.s); if (!S) return; const C = (S.candidates || []).find(c => c.id === op.c); if (C) C.dropped = !C.dropped; if (S.chosen === op.c && C && C.dropped) S.chosen = null; return; }
    case 'comment': { const S = findSt(T, op.s); const C = S && (S.candidates || []).find(c => c.id === op.c); const tgt = C || S; if (!tgt) return; tgt.comments = tgt.comments || []; if (!tgt.comments.some(x => x.id === op.item.id)) tgt.comments.push(op.item); return; }
    case 'rcomment': { const R = T.reviews.find(x => x.id === op.r); if (!R) return; R.comments = R.comments || []; if (!R.comments.some(x => x.id === op.item.id)) R.comments.push(op.item); return; }
    case 'restore': { const H = T.history.find(h => h.id === op.h); if (!H) return; T.stations = clone(H.stations); if (H.weights) T.weights = clone(H.weights); if ('homeLeg' in H) T.homeLeg = H.homeLeg ? clone(H.homeLeg) : null; pushHistory(T, op, `Zurück auf „${H.title}“`, []); return; }
  }
}

/* ---------- Bewertung ---------- */
/* Kriterien sind pro Reise schaltbar: trip.crit[k] = true|false überschreibt den Standard (criteria[].off = standardmäßig aus) */
function critOn(doc, T, k) { const o = T && T.crit ? T.crit[k] : undefined; if (o != null) return !!o; const c = doc.profile.criteria.find(x => x.k === k); return !(c && c.off); }
function weightsOf(doc, T) { const W = Object.assign({}, doc.profile.weights, T ? T.weights : {}); Object.keys(W).forEach(k => { if (!critOn(doc, T, k)) delete W[k]; }); return W; }
function critLabel(doc, k) { const c = doc.profile.criteria.find(x => x.k === k); return c ? c.label : k; }
function candScore(doc, T, C) {
  if (!C || !C.scores) return null;
  if (C.hardFail) return 0;
  const W = weightsOf(doc, T); let pos = 0, sum = 0, neg = 0;
  Object.entries(C.scores).forEach(([k, s]) => { const w = W[k]; if (w == null || s == null) return; if (w > 0) { pos += w; sum += w * s; } else if (w < 0) neg += -w * s; });
  if (!pos) return null;
  return Math.max(0, Math.min(10, (sum - neg) / pos));
}
const chosenOf = S => (S.candidates || []).find(c => c.id === S.chosen) || null;
function stationScore(doc, T, S) { const C = chosenOf(S); if (C) return candScore(doc, T, C); const best = bestCands(doc, T, S)[0]; return best ? candScore(doc, T, best) : null; }
function bestCands(doc, T, S) { return (S.candidates || []).filter(c => !c.dropped).map(c => ({ c, s: candScore(doc, T, c) })).sort((a, b) => (b.s ?? -1) - (a.s ?? -1)).map(x => x.c); }
function tourInfo(doc, T) {
  let n = 0, ns = 0, km = 0, h = 0, cost = 0, toll = 0, warn = 0, pendingLegs=0; const crit = {};
  const addLeg=L=>{if(legNeedsWork(L)){pendingLegs++;return;}km+=+L.km||0;h+=+L.h||0;toll+=+L.toll||0;if(L.warn)warn++;};
  const W = weightsOf(doc, T);
  let date = T.start || null; const dates = {};
  T.stations.forEach(S => {
    const nights = +S.nights || 0; dates[S.id] = date ? { from: date, to: addDays(date, nights) } : null; if (date) date = addDays(date, nights);
    n += nights;
    addLeg(S.legIn);
    const C = chosenOf(S) || bestCands(doc, T, S)[0];
    const sc = candScore(doc, T, C);
    if (sc != null) { ns += nights || 1; S._sc = sc; } else delete S._sc;
    if (C && C.price) cost += C.price * nights;
    if (C && C.scores) Object.entries(C.scores).forEach(([k, s]) => { if ((W[k] || 0) > 0) { crit[k] = crit[k] || [0, 0]; crit[k][0] += s * (nights || 1); crit[k][1] += nights || 1; } });
  });
  if (T.stations.length) addLeg(T.homeLeg);
  let note = null;
  if (ns) note = T.stations.reduce((a, S) => a + (S._sc != null ? S._sc * ((+S.nights) || 1) : 0), 0) / ns;
  const avg = Object.entries(crit).map(([k, [s, c]]) => ({ k, v: s / c, w: W[k] }));
  const strong = avg.filter(x => x.v >= 8).sort((a, b) => b.w - a.w).slice(0, 3).map(x => critLabel(doc, x.k));
  const weak = avg.filter(x => x.v < 6).sort((a, b) => b.w - a.w).slice(0, 2).map(x => critLabel(doc, x.k));
  const count = { fest: 0, fav: 0, offen: 0 }; T.stations.forEach(S => { count[S.status || 'offen'] = (count[S.status || 'offen'] || 0) + 1; });
  return { n, km, h, cost, toll, warn, pendingLegs, note, strong, weak, dates, count, end: date };
}

/* ---------- Zustand und Abgleich ---------- */
const store = { base: ensure(lsGet('base', null)), rev: lsGet('rev', null), pending: lsGet('pending', []), lastSync: lsGet('lastSync', null), status: 'idle', error: '' };
let view = computeView();
function computeView() { const d = ensure(clone(store.base)); store.pending.forEach(op => applyOp(d, op)); return d; }
function persist() { lsSet('base', store.base); lsSet('rev', store.rev); lsSet('pending', store.pending); lsSet('lastSync', store.lastSync); }
function commit(op) { op.ts = op.ts || Date.now(); op.who = op.who || me(); store.pending.push(op); persist(); view = computeView(); render(); scheduleSync(); }

const auth = { refresh: lsGet('refresh', null), access: null, exp: 0 };
const connected = () => !!auth.refresh;
const redirectUri = () => location.origin + location.pathname;
const isStandalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function b64url(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function pkce() { const verifier = b64url(crypto.getRandomValues(new Uint8Array(48))); const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))); return { verifier, challenge }; }
let prepared = null;
function preparePkce() { prepared = null; pkce().then(x => { prepared = x; if (!connected() || route().v === 'settings') render(); }).catch(err => toast('Anmeldung nicht möglich: ' + err.message)); }
preparePkce();
function loginHref(withRedirect) {
  if (!prepared) return '';
  const p = new URLSearchParams({ client_id: DROPBOX_APP_KEY, response_type: 'code', code_challenge: prepared.challenge, code_challenge_method: 'S256', token_access_type: 'offline' });
  if (withRedirect) p.set('redirect_uri', redirectUri());
  return 'https://www.dropbox.com/oauth2/authorize?' + p;
}
function rememberLogin(withRedirect) { if (!prepared) return false; lsSet('verifier', prepared.verifier); lsSet('withRedirect', withRedirect); return true; }
// Bound Dropbox requests, including reading response bodies, so a stalled request cannot lock refresh forever.
const dbxSignal = () => AbortSignal.timeout(30000);
const dbxError = e => (e?.name === 'TimeoutError' || e?.name === 'AbortError') ? 'Dropbox antwortet nicht – bitte erneut aktualisieren' : (e?.message || String(e));
async function tokenRequest(params) {
  const r = await fetch('https://api.dropboxapi.com/oauth2/token', { signal: dbxSignal(), method: 'POST', body: new URLSearchParams({ client_id: DROPBOX_APP_KEY, ...params }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error_description || j.error || ('HTTP ' + r.status)); e.code = j.error; throw e; }
  return j;
}
async function finishLogin(code) {
  const verifier = lsGet('verifier', null); if (!verifier) throw new Error('Anmeldung bitte neu starten.');
  const params = { grant_type: 'authorization_code', code: code.trim(), code_verifier: verifier };
  if (lsGet('withRedirect', false)) params.redirect_uri = redirectUri();
  const j = await tokenRequest(params);
  auth.refresh = j.refresh_token; auth.access = j.access_token; auth.exp = Date.now() + (j.expires_in - 60) * 1000;
  lsSet('refresh', auth.refresh); lsDel('verifier'); lsDel('withRedirect');
}
function logout() {
  auth.refresh = null; auth.access = null; lsDel('refresh'); store.status = 'off';
  ['base', 'rev', 'pending', 'lastSync'].forEach(lsDel);
  store.base = ensure(emptyDoc()); store.rev = null; store.pending = []; view = computeView(); render();
}
async function accessToken() {
  if (auth.access && Date.now() < auth.exp) return auth.access;
  try { const j = await tokenRequest({ grant_type: 'refresh_token', refresh_token: auth.refresh }); auth.access = j.access_token; auth.exp = Date.now() + (j.expires_in - 60) * 1000; return auth.access; }
  catch (e) { if (e.code === 'invalid_grant') { logout(); throw new Error('Dropbox-Anmeldung abgelaufen – bitte neu verbinden.'); } throw e; }
}
const dbxArg = o => JSON.stringify(o).replace(/[\u007f-￿]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
async function dbxDownload(path = DATA_PATH) {
  const r = await fetch('https://content.dropboxapi.com/2/files/download', { signal: dbxSignal(), method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Dropbox-API-Arg': dbxArg({ path }) } });
  if (r.status === 409) { const t = await r.text(); if (t.includes('not_found')) return null; throw new Error('Dropbox: ' + t.slice(0, 120)); }
  if (!r.ok) throw new Error('Dropbox HTTP ' + r.status);
  const metaHdr = r.headers.get('Dropbox-API-Result'); const data = await r.json();
  let rev = metaHdr ? JSON.parse(metaHdr).rev : null;
  if (!rev) { const m = await fetch('https://api.dropboxapi.com/2/files/get_metadata', { signal: dbxSignal(), method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' }, body: JSON.stringify({ path }) }); if (m.ok) rev = (await m.json()).rev; }
  return { data, rev };
}
async function dbxListReviewFiles() {
  let data, files = [], first = true;
  do {
    const endpoint = first ? 'list_folder' : 'list_folder/continue';
    const body = first ? {path:'',recursive:false} : {cursor:data.cursor};
    const r = await fetch('https://api.dropboxapi.com/2/files/' + endpoint, { signal: dbxSignal(),method:'POST',headers:{Authorization:'Bearer '+await accessToken(),'Content-Type':'application/json'},body:JSON.stringify(body)});
    if (!r.ok) {
      const detail=await r.json().catch(()=>({}));
      const reason=detail.error_summary||'';
      throw new Error('Bewertungsdateien nicht lesbar (Dropbox HTTP '+r.status+')'+(/missing_scope/.test(reason)?' – Dropbox-Berechtigung files.metadata.read fehlt':'')+(reason?' · '+reason:''));
    }
    data = await r.json(); first = false;
    files.push(...(data.entries||[]).filter(f=>f['.tag']==='file' && /^womo-bewertung-[a-zA-Z0-9_-]+\.json$/i.test(f.name) && f.size<=2000000));
  } while(data.has_more);
  return files.sort((a,b)=>a.name.localeCompare(b.name));
}
let importingReviews = false;
let reviewImportReport = lsGet('reviewImportReport', null);
function editingInput(){return !!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');}
function reviewReportHtml(){
  const r=reviewImportReport;
  if(importingReviews)return '<div class="tiny muted" role="status">KI-Bewertungen werden geprüft …</div>';
  if(!r)return '<div class="tiny muted">Neue KI-Bewertungen werden beim Öffnen automatisch geprüft.</div>';
  const errors=r.errors||[];
  const line=r.deferred?'Prüfung zurückgestellt – beim nächsten Öffnen erneut':r.fatal?'KI-Abgleich fehlgeschlagen':r.found+' Datei(en) · '+r.count+' übernommen · '+r.skipped+' bereits bekannt'+(r.superseded?' · '+r.superseded+' anderweitig bearbeitet':'');
  return '<div class="card pad stack small" role="status"><b>KI-Abgleich · '+esc(fmtWhen(r.ts))+'</b><span>'+esc(line)+'</span>'
    +(errors.length?'<details><summary style="color:var(--warn)">'+errors.length+' nicht übernommen / Fehler – Details</summary>'+errors.map(e=>'<div class="tiny" style="overflow-wrap:anywhere">'+esc(e)+'</div>').join('')+'</details>':'')+'</div>';
}
async function importReviews(manual=true){
  if(importingReviews){if(manual)toast('KI-Prüfung läuft bereits …');return;}
  if(!connected()||!me()){if(manual)toast('Bitte zuerst mit Dropbox verbinden');return;}
  if(!manual&&editingInput())return;
  importingReviews=true;
  let found=0,count=0,skipped=0,superseded=0,errors=[],fatal=false,deferred=false;
  try{
    if(manual)toast('Dropbox und KI-Bewertungen werden aktualisiert …');
    if(!editingInput())render();
    await sync(true);
    if(store.status!=='ok'||store.pending.length)throw new Error(store.error||'Bitte erst Dropbox abgleichen');
    const files=await dbxListReviewFiles();found=files.length;
    for(const f of files){
      try{
        if(!manual&&editingInput()){deferred=true;break;}
        const remote=await dbxDownload(f.path_lower||f.path_display||f.id);
        if(!remote){errors.push(f.name+': Datei nicht mehr verfügbar');continue;}
        const p=remote.data,trial=clone(view);
        const result=AiReviews.apply(trial,p);
        if(result==='duplicate'){skipped++;continue;}
        if(result==='superseded'){superseded++;continue;}
        if(!manual&&editingInput()){deferred=true;break;}
        commit({t:'aiImport',trip:p.trip,package:p});
        await sync(true);
        if(store.pending.length&&store.status==='ok')await sync(true);
        if(store.base.trips[p.trip]?.aiImports?.includes(p.id))count++;
        else errors.push(f.name+': nicht gespeichert, bitte neu prüfen');
        if(store.status!=='ok'||store.pending.length){fatal=true;errors.push(store.error||'Dropbox-Abgleich nicht abgeschlossen');break;}
      }catch(e){errors.push(f.name+': '+dbxError(e));}
    }
  }catch(e){fatal=true;errors.push(dbxError(e));}
  finally{
    reviewImportReport={ts:Date.now(),found,count,skipped,superseded,errors,fatal,deferred};
    lsSet('reviewImportReport',reviewImportReport);
    importingReviews=false;
    if(!editingInput())render();else renderStatus();
    if(manual||count)toast(fatal?'KI-Abgleich fehlgeschlagen – Details in der Eingabe':count+' Bewertungspaket(e) übernommen · '+skipped+' bereits bekannt'+(superseded?' · '+superseded+' anderweitig bearbeitet':''));
  }
}
function refreshReviews(manual=false){if(connected()&&me())return importReviews(manual);return sync(manual);}
function reviewToken(R){
  const c=(R.comments||[]).slice().reverse().find(x=>x.who==='C');
  return R.aiPackage||c?.id?(R.aiPackage||'')+'|'+(c?.id||''):'';
}
function reviewSeenKey(id,R){return 'seenReview-'+me()+'-'+id+'-'+R.id;}
// Nur tatsächlich offene Bewertungen als neu markieren; erledigte oder ersetzte bleiben im Verlauf.
function reviewUnread(id,R){const T=view.trips[id];if(!T||reviewState(T,R)!=='open')return false;const token=reviewToken(R);return !!token&&lsGet(reviewSeenKey(id,R),'')!==token;}
function markReviewSeen(id,R){const token=reviewToken(R);if(token)lsSet(reviewSeenKey(id,R),token);}
async function dbxUpload(doc, rev) {
  const mode = rev ? { '.tag': 'update', update: rev } : { '.tag': 'add' };
  const r = await fetch('https://content.dropboxapi.com/2/files/upload', { signal: dbxSignal(), method: 'POST',
    headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': dbxArg({ path: DATA_PATH, mode, autorename: false, mute: true, strict_conflict: true }) },
    body: new Blob([JSON.stringify(doc, null, 1)], { type: 'application/octet-stream' }) });
  if (r.status === 409) return { conflict: true };
  if (!r.ok) throw new Error('Dropbox HTTP ' + r.status);
  return { rev: (await r.json()).rev };
}
async function dbxPutFile(path, blob) {
  const r = await fetch('https://content.dropboxapi.com/2/files/upload', { signal: dbxSignal(), method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': dbxArg({ path, mode: 'add', autorename: true, mute: true }) }, body: blob });
  if (!r.ok) throw new Error('Hochladen fehlgeschlagen (' + r.status + ')'); return r.json();
}
let syncTimer = null, syncing = null, syncAgain = false;
function scheduleSync() { if (!connected()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(), 900); }
async function sync(manual) {
  if (!connected()) { if (manual) toast('Noch nicht mit Dropbox verbunden'); return; }
  if (syncing) { syncAgain = true; return syncing; }
  store.status = 'busy'; renderStatus();
  syncing = (async () => {
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const sent = store.pending.length;
        if (!sent) {
          const remote = await dbxDownload();
          if (remote) { if (remote.rev !== store.rev) { store.base = ensure(remote.data); store.rev = remote.rev; } }
          else { const up = await dbxUpload(computeView(), null); if (up.conflict) continue; store.base = computeView(); store.rev = up.rev; }
          if(enqueueInitialPlanRepairs())continue;
          break;
        }
        const up = await dbxUpload(computeView(), store.rev);
        if (up.conflict) { const remote = await dbxDownload(); if (remote) { store.base = ensure(remote.data); store.rev = remote.rev; } else store.rev = null; continue; }
        store.base = clone(store.base); store.pending.slice(0, sent).forEach(op => applyOp(store.base, op));
        store.pending = store.pending.slice(sent); store.rev = up.rev;
        if (!store.pending.length && !enqueueInitialPlanRepairs()) break;
      }
      store.lastSync = Date.now(); store.status = 'ok'; store.error = '';
    } catch (e) {
      store.status = navigator.onLine === false ? 'offline' : 'err'; store.error = dbxError(e);
      if (manual) toast(store.status === 'offline' ? 'Offline – Änderungen bleiben gespeichert' : store.error);
    } finally {
      persist(); view = computeView(); syncing = null;
      const keep = document.activeElement && document.activeElement.matches('input,textarea');
      if (!keep) render(); else renderStatus();
      if (syncAgain) { syncAgain = false; scheduleSync(); }
    }
  })();
  return syncing;
}
function statusInfo() {
  if (!connected()) return { cls: '', text: 'Nicht mit Dropbox verbunden' };
  if (store.status === 'busy') return { cls: 'busy', text: 'Wird abgeglichen …' };
  if (store.status === 'offline') return { cls: 'busy', text: 'Offline – Änderungen werden später gespeichert' };
  if (store.status === 'err') return { cls: 'err', text: 'Abgleich fehlgeschlagen – erneut versuchen' };
  if (store.pending.length) return { cls: 'busy', text: 'Änderungen noch nicht gespeichert' };
  return { cls: 'ok', text: 'Dropbox synchron' + (store.lastSync ? ' · ' + fmtTime(store.lastSync) : '') };
}
function renderStatus() { document.querySelectorAll('[data-status]').forEach(el => { const s = statusInfo(); el.innerHTML = `<span class="dot ${s.cls}"></span>${esc(s.text)}`; }); }

/* ---------- Navigation ---------- */
function route() {
  const p = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (p[0] === 'r' && p[1]) return { v: p[2] || 'route', id: p[1], sub: p[3] || null };
  if (p[0] === 'profil') return { v: 'profile' };
  if (p[0] === 'bearbeiten') return { v: 'tripsEdit' };
  if (p[0] === 'einstellungen') return { v: 'settings' };
  return { v: 'home' };
}
const topHdr = (href, label, title, sub = '', right = '') => `<header class="top"><div class="bar"><a class="back" href="${href}">‹ ${esc(label)}</a>${right}</div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</header>`;
function tabs(id, on) {
  const T = view.trips[id]; const nb = T.reviews.filter(r => reviewState(T,r)==='open').length;
  const t = (k, href, ic, label, badge) => `<a class="${on === k ? 'on' : ''}" href="#/r/${id}/${href}"><span class="ic">${ic}${badge ? `<span class="badge">${badge}</span>` : ''}</span>${label}</a>`;
  return `<nav class="tabs">${t('eingabe', 'eingabe', I.pen, 'Eingabe')}${t('bewertung', 'bewertung', I.star, 'Bewertung', nb)}${t('route', 'route', I.route, 'Route')}</nav>`;
}
const av = w => `<span class="av ${w || 'C'}">${w ? w : 'C'}</span>`;

/* ---------- Ansichten ---------- */
function vLogin() {
  const code = isStandalone() || (lsGet('verifier', null) && !lsGet('withRedirect', false));
  return `<div class="screen"><div class="content notabs" style="justify-content:center;align-items:center;text-align:center;gap:16px">
    <img src="icon-womo-180.png" alt="" style="width:96px;height:96px;border-radius:22px">
    <h1>WoMo-Reisen</h1>
    <p class="sub" style="max-width:320px">Eure Reiseplanung liegt in eurer Dropbox. Ohne Verbindung wird nichts angezeigt.</p>
    <a class="primary" data-act="login" href="${esc(loginHref(!isStandalone()))}" ${isStandalone() ? 'target="_blank" rel="noopener"' : ''} style="max-width:340px;width:100%">Verbindung zur Dropbox herstellen</a>
    ${code ? `<form data-act="code" class="field" style="width:100%;max-width:340px"><label for="code">Nach der Anmeldung zeigt Dropbox einen Code. Kopieren und hier einfügen:</label>
      <input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Code einfügen"><button class="secondary" style="margin-top:6px">Code bestätigen</button></form>` : ''}
    <p class="sub" style="max-width:320px">Tipp: In Safari über Teilen › Zum Home-Bildschirm ablegen, dann über das Symbol öffnen und dort verbinden.</p>
  </div></div>`;
}
function vWho() {
  return `<div class="screen"><div class="content notabs" style="justify-content:center;gap:16px">
    <h1 style="text-align:center">Wer benutzt dieses iPhone?</h1>
    <p class="sub" style="text-align:center">Damit Vorschläge und Auswahl richtig zugeordnet werden. Lässt sich in den Einstellungen ändern.</p>
    <div class="who"><button data-act="setMe" data-w="J">Jörg</button><button data-act="setMe" data-w="A">Anne</button></div>
  </div></div>`;
}
function vHome() {
  const trips = view.order.map(id => ({ id, T: view.trips[id] }));
  const cards = trips.map(({ id, T }) => {
    const ti = tourInfo(view, T); const tot = Math.max(1, T.stations.length);
    const waiting = T.inbox.filter(x => x.status !== 'bewertet').length, open = T.reviews.filter(r => reviewState(T,r)==='open').length, unread=T.reviews.filter(r=>reviewUnread(id,r)).length;
    const path = T.stations.length ? T.stations.filter((s, i) => i === 0 || i === T.stations.length - 1 || s.nights >= 3).map(s => s.name).join(' → ') : 'Noch keine Stationen';
    return `<div style="position:relative"><a class="card tripcard" href="#/r/${id}/route"><div class="ph">${(() => { const f = tripCountries(view, T); return f.length ? `<div class="flags" aria-label="Länder: ${esc(f.join(', '))}">${f.map(cc => `<span>${flagOf(cc)}</span>`).join('')}</div>` : ''; })()}${unread||open ? `<span class="pill p-bad" style="top:10px;right:10px;font-size:12px">${unread ? unread+' neu' : open+' offen'}</span>` : ''}${waiting ? `<span class="pill" style="left:10px;bottom:10px;background:rgba(255,255,255,.92);color:var(--warn);font-size:12px">${waiting} Eintr${waiting > 1 ? 'äge warten' : 'ag wartet'} auf KI-Assistent</span>` : ''}</div>
      <div class="pad stack" style="gap:6px"><div class="between"><span style="font-size:19px;font-weight:700">${esc(T.name)}</span><span class="small muted">${esc(T.period || '')}</span></div>
      <div class="small muted">${esc(path)}</div>
      <div class="progress"><span style="width:${ti.count.fest / tot * 100}%;background:var(--accent)"></span><span style="width:${ti.count.fav / tot * 100}%;background:#8FB3CC"></span></div>
      <div class="row small muted" style="gap:14px"><span><b style="color:var(--accent)">${ti.count.fest}</b> fest</span><span><b style="color:#5B8FA8">${ti.count.fav}</b> Favorit</span><span><b>${ti.count.offen}</b> offen</span>${ti.note != null ? `<span style="margin-left:auto">Note <b style="color:var(--accent)">${num1(ti.note)}</b></span>` : ''}</div></div></a></div>`;
  }).join('');
  return `<div class="screen"><div class="hero"><img src="hero.jpg" alt=""><div class="inner">
    <div class="bar"><span style="font-size:15px;font-weight:600">${me() ? 'Hallo ' + PEOPLE[me()] : ''}</span><span class="row" style="gap:6px"><button class="iconbtn" data-act="refresh" aria-label="Aktualisieren">${I.refresh}</button><a class="iconbtn" href="#/bearbeiten" aria-label="Übersicht bearbeiten">${I.pen}</a></span></div><h1>WoMo-Reisen</h1></div></div>
    <main class="content notabs">
      ${reviewReportHtml()}
      <div class="label">In Planung</div>
      ${cards || '<div class="card empty">Noch keine Reise in Planung.</div>'}
      ${newTrip ? `<form class="card pad stack" data-act="newTrip"><label class="field">Name der Reise<input name="name" placeholder="z. B. Baltikum" autofocus></label><label class="field">Zeitraum, grob oder genau (optional)<input name="period" placeholder="z. B. Juni/Juli, ca. 6 Wochen"></label><label class="field">Erster Reisetag (optional)<input name="start" type="date"></label><div class="tiny muted">Beim Anlegen wird automatisch ein Auftrag für einen ersten Routenvorschlag abgelegt. Keine automatische kostenpflichtige API-Abfrage.</div><div class="row"><button class="primary" style="flex:1">Anlegen</button><button type="button" class="secondary" data-act="newTripCancel">Abbrechen</button></div></form>`
        : `<button class="dash" data-act="newTripOpen">+ Neue Reise planen</button>`}
      <div class="label">Grundlagen</div>
      <a class="card pad row" href="#/profil" style="text-decoration:none;color:inherit"><span class="iconbtn" style="border:0;background:var(--accent-soft)">${I.van}</span><span style="flex:1"><span class="b" style="display:block">Stammprofil</span><span class="small muted">${esc([...(view.profile.info || []).map(x => x.title), 'Gewichte'].join(' · '))}</span></span>${I.chev}</a>
      <a class="foot" href="#/einstellungen" data-status></a>
    </main></div>`;
}

/* ---------- Direkte API-Bewertung (V33, Texte und Folgeaufträge) ---------- */
const WOMO_API='https://gutessen-api.blue-poetry-1592.workers.dev';
let apiBusy=false, apiUsage=null;
function apiDraft(id){return lsGet('apiDraft-'+id,null);}
function apiReport(id,stage,message){lsSet('apiReport-'+id,{ts:Date.now(),stage,message:String(message).slice(0,800)});}
function apiReportHtml(id){
  const r=lsGet('apiReport-'+id,null),d=apiDraft(id);
  if(!r&&!d)return '';
  return '<div class="card pad stack small" role="status"><b>API-Status'+(r?' · '+esc(fmtWhen(r.ts)):'')+'</b>'+
    (r?'<span>'+esc(r.stage)+': '+esc(r.message)+'</span>':'')+
    (d?'<span>API-Antwort auf diesem Gerät zwischengespeichert. Erneute Importprüfung ohne KI-Kosten.</span><button class="secondary" data-act="apiRetry" '+(apiBusy||importingReviews?'disabled':'')+'>Gespeichertes Ergebnis prüfen</button><button class="secondary danger" data-act="apiDiscard" '+(apiBusy?'disabled':'')+'>API-Zwischensicherung verwerfen</button>':'')+'</div>';
}
function apiWork(T){
  return (T?.inbox||[]).filter(x=>x.status==='neu'&&!x.file&&typeof x.text==='string'&&x.text.trim()&&(!x.re||(T.reviews||[]).some(r=>r.id===x.re&&!r.done))).slice(0,10).map(x=>({id:x.id,text:x.text,who:x.who,ts:x.ts,...(x.re?{re:x.re}:{})}));
}
function apiNormalize(result,trip,basis,work,now){
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const str=x=>typeof x==='string';
  const id=x=>str(x)&&/^[A-Za-z0-9_-]{1,100}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
  const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=10?x:null;
  const text=(x,label)=>{assert(str(x)&&x.trim().length>0,label+' fehlt');return x};
  const url=x=>{assert(str(x),'Quellenadresse fehlt');const m=x.match(/^\[[^\]\r\n]*\]\((https?:\/\/[^\s<>]+)\)$/i);const u=m?m[1]:x;assert(/^https?:\/\/[^\s<>"\[\]]+$/i.test(u),'Ungültige Quellenadresse');return u};
  const p=result?.package;
  assert(result?.status==='draft'&&p?.format==='womo-review-v1'&&id(p.id)&&p.id.startsWith('api-')&&p.id.length<=75&&p.trip===trip&&p.basis===basis,'Paket passt nicht zur Anfrage');
  assert(Array.isArray(work)&&work.length>0&&work.every(x=>id(x.id)),'Auftrag ungültig');
  const expected=new Set(work.map(x=>x.id)), seen=new Set();
  assert(Array.isArray(p.reviews)&&p.reviews.length>0&&p.reviews.length<=work.length&&Array.isArray(p.replies)&&p.replies.length===0,'Bewertungen fehlen oder enthalten unerwartete Antworten');
  const reviews=p.reviews.map((e,i)=>{
    assert(Array.isArray(e?.inbox)&&e.inbox.length>0,'Eingangsbezug fehlt');
    for(const x of e.inbox){assert(expected.has(x)&&!seen.has(x),'Unbekannter oder doppelter Eingang');seen.add(x)}
    const targets=new Set(e.inbox.map(x=>work.find(w=>w.id===x)?.re||''));
    assert(targets.size===1,'Unterschiedliche Folgebewertungen müssen getrennt bleiben');
    const r=e.review;
    assert(r&&r.who==='C'&&['lohnt','knapp','nein'].includes(r.verdict),'Bewertung ungültig');
    assert(Array.isArray(r.facts)&&r.facts.every(str)&&Array.isArray(r.sources)&&r.sources.length>0,'Fakten oder Quellen fehlen');
    assert(Array.isArray(r.options)&&r.options.length>0&&r.options.length<=20,'Alternativen fehlen');
    const facts=r.facts.slice();if(str(r.fit)&&r.fit.trim())facts.push('Eignung: '+r.fit);
    const opts=r.options.map((o,j)=>{
      assert(Array.isArray(o?.ops),'Routenoperationen müssen als Liste vorliegen');
      const rec=o.rec===true||(str(o.rec)&&/^(empfohlen|empfehlung)\b/i.test(o.rec.trim()));
      return {k:String.fromCharCode(65+j),title:text(o.title,'Alternative'),effect:text(o.effect,'Auswirkung'),note:[str(o.note)?o.note:'',str(o.rec)?o.rec:''].filter(Boolean).join(' · '),rec,ops:o.ops};
    });
    const before=number(r.noteBefore),after=number(r.noteAfter);
    return {inbox:e.inbox.slice(),review:{id:p.id+'-r'+i,title:text(r.title,'Titel'),who:'C',ts:now,verdict:r.verdict,fit:number(r.fit),rules:str(r.rules)?r.rules:'',noteBefore:before!==null&&after!==null?before:null,noteAfter:before!==null&&after!==null?after:null,cost:str(r.cost)?r.cost:null,summary:text(r.summary,'Zusammenfassung'),facts,recommendation:text(r.recommendation,'Empfehlung'),sources:r.sources.map(s=>({title:text(s?.title,'Quellentitel'),url:url(s.url)})),options:opts}};
  });
  assert(seen.size===expected.size,'Nicht alle Eingänge wurden bewertet');
  return {format:'womo-review-v1',id:p.id,trip,basis,reviews,replies:[]};
}
function apiToken(){return lsGet('womoApiToken','');}
function apiUsageHtml(){
  const u=apiUsage;
  if(!u)return '<div class="tiny muted">Kostenstand noch nicht abgerufen.</div>';
  const dollars=n=>(n/1000000).toFixed(4).replace('.',',')+' USD';
  return '<div class="small" role="status">'+esc(u.month)+' · '+dollars(u.cost_micros)+' / '+dollars(u.limit_micros)+' · '+u.requests+' Anfragen</div><div class="tiny muted">Reserviert: '+dollars(u.reserved_micros)+' · Worker-Schätzung, keine Rechnung.</div>';
}
async function apiCall(path,token,body){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),110000);
  try{
    const opt={method:body?'POST':'GET',headers:{Authorization:'Bearer '+token},signal:ctl.signal,cache:'no-store'};
    if(body){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(body);}
    const r=await fetch(WOMO_API+path,opt),j=await r.json();
    if(!r.ok)throw Error(typeof j.error==='string'?j.error:'API HTTP '+r.status);
    return j;
  }finally{clearTimeout(timer);}
}
function apiSetUsage(u){
  if(u&&/^\d{4}-\d{2}$/.test(u.month)&&u.currency==='USD'&&['cost_micros','limit_micros','reserved_micros','requests'].every(k=>Number.isSafeInteger(u[k])&&u[k]>=0))apiUsage=u;
}
async function apiReadUsage(){
  if(!apiToken())return toast('Bitte den WoMo-Zugang in Einstellungen eintragen');
  try{apiSetUsage(await apiCall('/womo-usage',apiToken()));render();}
  catch(e){toast(e.name==='AbortError'?'API-Zeitlimit erreicht':e.message);}
}
function apiContext(d,T,work=[]){
  const p=d.profile||{};
  return {profile:{criteria:p.criteria||[],weights:p.weights||{},info:(p.info||[]).filter(x=>/womo|wohnmobil|fahrzeug|hund/i.test(x.title||''))},
    followups:work.filter(w=>w.re).map(w=>{
      const r=T.reviews.find(x=>x.id===w.re);
      return {inbox:w.id,review:r?{id:r.id,title:r.title,summary:r.summary,facts:r.facts,recommendation:r.recommendation,sources:r.sources,options:r.options,comments:r.comments||[]}:null};
    }),
    requestedFormat:{followups:'Für jeden Folgeauftrag die verknüpfte frühere Bewertung anhand des neuen Texts und aktuellen Reisestands neu bewerten; unterschiedliche frühere Bewertungen getrennt halten. Keine alte Entscheidung übernehmen.',operations:'Jede positive Alternative mit Auswirkung auf die Route muss umsetzbare Routenoperationen in options.ops enthalten, einschließlich exakter vorhandener Stations-ID für die Position, Campingplatzname und verifizierter GPS-Koordinaten (lat, lon) für neue Plätze. Zusammengesetzte Ortsnamen beachten. Keine leeren ops bei Campingplatzauswahl, sofern eine Route angepasst werden soll. Belegte Angaben verwenden, keine unbekannten Etappenwerte erfinden. Bestätigte Orte und gebuchte Plätze schützen. Nur Vorschläge, niemals direkt ausführen.',allowedOperations:['insert','remove','replace','nights','patch','addCand','choose','homeLeg']},
    trip:{name:T.name,period:T.period,start:T.start,notes:T.notes,weights:T.weights,crit:T.crit,homeLeg:T.homeLeg,
    stations:(T.stations||[]).map(s=>({id:s.id,name:s.name,nights:s.nights,ort:s.ort,status:s.status,chosen:s.chosen,lat:s.lat,lon:s.lon,cc:s.cc,legIn:s.legIn,note:s.note,tags:s.tags,
    candidates:(s.candidates||[]).map(c=>({id:c.id,name:c.name,place:c.place,price:c.price,scores:c.scores,summary:c.summary,hardFail:c.hardFail,dropped:c.dropped}))}))}};
}
async function apiImportDraft(id,d){
  if(!d||d.trip!==id||!Array.isArray(d.work)||!d.work.length)throw Error('Keine gültige API-Zwischensicherung');
  apiReport(id,'Importprüfung','Antwort empfangen; Format und Eingänge werden geprüft');
  const p=apiNormalize(d.result,id,d.basis,d.work,d.ts);
  await sync(true);
  const fresh=view.trips[id];
  if(store.status!=='ok'||store.pending.length||!fresh)throw Error('Dropbox-Abgleich nicht abgeschlossen');
  if(fresh.aiImports?.includes(p.id)){lsDel('apiDraft-'+id);apiReport(id,'Erfolg','Bewertung bereits übernommen');return;}
  if(AiReviews.basis(view,fresh)!==d.basis||d.work.some(x=>{const y=fresh.inbox.find(z=>z.id===x.id);return !y||y.status!=='neu'||y.text!==x.text||y.ts!==x.ts||y.who!==x.who||y.file||(y.re||'')!==(x.re||'')||(x.re&&!fresh.reviews.some(r=>r.id===x.re&&!r.done));}))throw Error('Eingang oder Reise inzwischen geändert – Ergebnis nicht übernommen');
  if(AiReviews.apply(clone(view),p)!=='applied')throw Error('Bewertung nicht mehr aktuell');
  const name='womo-bewertung-'+p.id+'.json',path='/'+name;
  // Striktes add ohne Umbenennung; vorhandenes identisches Paket kann erneut importiert werden.
  const prior=await dbxDownload(path);
  if(prior){
    if(JSON.stringify(prior.data)!==JSON.stringify(p))throw Error('Bewertungsdatei existiert mit abweichendem Inhalt');
  }else{
    const r=await fetch('https://content.dropboxapi.com/2/files/upload',{signal:dbxSignal(),method:'POST',
      headers:{Authorization:'Bearer '+await accessToken(),'Content-Type':'application/octet-stream','Dropbox-API-Arg':dbxArg({path,mode:'add',autorename:false,mute:true,strict_conflict:true})},
      body:new Blob([JSON.stringify(p)],{type:'application/octet-stream'})});
    if(!r.ok)throw Error('Paket-Upload fehlgeschlagen (Dropbox HTTP '+r.status+')');
  }
  apiReport(id,'Dropbox','Bewertungsdatei gespeichert; Übernahme läuft');
  await importReviews(true);
  if(!store.base.trips[id]?.aiImports?.includes(p.id))throw Error('Paket gespeichert – Importstatus prüfen');
  lsDel('apiDraft-'+id);
  apiReport(id,'Erfolg','API-Bewertung übernommen');
  toast('API-Bewertung übernommen');
}
async function apiRun(id,retry=false){
  if(apiBusy||importingReviews)return toast('KI-Abgleich läuft bereits');
  if(!connected()||!me())return toast('Bitte zuerst Dropbox verbinden');
  const existing=apiDraft(id);
  if(!retry&&existing)return toast('Gespeichertes Ergebnis prüfen oder verwerfen – keine neue Anfrage');
  const token=apiToken();if(!retry&&!token){location.hash='#/einstellungen';return toast('Bitte den WoMo-Zugang einrichten');}
  apiBusy=true;
  let stage='Dropbox-Abgleich';
  try{
    document.activeElement?.blur();render();
    if(retry){stage='Importprüfung';await apiImportDraft(id,existing);return;}
    await importReviews(true);
    if(store.status!=='ok'||store.pending.length||reviewImportReport?.fatal)throw Error('Dropbox-Abgleich nicht abgeschlossen');
    const T=view.trips[id],work=apiWork(T);
    if(!work.length){apiReport(id,'Keine Anfrage','Keine offenen Texteingänge – keine KI-Kosten');return toast('Keine offenen Texteingänge – keine KI-Kosten');}
    const basis=AiReviews.basis(view,T),context=apiContext(view,T,work);
    if(!confirm(work.length+' offene(n) Auftrag/Aufträge jetzt kostenpflichtig mit OpenAI bewerten? Relevante Reise-, Profil- und verknüpfte Bewertungsinformationen werden übertragen. Die Route ändert sich erst durch eure Entscheidung.'))return;
    if(new TextEncoder().encode(JSON.stringify({trip:id,work,context})).length>60000)throw Error('Auftrag zu groß – bitte bisherigen ChatGPT-Weg nutzen');
    stage='API-Anfrage';apiReport(id,stage,'Recherche gestartet');toast('API recherchiert …');
    const result=await apiCall('/womo-review',token,{trip:id,basis,work,context});
    apiSetUsage(result.usage);
    if(result.status==='nothing_to_do'){apiReport(id,'Keine Anfrage','Keine Bewertung notwendig');return;}
    stage='Importprüfung';
    const d={trip:id,basis,work,ts:Date.now(),result};
    lsSet('apiDraft-'+id,d);
    if(!apiDraft(id))apiReport(id,stage,'Lokale Zwischensicherung nicht verfügbar; Import wird versucht');
    await apiImportDraft(id,d);
  }catch(e){const msg=e.name==='AbortError'?'Zeitlimit erreicht – Kostenstand prüfen, nicht sofort wiederholen':e.message;apiReport(id,stage,msg);toast(msg+' – Kostenstand prüfen');}
  finally{apiBusy=false;if(!editingInput())render();}
}

function vEingabe(id) {
  const T = view.trips[id];
  const list = T.inbox.slice(0, 30).map(x => `<div class="entry">${av(x.who)}<span class="txt">${esc(x.text)}${x.file ? `<br><span class="tiny muted">${/\.(jpe?g|png|heic|gif|webp)$/i.test(x.file) ? '🖼' : '📎'} ${esc(x.file.split('/').pop().replace(/^\d+-/, ''))}</span>` : ''}<br><span class="tiny muted">${esc(PEOPLE[x.who] || '')} · ${fmtWhen(x.ts)}</span></span>
    <span class="stack" style="gap:4px;align-items:flex-end">${x.status === 'bewertet' ? `<span class="pill p-ok">bewertet</span>` : `<span class="pill p-bad">neu</span>`}<button class="toplink tiny danger" data-act="delInbox" data-i="${x.id}" aria-label="Eintrag löschen" style="min-height:32px;padding:0 2px">Löschen</button></span></div>`).join('');
  const waiting = T.inbox.filter(x => x.status !== 'bewertet').length, todo = aiTodo(T), anyTodo = aiTodoAll();
  return `<div class="screen">${topHdr('#/', 'Reisen', `${T.name} · Eingabe`, 'Alles rein – KI-Assistent sortiert, prüft und bewertet')}
  <main class="content">
    <form class="bigform" data-act="inbox"><label class="vh" for="idee">Idee, Vorschlag, Kriterium oder Link</label>
      <textarea id="idee" name="text" placeholder="Ideen, Orte, Wünsche, Kriterien, Links, KI-Antworten … einfach hier hinein schreiben oder einfügen.">${esc(lsGet('draft-' + id, ''))}</textarea>
      ${(attach[id] || []).length ? `<div class="attach">${attach[id].map((a, i) => `<span class="thumb">${a.url ? `<img src="${a.url}" alt="">` : `<span class="tiny">📄 ${esc(a.file.name || 'PDF')}</span>`}<button type="button" data-act="unattach" data-n="${i}" aria-label="Anhang entfernen">×</button></span>`).join('')}</div>` : ''}
      <div class="tools"><button type="button" class="iconbtn" data-act="paste" aria-label="Aus Zwischenablage einfügen (Text oder Bild)">${I.paste}</button>
        <label class="iconbtn" aria-label="Foto oder Datei" style="cursor:pointer">${I.cam}<input type="file" class="vh" data-act="file" accept="image/*,application/pdf" multiple></label>
        <button class="primary round" style="margin-left:auto;min-height:44px">Ablegen${(attach[id] || []).length ? ` (${attach[id].length} ${attach[id].length > 1 ? 'Anhänge' : 'Anhang'})` : ''}</button></div>
    </form>
    <div class="card" style="overflow:hidden"><div class="between pad" style="padding-bottom:4px"><span class="label" style="padding:0">Zuletzt abgelegt</span><span class="small muted">${waiting ? `${waiting} warte${waiting > 1 ? 'n' : 't'} auf KI-Assistent` : 'alles bewertet'}</span></div>
      ${list || '<div class="empty">Noch nichts abgelegt.</div>'}</div>
    ${todo.length || anyTodo ? `<a class="secondary" href="${NUDGE_URL}" target="_blank" rel="noopener" data-act="nudge" style="min-height:48px">ChatGPT anstoßen${todo.length ? ` (${esc(todo.join(' · '))})` : ''}</a>` : '<span class="secondary off" aria-disabled="true" style="min-height:48px">ChatGPT anstoßen</span>'}
    <div class="tiny muted" style="text-align:center">Optional sofort: ChatGPT öffnen, den kopierten Auftrag einfügen und senden. Der Auftrag enthält das Projekt und die aktuellen Arbeitsanweisungen; auch ein neuer Chat kann sich einlesen. Ansonsten läuft die KI-Prüfung täglich; fertige Pakete werden beim Öffnen automatisch übernommen.</div>
    <button class="secondary" data-act="apiRun" style="min-height:48px" ${apiBusy||importingReviews||apiDraft(id)||!apiWork(T).length?'disabled':''}>${apiBusy?'API recherchiert …':'API-Bewertung starten ('+apiWork(T).length+')'}</button>
    <div class="tiny muted" style="text-align:center">Optional kostenpflichtig · offene Text- und Folgeaufträge dieser Reise. Die KI schlägt vor, ihr entscheidet. ${apiToken()?'':'Zugang in Einstellungen hinterlegen.'}</div>
    ${apiUsageHtml()}
    ${apiReportHtml(id)}
    <button class="secondary" data-act="aiImport" style="min-height:48px" ${importingReviews?'disabled':''}>Neue Bewertungen übernehmen</button>
    ${reviewReportHtml()}
    <div class="tiny muted" style="text-align:center">Die Route bleibt unverändert, bis ihr eine Alternative entscheidet. Fehlende Angaben werden für die manuelle oder tägliche ChatGPT-Prüfung automatisch erkannt.</div>
  </main>${tabs(id, 'eingabe')}</div>`;
}
const verdictPill = v => v === 'lohnt' ? '<span class="pill p-ok">lohnt sich</span>' : v === 'knapp' ? '<span class="pill p-warn">knapp</span>' : v === 'nein' ? '<span class="pill p-bad">lohnt nicht</span>' : v ? `<span class="pill p-grey">${esc(v)}</span>` : '';
let pickSel = {};
const selOf = R => pickSel[R.id] || (R.votes || {})[me()] || ((R.options || []).find(o => o.rec) || {}).k || null;
function votesHtml(R) {
  const v = R.votes || {}; if (!v.J && !v.A) return '';
  const differ = v.J && v.A && v.J !== v.A;
  return `<div class="row tiny" style="gap:6px;flex-wrap:wrap">${v.A ? `<span class="pill p-anne">Vorschlag Anne: ${esc(v.A)}</span>` : ''}${v.J ? `<span class="pill p-joerg">Vorschlag Jörg: ${esc(v.J)}</span>` : ''}${differ ? '<span class="pill p-warn" style="margin-left:auto">unterschiedlich – bitte absprechen</span>' : ''}</div>`;
}
function decideBtn(id, R) {
  if(reviewState(view.trips[id],R)!=='open')return '';
  const k = selOf(R); if (!k) return `<span class="small muted">Alternative antippen</span>`; if (k === '_gv') return '';
  const O=(R.options||[]).find(o=>o.k===k);
  if(!O||!AiReviews.canDecide(view,view.trips[id],R,O))return `<span class="stack"><span class="tiny muted">Diese Routenänderung muss auf dem aktuellen Plan geprüft werden.</span><button class="secondary round" data-act="aiRecheck" data-r="${esc(R.id)}">Erneut bewerten</button></span>`;
  const plan=campDecisionPlan(view.trips[id],R,O);
  if(plan?.mode==='conflict')return '<span class="small muted">Dieser Campingplatz wurde ausgeschlossen. Bitte einen anderen Platz wählen oder den Ausschluss in der Route prüfen.</span>';
  const mineVoted = (R.votes || {})[me()] === k;
  return `<span class="row" style="gap:6px">${mineVoted ? '' : `<button class="secondary round" data-act="vote" data-r="${R.id}" data-k="${esc(k)}">${esc(k)} vorschlagen</button>`}<button class="primary round" data-act="decide" data-r="${R.id}" data-k="${esc(k)}">${esc(k)} entscheiden</button></span>`;
}
const nextK = R => String.fromCharCode(Math.max(68, ...(R.options || []).map(o => o.k.charCodeAt(0))) + 1);
function eTile(R) { return `<button class="opt ${selOf(R) === '_gv' ? 'sel' : ''}" data-act="sel" data-r="${R.id}" data-k="_gv" style="grid-column:1/-1"><span class="k" style="background:#FBF1CF;color:#8A6700">${nextK(R)}</span><span class="t">Eigener Gegenvorschlag …</span></button>${selOf(R) === '_gv' ? `<div style="grid-column:1/-1">${counterForm(R)}</div>` : ''}`; }
function counterForm(R) { return `<form class="stack" data-act="counter" data-r="${R.id}" style="gap:6px"><label class="vh" for="ct-${R.id}">Gegenvorschlag</label><textarea id="ct-${R.id}" rows="3" placeholder="Euer Gegenvorschlag – z. B. andere Reihenfolge, andere Orte, mehr Nächte …"></textarea><button class="primary round" style="align-self:flex-end">Gegenvorschlag ablegen</button></form>`; }
function vBewertung(id) {
  const T = view.trips[id];
  const open = T.reviews.filter(r => reviewState(T,r)==='open'), waiting=T.reviews.filter(r=>reviewState(T,r)==='waiting'), done = T.reviews.filter(r => ['done','replaced'].includes(reviewState(T,r))).slice(0, 10);
  const card = R => {
    const opts = reviewState(T,R)!=='open'?'':(R.options || []).map(o => `<button class="opt ${selOf(R) === o.k ? 'sel' : ''}" data-act="sel" data-r="${R.id}" data-k="${esc(o.k)}"><span class="k">${esc(o.k)}</span><span class="t">${esc(o.title)}${o.rec ? ' <b style="color:var(--accent)">★</b>' : ''}</span></button>`).join('') + (R.options && R.options.length ? eTile(R) : '');
    return `<div class="card pad stack"><div class="between" style="align-items:flex-start"><div><div class="b">${esc(R.title)} ${reviewUnread(id,R)?'<span class="pill p-ok">Neu</span>':''}</div><div class="tiny muted">${R.who ? esc(PEOPLE[R.who]) + ' · ' : ''}bewertet ${fmtWhen(R.ts)}</div></div>${verdictPill(R.verdict)}</div>
      ${R.noteBefore != null ? `<div class="small">Tour-Note <b>${num1(R.noteBefore)} → ${num1(R.noteAfter)}</b>${R.cost ? ` · ${esc(R.cost)}` : ''}</div>` : ''}
      ${R.summary ? `<div class="small muted">${esc(R.summary)}</div>` : ''}
      ${(R.comments || []).length ? `<div class="comments">${R.comments.slice(-3).map(c => `<div><b>${esc(PEOPLE[c.who] || '?')}:</b> ${esc(c.text)}</div>`).join('')}</div>` : ''}
      ${reviewStateHtml(T,R)}
      ${opts ? `<div class="opts">${opts}</div>${votesHtml(R)}` : ''}
      <div class="between" style="flex-wrap:wrap;gap:8px"><a href="#/r/${id}/bewertung/${R.id}" class="small" style="text-decoration:none">Prüfbericht ›</a>${opts ? decideBtn(id, R) : ''}</div></div>`;
  };
  return `<div class="screen">${topHdr('#/', 'Reisen', 'Bewertung', open.length||waiting.length ? `${open.length} entscheidbar · ${waiting.length} wartet auf KI` : 'Keine offenen Bewertungen')}
  <main class="content">${critLink(id, 'b')}${[...open,...waiting].map(card).join('') || '<div class="card empty">Nichts zu entscheiden. Neue Ideen in die Eingabe legen oder den täglichen KI-Lauf abwarten.</div>'}
  ${done.length ? `<div class="label">Erledigt</div><div class="card">${done.map(R => `<a class="entry" href="#/r/${id}/bewertung/${R.id}" style="text-decoration:none;color:inherit"><span class="txt"><b>${esc(R.title)}</b> ${reviewUnread(id,R)?'<span class="pill p-ok">Neu</span>':''}<br><span class="tiny muted">${R.done?esc(R.done.k)+' übernommen von '+esc(PEOPLE[R.done.who]||'?')+' · '+fmtWhen(R.done.ts):'Durch neuere Bewertung ersetzt'}</span></span>${I.chev}</a>`).join('')}</div>` : ''}
  </main>${tabs(id, 'bewertung')}</div>`;
}
/* Match the already researched sources to an alternative, without inventing URLs. */
function optionSources(T,R,O){
  const norm=s=>(' '+String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[ł]/g,'l').replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ');
  const names=new Set(), direct=[], addName=n=>{const x=norm(n).trim();if(x.length>=4&&!['camping','campingplatz','stellplatz','route','nicht übernehmen'].includes(x))names.add(' '+x+' ');};
  const addCand=c=>{if(c){addName(c.name);if(Array.isArray(c.links))direct.push(...c.links);}};
  const title=String(O.title||'');
  // A negative/no-change option must not inherit sources just because it names a rejected place.
  const negative=/\b(?:nicht\s+übernehmen|unverändert|verzichten|auslassen|ablehnen)\b/i.test(title)&&!(O.ops||[]).length;
  if(!negative){
    addName(title.split(',')[0].trim());
    for(const r of O.ops||[]){
      if(r.t==='addCand')addCand(r.cand);
      if(r.t==='choose'){
        const s=(T.stations||[]).find(s=>s.id===r.id);
        addCand(s?.candidates?.find(c=>c.id===r.cand));
      }
      if(r.t==='insert'||r.t==='replace'){
        const s=r.station;
        for(const c of s?.candidates||[])if(!s.chosen||c.id===s.chosen)addCand(c);
      }
    }
  }
  const matched=(R.sources||[]).filter(s=>!negative&&[...names].some(n=>norm(s?.title).includes(n)));
  const seen=new Set(), valid=s=>s&&typeof s.url==='string'&&/^https?:\/\/[^\s<>"\[\]]+$/i.test(s.url);
  const links=[...matched,...direct].filter(s=>{if(!valid(s)||seen.has(s.url))return false;seen.add(s.url);return true;});
  const pincamp=s=>/pincamp/i.test(s.title||'')||/^https?:\/\/(?:[^/]+\.)?pincamp\.[a-z]+(?:\/|$)/i.test(s.url);
  return links.sort((a,b)=>Number(pincamp(b))-Number(pincamp(a)));
}
function optionSourcesHtml(T,R,O){
  const sources=optionSources(T,R,O);
  if(!sources.length)return '';
  return '<div class="option-links small"><b>Recherche:</b> '+sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(String(s.title||s.url).replace(/;\s*abgerufen am\s+.*$/i,''))+'</a>').join(' · ')+'</div>';
}
function vReview(id, rid) {
  const T = view.trips[id], R = T.reviews.find(r => r.id === rid);
  if (!R) return vBewertung(id);
  markReviewSeen(id,R);
  const v = R.votes || {}, state=reviewState(T,R);
  const opts = (R.options || []).map(o => {
    const links=optionSourcesHtml(T,R,o), selected=(R.done?R.done.k:selOf(R))===o.k;
    const button=`<button class="optlong ${(R.done ? R.done.k : selOf(R)) === o.k ? 'sel' : ''}" data-act="sel" data-r="${R.id}" data-k="${esc(o.k)}" ${state!=='open' ? 'disabled' : ''}><span class="av C" style="background:var(--accent-soft);color:var(--accent-dark)">${esc(o.k)}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><span class="between small b">${esc(o.title)}${o.rec ? '<span class="pill p-solid">Empfehlung</span>' : ''}</span>${o.effect ? `<span class="tiny">${esc(o.effect)}</span>` : ''}${o.note ? `<span class="tiny muted">${esc(o.note)}</span>` : ''}</span></button>`;
    return links?'<div class="option-with-links '+(selected?'sel':'')+'">'+button+links+'</div>':button;
  }).join('');
  const eLong = state!=='open' || !opts ? '' : `<button class="optlong ${selOf(R) === '_gv' ? 'sel' : ''}" data-act="sel" data-r="${R.id}" data-k="_gv"><span class="av C" style="background:#FBF1CF;color:#8A6700">${nextK(R)}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><span class="small b">Eigener Gegenvorschlag</span><span class="tiny muted">KI-Assistent bewertet ihn beim nächsten täglichen Lauf oder manuellen Anstoß</span></span></button>${selOf(R) === '_gv' ? counterForm(R) : ''}`;
  const comments = (R.comments || []).map(c => `<div><b>${esc(PEOPLE[c.who] || '?')}:</b> ${esc(c.text)}</div>`).join('');
  return `<div class="screen">${topHdr(`#/r/${id}/bewertung`, 'Bewertung', R.title, `${R.who ? 'Vorschlag von ' + esc(PEOPLE[R.who]) + ' · ' : ''}geprüft ${fmtWhen(R.ts)}`)}
  <main class="content">
    <div class="card pad kpis"><div><div class="tiny muted">Passt es?</div><div class="v">${R.fit != null ? num1(R.fit) : '–'}</div><div class="tiny" style="color:var(--ok)">${esc(R.rules || '')}</div></div>
      <div><div class="tiny muted">Tour-Note</div><div class="v" style="font-size:18px">${R.noteBefore != null ? num1(R.noteBefore) + ' → ' + num1(R.noteAfter) : '–'}</div><div class="tiny">${verdictPill(R.verdict)}</div></div>
      <div><div class="tiny muted">Kosten</div><div class="v" style="font-size:16px;color:var(--muted)">${esc(R.cost || '–')}</div></div></div>
    ${(R.facts || []).length ? `<div class="card pad stack small" style="gap:4px"><b>Fakten &amp; Auswirkungen</b>${R.facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
    ${reviewStateHtml(T,R)}
    ${opts&&state!=='waiting' ? `<div class="label">${state==='replaced'?'Frühere Alternativen':'Alternativen'}</div>${opts}${eLong}${state==='open'?votesHtml(R):''}` : ''}
    ${R.recommendation ? `<div class="card pad small"><b>Empfehlung:</b> ${esc(R.recommendation)}</div>` : ''}
    ${(R.sources || []).length ? `<div class="tiny muted">Quellen: ${R.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join(' · ')}</div>` : ''}
    <div class="comments">${comments}<form data-act="rcomment" data-r="${R.id}" class="row"><label class="vh" for="rc">Rückfrage</label><input id="rc" placeholder="Rückfrage an KI-Assistent …"><button class="secondary" style="min-height:40px">Senden</button></form></div>
    ${state==='open'? `<form class="card pad stack" data-act="apiClarify" data-r="${esc(R.id)}"><label class="field">Antwort / Ergänzung zur Bewertung<textarea rows="2" placeholder="Offene Fragen beantworten oder neue Angaben ergänzen …"></textarea></label><button class="secondary">Zur erneuten Bewertung ablegen</button><div class="tiny muted">Danach per API oder wie bisher bewerten lassen. Noch keine Kosten und keine Routenänderung.</div></form>`:''}
    ${R.done ? `<div class="card pad small">${esc(R.done.k)} übernommen von ${esc(PEOPLE[R.done.who] || '?')} · ${fmtWhen(R.done.ts)}</div>` : state==='open' && opts && selOf(R) !== '_gv' ? `<div class="row" style="justify-content:flex-end">${decideBtn(id, R)}</div>` : ''}
  </main>${tabs(id, 'bewertung')}</div>`;
}
let routeMode = lsGet('routeMode', 'aus'), mapBig = false, reorderTrip=null;
function stationMoveButtons(T,S){
  const i=T.stations.findIndex(s=>s.id===S.id);
  return [-1,1].map(dir=>{
    const n=T.stations[i+dir],label=dir===-1?'Nach oben':'Nach unten';
    return '<button class="secondary round" style="min-height:44px;min-width:44px" data-act="moveStation" data-s="'+esc(S.id)+'" data-neighbor="'+esc(n?.id||'')+'" data-d="'+dir+'" aria-label="'+label+': '+esc(S.name)+'" '+(!n?'disabled':'')+'>'+(dir===-1?'↑':'↓')+'</button>';
  }).join('');
}
function routeReorderHtml(id,T){
  if(reorderTrip!==id)return '';
  return '<div class="card pad stack"><div class="between"><b>Reihenfolge ändern</b><button class="secondary round" data-act="reorderToggle">Fertig</button></div>'+
    T.stations.map((s,i)=>'<div class="between" style="gap:8px"><div style="flex:1;min-width:0"><b>'+String(i+1)+'. '+esc(s.name)+'</b><div class="tiny muted">'+esc(s.nights)+' Nächte'+(s.status==='fest'?' · fest':'')+'</div></div><div class="row" style="gap:4px">'+stationMoveButtons(T,s)+'</div></div>').join('')+
    '<div class="tiny muted">Pfeile ändern die Route direkt. Keine API-Kosten. Etappen mit neuer Verbindung werden zur Neuberechnung vorgemerkt.</div></div>';
}
function vRoute(id) {
  const T = view.trips[id], ti = tourInfo(view, T);
  const chips = [T.start && ti.n ? `${dShort(T.start)} – ${dShort(ti.end)}` : (T.period || (T.start ? 'ab ' + dShort(T.start) : '')), ti.n ? `${ti.n} Nächte · ${T.stations.length} Orte` : '', ti.km ? `${ti.pendingLegs?'Teilstrecke':'ca.'} ${Math.round(ti.km).toLocaleString('de-DE')} km · ${Math.round(ti.h)} h` : '', ti.cost ? `${T.stations.some(s=>!Number.isFinite((chosenOf(s)||bestCands(view,T,s)[0])?.price))?'Übernachtung (Teilwert)':'Übernachtung ca.'} ${eur(ti.cost)}` : '', ti.toll ? `${ti.pendingLegs?'Maut (Teilwert)':'Maut ca.'} ${eur(ti.toll)}` : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');
  const reason = (ti.strong.length || ti.weak.length || ti.warn) ? `<div class="tiny" style="color:#45443F">${ti.strong.length ? 'Stark: ' + esc(ti.strong.join(', ')) : ''}${ti.strong.length && (ti.weak.length || ti.warn) ? ' · ' : ''}${ti.weak.length || ti.warn ? 'Schwach: ' + esc([...ti.weak, ti.warn ? `${ti.warn} lange Etappe${ti.warn > 1 ? 'n' : ''}` : ''].filter(Boolean).join(', ')) : ''}</div>` : '';
  const compact = routeMode === 'kompakt';
  const rows = T.stations.map(S => {
    const C = chosenOf(S); const d = ti.dates[S.id]; const st = S.status || 'offen';
    const leg = S.legIn ? `<div class="leg"><div class="rail"><i></i></div><div class="t ${S.legIn.warn ? 'warn' : ''}">${S.legIn.warn ? '⚠ ' : ''}${S.legIn.km ? '~' + S.legIn.km + ' km' : ''}${S.legIn.h ? ' · ' + hrs(S.legIn.h) : ''}${S.legIn.note ? ' · ' + esc(S.legIn.note) : ''}</div></div>` : '';
    const nCand = (S.candidates || []).filter(c => !c.dropped).length;
    const best = !C && nCand ? bestCands(view, T, S).find(c => !c.hardFail) : null;
    const shown = C || best; const open = shown && (shown.clarify || []).length ? ' · ⚠ zu klären' : '';
    const place = (C ? '⛺ ' + C.name : best ? `⛺ ${best.name} (Vorschlag${nCand > 1 ? ', ' + nCand + ' Plätze' : ''})` : 'Campingplatz noch offen') + open;
    const ort = S.ort || 'offen';
    const pill = (ort === 'ok' ? '<span class="pill p-soft">Ort ✓</span>' : ort === 'optional' ? '<span class="pill p-opt">optional</span>' : '<span class="pill p-grey">Ort offen</span>')
      + (st === 'fest' ? '<span class="pill p-solid">Platz fest</span>' : st === 'fav' ? '<span class="pill p-soft">Platz ★</span>' : '');
    const tags = compact ? '' : (S.tags || []).map(t => `<span class="tag ${t.startsWith('!') ? 'warn' : t.startsWith('+') ? 'info' : ''}">${esc(t.replace(/^[!+]/, ''))}</span>`).join('');
    return (compact ? '' : leg) + `<div class="stop ${ort === 'optional' ? 'opt' : ''}"><div class="rail"><i class="${st === 'fest' ? 'fest' : ''}"></i></div><a class="card" href="#/r/${id}/station/${S.id}">
      <div class="between"><span class="b">${esc(S.name)}</span><span class="row" style="gap:6px">${S._sc != null ? `<b style="color:var(--accent)">${num1(S._sc)}</b>` : ''}${pill}</span></div>
      <div class="small muted">${d ? (S.nights > 1 ? `${dShort(d.from)}–${dShort(d.to)}` : dShort(d.from)) + ' · ' : ''}${S.nights} ${S.nights === 1 ? 'Nacht' : 'N.'}${compact ? '' : ' · ' + esc(place)}</div>
      ${routeGapsHtml(view,T,S)}
      ${tags ? `<div class="row" style="gap:5px;flex-wrap:wrap">${tags}</div>` : ''}</a></div>`;
  }).join('');
  const H = homeOf(view, T);
  const legHtml = L => L ? `<div class="leg"><div class="rail"><i></i></div><div class="t ${L.warn ? 'warn' : ''}">${L.warn ? '⚠ ' : ''}${L.km ? '~' + L.km + ' km' : ''}${L.h ? ' · ' + hrs(L.h) : ''}${L.note ? ' · ' + esc(L.note) : ''}</div></div>` : '';
  const homeRow = (lbl, d) => `<div class="stop"><div class="rail"><i class="fest"></i></div><div class="card"><div class="between"><span class="b">${lbl}: ${esc(H.name || 'Zuhause')}</span>${I.van ? `<span class="muted" style="display:inline-flex;width:18px;height:18px">${I.van}</span>` : ''}</div><div class="small muted">${d ? dShort(d) + ' · ' : ''}${esc(H.address || '')}</div></div></div>`;
  const allRows = H && T.stations.length ? homeRow('Start', T.start) + rows + (compact ? '' : legHtml(T.homeLeg)) + homeRow('Ende', T.start ? ti.end : null) : rows;
  return `<div class="screen">${topHdr('#/', 'Reisen', 'Route', '', `<a class="toplink" href="#/r/${id}/verlauf">Verlauf ↺</a>`).replace('</h1>', `</h1>`)}
  <main class="content">
    <div class="between" style="align-items:flex-end"><span class="b">${esc(T.name)}</span>${ti.note != null ? `<span class="small muted">Tour-Note <b style="color:var(--accent);font-size:18px">${num1(ti.note)}</b></span>` : ''}</div>
    ${reason}
    <div class="chips">${chips}</div>
    ${ti.pendingLegs?'<div class="tiny muted">⚠ '+ti.pendingLegs+' Etappe(n) neu zu berechnen. Kilometer, Fahrzeit und Maut sind noch unvollständig.'+(T.stations.length&&legNeedsWork(T.homeLeg)?' Rückfahrt offen.':'')+'</div>':''}
    ${T.stations.some(S=>!stationCoords(S,chosenOf(S)||bestCands(view,T,S)[0]))?'<div class="tiny muted">⚠ Kartenlage fehlt für: '+esc(T.stations.filter(S=>!stationCoords(S,chosenOf(S)||bestCands(view,T,S)[0])).map(S=>S.name).join(', '))+'. In der Station unter Position und Kartenlage ergänzen.</div>':''}
    <div id="map" class="${mapBig ? 'big' : ''}"></div>
    <div class="between"><div class="seg" style="flex:1"><button class="${compact ? 'on' : ''}" data-act="mode" data-m="kompakt">Kompakt</button><button class="${compact ? '' : 'on'}" data-act="mode" data-m="aus">Ausführlich</button></div><button class="secondary round" data-act="mapBig" style="margin-left:8px">${mapBig ? 'Karte klein' : 'Karte groß'}</button></div>
    <div class="tiny muted"><b style="color:var(--accent)">${ti.count.fest}</b> fest · <b>${ti.count.fav}</b> Favorit · <b>${ti.count.offen}</b> offen${ti.warn ? ` · ⚠ ${ti.warn} Hinweis${ti.warn > 1 ? 'e' : ''}` : ''}</div>
    ${T.stations.length>1&&reorderTrip!==id?'<button class="secondary" data-act="reorderToggle" style="min-height:44px">Reihenfolge ändern ↑↓</button>':''}
    ${routeReorderHtml(id,T)}
    <div class="tl">${allRows || '<div class="card empty">Noch keine Stationen. Ideen in die Eingabe legen – KI-Assistent baut daraus einen ersten Vorschlag.</div>'}</div>
    ${T.notes ? `<div class="card pad small" style="white-space:pre-wrap">${esc(T.notes)}</div>` : ''}
  </main>${tabs(id, 'route')}</div>`;
}
function bar2(label, w, s) { const neg = w < 0; return `<div class="bar2"><span class="muted">${esc(label)} <span style="color:var(--faint)">×${w}</span></span><span class="tr"><span class="${neg ? 'neg' : ''}" style="width:${(s || 0) * 10}%"></span></span><b style="text-align:right">${s ?? '–'}</b></div>`; }
let showAll = {}, satOpen = {};
function stationPlacementHtml(T,S){
  const C=(S.candidates||[]).find(c=>c.id===S.chosen),p=stationCoords(S,C);
  const before=T.stations[T.stations.indexOf(S)+1]?.id||'';
  const review=(T.reviews||[]).find(r=>r.done&&S.id==='s-decision-'+r.done.ts+'-'+r.done.who+'-'+r.id.slice(-20)+'-'+r.done.k);
  const option=review?.options?.find(o=>o.k===review.done.k),anchor=option&&comparisonAnchor(T,option);
  const recommended=anchor&&anchor.id!==S.id&&anchor.id!==before?anchor.id:before;
  return '<form class="card pad stack" data-act="stationPlacement" data-s="'+esc(S.id)+'" data-order="'+esc(JSON.stringify(T.stations.map(s=>s.id)))+'" data-chosen="'+esc(S.chosen||'')+'"><b>Position und Kartenlage</b>'+
    '<label class="field">Position<select name="before">'+T.stations.filter(s=>s.id!==S.id).map(s=>'<option value="'+esc(s.id)+'" '+(s.id===recommended?'selected':'')+'>Vor '+esc(s.name)+'</option>').join('')+'<option value="" '+(!recommended?'selected':'')+'>Am Ende der Route</option></select></label>'+
    '<label class="field">GPS-Koordinaten'+(C?' · '+esc(C.name):'')+'<input name="coords" value="'+esc(p?p.join(', '):'')+'" placeholder="Breitengrad, Längengrad" autocapitalize="off" autocomplete="off"></label>'+
    '<div class="tiny muted">'+(recommended!==before?'Passende Position aus der ursprünglichen Bewertung vorgeschlagen. ':'')+'Koordinaten im Dezimalformat; leer lassen, wenn unbekannt. Keine KI-Kosten.</div><button class="secondary">Position und Lage speichern</button></form>';
}
function vStation(id, sid) {
  const T = view.trips[id], S = findSt(T, sid); if (!S) return vRoute(id);
  const ti = tourInfo(view, T), d = ti.dates[sid], W = weightsOf(view, T);
  const cands = bestCands(view, T, S); const dropped = (S.candidates || []).filter(c => c.dropped);
  const ccard = (C, first) => {
    const sc = candScore(view, T, C), isCh = S.chosen === C.id;
    const keys = Object.keys(C.scores || {}).filter(k => W[k] != null && W[k] !== 0).sort((a, b) => Math.abs(W[b]) - Math.abs(W[a]));
    const shown = showAll[C.id] ? keys : keys.slice(0, 6);
    const checks = (C.checks || []).map(x => `<span class="pill ${x.startsWith('?') ? 'p-warn' : x.startsWith('✗') ? 'p-bad' : 'p-ok'}">${esc(x)}</span>`).join('');
    const comments = (C.comments || []).map(c => `<div style="${c.who === 'C' ? 'color:var(--accent-dark)' : ''}"><b>${esc(PEOPLE[c.who] || '?')}:</b> ${esc(c.text)}</div>`).join('');
    return `<div class="card pad stack cand ${isCh || (first && !S.chosen) ? 'best' : ''}">
      <div class="between" style="align-items:flex-start"><div><div class="b">${esc(C.name)}</div><div class="small muted">${esc(C.place || '')}${C.price ? ' · ca. EUR ' + C.price + ',- / Nacht' : ''}</div></div>
        <div style="text-align:center"><div style="font-size:24px;font-weight:800;color:var(--accent);line-height:1">${num1(sc)}</div><div class="tiny muted">Note</div></div></div>
      ${checks ? `<div class="row" style="gap:6px;flex-wrap:wrap">${checks}</div>` : ''}
      ${(C.clarify || []).length ? `<div class="card pad stack" style="gap:6px;background:var(--warn-bg);border-color:transparent"><span class="small b" style="color:var(--warn)">⚠ Zu klären – bleibt im Rennen, bis die Antwort da ist</span>${C.clarify.map(x => `<div class="between small"><span>${esc(x)}</span><button class="secondary" data-act="clarified" data-c="${C.id}" data-i="${esc(x)}" style="min-height:34px">Geklärt ✓</button></div>`).join('')}<span class="tiny muted">Ist die Antwort nein: „Verwerfen“.</span></div>` : ''}
      ${C.summary ? `<div class="small">${esc(C.summary)}</div>` : ''}
      ${shown.length ? `<div class="bars">${shown.map(k => bar2(critLabel(view, k), W[k], C.scores[k])).join('')}${keys.length > 6 ? `<button class="toplink small" data-act="allCrit" data-c="${C.id}" style="padding:0;min-height:32px">${showAll[C.id] ? 'Weniger anzeigen' : `Alle ${keys.length} Kriterien anzeigen`}</button>` : ''}</div>` : ''}
      ${(C.links || []).length ? `<div class="small">${C.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)}</a>`).join(' · ')}</div>` : ''}
      ${C.lat && C.lon ? `<button class="secondary" data-act="satMap" data-c="${C.id}" style="min-height:40px">${satOpen[C.id] ? 'Satellitenkarte schließen' : '🛰 Satellitenkarte'}</button>${satOpen[C.id] ? `<div class="satmap" id="sat-${C.id}" data-lat="${C.lat}" data-lon="${C.lon}"></div><div class="between tiny"><span class="muted">Luftbild © Esri, Maxar</span><a href="https://maps.apple.com/?ll=${C.lat},${C.lon}&q=${encodeURIComponent(C.name)}&t=k&z=17" target="_blank" rel="noopener">In Apple Karten öffnen</a></div>` : ''}` : ''}
      <div class="comments">${comments}<form class="row" data-act="comment" data-c="${C.id}"><label class="vh" for="cm-${C.id}">Kommentar</label><input id="cm-${C.id}" placeholder="Frage oder Kommentar …"><button class="secondary" style="min-height:40px">Senden</button></form></div>
      <div class="btn3"><button class="danger" data-act="drop" data-c="${C.id}">Verwerfen</button><button class="fav ${isCh && S.status === 'fav' ? 'on' : ''}" data-act="pick" data-c="${C.id}" data-st="fav">★ Favorit</button><button class="${isCh && S.status === 'fest' ? 'on' : ''}" data-act="pick" data-c="${C.id}" data-st="fest">Fest</button></div>
    </div>`;
  };
  return `<div class="screen">${topHdr(`#/r/${id}/route`, 'Route', S.name, `${d ? (S.nights > 1 ? dShort(d.from) + '–' + dShort(d.to) : dShort(d.from)) + ' · ' : ''}${S.nights} ${S.nights === 1 ? 'Nacht' : 'Nächte'} · ${cands.length} Kandidat${cands.length === 1 ? '' : 'en'}`)}
  <main class="content">
    <div class="card pad stack" style="gap:8px"><div class="between"><span class="b">Ort</span><span class="tiny muted">Campingplatz wählt ihr unten</span></div>
      <div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr))">${['offen', 'ok', 'optional'].map(k => `<button class="${(S.ort || 'offen') === k ? 'on' : ''}" data-act="ort" data-o="${k}">${k === 'offen' ? 'offen' : k === 'ok' ? 'bestätigt' : 'optional'}</button>`).join('')}</div>
      <div class="tiny muted">${(S.ort || 'offen') === 'ok' ? 'Bestätigt: KI-Assistent schlägt diesen Ort nicht mehr zum Streichen vor.' : (S.ort === 'optional') ? 'Optional: bleibt in der Route, kann bei Zeitmangel entfallen.' : 'Offen: Vorschlag, noch nicht entschieden.'}</div>
      <div class="between"><span class="small">Position in der Route · ${T.stations.indexOf(S)+1}/${T.stations.length}</span><div class="row" style="gap:4px">${stationMoveButtons(T,S)}</div></div>
      <button class="secondary danger" data-act="delStation" style="min-height:40px">Ort aus der Route entfernen</button></div>
    ${routeDataGaps(view,T,S).length?`<div class="card pad stack"><b>Offene Angaben für den KI-Assistenten</b>${routeGapsHtml(view,T,S)}</div>`:''}
    ${stationPlacementHtml(T,S)}
    ${S.note ? `<div class="card pad small" style="white-space:pre-wrap">${esc(S.note)}</div>` : ''}
    ${cands.map((c, i) => ccard(c, i === 0)).join('') || '<div class="card empty">Noch keine Kandidaten.</div>'}
    <div class="card pad between"><span>Nächte</span><span class="stepper"><button data-act="nights" data-d="-1" aria-label="weniger">−</button><b style="font-size:18px">${S.nights}</b><button data-act="nights" data-d="1" aria-label="mehr">+</button></span></div>
    ${dropped.length ? `<div class="tiny muted">Verworfen: ${dropped.map(c => `<button class="toplink tiny" data-act="drop" data-c="${c.id}" style="min-height:28px;padding:0 2px">${esc(c.name)} ↺</button>`).join(' ')}</div>` : ''}
    <div class="tiny muted" style="text-align:center">Nächte und Termine werden sofort angepasst. Geänderte Fahretappen werden zur Neuberechnung markiert.</div>
  </main>${tabs(id, 'route')}</div>`;
}
function vVerlauf(id) {
  const T = view.trips[id];
  const rows = T.history.map((H, i) => `<div class="card pad stack" style="gap:6px"><div class="between"><div><div class="b">${esc(H.title)}</div><div class="tiny muted">${fmtWhen(H.ts)} · ${esc(PEOPLE[H.who] || '?')}</div></div>
    ${i === 0 ? '<span class="pill p-ok">aktueller Stand</span>' : `<button class="secondary round danger" data-act="restore" data-h="${H.id}">Zurück auf hier</button>`}</div>
    ${(H.lines || []).length ? `<ul style="margin:0;padding-left:18px;font-size:13px;color:#45443F">${H.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}</div>`).join('');
  return `<div class="screen">${topHdr(`#/r/${id}/route`, 'Route', 'Verlauf', 'Jede Änderung an der Route ist gespeichert und lässt sich zurücknehmen')}
  <main class="content">${rows || '<div class="card empty">Noch keine Änderungen.</div>'}
  <div class="tiny muted" style="text-align:center">„Zurück auf hier“ stellt die Route so wieder her, wie sie nach diesem Schritt war. Der Verlauf selbst bleibt erhalten.</div></main>${tabs(id, 'route')}</div>`;
}
function vTripsEdit() {
  const rows = view.order.map(id => { const T = view.trips[id]; return `<a class="entry" href="#/r/${id}/reise" style="text-decoration:none;color:inherit;align-items:center;min-height:56px"><span class="txt"><b>${esc(T.name)}</b><br><span class="tiny muted">${esc(T.period || '')}${T.stations.length ? ' · ' + T.stations.length + ' Stationen' : ''}</span></span><span class="small" style="color:var(--accent)">Bearbeiten</span>${I.chev}</a>`; }).join('');
  return `<div class="screen"><header class="top"><div class="bar"><a class="back" href="#/">‹ Reisen</a><a class="toplink" href="#/" style="font-weight:700">Fertig</a></div><h1>Übersicht bearbeiten</h1><div class="sub">Reise antippen zum Bearbeiten oder Löschen</div></header>
  <main class="content notabs"><div class="card">${rows || '<div class="empty">Noch keine Reise.</div>'}</div>
  <button class="dash" data-act="newTripOpen" onclick="location.hash='#/'">+ Neue Reise planen</button></main></div>`;
}
function critLink(id, from) {
  const T = view.trips[id], P = view.profile; const nOn = P.criteria.filter(c => critOn(view, T, c.k)).length;
  const nMod = Object.keys(T.weights || {}).length + Object.keys(T.crit || {}).length;
  return `<a class="card pad row" href="#/r/${id}/kriterien${from ? '/' + from : ''}" style="text-decoration:none;color:inherit"><span style="flex:1"><span class="b" style="display:block">Kriterien dieser Reise</span><span class="small muted">${nOn} von ${P.criteria.length} an${nMod ? ' · ' + nMod + ' abweichend vom Stammprofil' : ' · wie Stammprofil'}</span></span>${I.chev}</a>`;
}
function vTripEdit(id) {
  const T = view.trips[id];
  return `<div class="screen">${topHdr('#/bearbeiten', 'Übersicht', 'Reise bearbeiten', esc(T.name))}
  <main class="content notabs">
    <form class="card pad stack" data-act="tripEdit">
      <label class="field">Name der Reise<input name="name" value="${esc(T.name)}"></label>
      <label class="field">Zeitraum, grob oder genau<input name="period" value="${esc(T.period || '')}" placeholder="z. B. Juni/Juli, ca. 6 Wochen"></label>
      <label class="field">Erster Reisetag (optional – daraus ergeben sich die Daten der Stationen)<input name="start" type="date" value="${esc(T.start || '')}"></label>
      <label class="field">Notizen<textarea name="notes" rows="5">${esc(T.notes || '')}</textarea></label>
      <button class="primary">Speichern</button>
    </form>
    ${critLink(id)}
    <div class="label">Reise löschen</div>
    <div class="card"><div class="para small">Löscht die ganze Reise mit Route, Eingang, Bewertungen und Verlauf. Das Stammprofil bleibt. Notfalls lässt sich der alte Stand über den Versionsverlauf der Datei in der Dropbox zurückholen.</div>
      <div class="btnrow"><button class="secondary danger" data-act="delTrip">Reise „${esc(T.name)}“ löschen</button></div></div>
  </main></div>`;
}
const critRow = (c, w, on, swAttr, rgAttr, sub) => `<div class="slider sw ${on ? '' : 'off'}"><input type="checkbox" class="switch" ${on ? 'checked' : ''} ${swAttr} aria-label="${esc(c.label)} an/aus"><span>${esc(c.label)}${sub ? `<br><span class="tiny muted">${sub}</span>` : ''}</span><input type="range" min="${c.min ?? -10}" max="10" step="1" value="${w}" ${rgAttr} ${on ? '' : 'disabled'} aria-label="Gewicht ${esc(c.label)}"><b style="text-align:right;color:${w < 0 ? 'var(--bad)' : 'var(--accent)'}">${w}</b></div>`;
function vTripCrit(id, from) {
  const T = view.trips[id], P = view.profile;
  const groups = {}; P.criteria.forEach(c => { (groups[c.group || 'Weitere'] = groups[c.group || 'Weitere'] || []).push(c); });
  const nOn = P.criteria.filter(c => critOn(view, T, c.k)).length;
  const body = Object.entries(groups).map(([g, cs]) => `<div class="card pad stack" style="gap:2px"><div class="label" style="padding:0 0 4px">${esc(g)}</div>${cs.map(c => {
    const on = critOn(view, T, c.k), own = T.weights[c.k] != null, pw = P.weights[c.k] ?? 0, w = own ? T.weights[c.k] : pw;
    const sw = T.crit && T.crit[c.k] != null && T.crit[c.k] === !!c.off;
    const sub = [sw ? (on ? 'nur für diese Reise an' : 'für diese Reise aus') : '', own ? `Stammprofil ${pw} · <button type="button" class="linkbtn" data-act="resetW" data-k="${esc(c.k)}">zurücksetzen</button>` : ''].filter(Boolean).join(' · ');
    return critRow(c, w, on, `data-act="tripCrit" data-k="${esc(c.k)}"`, `data-act="tweight" data-k="${esc(c.k)}"`, sub);
  }).join('')}</div>`).join('');
  return `<div class="screen">${topHdr(from === 'b' ? `#/r/${id}/bewertung` : `#/r/${id}/reise`, from === 'b' ? 'Bewertung' : 'Reise bearbeiten', 'Kriterien', `${esc(T.name)} · ${nOn} von ${P.criteria.length} an`)}
  <main class="content notabs"><div class="tiny muted" style="padding:0 4px">Nur für diese Reise: Kriterien ein- oder ausschalten und Gewichte anpassen. Ausgeschaltete Kriterien zählen nicht in die Noten. Das Stammprofil bleibt unverändert.</div>${body}</main></div>`;
}
let profTab = lsGet('profTab', 'Gewichte');
function vProfile() {
  const P = view.profile, W = P.weights;
  const groups = {}; P.criteria.forEach(c => { (groups[c.group || 'Weitere'] = groups[c.group || 'Weitere'] || []).push(c); });
  const info = P.info || [];
  const sections = ['Gewichte', ...info.map(s => s.title)];
  const segs = sections.map(n => `<button class="${profTab === n ? 'on' : ''}" data-act="profTab" data-t="${esc(n)}">${esc(n)}</button>`).join('');
  let body = '';
  if (profTab === 'Gewichte') {
    body = Object.entries(groups).map(([g, cs]) => `<div class="card pad stack" style="gap:2px"><div class="label" style="padding:0 0 4px">${esc(g)}</div>${cs.map(c => critRow(c, W[c.k] ?? 0, !c.off, `data-act="critOn" data-k="${esc(c.k)}"`, `data-act="weight" data-k="${esc(c.k)}"`, c.off ? 'standardmäßig aus · pro Reise einschaltbar' : c.hint || '')).join('')}</div>`).join('') + '<div class="tiny muted" style="text-align:center">Schalter = standardmäßig bei jeder Reise an. Pro Reise unter „Reise bearbeiten › Kriterien“ änderbar.</div>'
      || '<div class="card empty">Noch keine Kriterien hinterlegt. KI-Assistent legt sie nach eurem Okay an.</div>';
  } else {
    const S = info.find(s => s.title === profTab);
    body = S ? `<div class="card">${(S.lines || []).map(l => `<div class="para">${esc(l)}</div>`).join('')}</div><div class="tiny muted" style="text-align:center">Änderungen am Profil einfach im Chat mit KI-Assistent besprechen.</div>` : '';
  }
  return `<div class="screen">${topHdr('#/', 'Reisen', 'Stammprofil', 'Gilt für alle Reisen · pro Reise anpassbar')}
  <main class="content notabs"><div class="seg" style="grid-template-columns:repeat(${Math.min(5, sections.length)},minmax(0,1fr))">${segs}</div>${body}</main></div>`;
}
function vSettings() {
  const conn = connected(); const pendingCode = lsGet('verifier', null) && !lsGet('withRedirect', false);
  return `<div class="screen">${topHdr('#/', 'Reisen', 'Einstellungen')}
  <main class="content notabs">
    <div class="label">Wer bin ich</div><div class="who"><button class="${me() === 'J' ? 'on' : ''}" data-act="setMe" data-w="J">Jörg</button><button class="${me() === 'A' ? 'on' : ''}" data-act="setMe" data-w="A">Anne</button></div>
    <div class="label">Dropbox</div>
    <div class="card"><div class="para">${conn ? '<b>Verbunden.</b> Die Planung liegt in eurer Dropbox unter <b>Apps › Wohnmobil-Checkliste › womo-reisen.json</b>.' : 'Meldet euch auf jedem iPhone einmal mit eurem gemeinsamen Dropbox-Konto an.'}</div>
      <div class="para row small" data-status></div>
      ${conn ? `<div class="btnrow"><button class="secondary" data-act="refresh">Jetzt abgleichen</button><button class="secondary danger" data-act="logout">Abmelden</button></div>`
        : `<div class="btnrow"><a class="primary" data-act="login" href="${esc(loginHref(!isStandalone()))}" ${isStandalone() ? 'target="_blank" rel="noopener"' : ''}>Mit Dropbox anmelden</a></div>
        ${pendingCode || isStandalone() ? `<form data-act="code" class="field pad"><label for="code">Code von Dropbox:</label><input id="code" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="secondary" style="margin-top:6px">Code bestätigen</button></form>` : ''}`}
    </div>
    ${store.error && conn ? `<p class="tiny muted">Letzter Fehler: ${esc(store.error)}</p>` : ''}
    <div class="label">WoMo-API (optional)</div>
    <div class="card pad stack"><div class="para small">${apiToken()?'Zugang auf diesem Gerät gespeichert.':'Einmal den separaten 64-stelligen WoMo-Zugang aus „Passwörter“ eintragen. Nicht den OpenAI-Schlüssel.'} Die API ist kostenpflichtig. Der OpenAI-Schlüssel bleibt im Worker.</div>
      <form class="field stack" data-act="apiKey"><label for="womoApiKey">WoMo-Zugang</label><input id="womoApiKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="secondary">Zugang speichern</button></form>
      <div class="btnrow"><button class="secondary" data-act="apiUsage">Kosten abrufen</button><button class="secondary danger" data-act="apiClear">Zugang löschen</button></div>
      ${apiUsageHtml()}</div>
    <div class="label">Sicherung</div>
    <div class="card"><div class="para">Die ganze Planung als Datei sichern. Dropbox hebt außerdem frühere Versionen der Datei auf.</div><div class="btnrow"><button class="secondary" data-act="export">Exportieren</button></div></div>
    <div class="tiny muted" style="text-align:center">WoMo-Reisen · Version ${APP_VERSION}</div>
  </main></div>`;
}

/* ---------- Karte (Leaflet / OpenStreetMap) ---------- */
let leafletP = null, mapObj = null;
function loadLeaflet() {
  if (leafletP) return leafletP;
  leafletP = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => res(window.L); s.onerror = rej; document.head.appendChild(s);
  });
  return leafletP;
}
async function drawMap(id) {
  const el = $('#map'); if (!el) return;
  const T = view.trips[id],all=T.stations.map(S=>({p:stationCoords(S,chosenOf(S)||bestCands(view,T,S)[0]),S})),pts=all.filter(x=>x.p);
  const H=homeOf(view,T),hp=H&&validCoords([H.lat,H.lon])?[H.lat,H.lon]:null;
  const ordered=[...(hp?[hp]:[]),...all.map(x=>x.p),...(hp?[hp]:[])],line=ordered.filter(Boolean),segments=[];
  let segment=[];for(const p of ordered){if(p)segment.push(p);else{if(segment.length>1)segments.push(segment);segment=[];}}if(segment.length>1)segments.push(segment);
  if (!pts.length) { el.innerHTML = '<div class="empty">Karte erscheint, sobald Stationen Koordinaten haben.</div>'; return; }
  try {
    const L = await loadLeaflet(); if (!document.body.contains(el)) return;
    if (mapObj) { mapObj.remove(); mapObj = null; }
    mapObj = L.map(el, { zoomControl: false, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(mapObj);
    segments.forEach(seg=>L.polyline(seg, { color: '#24577A', weight: 3 }).addTo(mapObj));
    if (H && pts.length) L.circleMarker([H.lat, H.lon], { radius: 7, color: '#8A6700', weight: 2, fillColor: '#FBF1CF', fillOpacity: 1 }).addTo(mapObj).bindPopup(`<b>${esc(H.name || 'Zuhause')}</b><br>Start und Ende`);
    pts.forEach(({ p, S }) => L.circleMarker(p, { radius: 6, color: '#24577A', weight: 2, fillColor: S.status === 'fest' ? '#24577A' : '#fff', fillOpacity: 1 }).addTo(mapObj).bindPopup(`<b>${esc(S.name)}</b><br>${S.nights} N.`));
    T.stations.forEach(S => (S.candidates || []).filter(c => !c.dropped && c.lat && c.id !== S.chosen).forEach(c => L.circleMarker([c.lat, c.lon], { radius: 4, color: '#8FB3CC', weight: 1, fillColor: '#8FB3CC', fillOpacity: .8 }).addTo(mapObj).bindPopup(esc(c.name))));
    mapObj.fitBounds(line, { padding: [20, 20] });
  } catch (e) { el.innerHTML = '<div class="empty">Karte konnte nicht geladen werden.</div>'; }
}

let satObjs = [];
async function drawSatMaps() {
  satObjs.forEach(m => { try { m.remove(); } catch (e) {} }); satObjs = [];
  const els = [...document.querySelectorAll('.satmap')]; if (!els.length) return;
  try {
    const L = await loadLeaflet();
    els.forEach(el => {
      if (!document.body.contains(el)) return;
      const p = [+el.dataset.lat, +el.dataset.lon];
      const m = L.map(el, { zoomControl: true, attributionControl: false }).setView(p, 16);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(m);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, opacity: .8 }).addTo(m);
      L.circleMarker(p, { radius: 8, color: '#fff', weight: 3, fillColor: '#24577A', fillOpacity: 1 }).addTo(m);
      satObjs.push(m);
    });
  } catch (e) { els.forEach(el => { el.innerHTML = '<div class="empty">Karte konnte nicht geladen werden.</div>'; }); }
}

/* ---------- Rendern ---------- */
let newTrip = false;
function render() {
  const r = route(); const app = $('#app');
  let html;
  if (!connected()) html = vLogin();
  else if (!me()) html = vWho();
  else if (r.v === 'settings') html = vSettings();
  else if (r.v === 'profile') html = vProfile();
  else if (r.v === 'tripsEdit') html = vTripsEdit();
  else if (r.id && view.trips[r.id]) {
    html = r.v === 'eingabe' ? vEingabe(r.id) : r.v === 'bewertung' ? (r.sub ? vReview(r.id, r.sub) : vBewertung(r.id)) : r.v === 'station' ? vStation(r.id, r.sub) : r.v === 'verlauf' ? vVerlauf(r.id) : r.v === 'reise' ? vTripEdit(r.id) : r.v === 'kriterien' ? vTripCrit(r.id, r.sub) : vRoute(r.id);
  } else html = vHome();
  if (mapObj) { mapObj.remove(); mapObj = null; }
  app.innerHTML = html; renderStatus();
  drawSatMaps();
  if (r.id && view.trips[r.id] && (r.v === 'route' || !['eingabe', 'bewertung', 'station', 'verlauf', 'reise', 'kriterien'].includes(r.v))) drawMap(r.id);
}

/* ---------- Bedienung ---------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const r = route(), id = r.id, act = el.dataset.act;
  switch (act) {
    case 'login': if (!rememberLogin(!isStandalone())) { e.preventDefault(); toast('Einen Moment – bitte nochmal tippen'); } break;
    case 'nudge': try { navigator.clipboard.writeText(NUDGE_TXT).catch(() => {}); } catch (err) {} break;
    case 'apiRun': await apiRun(id); break;
    case 'apiRetry': await apiRun(id,true); break;
    case 'apiDiscard': if(!apiBusy&&confirm('Nur die lokale API-Zwischensicherung löschen? Bereits gespeicherte Dropbox-Dateien bleiben erhalten.')){lsDel('apiDraft-'+id);apiReport(id,'Verworfen','Lokale Zwischensicherung gelöscht');render();} break;
    case 'apiUsage': await apiReadUsage(); break;
    case 'apiClear': lsDel('womoApiToken'); apiUsage=null; render(); break;
    case 'aiImport': await importReviews(); break;
    case 'aiRecheck': { const R=view.trips[id]?.reviews.find(x=>x.id===el.dataset.r); if(!R||reviewState(view.trips[id],R)!=='open')break; commit({t:'addInbox',trip:id,item:{id:'in-'+uid(),who:me(),text:'Bitte erneut bewerten (Route oder Kriterien geändert): '+R.title,re:R.id,ts:Date.now(),status:'neu'}}); location.hash='#/r/'+id+'/eingabe'; toast('Neue Prüfung im Eingang abgelegt'); break; }
    case 'logout': logout(); break;
    case 'refresh': refreshReviews(true); checkUpdate(); break;
    case 'setMe': lsSet('me', el.dataset.w); render(); refreshReviews(); break;
    case 'newTripOpen': newTrip = true; render(); break;
    case 'newTripCancel': newTrip = false; render(); break;
    case 'paste': await pasteFromClipboard(id); break;
    case 'unattach': { const a = (attach[id] || []).splice(+el.dataset.n, 1)[0]; if (a && a.url) URL.revokeObjectURL(a.url); render(); break; }
    case 'sel': if (el.disabled) break; pickSel[el.dataset.r] = el.dataset.k; render(); break;
    case 'vote': { const T=view.trips[id],R=T?.reviews.find(x=>x.id===el.dataset.r); if(!R||reviewState(T,R)!=='open')break; commit({ t: 'vote', trip: id, r: el.dataset.r, k: el.dataset.k, who: me() }); toast(`${el.dataset.k} vorgeschlagen – für ${me() === 'J' ? 'Anne' : 'Jörg'} sichtbar`); break; }
    case 'decide': {
      const R = view.trips[id].reviews.find(x => x.id === el.dataset.r); const O = R && (R.options || []).find(o => o.k === el.dataset.k);
      if (!O) break;
      await sync(true);
      const fresh = view.trips[id], review = fresh && fresh.reviews.find(x => x.id === el.dataset.r), option = review && (review.options || []).find(o => o.k === el.dataset.k);
      if (!review || reviewState(fresh,review)!=='open' || !option || !AiReviews.canDecide(view, fresh, review, option)) { toast('Bewertung nicht mehr aktuell – bitte neu bewerten'); break; }
      if (store.status !== 'ok' || store.pending.length) { toast('Bitte erst Dropbox abgleichen'); break; }
      const plan=campDecisionPlan(fresh,review,option);
      if(plan?.mode==='conflict'){toast('Campingplatz ausgeschlossen – bitte prüfen');break;}
       const other = (review.votes || {})[me() === 'J' ? 'A' : 'J'];
      if (other && other !== O.k && !confirm(`${me() === 'J' ? 'Anne' : 'Jörg'} hat ${other} vorgeschlagen. Trotzdem „${O.k} – ${O.title}“ entscheiden?`)) break;
      commit({ t: 'decide', trip: id, r: review.id, k: option.k }); await sync(true); const saved = store.base.trips[id]?.reviews?.find(x => x.id === review.id); toast(saved?.done?.k === option.k ? ((option.ops||[]).length||plan?`${option.k} übernommen – Route aktualisiert`:`${option.k} übernommen – Route unverändert`) : 'Entscheidung nicht gespeichert – bitte prüfen'); break;
    }
    case 'delInbox': { const x = view.trips[id].inbox.find(y => y.id === el.dataset.i); if (x && confirm(`„${x.text.slice(0, 60)}${x.text.length > 60 ? '…' : ''}“ löschen?${x.status === 'bewertet' ? '\n\nDie Bewertung dazu bleibt erhalten.' : ''}`)) { commit({ t: 'delInbox', trip: id, id: x.id }); toast('Gelöscht'); } break; }
    case 'delTrip': { const T = view.trips[id]; if (confirm(`Reise „${T.name}“ wirklich komplett löschen?`) && confirm('Ganz sicher? Route, Eingang, Bewertungen und Verlauf werden gelöscht.')) { commit({ t: 'delTrip', trip: id }); location.hash = '#/'; toast('Reise gelöscht'); } break; }
    case 'reorderToggle': reorderTrip=reorderTrip===id?null:id; render(); break;
    case 'moveStation': {
      const T=view.trips[id],dir=Number(el.dataset.d),i=T?.stations.findIndex(s=>s.id===el.dataset.s);
      if(!T||el.disabled||i<0||![-1,1].includes(dir)||T.stations[i+dir]?.id!==el.dataset.neighbor)break;
      commit({t:'moveStation',trip:id,s:el.dataset.s,dir,neighbor:el.dataset.neighbor});
      toast('Routenpunkt verschoben'); break;
    }
    case 'mode': routeMode = el.dataset.m; lsSet('routeMode', routeMode); render(); break;
    case 'mapBig': mapBig = !mapBig; render(); break;
    case 'allCrit': showAll[el.dataset.c] = !showAll[el.dataset.c]; render(); break;
    case 'satMap': satOpen[el.dataset.c] = !satOpen[el.dataset.c]; render(); break;
    case 'pick': { const S = findSt(view.trips[id], r.sub); const st = el.dataset.st; const same = S.chosen === el.dataset.c && S.status === st;
      commit({ t: 'setStation', trip: id, s: r.sub, patch: same ? { status: 'offen' } : { chosen: el.dataset.c, status: st } }); break; }
    case 'ort': { const S = findSt(view.trips[id], r.sub); if (S && (S.ort || 'offen') !== el.dataset.o) commit({ t: 'setStation', trip: id, s: r.sub, patch: { ort: el.dataset.o } }); break; }
    case 'delStation': { const S = findSt(view.trips[id], r.sub); if (S && confirm(`„${S.name}“ aus der Route entfernen?\n\nLässt sich im Verlauf zurücknehmen.`)) { commit({ t: 'delStation', trip: id, s: S.id }); location.hash = `#/r/${id}/route`; toast('Ort entfernt'); } break; }
    case 'clarified': commit({ t: 'clarified', trip: id, s: r.sub, c: el.dataset.c, item: el.dataset.i }); toast('Als geklärt markiert'); break;
    case 'drop': commit({ t: 'dropCand', trip: id, s: r.sub, c: el.dataset.c }); break;
    case 'nights': { const S = findSt(view.trips[id], r.sub); const n = Math.max(1, (+S.nights || 1) + (+el.dataset.d)); commit({ t: 'setStation', trip: id, s: r.sub, patch: { nights: n } }); break; }
    case 'restore': { const H = view.trips[id].history.find(h => h.id === el.dataset.h); if (H && confirm(`Route auf den Stand „${H.title}“ zurücksetzen?`)) { commit({ t: 'restore', trip: id, h: H.id }); toast('Zurückgesetzt'); } break; }
    case 'resetW': commit({ t: 'resetWeight', trip: id, key: el.dataset.k }); break;
    case 'profTab': profTab = el.dataset.t; lsSet('profTab', profTab); render(); break;
    case 'export': { const b = new Blob([JSON.stringify(view, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'womo-reisen-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); break; }
  }
});
document.addEventListener('submit', async e => {
  const f = e.target; const act = f.dataset.act; if (!act) return; e.preventDefault();
  const r = route(), id = r.id;
  if (act === 'code') { const code = f.querySelector('input').value; if (!code.trim()) return; try { await finishLogin(code); toast('Mit Dropbox verbunden'); location.hash = '#/'; render(); await sync(true); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); } }
  else if (act === 'apiKey') { const field=f.querySelector('input'),key=field.value.trim(); if(!/^[a-f0-9]{64}$/i.test(key))return toast('Bitte den 64-stelligen WoMo-Zugang eingeben'); lsSet('womoApiToken',key); field.value=''; apiUsage=null; render(); await apiReadUsage(); }
  else if (act === 'newTrip') { const name = f.name.value.trim(); if (!name) return; const nid = 't-' + uid(); newTrip = false; commit({ t: 'addTrip', id: nid, name, period: f.period.value.trim(), start: f.start.value || '', plan:true }); location.hash = `#/r/${nid}/eingabe`; toast('Reise angelegt – Routenvorschlag in Auftrag gegeben'); }
  else if (act === 'stationPlacement') {
    const raw=f.elements.coords.value.trim(),coords=raw?parseCoords(raw):null;
    if(raw&&!coords)return toast('Bitte GPS als Breitengrad, Längengrad eingeben');
    const before=f.elements.before.value||null,s=f.dataset.s,order=JSON.parse(f.dataset.order),chosen=f.dataset.chosen||null;
    await sync(true);
    const T=view.trips[id],op={t:'stationPlacement',trip:id,s,before,coords,order,chosen,ts:Date.now(),who:me()};
    if(store.status!=='ok'||store.pending.length||!T||!stationPlacement(clone(T),op))return toast('Route inzwischen geändert – bitte Auswahl prüfen');
    commit(op);await sync(true);
    const saved=store.base.trips[id],ss=saved&&findSt(saved,s),cc=ss&&(ss.candidates||[]).find(c=>c.id===chosen),at=ss?saved.stations.indexOf(ss):-1;
    if(store.status==='ok'&&!store.pending.length&&at>=0&&(saved.stations[at+1]?.id||null)===before&&(!coords||JSON.stringify(stationCoords(ss,cc))===JSON.stringify(coords)))toast('Position und Kartenlage gespeichert');else toast('Änderung noch nicht bestätigt – Dropbox-Abgleich prüfen');
  }
  else if (act === 'apiClarify') {
    const text=f.querySelector('textarea').value.trim(),T=view.trips[id],R=T?.reviews.find(x=>x.id===f.dataset.r);
    if(!text||!R||reviewState(T,R)!=='open')return;
    commit({t:'addInbox',trip:id,item:{id:'in-'+uid(),who:me(),text:'Antwort / Ergänzung zu „'+R.title+'“: '+text,re:R.id,ts:Date.now(),status:'neu'}});
    location.hash='#/r/'+id+'/eingabe';toast('Ergänzung zur erneuten Bewertung abgelegt');
  }
  else if (act === 'counter') { const ta = f.querySelector('textarea'); const text = ta.value.trim(); if (!text) return; const T=view.trips[id], R = T.reviews.find(x => x.id === f.dataset.r); if(!R||reviewState(T,R)!=='open')return; delete pickSel[f.dataset.r];
    commit({ t: 'addInbox', trip: id, item: { id: 'in-' + uid(), who: me(), text: `Gegenvorschlag zu „${R ? R.title : ''}“: ${text}`, re: f.dataset.r, ts: Date.now(), status: 'neu' } });
    commit({ t: 'rcomment', trip: id, r: f.dataset.r, item: { id: 'cm-' + uid(), who: me(), text: 'Gegenvorschlag: ' + text, ts: Date.now() } });
    toast('Gegenvorschlag im Eingang – wartet auf KI-Bewertung'); }
  else if (act === 'tripEdit') { const name = f.name.value.trim(); if (!name) return toast('Bitte einen Namen eingeben'); commit({ t: 'setTrip', trip: id, patch: { name, period: f.period.value.trim(), start: f.start.value || '', notes: f.notes.value.replace(/\s+$/, '') } }); toast('Gespeichert'); location.hash = '#/bearbeiten'; }
  else if (act === 'inbox' && (attach[id] || []).length) { await submitAttachments(id, f.text.value.trim()); }
  else if (act === 'inbox') { const text = f.text.value.trim(); if (!text) return; const last = view.trips[id].inbox[0]; if (last && last.text === text && Date.now() - last.ts < 10000) return; f.text.value = ''; commit({ t: 'addInbox', trip: id, item: { id: 'in-' + uid(), who: me(), text, ts: Date.now(), status: 'neu' } }); lsDel('draft-' + id); toast('Im Eingang abgelegt'); }
  else if (act === 'comment') { const inp = f.querySelector('input'); const text = inp.value.trim(); if (!text) return; commit({ t: 'comment', trip: id, s: r.sub, c: f.dataset.c, item: { id: 'cm-' + uid(), who: me(), text, ts: Date.now() } }); }
  else if (act === 'rcomment') { const inp = f.querySelector('input'); const text = inp.value.trim(); if (!text) return; commit({ t: 'rcomment', trip: id, r: f.dataset.r, item: { id: 'cm-' + uid(), who: me(), text, ts: Date.now() } }); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'idee') lsSet('draft-' + route().id, el.value);
  if (el.dataset.act === 'weight' || el.dataset.act === 'tweight') { const b = el.parentElement.querySelector('b'); if (b) b.textContent = el.value; }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.act === 'weight') commit({ t: 'setWeight', key: el.dataset.k, val: +el.value });
  if (el.dataset.act === 'tweight') { const id = route().id; const pw = view.profile.weights[el.dataset.k] ?? 0; commit(+el.value === pw ? { t: 'resetWeight', trip: id, key: el.dataset.k } : { t: 'setWeight', trip: id, key: el.dataset.k, val: +el.value }); }
  if (el.dataset.act === 'critOn') commit({ t: 'setCritOff', key: el.dataset.k, off: !el.checked });
  if (el.dataset.act === 'tripCrit') { const id = route().id; const c = view.profile.criteria.find(x => x.k === el.dataset.k); const def = !(c && c.off); commit({ t: 'setCrit', trip: id, key: el.dataset.k, on: el.checked === def ? null : el.checked }); }
  if (el.dataset.act === 'file' && el.files.length) { const id = route().id; [...el.files].forEach(f => addAttach(id, f)); el.value = ''; }
});
/* Anhänge (Fotos, Bildschirmfotos, PDFs) erst im Eingabefeld zeigen, beim „Ablegen“ hochladen */
const attach = {};
function addAttach(id, file) {
  (attach[id] = attach[id] || []).push({ file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : '' });
  render(); toast(file.type.startsWith('image/') ? 'Bild eingefügt – mit „Ablegen“ in den Eingang' : 'Datei eingefügt – mit „Ablegen“ in den Eingang');
}
let uploading = false;
async function submitAttachments(id, text) {
  if (uploading) return; uploading = true;
  const list = attach[id].slice(), n = list.length, stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
  try {
    for (let i = 0; i < n; i++) {
      const file = list[i].file, ext = (file.type.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace(/[^\w]+/g, '');
      const name = file.name && file.name !== 'image.png' ? file.name : `Bild-${stamp}${n > 1 ? '-' + (i + 1) : ''}.${ext}`;
      toast(n > 1 ? `Wird hochgeladen … (${i + 1}/${n})` : 'Wird hochgeladen …');
      const m = await dbxPutFile(`${FILES_DIR}/${id}/${Date.now()}-${name.replace(/[^\w.\-]+/g, '_')}`, file);
      const t = (text || (file.type.startsWith('image/') ? 'Bild' : 'Datei: ' + name)) + (n > 1 ? ` (${i + 1}/${n})` : '');
      commit({ t: 'addInbox', trip: id, item: { id: 'in-' + uid(), who: me(), text: t, file: m.path_display, ts: Date.now(), status: 'neu' } });
      attach[id].splice(attach[id].indexOf(list[i]), 1); if (list[i].url) URL.revokeObjectURL(list[i].url);
    }
    lsDel('draft-' + id); const ta = $('#idee'); if (ta) ta.value = ''; render(); toast('Im Eingang abgelegt');
  } catch (err) { render(); toast(err.message); }
  finally { uploading = false; }
}
async function pasteFromClipboard(id) {
  const ta = $('#idee');
  const addText = t => { if (!t || !ta) return; ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + '\n\n' : '') + t; lsSet('draft-' + id, ta.value); };
  try {
    if (navigator.clipboard && navigator.clipboard.read) {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        const typ = it.types.find(t => t.startsWith('image/') || t === 'application/pdf');
        if (typ) { const blob = await it.getType(typ); addAttach(id, new File([blob], '', { type: typ })); return; }
      }
      for (const it of items) if (it.types.includes('text/plain')) { addText(await (await it.getType('text/plain')).text()); return; }
      toast('Zwischenablage ist leer'); return;
    }
    addText(await navigator.clipboard.readText());
  } catch (err) { toast('Einfügen nicht erlaubt – lange ins Feld tippen und „Einsetzen“ wählen'); }
}
/* Bild direkt ins Eingabefeld einsetzen (lange tippen › Einsetzen) */
document.addEventListener('paste', async e => {
  if (!e.target || e.target.id !== 'idee' || !e.clipboardData) return;
  const f = [...e.clipboardData.items].filter(i => i.kind === 'file').map(i => i.getAsFile()).find(x => x && (x.type.startsWith('image/') || x.type === 'application/pdf'));
  if (!f) return;
  e.preventDefault(); addAttach(route().id, f);
});

async function checkUpdate() {
  try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); const j = await r.json();
    if (j.v > APP_VERSION && !document.querySelector('input:focus,textarea:focus')) location.replace(location.pathname + '?u=' + j.v + location.hash); } catch (e) {}
}
async function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('code')) { history.replaceState(null, '', location.pathname + '#/'); try { await finishLogin(q.get('code')); toast('Mit Dropbox verbunden'); } catch (err) { toast('Anmeldung fehlgeschlagen: ' + err.message); } }
  else if (q.get('error')) { history.replaceState(null, '', location.pathname + '#/einstellungen'); toast('Anmeldung abgebrochen'); }
  if (!connected()) store.status = 'off';
  persist(); view = computeView(); render(); refreshReviews(); checkUpdate();
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { refreshReviews(); checkUpdate(); } });
window.addEventListener('online', () => refreshReviews());
setInterval(() => { if (document.visibilityState === 'visible' && !store.pending.length) sync(); }, 60000);
boot();
