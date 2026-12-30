import sys
from PIL import Image
I=[Image.open(f'/tmp/w/s_{t}.png').convert('RGB') for t in sys.argv[1:]];w,h=I[0].size;w,h=int(w*.8),int(h*.8);n=2
S=Image.new('RGB',(w*n,h*((len(I)+1)//2)))
for i,a in enumerate(I): S.paste(a.resize((w,h)),(i%n*w,i//n*h))
S.save('/tmp/w/sheet.png')
