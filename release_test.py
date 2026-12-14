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
    assert '10 關' in t.inner_text('#sky')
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
    assert t.url==url+'sky/' and 'V0.8' in t.inner_text('#art em')
    assert t.input_value('#stage')=='5'
    t.evaluate("""()=>{let proto=GainNode.prototype,connect=proto.connect;proto.connect=function(dest,...args){
      if(dest===this.context.destination&&(!window.meter||this.context===meter.context)){window.meter=this.context.createAnalyser();connect.call(this,meter)}
      return connect.call(this,dest,...args)
    };window.amplitude=()=>{let data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data);return Math.max(...data)}}""")
    t.tap('#play')
    assert '風雪航線' in t.inner_text('#track')
    t.wait_for_function('window.meter && amplitude()>0.001', timeout=3500)
    t.tap('#pause')
    t.wait_for_timeout(250)
    assert t.evaluate('amplitude()')==0
    t.locator('#music').fill('0')
    t.tap('#play')
    t.wait_for_timeout(300)
    assert t.evaluate('amplitude()')==0
    t.reload()
    assert t.input_value('#music')=='0'
    assert t.evaluate("JSON.parse(localStorage['azure.campaign']).max===4")
    t.select_option('#stage','4')
    assert '7550' in t.inner_text('#hint')
    assert '紫電' in t.inner_text('#hangar [aria-pressed=true]')
    ctx.set_offline(True)
    t.close()
    t=ctx.new_page()
    t.goto(url+'sky/')
    tank=ctx.new_page()
    tank.goto(url+'tank.html')
    tank.wait_for_selector('#offline.ready')
    t.wait_for_selector('#offline.ready')
    for w,h in [(390,844),(430,768),(375,667),(320,568),(1024,768),(1280,800)]:
        for page in (tank,t):
            page.set_viewport_size(dict(width=w,height=h))
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for q in ['header','#offline','.games','.games a:first-child','.games a:last-child','#art']:
            x,y=[page.locator(q).bounding_box() for page in (tank,t)]
            assert all(abs(x[prop]-y[prop])<1 for prop in ('x','y','width')), (q,w,x,y)
        for stage in ('3','4','5'):
            t.select_option('#stage', stage)
            assert t.locator('#hint .goals span').count()==3
            assert all(box.bounding_box()['height']<26 for box in t.locator('#hint .items > span').all())
            assert t.locator('#hint').evaluate('el=>el.scrollWidth<=el.clientWidth')
        t.select_option('#mode','survival')
        assert '十戰場循環' in t.inner_text('#hint')
        t.select_option('#mode','story')
        if w==430:
            t.screenshot(path='/tmp/flightui.png',full_page=True)
            tank.screenshot(path='/tmp/tankui.png',full_page=True)
    tank.close()
    t.tap('#help')
    t.tap('#info button')
    t.tap('#settings')
    t.tap('#options #hand')
    t.tap('#options .gold')
    t.wait_for_selector('footer#controls:not(dialog *)')
    assert '左手' in t.inner_text('#hand')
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

    # Preview and release share the origin and V0.8 save keys.
    t.evaluate('''()=>{
        localStorage['azure.campaign8']=JSON.stringify({max:9,scores:[1,2,3,4,7550,6,7,8,9,9970]});
        localStorage['azure.stars8']=JSON.stringify([[],[1,1,1,1,1,1,1,1,1,3]]);
        localStorage['azure.best8']='11400';
        localStorage['azure.level']='1';
    }''')
    t.goto(url)
    t.tap('#sky')
    t.wait_for_selector('#play')
    assert t.input_value('#stage')=='9'
    assert '★★★' in t.inner_text('#stage option:checked')
    assert '9970' in t.inner_text('#hint') and '011400' in t.inner_text('#high')
    print('Offline lobby to stage 10 with three stars and both scores OK')
