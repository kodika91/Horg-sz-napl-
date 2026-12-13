"""Run from repository root with Python Playwright and Chromium. Uses isolated test data."""
import os, http.server, threading
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    ctx=browser.new_context(viewport={'width':430,'height':932},timezone_id='Europe/Budapest')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    ev=p.evaluate
    p.goto(url)
    p.wait_for_timeout(1600)
    assert ev('FISH_DB.length')>0
    for page in ev('Object.keys(PAGE_TITLES)'):
        if page=='session-detail':continue
        ev('id=>showPage(id)',page)
        p.wait_for_timeout(170)
        assert ev('document.querySelector(".page.active")?.id')=='page-'+page,page
        assert ev('document.body.scrollWidth')<=430,page
    p.set_default_timeout(4000)
    p.click('#lake-tabs [data-go="home"]')
    p.click('#lake-add')
    assert ev('document.querySelector(".page.active").id')=='page-new-session'
    for name in ['gear','baits','map','locations','extra-six','settings','github-sync','export','fish']:
        p.click('#lake-tabs [data-go="more"]')
        p.click('#lake-menu [data-go="'+name+'"]')
        p.wait_for_timeout(220)
        assert ev('document.querySelector(".page.active")?.id')=='page-'+name,name
    p.click('#lake-tabs [data-go="home"]')
    p.click('#lake-forecast')
    assert ev('document.querySelector(".lake-info").open')
    p.click('#lake-forecast')
    assert not ev('document.querySelector(".lake-info").open')
    assert ev("document.fonts.check('16px tabler-icons')")
    p.click('.recover-log')
    assert p.locator('#restore-now').is_visible()
    p.click('#restore-now')
    p.wait_for_function("document.getElementById('restore-message').textContent.includes('Nincs mentett')")
    p.click('#lake-tabs [data-go="home"]')
    print('Mobile menu and forecast OK')
    print('Navigation OK')
    ev("""()=>{
      showPage('new-session');
      const set=(k,v)=>document.getElementById('ns-'+k).value=v;
      set('location','Teszt tó'); set('date','2026-07-12');set('temp','0');set('wind','0');
      addCatch();Object.assign(catches[0],{fish:'Ponty',count:3,weight:1.5,bait:'Csalihal',time:'09:10'});
      addCatch();Object.assign(catches[1],{fish:'Ponty',count:1,weight:1.5,bait:'Csalihal',time:'09:10'});
      saveSession(true)
    }""")
    def trip():return ev('getDB().sessions[0]')
    s=trip()
    assert [s['temp'],s['windSpeed'],s['catchCount'],s['totalWeight'],len(s['catches'])]==[0,0,4,6,2],s
    assert ev('getActiveSession().id===getDB().activeSessionId')
    ev("""()=>{
      currentSessionDetailId=getDB().sessions[0].id;
      editSessionCatch(0);
      document.getElementById('ec-weight').value='2.5';
      document.getElementById('ec-length').value='38';
      saveSessionCatch(0);
    }""")
    assert trip()['totalWeight']==9 and trip()['catches'][0]['id']==s['catches'][0]['id']
    p.click('#lake-tabs [data-go="home"]')
    assert ev("document.querySelector('#lake-add').innerText").strip()=='Fogás rögzítése'
    p.click('#lake-add')
    assert p.locator('#ac-fish').is_visible()

    p.wait_for_timeout(850)
    assert len(trip()['catches'])==2
    ev("""()=>{
      document.getElementById('ac-weight').value='2';
      document.getElementById('ac-count').value='2';
      saveActiveCatch(getDB().sessions[0].id)
    }""")
    assert trip()['catchCount']==6 and trip()['totalWeight']==13
    print('Trip, zero temperature, equal catches, editing and quick catch OK')
    photo='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
    ev('async value=>{let d=getDB();d.sessions[0].catches[0].photo=value;saveDB(d);await kpPhotosReady()}',photo)
    assert ev('localStorage.getItem(DB_KEY).includes("data:image")')==False
    ev('navigator.serviceWorker.ready.then(()=>true)')
    ctx.set_offline(True)
    p.reload()
    p.wait_for_timeout(1200)
    ev('kpPhotosReady()')
    assert trip()['catches'][0]['photo']==photo
    assert trip()['totalWeight']==13 and trip()['catchCount']==6
    print('Offline restart and IndexedDB photo OK')
    ctx.set_offline(False)
    ev("""()=>{
      window.apicalls=[];
      window.answer=false;
      window.confirm=()=>answer;
      window.remote={sessions:[{id:'remote',date:'2026-06-05',location:'Tó',fogasok:[{id:'r1',fish:'Ponty',weight:2,count:2}]}],setups:[{id:'set1',name:'Egy'}],scoutSpots:[{id:'spot1',name:'Teszt'}]};
      githubStoreConfig({token:'test-only'});
      const orig=fetch;
      window.fetch=async (u,o={})=>{
        if(!String(u).startsWith('https://api.github.com/'))return orig(u,o);
        apicalls.push([u,o.method||'GET',o.body]);
        if(o.method==='PUT')return Response.json({ok:true});
        if(u.includes('latest/full_backup_latest'))return Response.json({sha:'latest',content:githubToBase64Utf8(JSON.stringify(remote))});
        return new Response('{}',{status:404});
      }
    }""")
    raw='localStorage.getItem(DB_KEY)'
    before=ev(raw)
    assert ev('githubRestoreLatestFromRepo()')==False and ev(raw)==before
    assert ev('apicalls.length')==1
    ev('answer=true')
    for _ in range(2):
        assert ev('githubRestoreLatestFromRepo()')==True
        assert ev('getDB().sessions.length')==2
        assert ev('getDB().sessions[1].catchCount')==2
        assert ev("getDB().setups.filter(x=>x.id==='set1').length") == 1
        assert ev('getDB().scoutSpots.length')==1
    for _ in range(2):
        p.click('#lake-tabs [data-go="home"]')
        p.click('#lake-tabs [data-go="sessions"]')
        assert p.locator('.kpj-trip').count()==2
    p.click('#page-sessions .lake-filters summary')
    p.locator('#kpj-q').press_sequentially('Teszt')
    assert p.locator('#kpj-q').input_value()=='Teszt'
    assert p.locator('.kpj-trip').count()==1
    p.click('.kpj-reset')
    print('Cancellation, search and repeated GitHub merge OK')
    before=ev(raw)
    assert not ev("kpImportFromFile(new Blob(['{}']))") and ev(raw)==before
    assert ev("kpImportFromFile(new Blob([JSON.stringify({sessions:[{id:'remote',catches:[{id:'r2',weight:2}]}]})]))")
    assert ev('getDB().sessions[1].catchCount')==3
    assert ev('kpRestoreLocalSafetyBackup()') and ev(raw)==before
    assert ev('githubSyncNow()')
    assert ev("apicalls.filter(x=>x[1]==='PUT').length")==3
    assert ev("JSON.parse(atob(JSON.parse(apicalls.at(-3)[2]).content)).sessions[0].catches[0].photo")==photo
    for width in [320,390,430,1366]:
        p.set_viewport_size({'width':width,'height':844})
        p.click('#lake-tabs [data-go="home"]')
        p.wait_for_timeout(300)
        assert ev('document.body.scrollWidth')<=width
        assert ev("document.querySelector('#lake-add').getBoundingClientRect().bottom")<800
    assert not errors,errors
    print('Invalid import, merge, rollback and mock backup OK')
    browser.close()
server.shutdown()
