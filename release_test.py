from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, tempfile, threading, shutil
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    root = tmp + '/retro-arcade'
    shutil.copytree('dist',root)
    shutil.copytree('sky-dist',root+'/sky')
    os.chdir(tmp)
    s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=s.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{s.server_port}/retro-arcade/'
    b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
    ctx=b.new_context(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
    t=ctx.new_page()
    t.goto(url)
    t.wait_for_selector('#offline.ready')
    t.evaluate("""localStorage['azure.campaign']=JSON.stringify({max:4,scores:[1,2,3,4,7550]});localStorage['azure.model']='2'""")
    t.tap('.games a')
    t.wait_for_function("document.querySelector('#offline').textContent.includes('已可離線')",timeout=6000)
    assert t.url==url+'sky/' and 'V0.7' in t.inner_text('small')
    assert t.input_value('#stage')=='4' and '7550' in t.inner_text('p')
    assert '紫電' in t.inner_text('#hangar [aria-pressed=true]')
    ctx.set_offline(True)
    t.close()
    t=ctx.new_page()
    t.goto(url+'sky/')
    t.tap('a')
    t.wait_for_selector('#offline.ready')
    t.tap('.games a')
    t.tap('#play')
    assert t.locator('section').is_hidden()
    print('Lobby, Sky release, score, model and offline round trip OK')
