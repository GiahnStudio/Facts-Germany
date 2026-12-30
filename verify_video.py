"""Independent check on finished MP4s: measures picture motion against the audio and names the odd cell."""
import json,subprocess,sys,numpy as np, misfit as m
plan=json.load(open(m.HERE+'/plan.json')); bad=0
for ep in plan:
    if ep['status']!='rendered': continue
    f=f'{m.HERE}/out/{ep["n"]:03d}.mp4'
    a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    v=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-fps_mode','passthrough','-vf','scale=540:960,format=gray','-f','rawvideo','-'],capture_output=True).stdout,np.uint8).reshape(-1,960,540)
    n=len(v); dur=n/30; msg=f'No.{ep["n"]:>3} {ep["kind"]:7}{ep["mode"]:4} {dur:.1f}s peak {abs(a).max():.2f}'
    seam=np.abs(v[0].astype(int)-v[-1]).mean(); typ=np.mean([np.abs(v[i].astype(int)-v[i-1]).mean() for i in range(1,n,7)]); msg+=f' seam {seam/typ:.1f}x'
    ok=seam<typ*3 and n==32*ep['fpb'] and abs(a).max()>.3
    if ep['kind'] in m.BEAT:
        F=ep['fpb']; e=np.array([np.sqrt((a[i*1600:(i+1)*1600]**2).mean()) for i in range(min(n,len(a)//1600))]); e=np.maximum(0,np.diff(e,prepend=e[0]))
        hit=int(np.argmax([e[p::F].sum() for p in range(F)]))           # audio beat phase in frames
        C,R,s,X,Y=m.geo(ep['level']); X,Y,s=X/2,Y/2,s/2; sig={}
        for r in range(R):
            for k in range(C):
                y0,x0,z=round(Y+r*s)+3,round(X+k*s)+3,int(s)-6; c=v[:8*F,y0:y0+z,x0:x0+z].astype(float).reshape(8,F,-1).mean(0)
                sig['ABCDEFGH'[k]+str(r+1)]=c
        # phase of every cell relative to the first one, by circular matching of its motion cycle
        ref=sig[ep['answer']]; ph={q:min(range(F),key=lambda d:np.abs(np.roll(c,-d,0)-ref).mean()) for q,c in sig.items()}
        same=[q for q,d in ph.items() if d==0]; others={d for q,d in ph.items() if q!=ep['answer']}
        contact=np.abs(np.diff(ref,axis=0,append=ref[:1])).mean(1).argmax()
        ok&= same==[ep['answer']]; msg+=f' audio beat@{hit} (soll {F//2}) biggest move@{contact} gleichphasig {same}'; ok&=abs(hit-F//2)<=1
    print('OK ' if ok else 'BAD',msg); bad+=not ok
sys.exit(bad)
