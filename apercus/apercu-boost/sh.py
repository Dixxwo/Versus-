from PIL import Image
import sys
n=int(sys.argv[1]); a=Image.open('/tmp/w/b_1.png'); h=int(800*a.height/a.width); c=Image.new('RGB',(1600,h*((n+1)//2)))
for i in range(n): c.paste(Image.open(f'/tmp/w/b_{i+1}.png').convert('RGB').resize((800,h),3),(i%2*800,i//2*h))
c.save('/tmp/w/s.png')
