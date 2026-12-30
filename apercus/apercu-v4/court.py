import glob,sys
from playwright.sync_api import sync_playwright
ex=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport=dict(width=1688,height=780)); g.set_default_timeout(180000)
    g.on('pageerror',lambda e:print('E',str(e)[:600])); g.on('console',lambda m:print('C',m.text[:300]) if m.type=='error' else 0); g.goto('file:///home/claude/apercu-v4/page/index.html')
    J=g.evaluate; W=g.wait_for_timeout; n=[0]
    for _ in range(60):
        W(2000)
        if J("!!window.__r"): break
    def shot(t): n[0]+=1; g.screenshot(path=f'/tmp/w/d_{n[0]:02d}_{t}.png'); print(n[0],t)
    def free(lim=150):
        for _ in range(lim):
            if J("!Duel.state.busy"): return
            if J("!document.querySelector('#ask').hidden"): return
            W(700)
        print('BLOQUÉ',J("JSON.stringify(Duel.state.S&&{p:Duel.state.S.phase,c:Duel.state.S.chain.length})"))
    c=lambda s:J(f"document.querySelector('{s}').click()")
    c('.row [data-a=duel]'); free(); shot('main')
    c('[data-h="0"]'); W(900); shot('menu'); c('[data-m=inv]'); free(); shot('invoque')
    b.close()
