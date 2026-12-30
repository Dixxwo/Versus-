s=open('board_tresor.py').read()
def r(a,b):
    global s; assert a in s,a[:90]; s=s.replace(a,b)
def cut(a,b,new):
    global s; i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
r("gold=metal('or',(.86,.60,.29),.20,.46); goldd=metal('bronze',(.42,.27,.13),.34,.62); inlay=metal('incruste',(.66,.44,.20),.28,.55,.3)","gold=metal('or',(.50,.385,.235),.32,.62,.85); goldd=metal('bronze',(.27,.205,.135),.42,.72,.8); inlay=metal('incruste',(.46,.36,.22),.38,.66,.45)")
r("mx.inputs[7].default_value=(.80,.50,.17,1)","mx.inputs[7].default_value=(.235,.205,.165,1)"); r("L.new(mrange(m,g.outputs[0],0,1,0,.9),b.inputs['Metallic'])","b.inputs['Metallic'].default_value=0"); r("mr.inputs[3].default_value=.42","mr.inputs[3].default_value=.95")
r("sand=metal('sable_or',(.78,.50,.19),.35,.6,.8)","sand=mat('sable',(.10,.085,.068),0,.95); bump(sand,60,.6,'N',.01)")
r("(2.35,1.36,1.10),.8,.26,.60,.26,True)","(2.9,1.80,1.50),.8,.42,.80,.40,True)"); r("(3.3,1.95,1.60),1.1,.42,.78,.5,True)","(5.4,3.45,2.95),1.1,.55,.88,.55,True)"); r("(2.9,1.72,1.40),.7,.6,.95,.95)","(2.3,1.42,1.18),.7,.7,.97,.95)")
r("floor=dusty('sol',marble,.60); plinth=dusty('socle',marbl2,.70); wall=dusty('mur',marbl2,.66); ground=dusty('dehors',rock,.53)","floor=dusty('sol',marble,.57); plinth=dusty('socle',marbl2,.72); wall=dusty('mur',marbl2,.68); ground=dusty('dehors',rock,.50)")
r("HILL=[(-3.75,1.55,.95,.55),(-3.4,-1.35,.85,.42),(3.55,1.75,.9,.5),(3.75,-.35,.85,.5),(3.3,-1.65,.75,.38),(-4.1,.2,.7,.45),(0,2.75,1.2,.35),(-1.4,-2.35,.9,.10),(1.4,-2.35,.9,.10)]","HILL=[(-4.6,1.9,1.0,.35),(-4.5,-1.7,.9,.28),(4.6,1.9,1.0,.35),(4.5,-1.7,.9,.28),(0,2.75,1.2,.2)]")
cut("def stand():","ST=group(stand)","""def stand():
    worn(prism(ch(0,0,.98,1.20,.13),-.25,.17,wall,.03),.020,5,.8); worn(prism(ch(0,0,.80,1.02,.10),.05,.235,plinth,.022),.010,4)
    ring(ch(0,0,.72,.94,.085),ch(0,0,.695,.915,.08),.15,.2385,inlay,.002); ring(ch(0,0,.60,.80,.07),ch(0,0,.585,.785,.068),.15,.2380,inlay,.002)
    for a in(-1,1):
        for b in(-1,1): prism(ng(a*.40,b*.51,.045,4),.1,.185,goldd,.008)
""")
r("((2.165,-1.72,.40,DK),(-2.165,-1.70,-.40,EX),(-2.03,1.80,math.pi+.40,DK),(2.05,1.78,math.pi-.40,EX))","((2.13,-1.63,.40,DK),(-2.13,-1.63,-.40,EX),(-2.03,1.69,math.pi+.40,DK),(2.03,1.69,math.pi-.40,EX))")
r("crys=mat('cristal',(.004,.012,.045),0,.14,(.04,.16,.8),.02 if LINE else 0,.8)","crys=dusty('dalle_ex',marble,.75)"); r("(.22,.46,1.),2.0 if","(.34,.52,.80),.55 if"); r("blue=mat('bleu',(.05,.16,.5)","blue=mat('bleu',(.10,.15,.22)"); r("(1,.62,.30),.55 if","(1,.72,.45),.10 if")
r("prism(ng(*PH,.18,48),0,.085,enamb,.004)","prism(ng(*PH,.18,48),0,.085,mat('noir',(.010,.011,.014),0,.6),.004)")
cut("# --- le trésor","# --- colonnes effondrées","""# --- dallage extérieur, usé et disjoint
def inside(x,y,m=0): return abs(x)<2.62+m and abs(y)<2.02+m and not (abs(x)+abs(y)*1.0>3.62+m)
def slope(x,y): e=.03; return (hill(x+e,y)-hill(x-e,y))/(2*e),(hill(x,y+e)-hill(x,y-e))/(2*e)
def pav():
    w,h=random.choice(((.36,.26),(.27,.27),(.42,.30),(.30,.22))); worn(prism(ch(0,0,w,h,random.uniform(.015,.05)),-.08,.025,random.choice((wall,floor,floor)),.016),.022,4,.9)
PV=[group(pav) for _ in range(12)]
yy=-2.5
while yy<2.9:
    xx=-4.9+random.uniform(0,.2)
    while xx<4.9:
        if not inside(xx,yy,.12) and random.random()<(.80 if abs(xx)<3.6 else .55):
            gx,gy=slope(xx,yy); inst(random.choice(PV),(xx+random.uniform(-.03,.03),yy+random.uniform(-.03,.03),hill(xx,yy)+.055+random.uniform(-.02,.02)),(gy+random.gauss(0,.035),-gx+random.gauss(0,.035),random.gauss(0,.10)))
        xx+=random.uniform(.36,.46)
    yy+=.315
""")
r("for me,x,y,z,rot in((D1,-3.95,.95,.35,(math.pi/2,0,.5)),(D2,-2.92,1.72,.20,(math.pi/2,.2,-.5)),(D2,2.98,-.95,.16,(math.pi/2,0,1.2)),(D1,3.2,.85,.20,(math.pi/2,0,-.35)),(D2,-2.95,-1.12,.12,(.25,.1,0)))","for me,x,y,z,rot in((D1,-3.55,1.35,.20,(math.pi/2,0,.5)),(D2,3.15,-1.35,.18,(math.pi/2,0,1.2)),(D1,3.6,1.45,.20,(math.pi/2,0,-.6)),(D2,-3.35,-1.25,.14,(.12,.06,0)))")
r("while k<330:","while k<210:"); r("random.uniform(.18,.6) if near else random.uniform(.3,1.5)","random.uniform(.12,.4) if near else random.uniform(.12,.65)")
r("BR=[(-2.98,1.02),(2.98,.42),(-2.95,-.78)]","BR=[(-2.98,1.02),(2.98,1.02)]"); r("pot['CopperPot'].materials.append(gold)","pot['CopperPot'].materials.append(goldd)"); r("l.energy=20; l.color=(1,.47,.16)","l.energy=11; l.color=(1,.56,.27)"); r("default_value=2.6 if FIRE","default_value=1.4 if FIRE")
r("dr.materials.append(gold)","dr.materials.append(plinth)")
import re
print(re.findall(r"area\(.*",s))
s=s.replace("780,(1,.86,.66),.5","560,(1,.94,.85),.9").replace("(1,.78,.5),3.0,(0,.3,0)","(1,.93,.84),3.0,(0,.3,0)"); r("bg.inputs[1].default_value=.30","bg.inputs[1].default_value=.42"); r("mx.inputs[7].default_value=(1,.86,.70,1)","mx.inputs[7].default_value=(1,.97,.93,1)")
open('board.py','w').write(s)
s=open('board.py').read()
r("L.new(mulc(m,c,tint),b.inputs['Base Color'])","mi=node(m,'ShaderNodeVectorMath',operation='MINIMUM'); mi.inputs[1].default_value=(.052,.068,.078); L.new(c,mi.inputs[0]); L.new(mulc(m,mi.outputs[0],tint),b.inputs['Base Color'])")
r("(2.9,1.80,1.50),.8,.42","(2.5,1.42,1.05),.8,.42"); r("(5.4,3.45,2.95),1.1","(5.6,3.25,2.45),1.1"); r("(2.3,1.42,1.18),.7","(2.6,1.42,1.02),.7")
r("plinth=dusty('socle',marbl2,.72);","plinth=dusty('socle',stone('socle0','darkrock.jpg',(10.5,6.2,4.7),1.3,.5,.85,.45,True),.76); statue=metal('statue',(.36,.29,.205),.42,.70,.9);")
r("dr.materials.append(plinth)","dr.materials.append(statue)")
r("ch(0,0,.98,1.20,.13),-.25,.17","ch(0,0,.74,.94,.10),-.25,.17"); r("ch(0,0,.80,1.02,.10),.05,.235","ch(0,0,.60,.80,.075),.05,.235"); r("    ring(ch(0,0,.72,.94,.085),ch(0,0,.695,.915,.08),.15,.2385,inlay,.002); ring(ch(0,0,.60,.80,.07),ch(0,0,.585,.785,.068),.15,.2380,inlay,.002)","    ring(ch(0,0,.555,.755,.065),ch(0,0,.535,.735,.062),.15,.2385,inlay,.002)"); r("ng(a*.40,b*.51,.045,4),.1,.185","ng(a*.315,b*.415,.030,4),.1,.185")
r("((2.13,-1.63,.40,DK),(-2.13,-1.63,-.40,EX),(-2.03,1.69,math.pi+.40,DK),(2.03,1.69,math.pi-.40,EX))","((2.19,-1.72,.40,DK),(-2.19,-1.72,-.40,EX),(-2.08,1.78,math.pi+.40,DK),(2.08,1.78,math.pi-.40,EX))")
s=s.replace("560,(1,.94,.85),.9","1050,(1,.90,.76),.8"); r("l.energy=11; l.color=(1,.56,.27)","l.energy=17; l.color=(1,.56,.27)"); r("default_value=.42","default_value=.40")
s=s.replace("120,(.62,.76,1),4,(0,0,0),False","120,(.85,.90,1),4,(0,0,0),False").replace("(.45,.62,1)","(.80,.88,1)")
open('board.py','w').write(s)
s=open('board.py').read()
# pierre : seule la luminosité de la photo est gardée, teintée en gris chaud (tint = couleur, var = part de la photo)
cut("def stone(name,tex","marble=stone(","""def stone(name,tex,tint,scale,r0,r1,bst,rnd=False,coat=0,var=.55):
    m=mat(name,(.1,.1,.1),0,.4,coat=coat); L=m.node_tree.links; b=B(m); g=photo(m,tex,scale,True,rnd); big=node(m,'ShaderNodeTexNoise',Scale=1.7,Detail=7.,Roughness=.6); ge=node(m,'ShaderNodeNewGeometry'); L.new(ge.outputs['Position'],big.inputs['Vector'])
    k=node(m,'ShaderNodeMath',operation='MULTIPLY'); L.new(mrange(m,g,.10,.42,1-var,1.12),k.inputs[0]); L.new(mrange(m,big.outputs[0],.32,.68,.68,1.22),k.inputs[1])
    cb=node(m,'ShaderNodeVectorMath',operation='SCALE'); cb.inputs[0].default_value=tint; L.new(k.outputs[0],cb.inputs['Scale']); L.new(cb.outputs[0],b.inputs['Base Color'])
    L.new(mrange(m,g,.03,.3,r0,r1),b.inputs['Roughness']); n=node(m,'ShaderNodeTexNoise',Scale=70.,Detail=5.); L.new(pbump(m,g,bst,.03,pbump(m,n.outputs[0],bst*.14,.01)),b.inputs['Normal']); return m
""")
import re
s=re.sub(r"marble=stone\(.*",  "marble=stone('dalle','darkrock.jpg',(.062,.054,.047),.8,.42,.80,.45,True)",s)
s=re.sub(r"marbl2=stone\(.*",  "marbl2=stone('pierre_taillee','darkrock.jpg',(.150,.130,.108),1.1,.55,.88,.6,True)",s)
s=re.sub(r"\nrock=stone\(.*",  "\\nrock=stone('roche','darkrock.jpg',(.058,.049,.041),.7,.7,.97,.95)",s)
r("stone('socle0','darkrock.jpg',(10.5,6.2,4.7),1.3,.5,.85,.45,True)","stone('socle0','darkrock.jpg',(.275,.245,.205),1.3,.5,.85,.35,True,0,.38)")
r("mx.inputs[7].default_value=(.235,.205,.165,1)","mx.inputs[7].default_value=(.085,.070,.053,1)")
open('board.py','w').write(s)
s=open('board.py').read()
r("(.062,.054,.047),.8,.42,.80,.45,True)","(.021,.0195,.0195),.8,.30,.62,.40,True,.25)"); r("(.150,.130,.108),1.1","(.058,.052,.047),1.1"); r("(.058,.049,.041),.7","(.026,.022,.019),.7")
r("(.275,.245,.205),1.3,.5,.85,.35,True,0,.38)","(.040,.0365,.036),1.3,.20,.48,.30,True,.5,.45)")
r("inlay=metal('incruste',(.46,.36,.22),.38,.66,.45)","inlay=metal('incruste',(.78,.58,.31),.30,.52,.25)"); r("gold=metal('or',(.50,.385,.235),.32,.62,.85)","gold=metal('or',(.60,.45,.255),.28,.56,.85)")
r("mx.inputs[7].default_value=(.085,.070,.053,1)","mx.inputs[7].default_value=(.060,.047,.033,1)")
s=s.replace("1050,(1,.90,.76),.8","1500,(1,.91,.78),.8"); r("bg.inputs[1].default_value=.40","bg.inputs[1].default_value=.75")
open('board.py','w').write(s)
s=open('board.py').read()
r("(.021,.0195,.0195),.8,.30,.62,.40,True,.25)","(.0085,.0080,.0088),.8,.34,.62,.16,True,.12)"); r("(.040,.0365,.036),1.3,.20,.48,.30,True,.5,.45)","(.0135,.0125,.0135),1.3,.24,.48,.12,True,.30,.45)")
r("(.058,.052,.047),1.1","(.030,.0265,.0235),1.1"); r("(.026,.022,.019),.7","(.013,.0112,.0098),.7"); r("mx.inputs[7].default_value=(.060,.047,.033,1)","mx.inputs[7].default_value=(.040,.030,.020,1)")
r("random.choice((wall,floor,floor)),.016)","wall,.016)"); r("bg.inputs[1].default_value=.75","bg.inputs[1].default_value=.42"); r("l.energy=17","l.energy=26")
open('board.py','w').write(s)
