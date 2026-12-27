# Mesure la note réelle de chaque échantillon mélodique (les noms de fichiers sont décalés d'une octave selon les instruments)
import os,re,json,numpy as np,soundfile as sf
PC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
D=['vsco/Strings','vsco/Brass','vsco/Woodwinds','vcsl/Chordophones','vcsl/Idiophones/Struck Idiophones/Tubular Bells 1','vcsl/Idiophones/Friction Idiophones','vcsl/Membranophones/Struck Membranophones/Timpani 1','vcsl/Aerophones']
out={}
for d in D:
  for r,_,fs in os.walk('ech/'+d):
    for f in fs:
      p=r.replace('\\','/')+'/'+f; x,sr=sf.read(p,always_2d=True); x=x.mean(1)
      a=np.abs(x); on=np.argmax(a>a.max()*.1); 
      m=re.search(r'(?:^|_)([A-Ga-g])(#?)(\d)(?=_)',f)
      seg=x[on+int(.06*sr):on+int(1.2*sr)]
      if len(seg)<2048: seg=x[on:on+int(.4*sr)]
      n=1<<18; S=np.abs(np.fft.rfft(seg*np.hanning(len(seg)),n)); fr=sr/n
      S=S/ (S.max()+1e-12)
      def score(f0):
        k=np.arange(1,9)*f0/fr; k=k[k<len(S)-3]; v=np.array([S[int(i)-2:int(i)+3].max() for i in k]); 
        h=np.array([S[int(i)-2:int(i)+3].max() for i in (np.arange(1,8)+.5)*f0/fr if i<len(S)-3])
        return (v**.5/np.arange(1,len(v)+1)**.4).sum()-.9*(h**.5/np.arange(1,len(h)+1)**.4).sum()
      if m: pc=PC[m[1].upper()]+(1 if m[2] else 0); o=int(m[3]); C=[12*(o+k)+pc for k in (1,2)]
      else: C=range(36,60)
      best=max(((score(440*2**((c+dt/100-69)/12)),c,dt) for c in C if 20<c<115 for dt in range(-60,61,4)),default=None)
      out[p[4:]]=dict(midi=best[1],cents=best[2],on=on/sr,dur=len(x)/sr,peak=float(a.max()),k=(best[1]-pc)//12-o if m else None)
json.dump(out,open('accord.json','w'))
g={}
for p,v in out.items(): g.setdefault(os.path.dirname(p),[]).append((v,p))
for k,l in g.items():
  ks=[v['k'] for v,_ in l]; c=[v['cents'] for v,_ in l]
  print(k.split('/',1)[1][-38:],len(l),'décalage',{i:ks.count(i) for i in set(ks)},'cents med',int(np.median(c)),'min/max',min(c),max(c),'durée',round(np.median([v['dur'] for v,_ in l]),1),'attaque',round(np.median([v['on'] for v,_ in l]),3))
