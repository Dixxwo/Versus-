import asyncio
from playwright.async_api import async_playwright
AR=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
U='file:///home/claude/apercu-classeur/page/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto(U); await pg.wait_for_function('window.__ok',timeout=60000); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/w/r1.png'); print('scrollW',await pg.evaluate('document.documentElement.scrollWidth'))
        await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(1500); r=await pg.evaluate("(()=>{const r=document.querySelector('.in').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); at=lambda x,y:(r[0]+r[2]*(1-y),r[1]+r[3]*x)
        await pg.mouse.click(*at(.4,.6)); await pg.wait_for_function("Q.phase=='book'",timeout=90000); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/w/r2.png')
        async def sw(x0,x1,y=.6,hold=0):
            await pg.mouse.move(*at(x0,y)); await pg.mouse.down()
            for i in range(1,9): await pg.mouse.move(*at(x0+(x1-x0)*i/8,y)); await pg.wait_for_timeout(60)
            if hold: await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/w/r3.png')
            await pg.mouse.up(); await pg.wait_for_function("Q.phase=='book'",timeout=90000); print('glissé',await pg.evaluate('Q.page'))
        await sw(.8,.45,.6,1); await sw(.3,.7); await sw(.3,.7); await sw(.75,.70)
        q=await pg.evaluate("(()=>{const e=document.querySelector('canvas');return 1})()"); await pg.mouse.click(*at(.2,.35)); await pg.wait_for_function("Q.phase=='viewed'",timeout=90000); await pg.wait_for_timeout(800); print('vue',await pg.evaluate('Q.V_.on.i')); await pg.screenshot(path='/tmp/w/r4.png'); await pg.click('[data-a=wish]'); print(await pg.inner_text('[data-a=wish]')); await pg.click('[data-a=unview]'); await pg.wait_for_function("Q.phase=='book'",timeout=90000); await pg.click('[data-a=shut]'); await pg.wait_for_function("Q.phase=='closed'",timeout=90000); print('fermé'); await b.close()
asyncio.run(main())
