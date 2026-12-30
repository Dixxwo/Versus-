import asyncio
from playwright.async_api import async_playwright
AR=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
U='file:///home/claude/apercu-classeur/page/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':420,'height':560}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto(U+'#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        B="()=>{const b=(window.__b||[]).map(v=>+v.toFixed(3));window.__b=null;return [Q.phase,Q.page,...b].join(' ')}"
        await pg.evaluate('Q.act.open()')
        for _ in range(18): await pg.evaluate('__step(5)')
        for i in range(4):
            await pg.evaluate("Q.act.rank()")
            for j in range(60):
                await pg.evaluate('__step(5)'); await pg.wait_for_timeout(5)
                if (i,j) in((0,12),(0,17),(1,30)): await pg.locator('#stage').screenshot(path=f'/tmp/w/b_{1+[(0,12),(0,17),(1,30)].index((i,j))}.png')
            print('nouvelle',await pg.evaluate(B),await pg.evaluate("[Q.SLOTS.filter(s=>!s.own).length,document.querySelector('#pr span').textContent]"))
        await pg.evaluate("document.querySelector('[data-e=\"0\"]').click()"); 
        for _ in range(40): await pg.evaluate('__step(5)')
        print('album 1',await pg.evaluate(B)); await pg.evaluate('Q.act.shut()')
        for _ in range(30): await pg.evaluate('__step(5)')
        print('ferme',await pg.evaluate(B)); await b.close()
asyncio.run(main())
