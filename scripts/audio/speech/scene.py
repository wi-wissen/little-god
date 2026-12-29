# Records one scene as a dialogue with character times. scene(name, lang, [(id, role, direction)], seed)
import csv,json,re,base64,os,urllib.request as u
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))+'/'
V=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/voices.json'))
C={r['id']:r for r in csv.DictReader(open(ROOT+'docs/kampagne/heimkehr/dialoge.csv'))}
# {pull}, {turn}, {zoom} name the keys of this player: they are read, not spoken
for r in C.values():
    for l in('de','en'):r[l]=re.sub(r'\s*\{\w+\}','',r[l])
# Mira is a child up to the third land (13 years), from the fourth on (15 years) a young woman
def voice(i,r):return V['miraGrown'] if r=='mira' and int(C[i]['alter'] or 0)>=15 else V[r]
def scene(name,lang,rows,stability=.5,seed=None):
    inp=[dict(text=(d+' ' if d else '')+C[i][lang],voice_id=voice(i,r)) for i,r,d in rows]
    b=dict(model_id='eleven_v4',language_code=lang,settings=dict(stability=stability),inputs=inp)
    if seed is not None:b['seed']=seed
    q=u.Request('https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128',data=json.dumps(b).encode(),headers={'Content-Type':'application/json','xi-api-key':os.environ.get('ELEVENLABS_API_KEY','none')})
    try:d=json.loads(u.urlopen(q,timeout=170).read())
    except u.HTTPError as e:print(name,e.code,e.read()[:400]);raise
    os.makedirs('raw',exist_ok=True)
    open(f'raw/{name}.mp3','wb').write(base64.b64decode(d.pop('audio_base64')))
    d['rows']=rows;d['voices']={i:voice(i,r) for i,r,_ in rows};d['texts']=[x['text'] for x in inp];json.dump(d,open(f'raw/{name}.json','w'))
    return d
