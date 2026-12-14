from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os,threading
os.chdir('dist')
s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for w,h in [(844,390),(667,375),(1024,768),(390,844),(1280,800)]:
  t=b.new_page(viewport=dict(width=w,height=h),is_mobile=w!=1280,has_touch=w!=1280)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://127.0.0.1:'+str(s.server_port)+'/')
  t.evaluate('navigator.serviceWorker.ready.then(()=>true)')
  t.screenshot(path=f'/tmp/home{w}.png')
  t.click('#edit');t.click('#tools button:nth-child(7)')
  m=t.evaluate("localStorage.getItem('tank.custom')")
  t.reload();assert m and t.evaluate("localStorage.getItem('tank.custom')")==m
  t.click('#go');t.wait_for_timeout(200)
  t.screenshot(path=f'/tmp/g{w}.png')
  if w!=1280:
   c=t.context.new_cdp_session(t)
   points=[]
   for i,k in enumerate(['pad','fire']):
    r=t.locator('#'+k).bounding_box()
    points.append(dict(x=r['x']+r['width']/2,y=r['y']+r['height']*(.2 if not i else .5),id=i+1))
   c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
   t.wait_for_timeout(300)
   assert t.evaluate("document.querySelector('i').style.transform")
   assert t.evaluate("document.querySelector('#fire').hasPointerCapture(3) || document.querySelector('#fire').hasPointerCapture(2)")
   c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  t.click('#pause');t.click('dialog button:first-of-type')
  t.context.set_offline(True);t.reload();t.click('#go',timeout=3000)
  assert t.locator('#board').is_visible() and not errors,errors
  print(w,h,'OK',flush=True);t.close()
