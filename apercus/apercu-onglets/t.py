import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for W,H,tag in((844,390,'l'),(390,844,'p')):
            ctx=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=1.5); pg=await ctx.new_page(); pg.set_default_timeout(6000); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-onglets/page/index.html'); await pg.wait_for_function('window.__t||window.__err',timeout=60000); print(await pg.evaluate('window.__err||"ok"'),await pg.evaluate('document.documentElement.scrollWidth'))
            if tag=='p': await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/w/o_page.png',full_page=True)
            w=pg.wait_for_timeout; ts=lambda v: pg.evaluate(f'gsap.globalTimeline.timeScale({v});0'); st=lambda: pg.evaluate('__t.st.join()'); s=lambda k: pg.screenshot(path=f'/tmp/w/o_{tag}{k}.png'); ck=lambda q: pg.evaluate("q=>document.querySelector(q).click()",q); fz=lambda q,t: pg.evaluate("([q,t])=>{document.querySelector(q).click();const g=gsap.globalTimeline;setTimeout(()=>g.pause(),t)}",[q,t]); go=lambda: pg.evaluate('gsap.globalTimeline.resume();0')
            await ck('[data-a=big]'); await w(500); await s(1)
            await fz('#nav [data-t="1"]',210); await w(350); await s(2); await go(); await w(900); await s(3); print(await st())
            await fz('[data-d="0"]',300); await w(450); await s(4); await go(); await w(900); await s(5); await ck('[data-a=undeck]'); await w(800); print('deck refermé',await st())
            for i in (2,3,4): await ck(f'#nav [data-t="{i}"]'); await w(1000); await s(4+i)
            await fz('[data-c="aurore"]',230); await w(380); await s(9); await go(); await w(500); await s(10); await ck('#card'); await w(700); print('carte',await st())
            await ck('#nav [data-t="5"]'); await w(1200); await s(11); await fz('#nav .med',330); await w(480); await s(12); await go(); await w(900); await s(13); await ck('[data-a=unduel]'); await w(800); print('duel',await st())
            # touches très rapides : aucun écran en trop, tout remis en place
            for i in (0,3,1,5,2,4,0,1): await ck(f'#nav [data-t="{i}"]'); await w(70)
            await w(1300); print('rapide',await st(),await pg.evaluate("[...document.querySelectorAll('.pgx .m')].filter(e=>getComputedStyle(e).opacity!=='1'||!['none','matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform)).length+' de travers, cam '+Math.round(__t.cam.y)")); await s(14)
        await b.close()
asyncio.run(main())
