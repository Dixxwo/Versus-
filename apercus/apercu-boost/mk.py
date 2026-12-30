import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1000,'height':620})
        pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-boost/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        n="(document.querySelectorAll('#marks i').length+'/'+B.cards.filter(c=>c.d.mk).length+' '+B.phase)"
        await pg.evaluate("B.want='2'")
        for r in range(4):
            await pg.evaluate("B.act.again()"); L=[await pg.evaluate(n)]
            await pg.evaluate("__step(125,1/60,0);B.autoTear()")
            for _ in range(6): await pg.evaluate("__step(40,1/60,0)"); L.append(await pg.evaluate(n))
            await pg.evaluate("__step(120,1/60,0)"); L.append('POSEES '+await pg.evaluate(n))
            if r==0 or (r<3 and L[-1][7]=='2'): await pg.locator('#stage').screenshot(path='/tmp/w/m.png')
            await pg.evaluate("void B.act.all()"); 
            for _ in range(6): await pg.evaluate("__step(60,1/60,0)")
            L.append('FIN '+await pg.evaluate(n)); print(L)
        await b.close()
asyncio.run(main())
