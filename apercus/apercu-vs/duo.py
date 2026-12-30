import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1000,'height':720}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-vs/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        st=lambda: pg.evaluate("Q.phase+' | '+document.querySelector('#res').textContent"); s=lambda k: pg.locator('#stage').screenshot(path=f'/tmp/w/b_{k}.png'); step=lambda n: pg.evaluate(f'__step({n})'); rnd=lambda v: pg.evaluate(f'Math.random=()=>{v};0')
        await pg.click('[data-a=duo]'); await pg.wait_for_timeout(300); await rnd(.1); await pg.evaluate('Q.toss(1)'); await step(215); print(await st()); await s(1)
        await pg.click('#ask [data-a=moi]'); await step(40); print(await st()); await s(2); await pg.click('#ask [data-a=j_kao]'); await step(20); print(await st()); await s(3); await step(70); print('désaccord',await st(),await pg.evaluate('[Q.vote.dix,Q.vote.kao].join()')); await s(4); await step(60); print('toujours bloqué',await st()); await pg.click('#ask [data-a=j_dix]'); await step(15); print('accord',await st()); await s(5); await step(170); print(await st()); await s(6)
        await pg.evaluate('Q.toss(1)'); await step(215); await pg.click('#ask [data-a=moi]'); await step(40); await rnd(.9); await pg.click('#ask [data-a=j_kao]'); await step(95); print('accord direct',await st()); await step(170); print(await st())
        await pg.evaluate('Q.toss(1)'); await rnd(.1); await pg.evaluate('Q.toss(1)'); await step(215); await pg.click('#ask [data-a=moi]'); await step(40); await pg.click('#ask [data-a=j_kao]'); await step(600); print('sans changer mon vote',await st()); await rnd(.1)
        await pg.evaluate('Q.toss(1)'); await step(215); await pg.click('#ask [data-a=lui]'); await step(40); print(await st());  await step(200); print(await st()); 0
        await rnd(.9); await pg.evaluate('Q.toss(1)'); await step(420); print(await st()); 0
        await pg.click('[data-a=solo]'); await pg.wait_for_timeout(300); await rnd(.1); await pg.evaluate('Q.toss(1)'); await step(215); await pg.click('#ask [data-a=lui]'); await step(120); print('1v1',await st()); await b.close()
asyncio.run(main())
