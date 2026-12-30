import asyncio
from playwright.async_api import async_playwright
AR=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':420,'height':760}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-fin/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        for m,a in(('win',150),('lose',270),('nul',150)): print(m,await pg.evaluate(f"()=>{{Q.start('{m}');let a=1,b=0;for(let i=0;i<480;i++){{__step(1);if(i>{a}){{const c=Q.corners();a=Math.min(a,c[0]);b=Math.max(b,c[1])}}}}return [a,b,Q.phase]}}".replace(f'i>{a}',f'i>{a}')))
        for m in('win','lose'): print('passer',await pg.evaluate(f"()=>{{Q.start('{m}');__step(40);Q.skip();__step(6);return [Q.phase,Q.G.board,Q.G.br,Q.K1.x,document.querySelector('.rw b').textContent,getComputedStyle(document.querySelector('#bt')).opacity]}}"))
        await b.close(); b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-fin/page/index.html'); f=lambda s:pg.wait_for_function(f"window.Q&&Q.phase=='{s}'",timeout=150000)
        await f('ok'); await pg.screenshot(path='/tmp/w/r1.png',full_page=True); print('scrollW',await pg.evaluate('document.documentElement.scrollWidth')); await pg.click('.row [data-a=big]'); await f('ok'); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/w/r2.png'); await pg.click('#rv'); print(await pg.evaluate("document.querySelector('#rv').textContent")); await pg.click('#x'); await pg.click('[data-m=lose]'); await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(1500); await pg.mouse.click(200,300); await f('ok'); await pg.wait_for_timeout(900); await pg.screenshot(path='/tmp/w/r3.png'); await b.close()
asyncio.run(main())
