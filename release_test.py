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
    for w,h in [(390,844),(844,390),(1280,800),(320,568)]:
        t.set_viewport_size(dict(width=w,height=h))
        t.screenshot(path=f'/tmp/lobby{w}.png')
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
    t.set_viewport_size(dict(width=390,height=844))
    ctx.set_offline(True)
    t.reload()
    t.tap('#tank')
    t.wait_for_selector('#go')
    t.tap('.games a:first-child')
    t.wait_for_selector('#tank')
    t.evaluate("""localStorage['azure.campaign']=JSON.stringify({max:4,scores:[1,2,3,4,7550]});localStorage['azure.model']='2'""")
    t.tap('#sky')
    t.wait_for_selector('#play')
    assert t.url==url+'sky/' and 'V0.7' in t.inner_text('small')
    assert t.input_value('#stage')=='4' and '7550' in t.inner_text('p')
    assert '紫電' in t.inner_text('#hangar [aria-pressed=true]')
    ctx.set_offline(True)
    t.close()
    t=ctx.new_page()
    t.goto(url+'sky/')
    for w,h in [(390,844),(430,726),(430,727),(375,667),(320,568),(1024,768),(1280,800)]:
        t.set_viewport_size(dict(width=w,height=h))
        a,b=[i.bounding_box() for i in t.locator('.games a').all()]
        assert a['y']==b['y'] and a['x']+a['width']<b['x'] and b['x']+b['width']<=w
        assert t.locator('.games').evaluate('e=>e.scrollWidth<=e.clientWidth')
        top=t.locator('section').bounding_box()['y']
        assert 0<=a['y']-top<=12
        assert a['y']+a['height']<=t.locator('small').bounding_box()['y']
        assert t.locator('section > nav:first-child').count()==1
        if h==727:t.screenshot(path='/tmp/sky390.png')
    t.set_viewport_size(dict(width=390,height=844))
    t.tap('.games a:last-child')
    t.wait_for_selector('#go')
    assert t.url==url+'tank.html'
    t.tap('.games a:last-child')
    t.wait_for_selector('#play')
    assert t.url==url+'sky/'
    t.tap('.games a:first-child')
    t.wait_for_selector('#sky')
    t.tap('#sky')
    t.tap('#play')
    assert t.locator('section').is_hidden()
    print('Lobby, Sky release, score, model and offline round trip OK')
