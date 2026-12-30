import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1240,'height':760}); pg.on('pageerror',lambda e:print('ERR',e))
        await pg.goto('file:///home/claude/apercu-classeur/page/index.html#test')
        for _ in range(100):
            if await pg.evaluate('window.__ok||window.__err'): break
            await pg.wait_for_timeout(200)
        print(await pg.evaluate('window.__err||"ok"')); await pg.evaluate(sys.argv[1])
        for i,a in enumerate(sys.argv[2:]):
            n,_,js=a.partition('|'); 
            if js: await pg.evaluate(js)
            await pg.evaluate(f'__step({n})'); await pg.locator('#stage').screenshot(path=f'/tmp/w/b_{i+1}.png')
        await b.close()
asyncio.run(main())
