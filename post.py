#!/usr/bin/env python3
"""Posts the next puzzle as an Instagram Reel through the official Instagram API. Standard library only.
  post.py check   -> test the token, show the account, post nothing
  post.py post    -> post the next puzzle if one is due now (weekdays from 18:00 Berlin, one per day)
  post.py now     -> post the next puzzle right away (still at most one per day)
Env: IG_TOKEN (GitHub secret). The renewed token is kept in token.enc, encrypted with IG_TOKEN."""
import json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo
D=os.path.dirname(os.path.abspath(__file__)); API=os.environ.get('IG_API','https://graph.instagram.com'); VER='v26.0'; REPO='GiahnStudio/Facts-Germany'
WAIT=int(os.environ.get('IG_WAIT','20')); SECRET=os.environ.get('IG_TOKEN','').strip(); now=datetime.now(ZoneInfo('Europe/Berlin'))
if os.environ.get('IG_NOW'): now=datetime.fromisoformat(os.environ['IG_NOW'])
class ApiError(Exception): pass
def call(method,path,tok,**p):
    p['access_token']=tok; q=urllib.parse.urlencode(p); url=f'{API}/{path}'
    req=urllib.request.Request(url+'?'+q) if method=='GET' else urllib.request.Request(url,data=q.encode(),method='POST')
    try: return json.load(urllib.request.urlopen(req,timeout=90))
    except urllib.error.HTTPError as e:
        b=e.read().decode(errors='replace')
        try: b=json.loads(b)['error'].get('message',b)
        except Exception: pass
        raise ApiError(f'{method} {path}: HTTP {e.code}: {b}'.replace(tok,'***')) from None
def ssl(args,data):
    r=subprocess.run(['openssl','enc','-aes-256-cbc','-pbkdf2','-iter','200000','-salt','-a',*args,'-pass','env:IG_TOKEN'],input=data,capture_output=True); return r.stdout if r.returncode==0 else None
def token():
    """secret -> current token; renews it once it is a week old (tokens last 60 days)"""
    f=D+'/token.enc'; st=None
    if os.path.exists(f):
        try: st=json.loads(ssl(['-d'],open(f,'rb').read()))
        except Exception: st=None      # a new secret was set: start over from it
    tok=st['t'] if st else SECRET
    if tok!=SECRET: print(f'::add-mask::{tok}')
    if st and time.time()-st['at']<7*86400: return tok
    try:
        r=call('GET','refresh_access_token',tok,grant_type='ig_refresh_token'); tok=r['access_token']
        if tok!=SECRET: print(f'::add-mask::{tok}')
        open(f,'wb').write(ssl([],json.dumps({'t':tok,'at':time.time()}).encode())); print('Token verlängert.')
    except ApiError as e: print('Token noch nicht verlängert (am ersten Tag normal):',e)
    return tok
def git(msg):
    if os.environ.get('NO_GIT'): return
    run=lambda *a: subprocess.run(['git','-C',D,*a],check=True)
    run('add','plan.json'); 
    if os.path.exists(D+'/token.enc'): run('add','token.enc')
    if subprocess.run(['git','-C',D,'diff','--cached','--quiet']).returncode==0: return
    run('commit','-qm',msg+' [skip ci]'); run('pull','--rebase','-q'); run('push','-q')
def main(mode):
    if not SECRET and mode=='post': print('Noch kein IG_TOKEN hinterlegt, nichts zu tun.'); return
    if not SECRET: sys.exit('IG_TOKEN fehlt: in GitHub unter Settings > Secrets and variables > Actions anlegen.')
    tok=token(); me=call('GET',f'{VER}/me',tok,fields='user_id,username'); me=me['data'][0] if 'data' in me else me
    uid,name=me['user_id'],me['username']; print('Konto:',name)
    if 'misfit' not in name.lower(): sys.exit(f'Abbruch: "{name}" ist nicht das Misfit-Grid-Konto.')
    recent=call('GET',f'{VER}/{uid}/media',tok,fields='id,caption,permalink,timestamp',limit=30).get('data',[])
    plan=json.load(open(D+'/plan.json')); save=lambda: json.dump(plan,open(D+'/plan.json','w'),indent=1,ensure_ascii=False)
    for e in plan:     # a post that went out but was not written down is never posted twice
        hit=next((x for x in recent if (x.get('caption') or '').strip()==e['caption'].strip()),None)
        if hit and e['status']!='published': e.update(status='published',media_id=hit['id'],link=hit.get('permalink'),date=datetime.fromisoformat(hit['timestamp'].replace('+0000','+00:00')).astimezone(now.tzinfo).isoformat())
    save()
    if mode=='check': git('Token/Status'); print('OK, nichts gepostet. Fertige Folgen:',sum(e['status']=='rendered' for e in plan)); return
    today=now.date().isoformat()
    if any((e.get('date') or '')[:10]==today for e in plan if e['status']=='published'): print('Heute schon gepostet.'); git('Status'); return
    if mode=='post' and (now.weekday()>4 or now.hour<18): print('Jetzt kein Termin.'); git('Status'); return
    ep=next((e for e in plan if e['status']=='rendered'),None)
    if not ep: git('Status'); sys.exit('Keine fertige Folge vorhanden.')
    f=f'out/{ep["n"]:03d}.mp4'; sha=subprocess.run(['git','-C',D,'rev-parse','HEAD'],capture_output=True,text=True).stdout.strip(); cid=None; err=''
    for url in (f'https://raw.githubusercontent.com/{REPO}/{sha}/{f}',f'https://cdn.jsdelivr.net/gh/{REPO}@{sha}/{f}'):
        try:
            c=call('POST',f'{VER}/{uid}/media',tok,media_type='REELS',video_url=url,caption=ep['caption'],share_to_feed='true')['id']
            for _ in range(30):
                time.sleep(WAIT); s=call('GET',f'{VER}/{c}',tok,fields='status_code,status')
                if s['status_code']!='IN_PROGRESS': break
            if s['status_code']=='FINISHED': cid=c; break
            err=str(s)
        except ApiError as e: err=str(e)
        print('Video-Adresse nicht angenommen, nächster Weg:',err)
    if not cid: git('Status'); sys.exit('Instagram hat das Video nicht angenommen: '+err)
    mid=call('POST',f'{VER}/{uid}/media_publish',tok,creation_id=cid)['id']
    ep.update(status='published',date=now.isoformat(timespec='seconds'),media_id=mid); save()
    try: ep['link']=call('GET',f'{VER}/{mid}',tok,fields='permalink')['permalink']; save()
    except ApiError as e: print(e)
    git(f'Nr. {ep["n"]} gepostet'); print(f'Nr. {ep["n"]} online:',ep.get('link'))
if __name__=='__main__':
    try: main(sys.argv[1] if len(sys.argv)>1 else 'check')
    except ApiError as e: sys.exit(str(e))
