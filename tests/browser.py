from playwright.sync_api import sync_playwright
from pathlib import Path
import os
# Aus dem Repository mit Python und Playwright starten.
# Nur isolierte Ressourcen, alle externen Anfragen blockiert.
os.chdir(Path(__file__).resolve().parents[1])
with sync_playwright() as w:
 engine=getattr(w,os.environ.get('ENGINE','webkit'))
 b=engine.launch(executable_path=os.environ.get('BROWSER_PATH',engine.executable_path))
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Europe/Berlin')
 p.set_default_timeout(2200)
 def route(r):
  url=r.request.url.split('?')[0];f=url.split('/')[-1] or 'index.html'
  if url.startswith('https://qa.invalid/') and Path(f).is_file():r.fulfill(path=f)
  elif url.startswith('https://unpkg.com/') and f in ['leaflet.css','leaflet.js'] and Path(f).is_file(): r.fulfill(path=f)
  else:r.abort()
 p.route('**/*',route)
 p.on('dialog',lambda d:d.accept())
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('https://qa.invalid/')
 E=p.evaluate
 E("""()=>{"""+Path('tests/fixtures.js').read_text()+"""
 reset();imp(pkg([{t:'nights',id:'x',n:4}]))
 store.base=clone(d);store.rev='1';auth.refresh='mock';auth.access='x';auth.exp=Date.now()+1e7;lsSet('me','J')
 window.remote=clone(d);window.rev=1;window.files={};window.calls=[]
 window.fetch=async (url,opt={})=>{
 let arg=JSON.parse(opt.headers?.['Dropbox-API-Arg']||'{}');calls.push(url.split('/').pop())
 if(url.endsWith('/download'))return Response.json(remote,{headers:{'Dropbox-API-Result':JSON.stringify({rev:String(rev)})}})
 if(url.endsWith('/upload')){if(arg.path===DATA_PATH){remote=JSON.parse(await opt.body.text());return Response.json({rev:String(++rev)})}files[arg.path]=1;return Response.json({path_display:arg.path})}
 if(url.endsWith('/list_folder'))return Response.json({entries:[],has_more:false})
 if(url.startsWith('version.json'))return Response.json({v:41})
 throw Error('mock blocked')}
 render()}""")
 def go(s):
  E("s=>{history.replaceState(null,'','#/'+s);render()}",s);p.wait_for_timeout(60)
 def click(s):p.locator(s).first.click()
 def submit(a):E("s=>document.querySelector('form[data-act='+s+']').requestSubmit()",a);p.wait_for_timeout(80)
 for width in [320,390,430,820,1440]:
  p.set_viewport_size({'width':width,'height':844});stats={}
  for s in ['','profil','bearbeiten','einstellungen']+['r/t/'+k for k in ['reise','eingabe','bewertung','bewertung/r','route','station/x','kriterien','verlauf']]:
   go(s);v=E('[document.documentElement.scrollWidth,innerWidth,document.querySelector("h1")?.textContent]')
   if v[0]>width or not v[2]:stats[s]=v
   if s=='r/t/route' and width==390 and Path('leaflet.js').is_file():assert E('!!mapObj')
  assert not stats,stats
 p.set_viewport_size({'width':390,'height':844})
 go('');click('[data-act=newTripOpen]');p.fill('input[name=name]','Neu');p.fill('input[name=start]','2028-02-28');click('form[data-act=newTrip] .primary');p.wait_for_timeout(130)
 i=E('view.order[0]');assert E('view.trips[view.order[0]].inbox.length')==1
 p.fill('#idee','Idee');submit('inbox');p.fill('#idee','Idee');submit('inbox');assert E('view.trips[view.order[0]].inbox.length')==2
 p.set_input_files('input[type=file]',[dict(name='demo.pdf',mimeType='application/pdf',buffer=b'%PDF-1.4'),dict(name='test.png',mimeType='image/png',buffer=Path('icon-192.png').read_bytes())]);submit('inbox')
 assert E('[Object.keys(files).length,view.trips[view.order[0]].inbox.filter(x=>x.file).length]')==[2,2]
 go('r/'+i+'/reise');p.fill('input[name=name]','Geändert');submit('tripEdit');assert E('view.trips[view.order[0]].name')=='Geändert'
 go('r/'+i+'/reise');click('[data-act=delTrip]');E('sync()');assert E('remote.order')==['t']
 go('r/t/bewertung/r');click('[data-act=sel][data-k=A]');click('[data-act=vote]');E('sync()');assert E('remote.trips.t.reviews[0].votes')=={'J':'A'};click('[data-act=decide]');p.wait_for_timeout(200);assert E('remote.trips.t.stations[0].nights===4&&remote.trips.t.reviews[0].done.k==="A"')
 go('r/t/station/x');click('[data-act=pick][data-st=fest]');click('[data-act=drop]');assert E('view.trips.t.stations[0].status')=='fest' and E('view.trips.t.stations[0].chosen')=='cx'
 go('r/t/reise');p.fill('input[name=name]','ungespeichert');E('document.activeElement.blur()');E('sync()');assert p.input_value('input[name=name]')=='ungespeichert'

 E("remote.trips.t.name='Fremd';rev++")
 submit('tripEdit');E('sync()')
 assert E('store.conflicts.length')==1
 assert 'ungespeichert' in p.inner_text('#syncNotice')
 click('[data-act=retryConflict]');E('sync()')
 assert E('remote.trips.t.name')=='ungespeichert'
 assert E('store.conflicts.length')==0
 go('')
 E("reviewImportReport={ts:Date.now(),errors:['Testfehler'],found:1,count:0,skipped:0};lsSet('reviewImportReport',reviewImportReport);render()")
 before=E('JSON.stringify([store,view,remote,calls])')
 click('[data-act=resetReviewReport]')
 assert not p.locator('[data-review-report]').count()
 assert E('!reviewImportReport&&!lsGet("reviewImportReport",null)')
 assert before==E('JSON.stringify([store,view,remote,calls])')
 E('importReviews(false)')
 assert not p.locator('[data-review-report]').count()
 go('r/t/reise');p.fill('input[name=name]','Entwurf')
 E('document.activeElement.blur();window.fetch=async()=>Response.json({v:42})')
 E('checkUpdate()');assert '?u=' not in p.url
 assert not errors,errors
 print('OK',engine.name,'12 Ansichten × 5 Breiten, Reise, Anhänge, Entscheidung, Platzschutz, Entwurf, Konflikt')
