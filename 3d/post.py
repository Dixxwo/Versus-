# « shader » de finition : halo autour des lumières, ombres froides, vignette, grain fin
import cv2,numpy as np,sys
def post(im,seed=1):
    f=im.astype(np.float32)/255
    lum=f.max(2,keepdims=True); bright=f*np.clip((lum-0.55)/0.45,0,1)
    h,w=f.shape[:2]; small=cv2.resize(bright,(w//4,h//4),interpolation=cv2.INTER_AREA)
    bloom=sum(cv2.resize(cv2.GaussianBlur(small,(0,0),s),(w,h)) for s in (2,6,16))/3
    f=f+bloom*0.6
    l=f.mean(2,keepdims=True)
    f=f*(1-0.25*np.clip(0.35-l,0,0.35)/0.35)+np.array([0.012,0.006,0.0],np.float32)*np.clip(0.3-l,0,0.3)/0.3   # ombres légèrement froides (BGR)
    f=f*np.array([1.0,0.97,0.93],np.float32)   # moins d'orangé
    yy,xx=np.mgrid[0:h,0:w]; r=np.sqrt(((xx-w/2)/(w/2))**2+((yy-h*.45)/(h/2))**2); f*= (1-0.55*np.clip(r-0.55,0,1)**1.5)[...,None]
    f=np.clip(f,0,1)**1.08
    rng=np.random.default_rng(seed); f+=rng.normal(0,0.008,(h,w,1)).astype(np.float32)
    return (np.clip(f,0,1)*255).astype(np.uint8)
if __name__=='__main__':
    cv2.imwrite(sys.argv[2],post(cv2.imread(sys.argv[1])))
