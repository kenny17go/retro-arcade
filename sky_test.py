from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,threading
os.chdir('sky-dist')
s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 t=b.new_page(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
 t.on('pageerror',lambda e:print(e))
 t.goto(url)
 t.tap('#play',timeout=3000);t.wait_for_timeout(1100);print(t.inner_text('header'));t.tap('#pause');assert t.inner_text('h1')=='暫停'
 t.tap('#play');t.keyboard.down('ArrowRight');t.wait_for_timeout(300);t.keyboard.up('ArrowRight');assert t.locator('section').is_hidden()
 t.reload()
 t.evaluate("window.queue=[];window.requestAnimationFrame=fn=>queue.push(fn);window.tm=performance.now()")
 t.wait_for_timeout(80);t.tap('#play')
 result=(t.evaluate("""()=>{let waves=new Set();for(let i=0;i<5000;i++){let key=Math.floor(i/17)%2?'ArrowLeft':'ArrowRight'; window.dispatchEvent(new KeyboardEvent('keyup',{key:key==='ArrowLeft'?'ArrowRight':'ArrowLeft'}));window.dispatchEvent(new KeyboardEvent('keydown',{key}));queue.splice(0).forEach(f=>f(tm+=67));waves.add(document.querySelector('span').textContent.split('　')[1]);if(!document.querySelector('section').hidden)break}return [Array.from(waves),document.querySelector('h1').textContent]}"""))
 t.tap('#play');assert t.locator('section').is_hidden()
 assert result[1]=='海峽突破',result
