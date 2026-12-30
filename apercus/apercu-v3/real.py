import glob
from playwright.sync_api import sync_playwright
ex=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport=dict(width=390,height=844)); g.set_default_timeout(120000)
    g.on('pageerror',lambda e:print('E',str(e)[:500])); g.goto('file:///home/claude/apercu-v3/page/index.html'); g.wait_for_timeout(25000)
    J=lambda s:g.evaluate(s)
    print(J("document.querySelectorAll('.chips button').length"),'boutons, largeur',J("document.documentElement.scrollWidth"))
    g.screenshot(path='/tmp/w/s_m.png',full_page=True)
    J("document.querySelector('[data-s=attaque]').click()"); g.wait_for_timeout(2500); print(g.inner_text('#msg')); g.wait_for_timeout(7000); print(g.inner_text('#msg'))
    J("document.querySelector('.row [data-a=all]').click()"); g.wait_for_timeout(9000); print(g.inner_text('#msg'))
    J("document.querySelector('.row [data-a=big]').click()"); J("document.querySelector('.row [data-a=cmp]').click()"); g.wait_for_timeout(6000); print(g.inner_text('#msg')); g.screenshot(path='/tmp/w/s_big.png'); b.close()
