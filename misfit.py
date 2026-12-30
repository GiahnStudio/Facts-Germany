#!/usr/bin/env python3
"""MISFIT GRID generator: puzzle spec -> 1080x1920 looping MP4 + cover. Everything is drawn and synthesised in code."""
import json, math, os, random, subprocess, sys, wave
import numpy as np, skia
W,H,FPS,SR=1080,1920,30,48000
HERE=os.path.dirname(os.path.abspath(__file__))
TITLE=skia.Typeface.MakeFromFile(HERE+'/fonts/title.ttf'); BODY=skia.Typeface.MakeFromFile(HERE+'/fonts/body.ttf')
CREAM,INK='#FFF4DF','#1E1B2E'
PAL={
 'tomato': dict(bg='#E4432D',tile='#CB3420',text=CREAM,main=CREAM,acc='#FFC531',dark='#3A0F0A'),
 'cobalt': dict(bg='#2447D8',tile='#1B38B4',text=CREAM,main=CREAM,acc='#FF9A62',dark='#0E1747'),
 'mustard':dict(bg='#FFC22E',tile='#F0AC10',text='#2A1B05',main='#FFF8E6',acc='#E4432D',dark='#2A1B05'),
 'green':  dict(bg='#0F9A71',tile='#0B8260',text=CREAM,main=CREAM,acc='#FFD23F',dark='#06352A'),
 'pink':   dict(bg='#FF9DB9',tile='#F585A6',text='#3A0B1E',main='#FFF8F0',acc='#2447D8',dark='#3A0B1E'),
 'cream':  dict(bg='#FFF1D6',tile='#F3DDB3',text=INK,main='#FF8A3D',acc='#2447D8',dark=INK),
}
LEVEL={1:('WARM-UP',5,6),2:('TRICKY',6,7),3:('BRUTAL',7,8)}
BEAT={'ball','frog','bird','heart','singer'}
# kind -> mode -> title lines, short question
TXT={
 'ball':{'on':['ONLY ONE BALL','BOUNCES ON BEAT'],'off':['ONE BALL IS','OFF BEAT']},
 'frog':{'on':['ONLY ONE FROG','LANDS ON BEAT'],'off':['ONE FROG CAN’T','KEEP THE BEAT']},
 'bird':{'on':['ONLY ONE BIRD','PECKS ON BEAT'],'off':['ONE BIRD IS','OFF BEAT']},
 'heart':{'on':['ONLY ONE HEART','BEATS IN TIME'],'off':['ONE HEART','SKIPS THE BEAT']},
 'singer':{'on':['ONLY ONE SINGS','ON THE BEAT'],'off':['ONE SINGER IS','OUT OF TIME']},
 'clock':{'x':['ONE CLOCK RUNS','BACKWARDS']},
 'eye':{'x':['ONE EYE','NEVER BLINKS']},
 'shape':{'x':['ONE BREAKS','THE ORDER']},
 'dice':{'x':['ONE DIE NEVER','ROLLS A SIX']},
 'wheel':{'x':['ONE WHEEL','IS SLOWER']},
 'fish':{'x':['ONE FISH SWIMS','THE WRONG WAY']},
}
HINT={'on':'Watch the dots, find the match','off':'Everyone hits the dots. One doesn’t.','clock':'All hands turn the same way. One doesn’t.',
 'eye':'Don’t blink either.','shape':'Circle, square, triangle, repeat.','dice':'Watch every roll.','wheel':'Same size, different speed.','fish':'They all circle the same way. One doesn’t.'}

def P(col,a=255,stroke=0,cap=True):
    col=skia.Color(int(col[1:3],16),int(col[3:5],16),int(col[5:7],16),a)
    p=skia.Paint(AntiAlias=True,Color=col)
    if stroke: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke); p.setStrokeJoin(skia.Paint.kRound_Join)
    if stroke and cap: p.setStrokeCap(skia.Paint.kRound_Cap)
    return p
def text(c,s,x,y,size,face,col,align='l',maxw=None):
    f=skia.Font(face,size); f.setSubpixel(True); w=f.measureText(s)
    if maxw and w>maxw: f.setSize(size*maxw/w); w=f.measureText(s)
    if align=='c': x-=w/2
    if align=='r': x-=w
    c.drawString(s,x,y,f,P(col)); return w
def path(*pts,close=True):
    p=skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]: p.lineTo(*q)
    if close: p.close()
    return p
def ell(c,x,y,rx,ry,p): c.drawOval(skia.Rect.MakeLTRB(x-rx,y-ry,x+rx,y+ry),p)
def rr(c,x,y,w,h,r,p): c.drawRoundRect(skia.Rect.MakeXYWH(x,y,w,h),r,r,p)
def mark(c,x,y,s,main,acc,dark):
    """logo: a 3x3 of dots, one of them is a tilted little square with a face"""
    g=s/3
    for r in range(3):
        for k in range(3):
            cx,cy=x+g*(k+.5),y+g*(r+.5)
            if (r,k)!=(1,1): c.drawCircle(cx,cy,g*.33,P(main))
    c.save(); c.translate(x+s/2,y+s/2); c.rotate(14); q=g*.98
    rr(c,-q/2,-q/2,q,q,q*.2,P(acc))
    for e in (-1,1): c.drawCircle(e*q*.17,-q*.08,q*.075,P(dark))
    m=skia.Path(); m.moveTo(-q*.17,q*.14); m.quadTo(0,q*.32,q*.17,q*.14); c.drawPath(m,P(dark,255,q*.07)); c.restore()

# ---------- objects: cell is 100x100, origin in the middle; x = beats since this cell's hit (0..1)
def o_ball(c,x,p,v):
    h=4*x*(1-x)*50; hit=min(x,1-x); sq=max(0,1-hit/.07)*.28
    rr(c,-30,34,60,5,2.5,P(p['dark']))
    if x<.22: 
        a=int(255*(1-x/.22)); d=14+x*70
        for s in (-1,1): c.drawLine(s*d,28,s*(d+9),22,P(p['acc'],a,4))
    R=13; ell(c,0,34-R*(1-sq)-h,R*(1+sq),R*(1-sq),P(p['main']))
    c.drawArc(skia.Rect.MakeLTRB(-R*.6,34-R*1.6-h,R*.6,34-R*.4-h),200,80,False,P(p['acc'],255,3))
def o_frog(c,x,p,v):
    t=(x-.4)/.6; h=4*t*(1-t)*34 if t>0 else 0
    sq=.25*math.exp(-x*9) + (.18*math.sin(math.pi*x/.4)if .2<x<.4 else 0)
    rr(c,-36,36,72,5,2.5,P(p['dark']))
    if x<.2:
        a=int(255*(1-x/.2)); d=32+x*50
        for s in (-1,1): c.drawLine(s*d,30,s*(d+8),24,P(p['acc'],a,4))
    c.save(); c.translate(0,36-h); c.scale(1+sq*.7,1-sq)
    leg=14 if h>3 else 6
    for s in (-1,1): c.drawLine(s*15,-10,s*24,-10+leg-(-0 if h>3 else 2),P(p['main'],255,8))
    ell(c,0,-16,24,16,P(p['main']))
    for s in (-1,1): c.drawCircle(s*12,-32,8.5,P(p['main'])); c.drawCircle(s*12,-32,4,P(p['dark']))
    m=skia.Path(); m.moveTo(-12,-14); m.quadTo(0,-6,12,-14); c.drawPath(m,P(p['dark'],255,3)); c.restore()
def o_bird(c,x,p,v):
    # head strikes trunk (right side) at x=0
    sw=(1-math.cos(2*math.pi*x))/2; ang=-34*sw**.8
    rr(c,27,-42,13,84,3,P(p['dark']))
    if x<.22:
        a=int(255*(1-x/.22)); d=x*40
        c.drawLine(20-d*.4,-24-d,16-d*.6,-33-d,P(p['acc'],a,4)); c.drawLine(20-d*.4,-2+d,16-d*.6,7+d,P(p['acc'],a,4))
    c.save(); c.translate(-14,26); c.rotate(ang)
    b=skia.Path(); b.moveTo(-14,14); b.quadTo(-24,-20,2,-38); b.quadTo(18,-20,8,2); b.quadTo(2,12,-14,14); c.drawPath(b,P(p['main']))
    c.drawPath(path((12,-46),(41,-38),(12,-31)),P(p['dark']))
    c.drawPath(path((-8,-46),(-14,-60),(6,-56)),P(p['acc'])); c.drawCircle(5,-41,14,P(p['main'])); c.drawCircle(9,-43,3.2,P(p['dark']))
    c.restore()
def o_heart(c,x,p,v):
    s=.72+.5*math.exp(-x*6.5)
    if x<.3: c.drawCircle(0,0,30+x*60,P(p['acc'],int(230*(1-x/.3)),4))
    c.save(); c.scale(s,s); q=skia.Path(); q.moveTo(0,26); q.cubicTo(-44,-4,-26,-34,0,-14); q.cubicTo(26,-34,44,-4,0,26)
    c.drawPath(q,P(p['main'])); c.restore()
def o_singer(c,x,p,v):
    o=math.exp(-x*6); 
    c.save(); c.translate(0,4-4*o); c.drawCircle(0,0,34,P(p['main']))
    for s in (-1,1):
        if o>.35: c.drawLine(s*13-5,-11,s*13+5,-11,P(p['dark'],255,4))
        else: c.drawCircle(s*13,-10,4,P(p['dark']))
    if o<.1: c.drawLine(-7,13,7,13,P(p['dark'],255,4))
    else: ell(c,0,13,8+3*o,2+12*o,P(p['dark']))
    c.restore()
    if x<.4:
        a=int(255*(1-x/.4)); y=-26-x*35
        c.drawCircle(32,y+8,5,P(p['acc'],a)); c.drawLine(37,y+7,37,y-9,P(p['acc'],a,4))
def o_clock(c,t,p,v):
    a=360*(v['a0']+v['dir']*v['turns']*t)
    c.drawCircle(0,0,37,P(p['main'])); 
    for k in range(12): 
        q=k*math.pi/6; c.drawCircle(30*math.sin(q),-30*math.cos(q),2.6 if k%3==0 else 1.3,P(p['dark']))
    c.save(); c.rotate(a); c.drawLine(0,6,0,-25,P(p['dark'],255,6)); c.restore(); c.drawCircle(0,0,5,P(p['acc']))
def o_eye(c,t,p,v):
    d=min([abs((t-b+.5)%1-.5) for b in v['blinks']] or [9])*v['dur']; k=min(1,max(0,(d-.05)/.08)); k=k*k*(3-2*k)
    q=skia.Path(); q.moveTo(-38,0); q.quadTo(0,-42*k,38,0); q.quadTo(0,42*k,-38,0)
    if k>.04:
        c.drawPath(q,P(p['main'])); c.save(); c.clipPath(q,True)
        lx,ly=6*math.sin(2*math.pi*(t*v['lk']+v['a0'])),3*math.cos(2*math.pi*(t*v['lk']+v['a0']))
        c.drawCircle(lx,ly,14,P(p['acc'])); c.drawCircle(lx,ly,7,P(p['dark'])); c.restore()
    q=skia.Path(); q.moveTo(-38,0); q.quadTo(0,(-42 if k>.04 else 8)*max(k,.4 if k<=.04 else k),38,0); c.drawPath(q,P(p['dark'],255,5))
def o_shape(c,t,p,v):
    u=t*v['steps']+v['a0']; i=int(math.floor(u)); f=u-i; k=(v['dir']*i)%3
    s=min(1,f/.16); s=1.0+.25*math.sin(math.pi*s) if s<1 else 1; c.save(); c.scale(s,s)
    if k==0: c.drawCircle(0,0,29,P(p['main']))
    elif k==1: rr(c,-26,-26,52,52,6,P(p['acc']))
    else: c.drawPath(path((0,-31),(32,25),(-32,25)),P(p['dark']))
    c.restore()
PIPS={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(1,1),(-1,1),(1,-1)],5:[(-1,-1),(1,1),(-1,1),(1,-1),(0,0)],6:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)]}
def o_dice(c,t,p,v):
    n=len(v['seq']); u=(t*n+v['a0'])%n; i=int(u); f=u-i
    c.save()
    if f<.2: c.rotate(-90*(1-f/.2)**2); s=1-.18*math.sin(math.pi*f/.2); c.scale(s,s)
    rr(c,-31,-31,62,62,13,P(p['main'])); d=v['seq'][i]
    for a,b in PIPS[d]: c.drawCircle(a*16,b*16,6.2,P(p['acc'] if d==6 else p['dark']))
    c.restore()
def o_wheel(c,t,p,v):
    c.save(); c.rotate(360*(v['a0']+v['turns']*t)); c.drawCircle(0,0,34,P(p['dark'],255,9))
    for k in range(3): c.save(); c.rotate(k*120); c.drawLine(0,0,0,-30,P(p['main'] if k else p['acc'],255,8)); c.restore()
    c.drawCircle(0,0,8,P(p['main'])); c.restore()
def o_fish(c,t,p,v):
    c.drawCircle(0,0,40,P(p['dark'],60)); a=2*math.pi*(v['a0']+v['dir']*v['turns']*t); x,y=23*math.cos(a),23*math.sin(a)
    c.save(); c.translate(x,y); c.rotate(math.degrees(a)+90*v['dir']); w=5*math.sin(t*v['turns']*2*math.pi*5+v['a0']*40)
    c.drawPath(path((-11,0),(-23,-9+w),(-23,9+w)),P(p['acc'])); ell(c,0,0,16,9,P(p['main'])); c.drawCircle(8,-2.5*v['dir'],2.4,P(p['dark'])); c.restore()
OBJ={k[2:]:f for k,f in list(globals().items()) if k.startswith('o_')}

# ---------- puzzle logic
def build(ep):
    """cells for a puzzle; exactly one differs. Deterministic from seed."""
    R=random.Random(ep['seed']); kind,mode,lv=ep['kind'],ep['mode'],ep['level']; _,C,Ro=LEVEL[lv]
    # keep the answer off the edge so it is not found by scanning borders first
    ans=(R.randrange(1,Ro-1),R.randrange(0 if lv==1 else 1,C if lv==1 else C-1)); fpb=ep['fpb']; dur=32*fpb/FPS; cells=[]
    for r in range(Ro):
        row=[]
        for k in range(C):
            odd=(r,k)==ans; v={}
            if kind in BEAT:
                if mode=='on': m={1:.28,2:.21,3:.16}[lv]; v['off']=0 if odd else R.uniform(m,1-m)
                else: m=.22; v['off']=(R.choice([m,1-m]) if odd else 0)
            elif kind=='clock': v=dict(a0=R.random(),dir=-1 if odd else 1,turns={1:7,2:9,3:11}[lv])
            elif kind=='fish': v=dict(a0=R.random(),dir=-1 if odd else 1,turns={1:7,2:9,3:11}[lv])
            elif kind=='wheel': n={1:12,2:12,3:14}[lv]; v=dict(a0=R.random(),turns=n-({1:5,2:3,3:3}[lv]) if odd else n)
            elif kind=='shape': v=dict(a0=R.randrange(3)+R.random(),dir=-1 if odd else 1,steps={1:18,2:24,3:30}[lv])
            elif kind=='eye':
                n={1:7,2:5,3:4}[lv]; s=R.random(); v=dict(blinks=[] if odd else [(s+(i+R.uniform(-.2,.2))/n)%1 for i in range(n)],dur=dur,a0=R.random(),lk=R.choice([2,3,4]))
            elif kind=='dice':
                n={1:16,2:20,3:24}[lv]; seq=[]
                sixes=set() if odd else {(R.randrange(n//4)+j*n//4)%n for j in range(4)}
                for i in range(n):
                    if i in sixes and not(seq and seq[-1]==6): seq.append(6)
                    else: seq.append(R.choice([z for z in range(1,6) if not seq or z!=seq[-1]]))
                v=dict(seq=seq,a0=R.random())
            row.append(v)
        cells.append(row)
    ep['answer']='ABCDEFGH'[ans[1]]+str(ans[0]+1)
    return cells
def oddity(kind,mode,v):
    if kind in BEAT: return v['off']==0 if mode=='on' else v['off']!=0
    return {'clock':lambda:v['dir']<0,'fish':lambda:v['dir']<0,'shape':lambda:v['dir']<0,'wheel':lambda:None,'eye':lambda:not v['blinks'],'dice':lambda:6 not in v['seq']}[kind]()
def verify(ep,cells):
    if ep['kind']=='wheel':
        t=[v['turns'] for r in cells for v in r]; m=max(set(t),key=t.count); f=lambda v:v['turns']!=m
    else: f=lambda v:oddity(ep['kind'],ep['mode'],v)
    hit=['ABCDEFGH'[k]+str(r+1) for r,row in enumerate(cells) for k,v in enumerate(row) if f(v)]
    assert hit==[ep['answer']],(ep['n'],hit,ep['answer'])

# ---------- picture
def geo(lv):
    _,C,Ro=LEVEL[lv]; s=min(872/C,1010/Ro); return C,Ro,s,540-C*s/2+12,965-Ro*s/2
def base(ep):
    p=PAL[ep['pal']]; sf=skia.Surface(W,H); c=sf.getCanvas(); c.clear(P(p['bg']).getColor())
    C,Ro,s,X,Y=geo(ep['level'])
    mark(c,84,212,62,p['text'],p['acc'],p['dark']); text(c,'MISFIT GRID',160,256,34,TITLE,p['text'])
    f=skia.Font(BODY,30); lab=f'No. {ep["n"]}  {LEVEL[ep["level"]][0]}'; w=f.measureText(lab)
    rr(c,996-w-44,217,w+44,54,27,P(p['text'])); text(c,lab,996-22,254,30,BODY,p['bg'],'r')
    for i,l in enumerate(TXT[ep['kind']][ep['mode']]): text(c,l,84,350+i*74,72,TITLE,p['text'],maxw=912)
    for r in range(Ro):
        text(c,str(r+1),X-16,Y+(r+.5)*s+10,30,BODY,p['text'],'r')
        for k in range(C):
            rr(c,X+k*s+4,Y+r*s+4,s-8,s-8,s*.14,P(p['tile']))
            if r==0: text(c,'ABCDEFGH'[k],X+(k+.5)*s,Y+Ro*s+34,30,BODY,p['text'],'c')
    if ep['kind'] not in BEAT: text(c,HINT[ep['kind']],540,1590,38,BODY,p['text'],'c',900)
    return sf.makeImageSnapshot()
def frame(c,img,ep,cells,i):
    i=(i+32*ep['fpb']-ep['fpb']//2)%(32*ep['fpb'])   # start half a beat early: cover frame never shows the answer
    p=PAL[ep['pal']]; fpb=ep['fpb']; n=32*fpb; C,Ro,s,X,Y=geo(ep['level']); c.drawImage(img,0,0); beat=ep['kind'] in BEAT
    for r,row in enumerate(cells):
        for k,v in enumerate(row):
            c.save(); c.translate(X+(k+.5)*s,Y+(r+.5)*s); c.scale(s/108,s/108)
            OBJ[ep['kind']](c,(i/fpb-v['off'])%1 if beat else i/n,p,v); c.restore()
    if beat:
        b=i//fpb%4; x=i%fpb/fpb
        for j in range(4):
            on=j==b; R=15+(17*math.exp(-x*5) if on else 0); c.drawCircle(540+(j-1.5)*92,1585,R,P(p['acc'] if on else p['text'],255 if on else 90))
# ---------- sound
def synth(ep,out):
    R=random.Random(ep['seed']+7); spb=ep['fpb']*SR//FPS; N=32*spb; mix=np.zeros(N)
    def add(sig,at,g): idx=(int(at)+np.arange(len(sig)))%N; np.add.at(mix,idx,sig*g)
    def T(d): return np.arange(int(d*SR))/SR
    rng=np.random.default_rng(ep['seed'])
    t=T(.28); kick=np.sin(2*np.pi*(50*t+ (130/28)*(1-np.exp(-28*t))))*np.exp(-11*t); kick[:200]+=rng.normal(0,.35,200)*np.linspace(1,0,200)
    t=T(.2); nz=np.diff(rng.normal(0,1,len(t)+1)); clap=nz*np.exp(-26*t)*.45
    t=T(.05); hat=np.diff(np.diff(rng.normal(0,1,len(t)+2)))*np.exp(-90*t)*.3
    def mar(f): t=T(.7); return (np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-22*t))*np.exp(-6*t)*np.minimum(1,t*600)
    def bass(f): t=T(.38); return np.tanh(1.7*np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t))*np.exp(-5*t)*np.minimum(1,t*300)
    hz=lambda m:440*2**((m-69)/12)
    root=R.choice([45,47,48,50,43]); prog=R.choice([[0,0,5,3],[0,-4,3,-2],[0,3,5,-2],[0,-2,-4,-2]]); pent=[0,3,5,7,10,12,15]
    beat=ep['kind'] in BEAT; phr=[R.choice(pent) for _ in range(8)]
    for b in range(32):
        bar=b//4; ch=prog[bar//2%4]; at=b*spb
        add(kick,at,.95); 
        if b%2: add(clap,at,.5)
        add(bass(hz(root-12+ch)),at,.42)
        nt=phr[b%8] if b%16<14 else R.choice(pent)
        add(mar(hz(root+24+nt)),at,.34)
        if b%4==0: add(mar(hz(root+12+ch)),at,.3)
        if not beat:   # free groove only where timing is not the puzzle
            add(hat,at+spb//2,.5); 
            if b%4 in(1,3): add(mar(hz(root+24+R.choice(pent))),at+spb//2,.25)
            if b%8==6: add(kick,at+spb//2,.5)
    mix=np.roll(mix,ep['fpb']//2*SR//FPS-1024); mix=np.tanh(mix*1.05); mix*=.86/np.abs(mix).max()
    with wave.open(out,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
# ---------- render
def render(ep,outdir):
    os.makedirs(outdir,exist_ok=True); cells=build(ep); verify(ep,cells); img=base(ep); n=32*ep['fpb']; stem=f'{outdir}/{ep["n"]:03d}'
    synth(ep,stem+'.wav'); buf=np.zeros((H,W,4),np.uint8); sf=skia.Surface.MakeRasterDirect(skia.ImageInfo.Make(W,H,skia.kBGRA_8888_ColorType,skia.kPremul_AlphaType),buf); c=sf.getCanvas()
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',stem+'.wav',
      '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','19','-bf','0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:a','aac','-b:a','128k','-ac','2','-use_editlist','0','-movflags','+faststart',stem+'.tmp.mp4'],stdin=subprocess.PIPE)
    for i in range(n): frame(c,img,ep,cells,i); ff.stdin.write(buf.tobytes())
    ff.stdin.close(); assert ff.wait()==0; os.replace(stem+'.tmp.mp4',stem+'.mp4'); os.remove(stem+'.wav')
def still(ep,i,out):
    cells=build(ep); verify(ep,cells); sf=skia.Surface(W,H); frame(sf.getCanvas(),base(ep),ep,cells,i); sf.makeImageSnapshot().save(out,skia.kPNG)
