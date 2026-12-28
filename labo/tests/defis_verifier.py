from playwright.sync_api import sync_playwright
JS=r"""async () => {
 const E = await import('/js/sim/engine.js'); await E.loadAll(); const P = await import('/js/sim/puzzles.js?'+Date.now()); const { safe } = await import('/js/sim/ai.js');
 const O=E.getO(), T=O.OcgMessageType, R=O.OcgResponseType, A=O.SelectIdleCMDAction, B=O.SelectBattleCMDAction, PS=O.OcgPosition;
 const out=[];
 for (const pz of P.PUZZLES) {
  const base = P.puzzleOpts(pz); let n=0, win=null; const t0=Date.now();
  const stack=[[]];
  const opts=(m)=>{ // mes choix possibles
    if (m.type===T.SELECT_IDLECMD) { const o=[]; m.activates.forEach((c,i)=>o.push({type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index:i})); m.summons.forEach((c,i)=>o.push({type:R.SELECT_IDLECMD,action:A.SELECT_SUMMON,index:i})); m.special_summons.forEach((c,i)=>o.push({type:R.SELECT_IDLECMD,action:A.SELECT_SPECIAL_SUMMON,index:i})); if (m.to_bp) o.push({type:R.SELECT_IDLECMD,action:A.TO_BP,index:null}); return o.length?o:[safe(m)]; }
    if (m.type===T.SELECT_BATTLECMD) { const o=[]; m.attacks.forEach((c,i)=>o.push({type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index:i})); m.chains.forEach((c,i)=>o.push({type:R.SELECT_BATTLECMD,action:B.SELECT_CHAIN,index:i})); return o.length?o:[safe(m)]; }
    if (m.type===T.SELECT_CHAIN) return [{type:R.SELECT_CHAIN,index:null}, ...m.selects.map((_,i)=>({type:R.SELECT_CHAIN,index:i}))];
    if (m.type===T.SELECT_CARD) { if (m.min===1&&m.max===1) return m.selects.map((_,i)=>({type:R.SELECT_CARD,indicies:[i]})); return [{type:R.SELECT_CARD,indicies:[...Array(m.min).keys()]}]; }
    if (m.type===T.SELECT_EFFECTYN) return [{type:R.SELECT_EFFECTYN,yes:true},{type:R.SELECT_EFFECTYN,yes:false}];
    if (m.type===T.SELECT_YESNO) return [{type:R.SELECT_YESNO,yes:true},{type:R.SELECT_YESNO,yes:false}];
    if (m.type===T.SELECT_PLACE) { const f=E.freePlaces(m)[0]; return [{type:R.SELECT_PLACE,places:[{player:f.player,location:f.location,sequence:f.sequence}]}]; }
    if (m.type===T.SELECT_POSITION) return [{type:R.SELECT_POSITION,position:m.positions&PS.FACEUP_ATTACK?PS.FACEUP_ATTACK:PS.FACEUP_DEFENSE}];
    if (m.type===T.SELECT_OPTION) return m.options.map((_,i)=>({type:R.SELECT_OPTION,index:i}));
    return [safe(m)];
  };
  while (stack.length && n<4000 && !win) { const hist=stack.pop(); n++;
    const d=new E.Duel(base); let r=d.step(); let k=0;
    for (const h of hist) { d.respond(h); r=d.step(); }
    let h2=[...hist];
    while (r.ask && !d.ended) { const m=r.ask;
      if (m.player===0 || d.turn<2) { const a = m.type===T.SELECT_CHAIN?{type:R.SELECT_CHAIN,index:null}:safe(m); d.respond(a); h2.push(a); r=d.step(); continue; }
      if (d.turn>2) break;
      let os=opts(m); if(!os.length) os=[safe(m)]; for (const o of os.slice(1).reverse()) stack.push([...h2,o]); d.respond(os[0]); h2.push(os[0]); r=d.step(); if (h2.length>80) break; }
    if (d.ended && d.winner===1) win=h2.length; d.destroy();
  }
  out.push(`${pz.id} ${pz.t} : ${win?'SOLUBLE ✓':'PAS DE SOLUTION TROUVÉE ✗'} (${n} essais, ${Date.now()-t0} ms)`);
 }
 return out; }"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script(path='fakeapi.js'); pg.goto('http://127.0.0.1:8787/#/ygo'); pg.wait_for_timeout(1500)
    for l in pg.evaluate(JS): print(l)
    print(errs[:2]); b.close()
