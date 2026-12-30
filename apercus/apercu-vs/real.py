import asyncio
from playwright.async_api import async_playwright
AR=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':420,'height':760}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-vs/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        # cartes : jamais coupées une fois posées ; pièce : jamais hors écran ; dé : la face du dessus = le chiffre annoncé
        print('cartes posées',await pg.evaluate("()=>{const o=[];for(const d of [0,1]){Q.act[d?'duo':'solo']();}return 1}")); await pg.wait_for_timeout(200)
        for d in ('solo','duo'):
            await pg.evaluate(f"Q.act.{d}()"); await pg.wait_for_timeout(150); print(d,await pg.evaluate("()=>{let a=1,b=0;for(let i=0;i<230;i++){__step(1);if(i>84)for(const c of Q.corners()){a=Math.min(a,c[0],c[2]);b=Math.max(b,c[1],c[3])}}return [a,b,Q.phase]}"))
        print('pièce',await pg.evaluate("()=>{let a=1,b=0,f=0;for(let k=0;k<12;k++){Q.toss(0);for(let i=0;i<200;i++){__step(1);const e=Q.edge();a=Math.min(a,e[0]);b=Math.max(b,e[1])}const face=document.querySelector('#res b').textContent,up=Q.Ob.M[8]>0;if((face==='Face !')!==up)f++}return [a,b,'erreurs '+f,Q.phase]}"))
        print('dé',await pg.evaluate("""()=>{const N={1:[0,0,1],6:[0,0,-1],3:[1,0,0],4:[-1,0,0],2:[0,1,0],5:[0,-1,0]};let f=0,seen={},b=0;for(let k=0;k<30;k++){Q.roll();for(let i=0;i<150;i++){__step(1);if(i>35)b=Math.max(b,Q.edge()[1])}const M=Q.Ob.M,z=v=>M[2]*v[0]+M[5]*v[1]+M[8]*v[2];const up=Object.keys(N).find(n=>z(N[n])>.98);if(+up!==Q.n||document.querySelector('#res b').textContent!=up)f++;seen[up]=1}return ['erreurs '+f,'faces vues '+Object.keys(seen).join(''),b]}""")); await b.close()
        b=await p.chromium.launch(args=AR); pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-vs/page/index.html'); f=lambda s:pg.wait_for_function(f"window.Q&&'{s}'.split(',').includes(Q.phase)",timeout=150000)
        await f('vs'); await pg.wait_for_timeout(3000); await pg.screenshot(path='/tmp/w/r1.png',full_page=True); print('scrollW',await pg.evaluate('document.documentElement.scrollWidth')); await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(9000); await pg.screenshot(path='/tmp/w/r2.png')
        if await pg.evaluate('Q.phase')=='vs': await pg.mouse.click(200,450)
        await f('ask,wait,end'); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/w/r3.png'); print(await pg.evaluate('Q.phase'))
        if await pg.evaluate('Q.phase')=='ask': await pg.click('[data-a=moi]')
        await f('end'); await pg.wait_for_timeout(5000); print(await pg.evaluate("document.querySelector('#res').textContent")); await pg.screenshot(path='/tmp/w/r4.png'); await pg.click('#end button'); await f('vs'); print('revoir ok'); await b.close()
asyncio.run(main())
