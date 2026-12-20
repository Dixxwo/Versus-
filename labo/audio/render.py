import sys, json, subprocess, os, numpy as np
from scipy.io import wavfile
import dsp
from sounds import S
OUT='/home/claude/versus-/assets/audio'
LOUD={'ui':0.55,'cards':0.7,'combat':0.89,'magic':0.8,'summons':0.89,'brand':0.85,'victory-defeat':0.85}
only=set(sys.argv[1:])
meta=[]
for id_,folder,label,when,fn in S:
    if only and id_ not in only: 
        meta.append(dict(id=id_,folder=folder,label=label,when=when)); continue
    x=fn(); x=x-np.mean(x); x=dsp.trim(x,2e-3); x=dsp.fade(x,0.001,0.12); x=x/(np.max(np.abs(x))+1e-9)*LOUD[folder]
    os.makedirs(f'{OUT}/{folder}',exist_ok=True)
    w=f'wav/{id_}.wav'; wavfile.write(w,dsp.SR,(x*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ac','1','-b:a','96k',f'{OUT}/{folder}/{id_}.mp3'],check=True)
    meta.append(dict(id=id_,folder=folder,label=label,when=when,dur=round(len(x)/dsp.SR,2),peak=round(float(np.max(np.abs(x))),2)))
    print(id_, meta[-1]['dur'], meta[-1]['peak'], flush=True)
json.dump(meta,open('meta.json','w'),ensure_ascii=False,indent=0)
