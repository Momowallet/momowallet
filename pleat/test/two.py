import subprocess,time,os,sys
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/chess/live');sv=subprocess.Popen(['node','serve.mjs','260'],stdout=subprocess.PIPE,text=True);print(sv.stdout.readline().strip())
src=open('../v4/shot.py').read();ns={};a=src.index("N='../node");b=src.index('class Run');exec(src[a:b].replace('8124','8792'),ns)
U='http://127.0.0.1:8792';ok=lambda n,c:print(('PASS ' if c else 'FAIL ')+n,flush=True);err=[]
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def person(w,h,d):
        c=B.new_context(viewport={'width':w,'height':h},device_scale_factor=d,reduced_motion='reduce');g=c.new_page();c.route('**/*',ns['r']);g.on('pageerror',lambda e:(err.append(1),print('ERR',str(e)[:400])));return g
    A=person(412,860,1.5);Z=person(1212,700,1);A.goto(U);Z.goto(U);time.sleep(1.5);Z.screenshot(path='l0.png')
    ok('empty hall says so','Nobody waiting' in Z.inner_text('main'))
    A.click('#go');ok('asks for a name','name in first' in A.inner_text('#hint'));A.fill('#name','Tony');A.click('#ck [data-c="600"]');A.click('#go');time.sleep(.6)
    ok('table is open for host',A.is_visible('#wait'));ok('table appears live for the other person','Tony' in Z.inner_text('#list'))
    A.screenshot(path='l1.png',full_page=True);C=person(412,860,1.5);C.goto(U);C.fill('#name','Sal');C.click('#go');time.sleep(.8);Z.fill('#name','Big Bao');Z.screenshot(path='l2.png');C.screenshot(path='l3.png',full_page=True)
    Z.locator('.row',has_text='Tony').locator('[data-sit]').click()
    for g in(A,Z):g.wait_for_url('**/play?g=*',timeout=15000);g.wait_for_function('window.__t&&__t.G',timeout=90000)
    time.sleep(2);ok('both land in the same game',A.url==Z.url)
    for g in(A,Z):
        if g.evaluate("__t.screen")=='hands':g.evaluate("document.querySelector('[data-do=seen]').click()")
    time.sleep(1);me=A.evaluate("__t.G.me");W,K=(A,Z) if me=='w' else (Z,A)
    def mv(g,o,f,t,n):
        g.wait_for_function(f"__t.game.history().length=={n}&&!__t.busy",timeout=30000);g.evaluate(f"__t.tap('{f}')");time.sleep(.2);g.evaluate(f"__t.tap('{t}')");o.wait_for_function(f"__t.game.history().length=={n+1}",timeout=30000)
    mv(W,K,'f2','f3',0);mv(K,W,'e7','e5',1);ok('moves cross both ways',W.evaluate("__t.game.fen()")==K.evaluate("__t.game.fen()"))
    time.sleep(1.5);A.screenshot(path='g1.png');Z.screenshot(path='g2.png')
    W.evaluate("document.querySelector('[data-do=pause]').click()");time.sleep(.3);W.evaluate("document.querySelector('[data-do=draw]').click()");time.sleep(1);K.screenshot(path='g3.png');ok('draw offer pops up',K.locator('[data-do=yesdraw]').count()==1);K.evaluate("document.querySelector('[data-do=nodraw]').click()");time.sleep(.6)
    K.goto('about:blank');time.sleep(1.5);ok('drop shown','lost connection' in W.inner_text('#ui'));W.screenshot(path='g4.png')
    K.goto(U);time.sleep(1.2);ok('lobby offers the way back',K.locator('[data-back]').count()==1);K.click('[data-back]');K.wait_for_function('window.__t&&__t.G',timeout=90000);time.sleep(1.5);ok('back at the same position',K.evaluate("__t.game.fen()")==W.evaluate("__t.game.fen()") and 'lost connection' not in W.inner_text('#ui'))
    for g in(W,K):
        if g.evaluate("__t.screen")!='game':g.evaluate("(document.querySelector('[data-do=seen]')||document.querySelector('[data-do=resume]')).click()")
    mv(W,K,'g2','g4',2);mv(K,W,'d8','h4',3);time.sleep(3);ok('checkmate on both',W.evaluate("__t.over")=='b' and K.evaluate("__t.over")=='b' and K.evaluate("__t.screen")=='end');A.screenshot(path='g5.png');Z.screenshot(path='g6.png')
    Z.evaluate("document.querySelector('[data-do=leaveOpen]').click()");Z.wait_for_function("document.getElementById('list')&&/Sal/.test(document.getElementById('list').innerText)",timeout=15000);ok('new table goes back to the lobby',True)
    Z.goto(U+'/?t=zzzzzzzz');time.sleep(1);ok('dead invite is explained','gone' in Z.inner_text('#toast'));print('page errors',len(err));B.close()
sv.terminate();subprocess.run(['pkill','-P',str(sv.pid)])
