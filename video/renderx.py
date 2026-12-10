import asyncio,subprocess,os
from playwright.async_api import async_playwright
FPS=30
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=await b.new_page(viewport={'width':1920,'height':1080})
    await pg.goto('file:///home/claude/learn/xmas.html');await pg.evaluate('document.fonts.ready')
    durs=await pg.evaluate('SCENES')
    os.makedirs('scx2',exist_ok=True);names=[]
    for i,d in enumerate(durs):
      out=f'scx2/s{i}.mp4';tmp=f'scx2/s{i}.tmp.mp4';names.append(out)
      if os.path.exists(out):continue
      ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r',str(FPS),tmp],stdin=subprocess.PIPE)
      n=round(d*FPS)
      for f in range(n):
        await pg.evaluate(f'renderScene({i},{f/FPS})')
        ff.stdin.write(await pg.screenshot(type='jpeg',quality=92))
      ff.stdin.close();ff.wait()
      if ff.returncode==0:os.rename(tmp,out);print('scene',i,'ok',flush=True)
    open('scx2/list.txt','w').write(''.join(f"file '{os.path.basename(x)}'\n" for x in names))
    await b.close()
asyncio.run(main())
