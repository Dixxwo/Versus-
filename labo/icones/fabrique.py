# fabrique la police d'icônes de Versus (fonts/versus-icones-1.woff2) à partir de icones.js
# chaque icône : contour entier dans la couleur du texte, puis la face dans l'ombre assombrie par-dessus (COLR), donc à deux tons partout
import json,subprocess,os,pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.colorLib.builder import buildCOLR,buildCPAL
D=os.path.dirname(os.path.abspath(__file__)); I=json.loads(subprocess.run(['node','-e',f"console.log(JSON.stringify(require('{D}/icones.js')))"],capture_output=True,text=True,check=True).stdout)
U=1000; S=1200/24 # 24 unités du dessin = 1,2 cadratin
def forme(d):
    p=pathops.Path(fillType=pathops.FillType.EVEN_ODD)
    if d: parse_path(d,p.getPen(glyphSet=None))
    p.simplify(fix_winding=True,keep_starting_points=False); return p
def glyphe(p):
    t=TTGlyphPen(None); p.draw(TransformPen(Cu2QuPen(t,1.0,reverse_direction=True),(S,0,0,-S,25,950))); return t.glyph() # haut du dessin à 0,95, bas à -0,25
G={'.notdef':TTGlyphPen(None).glyph()}; cmap={}; col={}; noms={}
for i,(n,(a,b)) in enumerate(I.items()):
    A,B=forme(a),forme(b); T=pathops.Path(); pathops.union([*A.contours,*B.contours],T.getPen()); G[n]=glyphe(T); G[n+'.o']=glyphe(B); cmap[0xE000+i]=n; noms[n]='%04x'%(0xE000+i); col[n]=[(n,0xFFFF),(n+'.o',1 if n in ('n1','n2') else 0)] if b else [(n,0xFFFF)]
f=FontBuilder(U,isTTF=True); f.setupGlyphOrder(list(G)); f.setupCharacterMap(cmap); f.setupGlyf(G); f.setupHorizontalMetrics({g:(1250,0) for g in G}); f.setupHorizontalHeader(ascent=950,descent=-250); f.setupNameTable({'familyName':'Versus Icones','styleName':'Regular'}); f.setupOS2(sTypoAscender=950,sTypoDescender=-250,usWinAscent=950,usWinDescent=250); f.setupPost()
f.font['COLR']=buildCOLR(col,version=0); f.font['CPAL']=buildCPAL([[(0.03,0.02,0.0,0.40),(0.05,0.03,0.0,0.78)]]); f.font.flavor='woff2'; o=D+'/../../fonts/versus-icones-1.woff2'; f.save(o); json.dump(noms,open(D+'/codes.json','w'),indent=0); print(len(I),'icônes',os.path.getsize(o),'octets')
