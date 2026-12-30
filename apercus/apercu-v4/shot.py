import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]);h=int(sys.argv[2]);T=sys.argv[3:]
import glob
ex=[p for p in glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')][0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--no-sandbox']); g=b.new_page(viewport=dict(width=w,height=h))
    g.on('console',lambda m:print('C',m.text[:600]) if m.type=='error' else 0); g.on('pageerror',lambda e:print('E',str(e)[:900])); g.goto('file:///home/claude/apercu-v4/page/index.html#test')
    try: g.wait_for_function('window.__r',timeout=40000,polling=500)
    except Exception as e: print('pas prêt',g.inner_text('#msg'))
    for T_ in T:
        if T_=='page': g.screenshot(path='/tmp/w/s_page.png',full_page=True); continue
        id_,_,tt=T_.partition('@'); tt=float(tt or 0)
        g.evaluate(f'window.__r("{id_}",{tt},{10+tt})'); g.locator('#stage').screenshot(path=f'/tmp/w/s_{T_}.png')
    b.close()
