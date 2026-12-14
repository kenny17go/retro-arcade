from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,threading
os.chdir('sky-dist')
s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 ctx=b.new_context(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
 t=ctx.new_page()
 t.on('pageerror',lambda e:print(e))
 t.goto(url)
 assert '右手操控' in t.inner_text('#hand')
 t.tap('#hand');t.reload();assert '左手操控' in t.inner_text('#hand')
 t.tap('#play')
 pos=t.locator('#roll').bounding_box()
 assert pos['x']>270 and pos['y']>540
 t.tap('#pause');t.tap('#hand');t.tap('#play')
 assert t.locator('#roll').bounding_box()['x']<45
 for dual in (False,True):
  t.reload();t.tap('#play')
  r=t.locator('#roll').bounding_box()
  c=t.context.new_cdp_session(t)
  def touch(kind,pts):c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=pts))
  assert r['x']<45 and r['y']>540
  finger=dict(id=1,x=300,y=510)
  button=dict(id=2,x=r['x']+r['width']/2,y=r['y']+r['height']/2)
  if dual:
   touch('touchStart',[finger]);finger['x']=260;touch('touchMove',[finger])
  touch('touchStart',([finger] if dual else [])+[button])
  t.wait_for_timeout(100)
  assert t.inner_text('#roll')=='旋轉中',dual
  touch('touchEnd',[])
  t.wait_for_timeout(1250);assert '↻' in t.inner_text('#roll') and t.locator('#roll').is_disabled()
 t.reload()
 print('Single and secondary touch on roll button OK')
 t.tap('#wing');assert '扇形' in t.inner_text('#wing')
 t.reload();assert '扇形' in t.inner_text('#wing')
 t.tap('#wing')
 t.tap('#play',timeout=3000);t.wait_for_timeout(1100);print(t.inner_text('#flightHud'));t.tap('#pause');assert t.inner_text('#title')=='暫停'
 t.tap('#play');t.keyboard.down('ArrowRight');t.wait_for_timeout(300);t.keyboard.up('ArrowRight');assert t.locator('section').is_hidden()
 t.evaluate("window.dispatchEvent(new Event('blur'))")
 assert t.locator('section').is_hidden()
 t.set_viewport_size(dict(width=390,height=750))
 c=t.context.new_cdp_session(t)
 for event,y in [('touchStart',500),('touchMove',300),('touchEnd',0)]:
  c.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[dict(x=180,y=y)] if y else []))
 assert t.locator('section').is_hidden()
 t.evaluate("""window.cv=document.querySelector('canvas');cv.addEventListener('pointerdown',e=>window.primary=e.pointerId,{once:true})""")
 a=dict(x=130,y=510,id=1);d=dict(x=260,y=560,id=2)
 for kind,points in [('touchStart',[a]),('touchStart',[a,d]),('touchMove',[dict(a,x=160),d])]:
  c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
 t.wait_for_timeout(100)
 assert t.locator('#roll').is_disabled() and t.evaluate("cv.hasPointerCapture(primary)")
 c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 assert t.locator('section').is_hidden()
 c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[a]))
 t.evaluate("cv.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:999}))")
 c.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(a,x=260)]))
 c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 t.keyboard.press('p');assert t.inner_text('#title')=='暫停';t.tap('#play')
 t.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden")
 assert t.inner_text('#title')=='暫停';t.tap('#play')
 t.evaluate("window.dispatchEvent(new Event('pagehide'))");assert t.inner_text('#title')=='暫停'
 print('Focus, resize, drag, manual pause and background simulation OK')
 t.reload()
 t.wait_for_function("document.querySelector('#offline').textContent.includes('已可離線')",timeout=6000)
 assert t.locator('#stage option:disabled').count()==9
 ctx.set_offline(True)
 t.add_init_script("window.queue=[];window.requestAnimationFrame=fn=>queue.push(fn);window.tm=0")
 t.reload()
 t.screenshot(path='/tmp/menu7.png')
 t.wait_for_timeout(80)
 for model in range(3):
  if model:t.reload();t.select_option('#stage','0')
  t.locator('#hangar button').nth(model).evaluate('e=>e.click()')
  assert t.locator('#hangar [aria-pressed=true]').count()==1
  print('model',model)
  for i,title in enumerate(['海峽突破']+['戰場突破']*8+['全線制霸']):
   assert t.input_value('#stage')==str(i)
   for stride in (17,18,16,19,15,13,20):
    t.locator('#play').evaluate('e=>e.click()')
    result=(t.evaluate("""stride=>{let waves=new Set(),levels=new Set();for(let i=0;i<5000;i++){if(i%160===110)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));let key=Math.floor(i/stride)%2?'ArrowLeft':'ArrowRight'; window.dispatchEvent(new KeyboardEvent('keyup',{key:key==='ArrowLeft'?'ArrowRight':'ArrowLeft'}));window.dispatchEvent(new KeyboardEvent('keydown',{key}));queue.splice(0).forEach(f=>f(tm+=67));levels.add(document.querySelector('span').innerText.split('　')[0].slice(-2));waves.add(document.querySelector('span').textContent.split('　')[1]);if(!document.querySelector('section').hidden)break}return [Array.from(waves),document.querySelector('#title').textContent,Array.from(levels)]}""",stride))
    if result[1]==title:break
    print("retry",i,stride,result[1])
   print(result)
   assert t.locator('#supply').is_visible()==(i<9)
   if i<9:
    t.locator('#supply button').nth(i%3).evaluate('e=>e.click()')
    assert t.locator('#supply button[aria-pressed=true]').count()==1
    if i==0 and model==0:t.screenshot(path='/tmp/reward.png')
   assert result[1]==title,result
   assert len(result[0])==7 and 'BOSS' in result[0]
   if i==0: assert result[2]==["P1","P2","P3"]
   if i in (1,4,7) and stride==17:assert result[2][0]=="P2"
 assert t.evaluate("JSON.parse(localStorage['azure.stars8'])[1].every(n=>n>=1 && n<=3)")
 before=t.evaluate("localStorage['azure.campaign8']+localStorage['azure.stars8']+localStorage['azure.best8']")
 t.reload()
 t.select_option('#mode','survival')
 assert t.locator('#stage').is_hidden()
 t.select_option('#difficulty',index=0)
 t.locator('#hangar button').first.evaluate('e=>e.click()')
 t.evaluate("""()=>{let proto=CanvasRenderingContext2D.prototype,draw=proto.fillText;proto.fillText=function(msg,...args){if(msg.includes('第 6 戰 · 霜脊'))window.six=true;if(msg.includes('玄潮 ·'))window.ship=true;if(msg.includes('連擊'))window.chain=true;draw.call(this,msg,...args)}}""")
 t.locator('#play').evaluate('e=>e.click()')
 print(t.evaluate("""()=>{let waves=new Set(),levels=new Set();for(let i=0;i<11000;i++){if(i%160===110)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));let key=Math.floor(i/17)%2?'ArrowLeft':'ArrowRight'; window.dispatchEvent(new KeyboardEvent('keyup',{key:key==='ArrowLeft'?'ArrowRight':'ArrowLeft'}));window.dispatchEvent(new KeyboardEvent('keydown',{key}));queue.splice(0).forEach(f=>f(tm+=67));levels.add(document.querySelector('span').innerText.split('　')[0].slice(-2));waves.add(document.querySelector('span').textContent.split('　')[1]);if(window.six)break;if(!document.querySelector('section').hidden){if(!document.querySelector('.resupply'))break;document.querySelectorAll('#supply button')[1].click();document.querySelector('#play').click()}}return [Array.from(waves),document.querySelector('#title').textContent,Array.from(levels)]}"""))
 print(t.inner_text('p'))
 assert t.evaluate('window.six && window.chain && window.ship')
 t.keyboard.press('p')
 t.locator('#leave').evaluate('e=>e.click()')
 assert t.inner_text('#title')=='生存結算'
 assert t.evaluate("JSON.parse(localStorage['azure.survival8'])[0]>0")
 for level in (2,3):
  t.select_option('#difficulty',index=level)
  t.locator('#play').evaluate('e=>e.click()')
  t.evaluate("""()=>{for(let i=0;i<4000 && document.querySelector('section').hidden;i++)queue.splice(0).forEach(f=>f(tm+=67))}""")
  assert t.inner_text('#title')=='生存結束'
 assert before==t.evaluate("localStorage['azure.campaign8']+localStorage['azure.stars8']+localStorage['azure.best8']")
 print('Survival sixth sector, combo, bank, losses and campaign isolation OK')
 t.locator('#hangar button').last.evaluate('e=>e.click()')
 t.close()
 fresh=ctx.new_page()
 fresh.goto(url)
 assert fresh.input_value('#difficulty')=='王牌'
 assert fresh.evaluate("JSON.parse(localStorage['azure.survival8'])[0]>0")
 assert '紫電' in fresh.inner_text('#hangar [aria-pressed=true]')
 assert fresh.input_value('#stage')=='9'
 assert fresh.locator('#stage option:disabled').count()==0
 assert fresh.evaluate("JSON.parse(localStorage['azure.campaign8']).scores.every(n=>n>0)")
 fresh.select_option('#stage','1')
 fresh.tap('#play')
 assert fresh.locator('section').is_hidden()
 print('Offline campaign, scores, new tab and replay OK')
