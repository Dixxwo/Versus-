s=open('/home/claude/apercu-v4/shot.py').read(); i=s.index("    for T_ in T:"); s=s[:i]+'''    for k,c in enumerate((10,10.4,11.1,12.3)):
        g.evaluate(f'window.__r("idle",0,{c})'); g.locator('#stage').screenshot(path=f'/tmp/w/f{k}.png')
    b.close()
'''
import sys; sys.argv=['x','1688','900']; exec(s)
from PIL import Image
S=Image.new('RGB',(1500,900))
for k in range(4):
    a=Image.open(f'/tmp/w/f{k}.png').convert('RGB'); w,h=a.size
    for m,x in enumerate((.075,.835)): c=a.crop((int(w*x),0,int(w*(x+.11)),int(h*.30))); S.paste(c.resize((375,450)),(k*375,m*450))
S.save('/tmp/w/feu.png')
