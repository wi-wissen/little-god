# Records what is missing, scene by scene. A line is there when a recording in raw/ has the same words by the same voice;
# a scene with one new line is recorded as a whole, so that the answers fit each other.
import glob,json,os,re,sys,time,collections,hashlib,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as T
from scene import scene,C,V,ROOT,voice
BASE=dict(flaum='[cheerful]',russ='[firm, commanding]')
RULES=[('flüster','[whispering]'),('tonlos','[whispering, broken]'),('mit vollem Mund','[with mouth full]'),('lacht','[laughing]'),('gähnt','[yawning]'),('außer Atem','[out of breath]'),('enttäuscht','[disappointed]'),('Über den ganzen Platz','[shouting]'),('vom Turm gegenüber','[shouting]'),('zur Mauer hinauf','[shouting]'),('ruft','[shouting]'),('gerufen','[shouting]'),('laut von unten','[shouting]'),('Erschöpft','[exhausted]'),('Sanft','[gentle]'),('leise','[quietly]'),('Fast zu sich','[quietly]')]
# Mira's general calls are recorded for every age she has on the journey: any.fire.age9 …
AGES=[9,11,13,15,18,21,24,27]
def tag(r):
    g=r['regie']
    for k,t in RULES:
        if k.lower() in g.lower():return t
    return BASE.get(r['speaker'],'')
S=collections.OrderedDict();same={}
for r in list(C.values()):
    if r['art']!='voice':continue
    if r['id'].startswith('any.') and r['speaker']=='mira':
        for a in AGES:
            i=f"{r['id']}.age{a}";C[i]={**r,'id':i,'alter':str(a)};S.setdefault(('0',f'Mira {a}'),[]).append((i,'mira',''))
    else:S.setdefault((r['land'],r['szene']),[]).append((r['id'],r['speaker'],tag(r)))
jobs=[]
for (l,s),rows in S.items():
    seen={};k=[]
    for x in rows:
        q=(x[1],C[x[0]]['de'],C[x[0]]['en'])
        if q in seen:same[x[0]]=seen[q];continue
        seen[q]=x[0];k.append(x)
    for lang in('de','en'):
        h=hashlib.sha1('|'.join(x[0]+voice(x[0],x[1])+C[x[0]][lang] for x in k).encode()).hexdigest()[:6];jobs.append((f'{lang}-{l}-{re.sub("[^a-z0-9]+","",k[0][0])}-{h}',lang,k))
bare=lambda s:re.sub(r'^\s*(\[[^\]]*\]\s*)*','',s)
def there():
    """(language, line, words, voice) -> (recording, number of the line in it), the newest wins"""
    out={}
    for f in sorted(glob.glob('raw/??-*.json'),key=os.path.getmtime):
        d=json.load(open(f));n=os.path.basename(f)[:-5]
        if 'rows' in d:
            for k,(x,t) in enumerate(zip(d['rows'],d['texts'])):out[n[:2],x[0],bare(t),d.get('voices',{}).get(x[0]) or d.get('voices',{}).get(x[1]) or V.get(x[1])]=(n,k)
    return out
key=lambda lang,x:(lang,x[0],C[x[0]][lang],voice(*x[:2]))
def used():return json.loads(u.urlopen(u.Request('https://api.elevenlabs.io/v1/user/subscription',headers={'xi-api-key':os.environ.get('ELEVENLABS_API_KEY','none')})).read())['character_count']
def go(j):
    for t in range(6):
        try:scene(*j);print(j[0],len(j[2]),flush=True);return
        except Exception as e:print('…',j[0],e,flush=True);time.sleep(6*(t+1))
    print('MISSING',j[0],flush=True)
if __name__=='__main__':
    have=there();J=[j for j in jobs if re.match(sys.argv[1],j[0]) and any(key(j[1],x) not in have for x in j[2])]
    # 'new': only scenes with a line the game has no recording of; then install.py add
    if 'new' in sys.argv:G=json.load(open(ROOT+'src/audio/speech.json'));J=[j for j in J if any(x[0] not in G[j[1]] for x in j[2])]
    print(len(J),'scenes,',sum(len(C[x[0]][j[1]]) for j in J for x in j[2]),'characters',flush=True)
    if 'dry' in sys.argv:[print(j[0],len(j[2])) for j in J];sys.exit()
    a=used();limit=int(os.environ.get('SPEECH_LIMIT','140000'));print('credits',a,flush=True)
    if a>limit:sys.exit('too few credits')
    list(T(3).map(go,J));time.sleep(3);print('credits',used(),'done',flush=True)
