#!/usr/bin/env python3
"""python3 make.py new N    -> plan and render N new puzzles (plan.json, out/NNN.mp4, sheet.png)
python3 make.py sheet      -> contact sheet of all rendered, not yet scheduled puzzles
python3 make.py slots N    -> next N free posting slots (Mon-Fri 18:00 Berlin, max. 20 per month)"""
import json, os, random, shutil, subprocess, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import misfit as m
D=m.HERE; PLAN=D+'/plan.json'; plan=json.load(open(PLAN)) if os.path.exists(PLAN) else []
save=lambda: json.dump(plan,open(PLAN,'w'),indent=1,ensure_ascii=False)
W=json.load(open(D+'/weights.json'))
CTA=['Which cell? Comment it before you check anyone else’s.','Drop your answer below, then see who disagrees.','Found it? Comment the cell and how many loops it took.','Lock in your answer in the comments. No peeking.','Send this to the friend who always says “too easy”.']
def new():
    n=len(plan)+1; R=random.Random(9000+n); last=[e['kind']+e['mode'] for e in plan[-5:]]; kinds=[e['kind'] for e in plan[-3:]]
    opts=[(k,mo) for k in m.TXT for mo in m.TXT[k] if k not in kinds and k+mo not in last]
    k,mo=R.choices(opts,[W['kinds'][k]*W['modes'][mo] for k,mo in opts])[0]
    lv=[2,1,3,2,3][(n-1)%5]
    if mo=='off': lv=1   # a single off-beat cell pops out: always the easy level
    pal=R.choice([p for p in m.PAL if p not in [e['pal'] for e in plan[-3:]]])
    prev=plan[-1] if plan else None
    for s in range(50):
        ep=dict(n=n,kind=k,mode=mo,level=lv,pal=pal,seed=n*1000+s,fpb=R.choice([16,18,20])); m.verify(ep,m.build(ep))
        if ep['answer'] not in [e['answer'] for e in plan[-8:]]: break
    t=' '.join(m.TXT[k][mo]).capitalize().replace(' six',' 6')
    ep['title']=t+'. Can you find it?'
    ep['caption']=f"{t}. {CTA[(n-1)%len(CTA)]}\n\n"+(f"Answer to No. {prev['n']}: {prev['answer']}\n" if prev else '')+f"Answer to this one: in the caption of No. {n+1}.\n\n#puzzle #brainteaser #oddoneout #visualpuzzle"+(' #rhythm' if k in m.BEAT else '')
    ep['status']='rendered'; m.render(ep,D+'/out'); plan.append(ep); save(); print(n,k,mo,'level',lv,pal,'answer',ep['answer'],flush=True)
def sheet():
    todo=[e for e in plan if e['status']=='rendered'][:10]; fs=[]
    for e in todo: f=f'/tmp/sh{e["n"]:03d}.png'; subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','2.3','-i',f'{D}/out/{e["n"]:03d}.mp4','-frames:v','1','-vf','scale=360:-1',f],check=True); fs.append(f)
    if not shutil.which('montage'): return
    subprocess.run(['montage',*fs,'-tile','5x','-geometry','+6+6','/tmp/sheet.png'],check=True); print('/tmp/sheet.png')
def slots(N):
    tz=ZoneInfo('Europe/Berlin'); used=[e['date'] for e in plan if e.get('date')]; now=datetime.now(tz); d=now; out=[]
    while len(out)<N:
        x=d.replace(hour=18,minute=0,second=0,microsecond=0); s=x.isoformat(); mon=s[:7]
        if x>now+timedelta(hours=2) and x.weekday()<5 and s not in used and sum(u[:7]==mon for u in used+out)<20: out.append(s)
        d+=timedelta(days=1)
    print('\n'.join(out))
a=sys.argv[1]
if a=='new': [new() for _ in range(int(sys.argv[2]))]; sheet()
elif a=='topup':
    k=sum(e['status']=='rendered' for e in plan); [new() for _ in range(max(0,int(sys.argv[2])-k))] if k<4 else print('Vorrat:',k)
elif a=='sheet': sheet()
elif a=='rerender': [m.render(e,D+'/out') for e in plan if e['status']=='rendered']
elif a=='slots': slots(int(sys.argv[2]))
