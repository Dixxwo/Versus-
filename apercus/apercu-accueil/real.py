import asyncio
from playwright.async_api import async_playwright
AR=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']; U='file:///home/claude/apercu-accueil/page/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':420,'height':560}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto(U+'#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        B="(()=>{const b=window.__b.map(v=>+v.toFixed(3));window.__b=null;return Q.phase+' '+b})()"
        await pg.evaluate('__step(250)'); print('arrivée',await pg.evaluate(B)); 
        for i in range(3): await pg.evaluate('Q.act.next()'); await pg.evaluate('__step(110)'); print('deck',await pg.evaluate('Q.di'),await pg.evaluate(B))
        await pg.evaluate('Q.act.duel()'); await pg.evaluate('__step(110)'); print('duel',await pg.evaluate(B)); await b.close()
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto(U); await pg.wait_for_function("window.__ok&&Q.phase=='home'",timeout=90000); await pg.screenshot(path='/tmp/w/r1.png'); print('scrollW',await pg.evaluate('document.documentElement.scrollWidth'))
        await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/w/r2.png'); r=await pg.evaluate("(()=>{const r=document.querySelector('.in').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); at=lambda x,y:(r[0]+r[2]*(1-y),r[1]+r[3]*x)
        await pg.mouse.move(*at(.33,.5)); await pg.mouse.down()
        for i in range(1,8): await pg.mouse.move(*at(.33+i*.02,.5)); await pg.wait_for_timeout(50)
        print('tourne',round(await pg.evaluate('Q.H.r'),2)); await pg.screenshot(path='/tmp/w/r3.png'); await pg.mouse.up(); await pg.wait_for_function('Q.H.r===0',timeout=60000)
        q=await pg.evaluate('Q.PT_.map(o=>Q.proj([o[0],o[1]+.15,o[2]]))')
        for i in(0,1): await pg.mouse.click(*at(q[i][0],1-q[i][1])); await pg.wait_for_timeout(250); print('flamme',i,round(await pg.evaluate(f'Q.FL[{i}].x'),2))
        await pg.mouse.click(*at(.33,.5)); await pg.wait_for_timeout(300); print(await pg.inner_text('#to'))
        for s,e in(('[data-m=nuit]','Q.mood'),('[data-s="7"]','Q.serie')): await pg.click(s); print(await pg.evaluate(e))
        await pg.wait_for_timeout(3000); await pg.screenshot(path='/tmp/w/r4.png'); await pg.click('#mn [data-a=duel]'); await pg.wait_for_function("Q.phase=='busy'"); await pg.wait_for_function("Q.phase=='home'",timeout=60000); print(await pg.inner_text('#to')); await pg.click('#x'); print('fin',await pg.evaluate("stage.classList.contains('big')"),await pg.evaluate("[...document.querySelectorAll('#ui button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent).join()||'aucun texte coupé'")); await b.close()
asyncio.run(main())
