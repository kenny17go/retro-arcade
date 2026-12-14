from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os,threading
import tempfile,shutil
tmp=tempfile.TemporaryDirectory()
shutil.copytree('dist',tmp.name+'/retro-arcade/preview')
os.chdir(tmp.name)
s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for w,h in [(932,279),(844,390),(667,375),(1024,768),(390,844),(1280,800)]:
  ctx=b.new_context(viewport=dict(width=w,height=h),is_mobile=w!=1280,has_touch=w!=1280)
  t=ctx.new_page()
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://127.0.0.1:'+str(s.server_port)+'/retro-arcade/preview/')
  t.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  t.wait_for_selector('#offline.ready',timeout=4000)
  t.screenshot(path=f'/tmp/home{w}.png')
  t.click('#help')
  assert t.locator('#topics [aria-pressed=true]').inner_text()==('鍵盤' if w==1280 else '觸控')
  for btn in t.locator('#topics button').all():
   btn.click();assert t.locator('#chapter').inner_text()
  t.click('#topics button:first-child')
  assert t.locator('#chapter kbd').first.inner_text()=='W'
  t.screenshot(path=f'/tmp/help{w}.png')
  t.click('#guide+button');t.click('#settings');t.check('#swap')
  t.click('#modal button.gold');t.click('#help');t.click('#topics button:first-child')
  assert t.locator('#chapter kbd').first.inner_text()=='↑'
  t.click('#guide+button')
  t.click('#edit');t.click('#tools button:nth-child(7)')
  m=t.evaluate("localStorage.getItem('tank.custom')")
  t.reload();assert m and t.evaluate("localStorage.getItem('tank.custom')")==m
  n={932:10,844:20,667:30,1024:40,390:50,1280:1}[w]
  t.evaluate("""n=>{const prefs=JSON.parse(localStorage.getItem('tank.v1')||'{"mode":0,"diff":1,"volume":30,"auto":true,"swap":false,"high":0,"log":[]}');prefs.max=n;localStorage.setItem('tank.v1',JSON.stringify(prefs))}""",n)
  t.reload()
  t.click('#go');t.wait_for_timeout(200)
  assert str(n) in t.locator('#hud').inner_text()
  assert t.locator('#mission').inner_text().splitlines()[0].startswith(['松林','赤砂','極光','霓虹','火山'][(n-1)//10])
  if w>h and w!=1280:
   a=t.locator('#mission').bounding_box()
   assert a['y']+a['height']<t.locator('#fire').bounding_box()['y']
  t.screenshot(path=f'/tmp/g{w}.png')
  if w!=1280:
   c=t.context.new_cdp_session(t)
   if w>h:
    box=t.locator('#board').bounding_box()
    print('field',box,flush=True)
    assert box['height']>=(h-1) if w/h>2 else box['width']>=w*.69
    assert t.locator('#hud').bounding_box()['y']+t.locator('#hud').bounding_box()['height']<t.locator('#pad').bounding_box()['y']
    for _ in range(4):t.touchscreen.tap(12,h//2)
    assert t.evaluate('visualViewport.scale')==1 and t.locator('#board').bounding_box()==box
   t.evaluate("document.querySelector('#fire').addEventListener('pointerdown',e=>window.fireId=e.pointerId)")
   points=[]
   for i,k in enumerate(['pad','fire']):
    r=t.locator('#'+k).bounding_box()
    points.append(dict(x=r['x']+r['width']/2,y=r['y']+r['height']*(.2 if not i else .5),id=i+1))
   c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
   t.wait_for_timeout(300)
   assert t.evaluate("document.querySelector('i').style.transform")
   assert t.evaluate("document.querySelector('#fire').hasPointerCapture(window.fireId)")
   c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  t.click('#pause');t.get_by_role('button',name='遊戲說明').click()
  t.click('#guide+button')
  assert t.locator('#modal h2').inner_text()=='已暫停'
  t.click('dialog button:first-of-type')
  t.context.set_offline(True);t.reload();t.click('#go',timeout=3000)
  assert t.locator('#board').is_visible() and not errors,errors
  ctx=t.context;url=t.url;t.close()
  fresh=ctx.new_page()
  fresh.goto(url+'?v=1.2',timeout=5000)
  fresh.wait_for_selector('#offline.ready',timeout=4000)
  fresh.click('#help');fresh.click('#guide+button')
  fresh.click('#go' ,timeout=3000);fresh.wait_for_timeout(300)
  assert fresh.locator('#board').is_visible() and '1P' in fresh.locator('#hud').inner_text()
  print(w,h,'OK offline reload and new tab',flush=True);ctx.close()
