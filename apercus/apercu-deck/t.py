import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); 
        for W,H,tag in((844,390,'l'),(390,844,'p')):
            ctx=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=2 if tag=='l' else 1.5); pg=await ctx.new_page(); pg.set_default_timeout(6000); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/apercu-deck/page/index.html'); await pg.wait_for_function('window.__d||window.__err',timeout=60000); print(await pg.evaluate('window.__err||"ok"'),'scrollW',await pg.evaluate('document.documentElement.scrollWidth'))
            await pg.wait_for_timeout(900)
            if tag=='p': await pg.screenshot(path='/tmp/w/d_page.png',full_page=True)
            await pg.evaluate("document.querySelector('[data-a=big]').click()"); await pg.wait_for_timeout(1100)
            n=lambda: pg.evaluate("['main','extra','side'].map(z=>__d.D[z].length).join('/')"); s=lambda k: pg.screenshot(path=f'/tmp/w/d_{tag}{k}.png'); w=pg.wait_for_timeout; g=lambda t:f'#grid [aria-label^="{t}"]'; a=lambda k: pg.click(f'#fi button[data-a={k}]')
            await s(1); print('départ',await n())
            await pg.click(g('Ailes du Matin')); await w(200); await s(2); await w(800); await s(3)
            await a('plus'); await w(260); await s(4); await w(700); await a('plus'); await w(700); print('+2',await n()); await a('minus'); await w(150); await s(5); await w(500); print('-1',await n())
            await pg.click('#fi [data-y=side]'); await a('plus'); await w(700); print('side +1',await n()); await s(6)
            await a('nxt'); await w(700); await a('how'); await w(400); await s(7); await a('wish'); await w(300); await a('prev'); await w(700); print('fiche',await pg.evaluate("document.querySelector('#fi h3').textContent"))
            await a('close'); await w(300); await s(8); await w(700); await s(9)
            await pg.click('#z-main .c:nth-child(1)'); await w(700); await a('minus'); await w(500); await a('minus'); await w(500); print('carte vidée',await n(),'−1 bloqué',await pg.evaluate("document.querySelector('#fi [data-a=minus]').disabled")); await a('close'); await w(700)
            await pg.click('[data-a=undo]'); await w(400); print('annulé',await n())
            await pg.click(g('Loup de')); await w(700); print('max bloqué',await pg.evaluate("document.querySelector('#fi [data-a=plus]').disabled+' '+document.querySelector('.bs p').textContent")); await a('close'); await w(600)
            await pg.click('#bf'); await w(400); await s(10); await pg.click('[data-k=extra]'); await w(300); print('filtre',await pg.evaluate("document.querySelectorAll('#grid .c').length")); await pg.click('[data-k=""]'); await pg.click('#L .lb'); await w(300)
            await pg.click('.top [data-a=hand]'); await w(1800); await s(11); await pg.click('[data-a=hclose]'); await w(400)
            await pg.click('#L [data-z=side]'); await w(700); await pg.click('#sv'); await w(500); await s(12); print('reste',await pg.evaluate("document.querySelectorAll('#fly img,.c.gh').length"))
            # rien ne dépasse de la fenêtre pour toutes les cartes
            await w(1200); print('débords',await pg.evaluate("""async()=>{const o=[];document.querySelector('#grid .c').click();await new Promise(r=>setTimeout(r,700));for(let i=0;i<42;i++){const t=document.querySelector('.tx'),h=t.querySelector('h3');if(t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1)o.push(h.textContent);const b=document.querySelector('.bs');if(b.offsetTop+b.scrollHeight>362)o.push('bs '+h.textContent);const n=document.querySelector('[data-a=nxt]');if(n.disabled)break;n.click();await new Promise(r=>setTimeout(r,260))}return o}"""))
        await b.close()
asyncio.run(main())
