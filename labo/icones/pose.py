# remplace dans le code les emojis par les icônes de la police (écrites \uXXXX, une ligne « M » par symbole) ; à relancer si un emoji revient
import json,re,glob,os,sys
D=os.path.dirname(os.path.abspath(__file__)); os.chdir(D+'/../..'); C=json.load(open(D+'/codes.json'))
M={'✓':'coche','⚔':'epees','✕':'croix','⚡':'eclair','🏆':'coupe','✦':'rare','🎯':'cible','⭐':'etoile','★':'etoile','☆':'etoilevide','🧩':'defi','📱':'tel','📜':'parchemin','✨':'rare','🤝':'allies','🔄':'echange','🔁':'echange','⇄':'echange','👁':'oeil','👀':'oeil','⛔':'interdit','⊘':'interdit','🤖':'golem','💬':'parole','👥':'joueurs','🎮':'joueurs','☰':'liste','🎲':'de','🔔':'cloche','🔕':'muet','🃏':'cartes','🂠':'cartes','🎴':'booster','🔑':'cle','⏳':'sablier','↻':'relancer','↺':'relancer','♻':'relancer','📤':'partager','💛':'coeur','❤':'coeur','💝':'cadeau','🎁':'cadeau','🔒':'cadenas','📼':'film','🎨':'palette','📊':'stats','📖':'livre','📚':'livres','✉':'lettre','🛡':'bouclier','↶':'annuler','↩':'annuler','🪙':'piece','☀':'soleil','👋':'main','✋':'main','🔥':'flamme','⏸':'pause','❚':'pause','▶':'lire','🌐':'globe','🔎':'loupe','🔊':'son','⚑':'drapeau','🥇':'rang1','🥈':'rang2','🥉':'rang3','🗺':'carte','➤':'envoyer','🟢':'n1','🟡':'n2','🔴':'n3','⛓':'chaine','💥':'impact','✚':'plus','➜':'fleche','👍':'pouce','🤔':'doute','😱':'effroi','😂':'rire','🍀':'trefle','✂':'ciseaux','✊':'pierre','💀':'crane','📂':'dossier','⏮':'debut','💾':'garder','💡':'conseil'}
rx=re.compile('('+'|'.join(sorted(M,key=len,reverse=True))+')\ufe0f?'); n=0
for f in glob.glob('js/*.js')+glob.glob('js/sim/*.js')+['app.css','paysage.css','index.html','scenes/boites.js','scenes/deck.js']:
    enc=(lambda c:'\\'+c+' ') if f.endswith('.css') else (lambda c:'&#x'+c+';') if f.endswith('.html') else (lambda c:'\\u'+c)
    out=[]
    for l in open(f):
        k=re.search(r'(?<![:\'"`\w/])//(?!["\'`]).*$',l) if f.endswith('.js') else None; i=k.start() if k else len(l)
        a,b=l[:i].replace('❚❚','❚'),l[i:]; a,c=rx.subn(lambda m:enc(C[M[m.group(1)]]),a); n+=c; out.append(a+b)
    if '--test' in sys.argv: continue
    open(f,'w').writelines(out)
print(n,'symboles')
if '--test' in sys.argv: sys.exit(n>0)
