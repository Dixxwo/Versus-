import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':400,'height':700})
        pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-boost/page/index.html#test'); await pg.wait_for_function('window.__ok',timeout=60000)
        await pg.evaluate('''()=>{window.W=[1,0,'',''];window.run=(n,l)=>{for(let i=0;i<n;i++){__step(1,1/60,0);for(const [k,a,b] of B.corners()){if(a<W[0]){W[0]=a;W[2]=l+' '+i+' c'+k}if(b>W[1]){W[1]=b;W[3]=l+' '+i+' c'+k}}}}}''')
        for w in '2345':
            await pg.evaluate(f"B.want='{w}';B.act.again();run(125,'arr');B.autoTear();run(330,'ouv')"); r=[await pg.evaluate('B.phase')]
            await pg.evaluate("void B.act.all()"); 
            for _ in range(9): await pg.evaluate("run(60,'tout')")
            r.append(await pg.evaluate('B.phase')); await pg.evaluate("B.view(B.cards[0]);run(80,'vue')"); r.append(await pg.evaluate('B.phase')); print(w,r,await pg.evaluate('W'))
        await b.close()
        # vrai déroulé, gestes réels, téléphone couché
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':390,'height':844})
        pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-boost/page/index.html'); await pg.wait_for_function("window.B&&B.phase=='ready'",timeout=90000); await pg.screenshot(path='/tmp/w/b_1.png')
        print('scrollW',await pg.evaluate('document.documentElement.scrollWidth')); await pg.click('.row [data-a=big]'); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/w/b_2.png')
        r=await pg.evaluate("(()=>{const r=document.querySelector('.in').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); at=lambda x,y:(r[0]+r[2]*(1-y),r[1]+r[3]*x)
        await pg.mouse.move(*at(.40,.17)); await pg.mouse.down(); 
        for i in range(1,8): await pg.mouse.move(*at(.40+i*.015,.17)); await pg.wait_for_timeout(120)
        print('geste',await pg.evaluate('[B.phase,B.pk.p]')); await pg.screenshot(path='/tmp/w/b_3.png'); await pg.mouse.up(); await pg.wait_for_function("B.phase=='cards'",timeout=120000); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/w/b_4.png')
        await pg.mouse.click(*at(.5,.28)); await pg.wait_for_timeout(6000); print('touche',await pg.evaluate('B.cards.map(c=>c.up).join()')); await pg.click('[data-a=all]'); await pg.wait_for_function("B.phase=='done'",timeout=200000); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/w/b_5.png')
        await pg.mouse.click(*at(.5,.28)); await pg.wait_for_timeout(9000); print(await pg.evaluate('B.phase')); await pg.screenshot(path='/tmp/w/b_6.png'); await pg.mouse.click(*at(.5,.5)); await pg.wait_for_function("B.phase=='done'",timeout=60000); await pg.click('[data-a=again]'); print(await pg.evaluate('B.phase')); await b.close()
asyncio.run(main())
