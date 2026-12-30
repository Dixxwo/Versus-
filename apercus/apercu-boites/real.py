import asyncio
from playwright.async_api import async_playwright
AR=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':420,'height':760}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-boites/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        print('cartes',await pg.evaluate("()=>{const r=[];for(let k=0;k<5;k++){Q.goTo(k);__step(50);Q.act.open();let a=1,b=0;for(let i=0;i<170;i++){__step(1);const c=Q.corners();a=Math.min(a,c[0]);b=Math.max(b,c[1])}const o=Q.phase;Q.act.shut();for(let i=0;i<120;i++){__step(1);const c=Q.corners();a=Math.min(a,c[0]);b=Math.max(b,c[1])}r.push([a.toFixed(3),b.toFixed(3),o,Q.phase].join(' '))}return r}"))
        await b.close(); b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-boites/page/index.html'); await pg.wait_for_function('window.__ok',timeout=60000); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/w/r1.png',full_page=True); print('scrollW',await pg.evaluate('document.documentElement.scrollWidth'))
        await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(2500); r=await pg.evaluate("(()=>{const r=document.querySelector('.in').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); at=lambda x,y:(r[0]+r[2]*(1-y),r[1]+r[3]*x)
        await pg.mouse.move(*at(.45,.8)); await pg.mouse.down()
        for i in range(1,7): await pg.mouse.move(*at(.45-i*.045,.8)); await pg.wait_for_timeout(60)
        await pg.mouse.up(); await pg.wait_for_timeout(2500); print('glissé',await pg.evaluate('[Q.idx,Q.phase]')); await pg.screenshot(path='/tmp/w/r2.png'); await pg.mouse.click(*at(.37,.55)); await pg.wait_for_function("Q.phase=='open'",timeout=90000); await pg.wait_for_timeout(1500); await pg.click('[data-t=ame]'); await pg.wait_for_timeout(2500); await pg.screenshot(path='/tmp/w/r3.png'); await pg.mouse.click(*at(.37,.85)); await pg.wait_for_function("Q.phase=='list'",timeout=90000); await pg.click('[data-a=fav]'); await pg.wait_for_timeout(500); print('favori',await pg.evaluate('Q.DK.filter(d=>d.fav).map(d=>d.n).join()')); await b.close()
asyncio.run(main())
