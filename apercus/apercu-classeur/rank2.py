import asyncio,time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':360,'height':560}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-classeur/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        await pg.evaluate('window.__m=15;Q.act.open()'); await pg.evaluate('__step(100)'); print(await pg.evaluate('Q.phase'),flush=True)
        for i in range(5):
            t=time.time(); await pg.evaluate('void Q.act.rank()')
            for _ in range(24): await pg.evaluate('__step(15)')
            print(await pg.evaluate("[Q.phase,Q.page,Q.SLOTS.filter(s=>!s.own).length,document.querySelector('#pr span').textContent,document.querySelector('#to').textContent].join(' | ')"),round(time.time()-t),flush=True)
            if i in(1,3): await pg.locator('#stage').screenshot(path=f'/tmp/w/b_{i}.png')
        await pg.evaluate("document.querySelector('[data-e=\"0\"]').click()")
        for _ in range(12): await pg.evaluate('__step(15)')
        print('album 1',await pg.evaluate('[Q.phase,Q.page].join()'),flush=True); await pg.evaluate('Q.act.shut()'); await pg.evaluate('__step(120)'); print(await pg.evaluate('Q.phase')); await b.close()
asyncio.run(main())
