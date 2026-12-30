import os; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import numpy as np,cv2,sys
from rd import rd as _r
rd=lambda k:_r(k)[...,::-1]
W=dict(base=1,fire=1,line=1,fus=0); 
for a in sys.argv[2:]: k,v=a.split('='); W[k]=float(v)
s=0
for k,v in W.items():
    if v:
        i=rd(k); print(k,np.percentile(i,[50,95,99.5]).round(3)); s=s+v*i
s=np.clip(s*(2.51*s+.03)/(s*(2.43*s+.59)+.14),0,1); cv2.imwrite(sys.argv[1],(np.clip(s,0,1)**(1/2.2)*255).astype('uint8'))
