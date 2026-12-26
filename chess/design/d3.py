import subprocess,time,sys,json
from playwright.sync_api import sync_playwright
subprocess.run('fuser -k 8792/tcp',shell=True,capture_output=True)
sv=subprocess.Popen(['node','serve.mjs','560'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True);sv.stdout.readline()
src=open('../v4/shot.py').read();ns={};a=src.index("N='../node");b=src.index('class Run');exec(src[a:b].replace('8124','8792'),ns)
D=lambda g,a,t=.6:(g.evaluate("a=>document.querySelector(`[data-do=\"${a}\"]`).click()",a),time.sleep(t))
TB=open('/tmp/table3d.js').read()
# where on screen does each piece catch a finger? scan the board every 4 px
SCAN="""()=>{const c=document.querySelector('#gl').getBoundingClientRect(),n={},b=__t.game;for(let y=90;y<c.height-90;y+=4)for(let x=2;x<c.width;x+=4){const q=__pick(x,y);if(q)n[q]=(n[q]||0)+16}const own={};for(const f of'abcdefgh')for(let r=1;r<9;r++){const q=f+r,p=b.get(q);if(p)own[q]=[p.color+p.type,n[q]||0]}return own}"""
MV='e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1 d8f6 d1e2 e8f8 c4d5 c5d4 f3e5 d7d6'.split()
def shots(jobs,w=412,h=800,d=2.625):
    out={}
    with sync_playwright() as p:
        B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=B.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=w<900,has_touch=w<900,reduced_motion='reduce');c.route('**/*',ns['r']);c.add_init_script("try{localStorage.setItem('mmchess-v4','{\"S\":{\"v\":7,\"flat\":false}}')}catch(e){}")
        g=c.new_page();g.route('**/table.js',lambda r:r.fulfill(body=TB,content_type='text/javascript'));g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.goto('http://127.0.0.1:8792/');g.wait_for_function("window.__t&&__t.screen==='home'",timeout=90000)
        D(g,'mode:pass');D(g,'start',1)
        if g.evaluate("__t.screen")=='hands':D(g,'seen')
        for m in MV:g.evaluate("m=>{__t.tap(m.slice(0,2));__t.tap(m.slice(2))}",m);time.sleep(.7)
        time.sleep(4)
        for name,js in jobs:
            g.evaluate(js);time.sleep(1.2);g.screenshot(path=f'd3_{name}.png',timeout=90000);o=g.evaluate(SCAN);v=sorted(o.values(),key=lambda z:z[1]);out[name]=o;print(name,'smallest targets',v[:5],'| median',v[len(v)//2][1],flush=True)
        B.close()
    return out
J=dict(now="{}",s1="{k:.8,room:.9}",s2="{k:.84,sh:.45,tilt:.95,room:.9}",s3="{k:.84,sh:.45,tilt:1.12,room:.9}",s4="{k:.84,plain:1,team:1,rim:1,soft:1,tilt:.95,room:.9}",s5="{k:.84,plain:1,team:1,rim:1,soft:1,ink:1,tilt:.95,room:.9}")
if __name__=='__main__':
    pick=sys.argv[1:] or list(J)
    shots([(n,"()=>{window.S3=%s;__t.S.momos=0;const K=()=>document.querySelector('[data-do=flat]').click();K();K();__t.tab.go(0,true)}"%J[n]) for n in pick]);sv.kill()
