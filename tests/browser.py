"""Run the Web build on loopback with external requests blocked.

Usage: python tests/browser.py [--screenshot /tmp/preview.png] [--ui] [--mobile] [--roster] [--cache]
The injected bindings below exist only on the test page.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path.removeprefix('/calculator/').lstrip('/'))

    def copyfile(self, source, output):
        try:
            super().copyfile(source, output)
        except (BrokenPipeError, ConnectionResetError):
            # Closing a tab cancels pending image downloads.
            pass

    def log_message(self, *args):
        pass


def instrument(page, origin, enabled=True):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: errors.append(str(r.status)+' '+r.url)
            if r.status >= 400 and r.url.startswith(origin) else None)
    page.add_init_script("""window.addEventListener('flutter-first-frame', ()=>window.ready=true);""")

    def route(request):
        url = request.request.url
        if not url.startswith(origin + '/'):
            return request.abort()
        key = urlsplit(url).path.lstrip('/')
        changes = {
            'main.dart.js': (
                'const extra=GIUpdate.prepare(h2,B)',
                'window.testApp={A,B,$,t,m:h2};const extra=GIUpdate.prepare(h2,B);window.testApp.v=extra'),
            'update/bridge.js': (
                'active=stats;',
                'window.testTables={choices,characters,weapons,artifacts,groups};active=stats;')
        }
        if enabled and key in changes:
            src = (ROOT/key).read_text(encoding='utf-8')
            old, new = changes[key]
            assert src.count(old) == 1, key
            return request.fulfill(body=src.replace(old, new), content_type='application/javascript')
        request.continue_()

    page.route('**/*', route)
    page.goto(origin+'/', wait_until='domcontentloaded')
    page.wait_for_function('window.ready', timeout=45000)
    page.wait_for_timeout(550)
    return errors


def click(page, x, y):
    page.mouse.click(x, y)
    page.wait_for_timeout(600)


def scroll(page, x, y, pixels):
    page.mouse.move(x, y)
    page.mouse.wheel(0, pixels)
    page.wait_for_timeout(1000)


def desktop(browser, origin, options):
    page = browser.new_page(viewport={'width':1440, 'height':920}, locale='zh-CN', service_workers='block')
    errors = instrument(page, origin)
    page.wait_for_function('window.testApp?.m.y==="10000037"',timeout=20000)
    page.wait_for_timeout(2000)
    click(page, 27, 26)
    page.wait_for_function("""window.testApp?.B.bj.a===71 &&
        Object.keys(window.testTables.weapons).length===73 &&
        Object.keys(window.testTables.characters).length===34""", timeout=45000)
    page.wait_for_timeout(850)
    print('Flutter engine', page.evaluate((ROOT/'tests/engine.js').read_text(encoding='utf-8')), flush=True)
    if options.ui or options.screenshot:
        interact(page, options)
    if options.roster:
        if options.ui or options.screenshot:
            click(page,27,26)
        render_roster(page, errors)
        # Verify party panel options render with all categories enabled.
        page.evaluate("""()=>{
          const {m,A}=testApp;
          GIUpdate.restore(JSON.stringify({'party:10000107':{'天赋':1,'2命':1},'party:10000136':{'天赋1':1,'2命':1,'2命·辉域':1},'party:10000147':{'天赋1':2,'爆发':1}}));
          A.FH();m.q();
        }""")
        page.evaluate("""()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0))))""")
        assert not errors, errors[:5]
        page.evaluate("()=>{GIUpdate.restore(null);testApp.A.FH();testApp.m.q();}")
    page.wait_for_timeout(500)
    assert not errors, errors[:10]
    print('Desktop: OK')
    page.close()


def interact(page, options):
    page.wait_for_timeout(600)
    scroll(page, 110, 620, 2240)
    click(page, 108, 305)
    page.wait_for_function("window.testApp.m.y==='10000106' && window.testApp.m.ay==='12514'")
    page.wait_for_timeout(1100)
    click(page, 706, 74)  # dismiss the Flutter drawer outside all controls
    page.wait_for_timeout(650)
    for x,level in [(316,100),(306,95),(296,90)]:
        click(page,x,603)
        selected=page.evaluate("testApp.m.z")
        assert selected==level, (level,selected)
    for x, y in [(457,535), (577,278), (618,526), (577,278),
                 (648,319), (276,652), (276,701), (276,751)]:
        click(page, x, y)
    selection = page.evaluate("""()=>{const {m}=testApp;return [m.cx,m.cy,m.z,m.ch,m.Q,m.as,m.at]}""")
    assert selection == ['15038','15038',90,90,10,10,10], selection
    scroll(page, 840, 640, 1850)
    for x, y in [(900,369), (1036,369), (855,562), (930,563), (839,722), (959,732)]:
        click(page, x, y)
    scroll(page, 1230, 720, 1290)
    page.mouse.move(392, 20)
    page.wait_for_timeout(1200)
    if options.screenshot:
        page.screenshot(path=options.screenshot)
    stats = page.evaluate("""()=>{const {$,v}=testApp;return [v.state.spirit,$.bo,$.bK,$.bs,$.cd]}""")
    assert all(abs(a-b)<1e-4 for a,b in zip(stats,[200,2458.02,87.1256,123.4,15])), stats
    print('Mouse controls', stats)
    # The existing Flutter shared_preferences plugin stores strings as JSON.
    page.evaluate('''()=>{const {A,B}=testApp;
        localStorage.setItem("flutter.savedstate",JSON.stringify(B.a9.fn(A.b96(),null)));
        }''')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('''window.ready && window.testApp?.m.y==='10000106' &&
        testApp.m.cx==='15038' && Math.abs(testApp.$.bo-2458.02)<.001''', timeout=25000)
    print('Saved build restored after reload: OK')


def render_roster(page, errors):
    page.wait_for_function('Object.keys(testTables.characters).length===34',timeout=45000)
    figures = page.evaluate('Object.keys(GIValues.energy)')
    for i,cid in enumerate(figures):
        page.evaluate("""([id,i])=>{
          const {m,A,B,$}=testApp;
          GIUpdate.restore(null);
          $.l=m.y=id;
          m.z=100;
          m.ax=6;
          m.Q=m.as=m.at=10;
          m.ay=A.aD(id).w;
          m.CW=5;
          m.ch=90;
          m.cx=m.cy=String(15037+(i%14));
          A.SS('A',m.cx);A.SS('B',m.cy);
          A.b4Q();
          A.FH();
          for(let j=0;j<3;j++){
            for(const g of testTables.groups)if(!g.source.startsWith('party')){
              for(const option of g.options)option.change(option.max);
            }
            A.FH();
          }
          m.q();
        }""",[cid,i])
        page.wait_for_function('id=>testApp.v.state.id===id && testApp.m.y===id',arg=cid)
        page.evaluate("""()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0))))""")
        assert not errors, (cid,errors[:5])
    print('Rendered',len(figures),'characters with final ascensions and active effects')


def smoke(browser, origin):
    for locale, width, height in [('ja-JP',390,844), ('en-US',1280,800)]:
        # No patched scripts on these pages.
        page = browser.new_page(locale=locale, viewport={'width':width,'height':height},
                                service_workers='block')
        errors = instrument(page, origin, False)
        click(page, 27, 26)
        page.wait_for_timeout(900)
        assert page.evaluate('!!document.querySelector("flt-glass-pane,flutter-view")')
        assert not errors, (locale, errors[:10])
        print(locale, 'unmodified build: OK')
        page.close()


def cache_test(browser, origin):
    page = browser.new_page(locale='zh-CN', viewport={'width':1280,'height':800})
    errors = instrument(page, origin+'/calculator', False)
    page.wait_for_function('navigator.serviceWorker.controller!==null', timeout=30000)
    result=page.evaluate('''async()=>{
      const res=await navigator.serviceWorker.ready;
      const entries=await caches.keys();
      const cache=await caches.open(entries.find(k=>k.startsWith("flutter-app-cache")));
      const urls=["main.dart.js","update/party.js","update/bridge.js","assets/assets/characterlist.json"];
      for(const url of urls)if(!(await cache.match(new URL(url,res.scope))))return url;
      return res.scope;
    }''')
    assert result==origin+'/calculator/', result
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.ready',timeout=30000)
    page.wait_for_timeout(2900)
    assert not errors, errors[:8]
    print('Subdirectory and service worker: OK')
    page.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshot')
    parser.add_argument('--ui', action='store_true')
    parser.add_argument('--mobile', action='store_true')
    parser.add_argument('--cache',action='store_true')
    parser.add_argument('--roster',action='store_true')
    args = parser.parse_args()
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as playwright:
        url = 'http://127.0.0.1:'+str(server.server_port)
        Thread(target=server.serve_forever,daemon=True).start()
        chromium = playwright.chromium.launch(executable_path=which('chromium') or None,
                                              args=['--enable-unsafe-swiftshader'])
        try:
            desktop(chromium, url, args)
            if args.mobile:
                smoke(chromium, url)
            if args.cache:
                cache_test(chromium, url)
        finally:
            chromium.close()
            server.shutdown()
