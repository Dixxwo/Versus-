import glob,sys
from playwright.sync_api import sync_playwright
ex=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=ex,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport=dict(width=844,height=390)); g.set_default_timeout(180000)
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
    print('cartes hors écran :',J("""(()=>{const bad=[];const {proj,Z}={proj:p=>{const[F,H,D,P,CX]=ASSETS.cam,s=Math.sin(P),c=Math.cos(P),y=p[1]+D,z=p[2]-H,w=y*c-z*s;return[(CX+F*p[0]/w)/ASSETS.W,.5-F*(y*s+z*c)/w/ASSETS.H]}};
      for(const[id,q]of Object.entries(SCENES)){const seen={};for(let t=0;t<=q.end;t+=.04){q.tl.time(t,true);for(const k of q.cards){if(!k.on||k.al<.05||k.dis>.6)continue;const hh=.305*k.sc,hw=hh*.69,c=Math.cos(k.roll),s=Math.sin(k.roll);for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const u=a*hw*c-b*hh*s,v=a*hw*s+b*hh*c,p=proj([k.x+u,k.y+v*Math.cos(k.th),k.z+v*Math.sin(k.th)]);const o=Math.max(-p[0],p[0]-1,-p[1]);if(o>.005&&!(k.y>1.5&&t<.35))seen[id]=Math.max(seen[id]||0,+o.toFixed(3));}}}if(seen[id])bad.push(id+':'+seen[id]);q.tl.time(0,true)}return bad.join(' ')||'aucune'})()"""))
    c('.row [data-a=duel]'); free(); shot('main')
    c('[data-h="0"]'); W(900); shot('menu'); c('[data-m=inv]'); free(); shot('invoque')
    c('[data-h="1"]'); W(900); shot('magie'); c('[data-m=act]'); W(7000); shot('chaine'); free(); W(600); shot('question'); c('[data-a2=y]'); W(9000); shot('resol'); free(); shot('apres')
    c('#ph'); W(700); shot('phases'); c('[data-p=battle]'); free(); shot('combat'); c('[data-f=a]'); W(700); shot('attaque'); c('[data-m=atk]'); free(); shot('degats')
    c('#ph'); W(500); c('[data-p=end]'); free(300); shot('tour2')
    c('[data-h="0"]'); W(500); c('[data-m=inv]'); free(); c('[data-h="0"]'); W(700); shot('rite'); c('[data-m=act]'); free(300); shot('fusion')
    print(J("JSON.stringify(Duel.state.S.field)"),J("JSON.stringify(Duel.state.S.lp)")); b.close()
