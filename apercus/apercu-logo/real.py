import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-logo/page/index.html'); f=lambda s:pg.wait_for_function(f"window.Q&&Q.phase=='{s}'",timeout=150000)
        await f('title'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/w/r1.png',full_page=True); print('scrollW',await pg.evaluate('document.documentElement.scrollWidth'))
        await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(1500); print(await pg.evaluate('Q.phase')); await pg.mouse.click(200,500); await f('title'); print('passer ok'); await pg.wait_for_timeout(600); await pg.screenshot(path='/tmp/w/r2.png'); await pg.mouse.click(200,500); await f('home'); await pg.wait_for_timeout(5000); await pg.screenshot(path='/tmp/w/r3.png'); await pg.click('#home button'); print(await pg.evaluate('Q.phase')); await pg.click('#x'); await pg.click('[data-a=short]'); await f('title'); print('courte ok'); await b.close()
asyncio.run(main())
