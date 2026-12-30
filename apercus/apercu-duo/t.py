import glob
from playwright.sync_api import sync_playwright
ex=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport=dict(width=1266,height=585)); g.set_default_timeout(120000)
    g.on('pageerror',lambda e:print('E',str(e)[:600])); g.on('console',lambda m:print('C',m.text[:300]) if m.type=='error' else 0); g.goto('file:///home/claude/apercu-duo/page/index.html'); J=g.evaluate
    for _ in range(40):
        g.wait_for_timeout(1500)
        if J("!!window.__r"): break
    c=lambda s:J(f"document.querySelector('{s}').click()"); c('.row [data-a=big]'); g.wait_for_timeout(2500); g.screenshot(path='/tmp/w/q1.png')
    c('.row [data-v="0"]'); g.wait_for_timeout(4500); g.screenshot(path='/tmp/w/q2.png'); c('.row [data-v=all]'); g.wait_for_timeout(4000)
    for k in('duoMoi','duoPote','duoCroise','duoAdv','fusion'):
        J(f"document.querySelector('[data-d={k}]').click()")
        for _ in range(60):
            g.wait_for_timeout(1000)
            if J("document.querySelector('#msg').textContent.length>0 && !document.querySelector('.st')===false"): break
        print(k,'fini',J("document.querySelectorAll('.st').length"))
    print('carte (px) :',J("(()=>{const q=(x)=>{return x};const A=ASSETS,[F,H,D,P]=A.cam,w=D*Math.cos(P)+H*Math.sin(P);return (F*.61*.69/w/A.W*844).toFixed(1)+' x '+(F*.61/w/A.W*844).toFixed(1)})()"))
    J("window.__f=(id,t)=>{window.__r(id,t,10+t)}")
    for i,(k,t) in enumerate((('duoMoi',.75),('duoPote',1.36),('duoCroise',1.2),('duoCroise',1.5),('fusion',1.5),('fusion',3.2))):
        J(f"window.__f('{k}',{t})"); g.screenshot(path=f'/tmp/w/q{i+3}.png')
    b.close()
