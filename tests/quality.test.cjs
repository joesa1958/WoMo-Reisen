// node --test tests/*.test.cjs — keine Netzwerkverbindung oder Zugangsdaten.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=src('ai-reviews.js')+'\n'+src('app.js').replace(/\nboot\(\);\s*$/,'');
function device(disk=new Map()){
  const ctx=vm.createContext({console,Response,Blob,TextEncoder,AbortSignal,URLSearchParams,AbortController,
    document:{addEventListener(){},querySelector(){return null}},window:{addEventListener(){}},
    navigator:{onLine:true},setTimeout(){},clearTimeout(){},setInterval(){},
    fetch:()=>{throw Error('kein Netz')},localStorage:{
      getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)
    }});
  const run=s=>vm.runInContext(s,ctx);
  run(code+'\nrender=renderStatus=toast=()=>{};lsSet("me","J");auth.refresh="mock";');
  run(src('tests/fixtures.js'));
  run('view=computeView()');
  return run;
}
function pair(){
  const a=device(),disk=new Map(),b=device(disk);
  let data=a('fresh()'),rev=1;
  const server={read:()=>structuredClone(data),fail:false,lose:false};
  for(const [run,who] of [[a,'J'],[b,'A']]){
    Object.assign(run('this'),{
      get:()=>({data:server.read(),rev:String(rev),fileId:'file'}),
      put:(d,r)=>{
        if(server.fail||r!==String(rev))return {conflict:true};
        data=structuredClone(d);rev++;
        if(server.lose){server.lose=false;throw Error('Antwort verloren')}
        return {rev:String(rev),fileId:'file'};
      }
    });
    run('lsSet("me","'+who+'");dbxDownload=async()=>get();dbxUpload=async(d,r)=>put(d,r);persist({base:get().data,rev:"1"});view=computeView()');
  }
  return {a,b,disk,server};
}
const idea=id=>'commit({t:"addInbox",trip:"t",item:{id:"'+id+'",text:"Idee",status:"neu"}})';
test('P1-1 abgelaufene Anmeldung behält Eingabe über Neustart',async()=>{
  const {b,disk}=pair();b(idea('new'));
  await b('dbxDownload=async()=>accessToken();fetch=async()=>Response.json({error:"invalid_grant"},{status:400});sync()');
  assert.equal(b('connected()'),false);
  assert.equal(device(disk)('view.trips.t.inbox[0].id'),'new');
});
test('P1-2 Quota nach Upload kann keine gemischte Revision erzeugen',async()=>{
  const {b,disk,server}=pair();b(idea('new'));
  b('localStorage.setItem=()=>{throw Error("quota")}');await b('sync()');
  assert.equal(server.read().trips.t.inbox[0].id,'new');
  assert.equal(b('store.status'),'err');
  const c=device(disk);assert.equal(c('store.rev'),'1');assert.equal(c('store.pending.length'),1);
  assert.throws(()=>b(idea('lost')),/Speichern/);
});
test('P2-01 verlorene Antwort verwirft Platz genau einmal',async()=>{
  const {b,server}=pair();server.lose=true;b('commit({t:"dropCand",trip:"t",s:"x",c:"cx"})');
  await b('sync()');await b('sync()');
  assert.equal(server.read().trips.t.stations[0].candidates[0].dropped,true);
  assert.equal(b('store.pending.length'),0);
});
test('P2-02 vier Konflikte sind kein Erfolg',async()=>{
  const {b,server}=pair();server.fail=true;b(idea('new'));await b('sync()');
  assert.equal(b('store.status'),'err');assert.equal(b('store.pending.length'),1);
});
test('Fehlende Hauptdatei oder Revision verhindert Schreiben',async()=>{
  for(const value of ['null','{data:fresh()}']){
    const {b}=pair();await b('dbxDownload=async()=>'+(value==='null'?value:'('+value+')')+';sync()');
    assert.equal(b('store.status'),'err');
  }
});
test('Zweites lokales Fenster darf aktuellen Stand nicht überschreiben',()=>{
  const {b,disk}=pair(),c=device(disk);b(idea('bb'));assert.throws(()=>c(idea('cc')),/Fenster/);
});
test('unabhängige Ideen beider Geräte bleiben erhalten',async()=>{
  const {a,b,server}=pair();a(idea('aa'));b(idea('bb'));await a('sync()');await b('sync()');
  assert.deepEqual(server.read().trips.t.inbox.map(x=>x.id),['bb','aa','i']);
});
test('P1-3 Löschkonflikt bleibt auch nach Neustart sichtbar',async()=>{
  const {a,b,disk,server}=pair();
  a('commit({t:"delTrip",trip:"t"})');b(idea('bb'));await a('sync()');await b('sync()');
  assert.equal(server.read().trips.t,undefined);
  assert.equal(device(disk)('store.conflicts[0].op.item.id'),'bb');
});
test('P1-3 neu gebuchter Platz widersteht veralteter Löschung',async()=>{
  const {a,b,server}=pair();
  a('commit({t:"setStation",trip:"t",s:"x",patch:{status:"fest"}})');
  b('commit({t:"delStation",trip:"t",s:"x"})');b(idea('bb'));
  await a('sync()');await b('sync()');
  assert.equal(server.read().trips.t.stations[0].status,'fest');
  assert.equal(server.read().trips.t.inbox[0].id,'bb');
  assert.equal(b('store.conflicts.length'),1);
});
test('P1-3 konkurrierende Nachtzahlen können bewusst erneut angewandt werden',async()=>{
  const {a,b,server}=pair();
  for(const [r,n] of [[a,4],[b,7]])r('commit({t:"setStation",trip:"t",s:"x",patch:{nights:'+n+'}})');
  await a('sync()');await b('sync()');
  assert.equal(server.read().trips.t.stations[0].nights,4);
  assert.match(b('conflictHtml(store.conflicts[0])'),/lokal: 7/);
  await b('globalThis.confirm=()=>true;resolveConflict(store.conflicts[0].op.oid,true);syncing');
  assert.equal(server.read().trips.t.stations[0].nights,7);
});
test('Verschiedene Felder derselben Reise werden zusammengeführt',async()=>{
  const {a,b,server}=pair();
  a('commit({t:"setTrip",trip:"t",patch:{name:"Neu"}})');
  b('commit({t:"setTrip",trip:"t",patch:{notes:"Text"}})');
  await a('sync()');await b('sync()');
  assert.equal(server.read().trips.t.name,'Neu');assert.equal(server.read().trips.t.notes,'Text');
});
test('P1-4 auch erste Löschung rücknehmbar',()=>{
  const r=device();r('reset();op("delStation",{s:"x"})');
  assert.equal(r('T.history.length'),2);r('op("restore",{h:T.history[1].id})');
  assert.equal(r('T.stations[0].id'),'x');
});
test('P1-4 Entscheidung historisch, Kommentare erhalten',()=>{
  const r=device();r('reset();imp(pkg([{t:"nights",id:"x",n:5}]));decide();op("comment",{s:"x",c:"cx",item:{id:"q",text:"Frage"}});op("restore",{h:T.history[1].id})');
  assert.equal(r('T.stations[0].nights'),2);
  assert.equal(r('T.stations[0].candidates[0].comments[0].text'),'Frage');
  assert.equal(r('T.reviews[0].done.reversed'),true);
});
test('Buchung und Ankunft bleiben bei Änderung, Löschen und Rücknahme geschützt',()=>{
  const r=device();r('reset();op("setStation",{s:"y",patch:{status:"fest"}});op("setStation",{s:"x",patch:{nights:7}});op("delStation",{s:"y"});op("restore",{h:T.history[1].id});op("dropCand",{s:"y",c:"cy"});op("delTrip")');
  assert.equal(r('d.trips.t.stations[1].status'),'fest');
  assert.equal(r('chosenOf(T.stations[1]).id'),'cy');assert.equal(r('T.stations[0].nights'),2);
});
test('P2-05 verknüpfte Bewertung bleibt ersetzt',()=>{
  const r=device();r('reset();imp(pkg([]));T.reviews.push({id:"next"});T.inbox.push({id:"follow",re:"r",review:"next",status:"bewertet"});op("delInbox",{id:"follow"})');
  assert.equal(r('reviewState(T,T.reviews[0])'),'replaced');
});
test('P1-5 Ausschluss verhindert 9,5 und ist keine Platzempfehlung',()=>{
  const r=device();r('reset();S.nights=19;C.scores.b=10;T.stations[1].candidates[0].hardFail=true');
  assert.equal(r('tourInfo(d,T).note'),null);
  assert.match(r('vRoute("t")'),/Keine Tour-Note/);
  r('reset();C.hardFail=true;S.chosen=null;S.candidates.push({id:"alt",name:"Alternative",price:99,scores:{}})');
  assert.equal(r('tourInfo(d,T).cost'),228);
  r('op("setStation",{s:"x",patch:{chosen:"cx",status:"fest"}})');
  assert.equal(r('T.stations[0].chosen'),null);
});
test('P1-5/P2-04 ungültige Pakete vor Import abweisen',()=>{
  for(const change of ['a.tags="Tag"','a.lat=107','a.candidates.push(clone(a.candidates[0]))','a.candidates[0].hardFail=true','a.candidates[0].lon=-200']){
    const r=device();r('reset();let a=st("z");'+change);
    assert.throws(()=>r('imp(pkg([{t:"insert",station:a}]))'));
    assert.equal(r('T.inbox[0].status'),'neu');
  }
});
test('P1-6 leere Operationen mit benanntem Platz verlangen gültige Basis',()=>{
  const r=device();r('reset();imp(pkg([],"Camping West, Musterort"));T.weights.a=7;decide()');
  assert.equal(r('T.stations.length'),2);assert.equal(r('!!T.reviews[0].done'),false);
  r('reset();imp(pkg([],"Camping West, Musterort"));decide()');
  assert.equal(r('T.stations.length'),3);
});
test('P1-7 Entfernen von Anfang, Mitte oder Ende öffnet nur neue Verbindungen',()=>{
  for(const [id,km] of [['x',260],['y',260],['z',200]]){
    const r=device();r('reset();T.stations.push(st("z"));imp(pkg([{t:"remove",id:"'+id+'"}]));decide()');
    assert.equal(r('tourInfo(d,T).km'),km);assert.equal(r('tourInfo(d,T).pendingLegs'),1);
  }
});
test('P1-7 Platzwechsel in letzter Station öffnet Hin- und Rückfahrt',()=>{
  const r=device();r('reset();T.stations[1].candidates.push({...C,id:"alt",lat:49});op("setStation",{s:"y",patch:{chosen:"alt"}})');
  assert.equal(r('tourInfo(d,T).pendingLegs'),2);
  assert.equal(r('tourInfo(d,T).km'),100);
});
test('P1-7 Reihenfolge und manuelle Lagekorrektur, Wiederherstellung',()=>{
  const r=device();r('reset();op("moveStation",{s:"x",neighbor:"y",dir:1})');
  assert.equal(r('tourInfo(d,T).pendingLegs'),3);
  r('op("restore",{h:T.history[1].id})');assert.equal(r('tourInfo(d,T).km'),360);
  r('op("stationPlacement",{s:"x",before:"y",order:["x","y"],chosen:"cx",coords:[48,10]})');
  assert.equal(r('tourInfo(d,T).pendingLegs'),2);
});
test('KI-Erstplanung übernimmt vollständige Etappen erst nach Entscheidung',()=>{
  const r=device();r('reset();T.stations=[];T.homeLeg=null;imp(pkg([{t:"insert",station:st("a")},{t:"insert",after:"a",station:st("b",1)},{t:"homeLeg",leg:{km:160,h:3,toll:7}}]));op("vote",{r:"r",k:"A"})');
  assert.equal(r('T.stations.length'),0);
  r('decide()');assert.equal(r('T.stations.map(s=>s.id).join()'),'a,b');
  assert.equal(r('JSON.stringify((({n,km,h,cost,toll,note,end})=>[n,km,h,cost,toll,note,end])(tourInfo(d,T)))'),'[3,360,7,90,15,8.2,"2028-03-02"]');
});
test('P2-06/07/08 unbekannt, unmöglich, Tageshalt und Kalender',()=>{
  const r=device();r('reset();delete S.legIn.toll;C.scores={a:10}');
  assert.equal(r('tourInfo(d,T).unknownToll'),1);assert.equal(r('tourInfo(d,T).partialScore'),true);
  assert.equal(r('legNeedsWork({km:900,h:1})'),true);
  assert.equal(r('addDays("2027-02-29",1)'),null);
  assert.equal(r('addDays("2027-03-27",2)'),'2027-03-29');
  r('S.nights=0');assert.equal(r('tourInfo(d,T).note'),8.2);
});
test('P2-11 Kontowechsel gesperrt und lokale Arbeit bei Abmeldung geschützt',async()=>{
  const {b}=pair();b(idea('new'));b('persist({account:"eins"});lsSet("verifier","a");tokenRequest=async()=>({refresh_token:"dummy",account_id:"zwei"})');
  await assert.rejects(b('finishLogin("code")'),/bisherige/);
  b('logout()');assert.equal(b('store.pending.length'),1);
  b('lsSet("womoApiToken","test");expireSession()');assert.equal(b('apiToken()'),'');
});
test('P2-04 Ungültige Hauptdatei ersetzt keinen guten lokalen Stand',async()=>{
  const {b}=pair();await b('dbxDownload=async()=>{const d=get();d.data.trips.t.stations[0].tags="Fehler";return d};sync()');
  assert.equal(b('store.status'),'err');assert.equal(b('store.base.trips.t.stations[0].tags'),undefined);
});
test('P1-3 keine zusammenhängende Eingabe bei Teilkonflikt verlieren',async()=>{
  const {a,b,server}=pair();
  a('commit({t:"setTrip",trip:"t",patch:{name:"A"}})');
  b('commit({t:"setTrip",trip:"t",patch:{name:"B",notes:"Text"}})');
  await a('sync()');await b('sync()');
  assert.equal(server.read().trips.t.name,'A');assert.equal(server.read().trips.t.notes,'Text');
  assert.equal(b('store.conflicts[0].op.patch.name'),'B');
});
test('V39 Offline-Übernahme, Neustart, unveränderte KI-Basis',async()=>{
  const a=device(),base=a('fresh()'),disk=new Map();
  for(const [k,v] of Object.entries({rev:'alt',base,pending:[{t:'addInbox',trip:'t',who:'A',ts:1,item:{id:'idea',status:'neu',text:'Beispiel'}},{t:'setStation',trip:'t',s:'x',ts:2,patch:{nights:7}}]}))disk.set('wreisen.'+k,JSON.stringify(v));
  const b=device(disk);
  b('globalThis.location={search:""};refreshReviews=checkUpdate=()=>{}');
  await b('boot()');
  const c=device(disk);
  assert.equal(c('store.pending.length'),2);
  assert.equal(c('store.pending[1].uncertain'),true);
  assert.equal(c('view.trips.t.inbox[0].id'),'idea');
  assert.equal(c('AiReviews.basis(store.base,store.base.trips.t)'),a('reset();AiReviews.basis(d,T)'));
  assert.ok(disk.has('wreisen.state40'));assert.ok(!disk.has('wreisen.base'));
});
test('Erstauftrag und bewusste Löschung bleiben eindeutig',()=>{
  const r=device();r('reset();op("addTrip",{id:"n",name:"Idee",plan:true});op("repairInitialPlan",{trip:"n",id:"n"})');
  assert.equal(r('d.trips.n.inbox.length'),1);
  r('op("delInbox",{trip:"n",id:"in-plan-n"});op("repairInitialPlan",{trip:"n",id:"n"})');
  assert.equal(r('d.trips.n.inbox.length'),0);
});
test('Simulierter Paket-Uploadfehler, kein zweiter Modellaufruf',async()=>{
  const r=device();r('reset()');
  const outcome=await r(`(async()=>{
let remote=clone(d),rev=1,requests=0,files={},fail=true,confirmCount=0;store.base=clone(d);store.rev='1';auth.access='x';auth.exp=Date.now()+1e6;lsSet('womoApiToken','dummy')
globalThis.confirm=()=>{confirmCount++;return true}
let packet=pkg([]);fetch=async(url,opt)=>{
 const arg=JSON.parse(opt.headers['Dropbox-API-Arg']||'{}');
 if(url.endsWith('/womo-review')){requests++;return Response.json({status:'draft',package:packet})}
 if(url.endsWith('/list_folder'))return Response.json({entries:Object.keys(files).map(path=>({'.tag':'file',name:path.slice(1),path_lower:path,size:800})),has_more:false})
 if(url.endsWith('/download')){if(arg.path!==DATA_PATH&&!files[arg.path])return new Response('not_found',{status:409});return Response.json(arg.path===DATA_PATH?remote:files[arg.path],{headers:{'Dropbox-API-Result':JSON.stringify({rev:String(rev)})}})}
 if(url.endsWith('/upload')){if(arg.path===DATA_PATH)remote=JSON.parse(await opt.body.text());else if(fail)return new Response('fail',{status:500});else files[arg.path]=JSON.parse(await opt.body.text());return Response.json({rev:String(++rev)})}
 throw Error('mock')
}
await apiRun('t');const draft=!!apiDraft('t');
fail=false;await apiRun('t',true);
await importReviews(true);
return JSON.stringify([draft,!!apiDraft('t'),requests,confirmCount,remote.trips.t.reviews.length,remote.trips.t.inbox[0].status,reviewImportReport.skipped])
})()`);
  assert.equal(outcome,'[true,false,1,1,1,"bewertet",1]');
});
test('V41 alte Reise-ID stört weder aktuellen Import noch spätere Wiederherstellung',async()=>{
  const {b}=pair();
  b(`reset();const oldPackage=pkg([]);oldPackage.trip='old';
    dbxListReviewFiles=async()=>[{name:'alt',id:'alt'},{name:'aktuell',id:'aktuell'}];
    const original=dbxDownload;
    dbxDownload=async path=>path?{data:path==='alt'?oldPackage:pkg([])}:original()`);
  await b('importReviews(false)');
  assert.equal(b('reviewImportReport.orphaned'),1);
  assert.equal(b('reviewImportReport.errors.length'),0);
  assert.equal(b('reviewImportReport.count'),1);
  await b('importReviews(false)');
  assert.equal(b('reviewReportHtml()'),'');
  await b('importReviews(true)');
  assert.match(b('reviewReportHtml()'),/ohne zugehörige Reise/);
  assert.equal(b('(()=>{const doc=fresh();doc.trips.old=clone(doc.trips.t);return AiReviews.apply(doc,oldPackage)})()'),'applied');
});
test('V41 echte Paketfehler und Dropbox-Störungen bleiben sichtbar',async()=>{
  const {b}=pair();
  b('const initial=dbxDownload;dbxListReviewFiles=async()=>[{id:"x",name:"defekt"}];dbxDownload=async p=>p?{data:{trip:"old"}}:initial()');
  await b('importReviews(false)');
  assert.equal(b('reviewImportReport.errors.length'),1);
  assert.match(b('reviewReportHtml()'),/defekt/);
  await b('dbxListReviewFiles=async()=>{throw Error("Netzfehler")};importReviews(false)');
  assert.match(b('reviewReportHtml()'),/Netzfehler/);
});
