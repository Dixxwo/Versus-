import asyncio,sys
from playwright.async_api import async_playwright
# python3 shot.py W H "want" "js:frames:name" ...
async def main():
    W,H,want=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':W,'height':H})
        pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('LOG',m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None)
        await pg.goto('file:///home/claude/apercu-boost/page/index.html#test'); 
        for _ in range(120):
            if await pg.evaluate('window.__ok||window.__err'): break
            await pg.wait_for_timeout(250)
        print(await pg.evaluate('window.__err||"ok"')); await pg.evaluate(f"B.want='{want}';B.act.again()")
        for a in sys.argv[4:]:
            js,n,name=a.rsplit('|',2); await pg.evaluate(js or '0'); n=int(n); await pg.evaluate(f'__step({n},1/60,0)'); 
            if name: await pg.locator('#stage').screenshot(path=f'/tmp/w/b_{name}.png')
        await b.close()
asyncio.run(main())
