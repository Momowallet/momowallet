import subprocess,time,sys
from playwright.sync_api import sync_playwright
subprocess.run('fuser -k 8792/tcp',shell=True,capture_output=True)
sv=subprocess.Popen(['node','serve.mjs','500'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);sv.stdout.readline()
src=open('../v4/shot.py').read();ns={};a=src.index("N='../node");b=src.index('class Run');exec(src[a:b].replace('8124','8792'),ns);errs=[];P=F=0
def ok(n,c):
    global P,F
    P+=bool(c);F+=not c;print(('PASS ' if c else 'FAIL ')+n,flush=True)
D=lambda g,a,t=.6:(g.evaluate("a=>document.querySelector(`[data-do=\"${a}\"]`).click()",a),time.sleep(t))
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for name,w,h,d in(('Android 2.625x',412,800,2.625),('iPhone 3x',390,844,3),('small phone 2x',360,640,2),('Samsung 3.5x',360,780,3.5),('laptop 1x',1366,768,1),('Windows 1.25x',1536,730,1.25),('Mac 2x',1440,800,2),('big screen 1x',1920,1080,1)):
        m=w<900;c=B.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=m,has_touch=m,reduced_motion='no-preference');c.route('**/*',ns['r']);g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)[:300]));g.goto('http://127.0.0.1:8792/');g.wait_for_function("window.__t&&__t.screen==='home'",timeout=90000)
        D(g,'mode:pass');D(g,'start',1)
        if g.evaluate("__t.screen")=='hands':D(g,'seen')
        if not g.evaluate("__t.S.flat"):D(g,'flat')
        g.evaluate("()=>{__t.tap('e2');__t.tap('e4')}");g.wait_for_function("__t.tab.crisp.rested",timeout=60000);time.sleep(4);g.wait_for_function("__t.tab.crisp.rested",timeout=60000);q=g.evaluate("({...__t.tab.crisp,bw:document.querySelector('#gl').width,bh:document.querySelector('#gl').height})")
        ok(f"{name}: full screen resolution ({q['ratio']:.3f}x), a square is {q['sq']} px, canvas {q['bw']}x{q['bh']}",abs(q['ratio']-d)<.01 and abs(q['bw']-q['W']*q['ratio'])<.1 and abs(q['bh']-q['H']*q['ratio'])<.1)
        g.screenshot(path=f'cr_{name.split()[0]}_{w}.png');c.close()
    B.close()
ok('no page errors '+str(errs[:2]),not errs);print(P,'passed,',F,'failed');sv.kill()
