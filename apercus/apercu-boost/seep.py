
import numpy as np,cv2
G=np.load('pack.npy'); f=G[0]; print(f[84,::12,1].round(3), f[::14,48].round(3).tolist(), f[84,[0,-1],0])
du=np.gradient(f,axis=1);dv=np.gradient(f,axis=0);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9
l=np.array([-.5,.7,.5]);l/=np.linalg.norm(l); s=np.abs(n@l)
cv2.imwrite('t_p.png',cv2.resize((s[::-1]**2*255).astype('uint8'),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC))
