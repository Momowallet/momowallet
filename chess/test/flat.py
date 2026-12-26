import subprocess,time,sys
from playwright.sync_api import sync_playwright
subprocess.run('fuser -k 8792/tcp',shell=True,capture_output=True)
sv=subprocess.Popen(['node','serve.mjs','400'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);sv.stdout.readline()
src=open('../v4/shot.py').read();ns={};a=src.index("N='../node");b=src.index('class Run');exec(src[a:b].replace('8124','8792'),ns);errs=[];P=F=0
def ok(n,c):
    global P,F
    P+=bool(c);F+=not c;print(('PASS ' if c else 'FAIL ')+n,flush=True)
D=lambda g,a,t=.6:(g.evaluate("a=>document.querySelector(`[data-do=\"${a}\"]`).click()",a),time.sleep(t))
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def page(w,h,saved=None,dpr=2.625):
        c=B.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr if w<900 else 1,is_mobile=w<900,has_touch=w<900,reduced_motion='reduce');c.route('**/*',ns['r'])
        if saved:c.add_init_script("if(!localStorage.getItem('mmchess-v4'))localStorage.setItem('mmchess-v4',%r)"%saved)
        g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)[:300]));g.goto('http://127.0.0.1:8792/');g.wait_for_function("window.__t&&__t.screen==='home'",timeout=90000);time.sleep(1.2);return c,g
    def start(g,mode='pass'):
        D(g,'mode:'+mode);D(g,'start',.9)
        if g.evaluate("__t.screen")=='hands':D(g,'seen')
    XY="q=>{const b=document.querySelector('canvas').getBoundingClientRect();return 0}"
    for w,h in((412,800),(360,640),(320,568),(800,380)):
        c,g=page(w,h);ok(f'{w}x{h}: main screen stays 3D',g.evaluate("__t.tab.menu===true&&__t.tab.flat===false&&__t.S.flat===true"))
        if w==412:g.screenshot(path='fl_home.png')
        start(g);ok(f'{w}x{h}: new phone starts the game in 2D',g.evaluate("__t.tab.flat===true"));g.screenshot(path=f'fl_{w}.png')
        if w==412:
            D(g,'pause');D(g,'quit',1.2);ok('back on the main screen: 3D again',g.evaluate("__t.screen==='home'&&__t.tab.flat===false"));g.screenshot(path='fl_home2.png')
            start(g)
            for m in 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1 d8f6 d1e2 e8f8 c4d5 c5d4 f3e5 d7d6'.split():
                g.evaluate("m=>{__t.tap(m.slice(0,2));__t.tap(m.slice(2))}",m);time.sleep(.8)
            time.sleep(3.6);ok('a long message leaves nothing behind',g.evaluate("document.querySelector('#toast').getBoundingClientRect().bottom<0"))
            g.screenshot(path='fl_mid.png');D(g,'flat',1.2);ok('3D button works',g.evaluate("__t.tab.flat===false"));g.screenshot(path='fl_3d.png');D(g,'flat',1.2);ok('and back to 2D',g.evaluate("__t.tab.flat===true"))
            for i in(1,2,3):g.evaluate("i=>{__t.S.momos=i;__t.tab.restyle()}",i);D(g,'flat',.7);D(g,'flat',.9);g.screenshot(path=f'fl_set{i}.png')
            g.evaluate("()=>{__t.S.momos=0}");g.evaluate("m=>{__t.tap(m.slice(0,2));__t.tap(m.slice(2))}","d2d3");time.sleep(1.2);g.screenshot(path='fl_black.png')
        c.close()
    c,g=page(412,800,'{"S":{"v":7,"flat":false}}');start(g);ok('a phone that saved 3D keeps 3D',g.evaluate("__t.tab.flat===false"));c.close()
    c,g=page(1280,720);start(g);ok('computers start in 3D',g.evaluate("__t.tab.flat===false&&__t.S.flat===false"));D(g,'flat',1.2);g.screenshot(path='fl_desk.png');c.close()
    B.close()
ok('no page errors '+str(errs[:2]),not errs);print(P,'passed,',F,'failed');sv.kill()
