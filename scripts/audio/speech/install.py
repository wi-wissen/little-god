# Cuts every line out of its newest recording and writes public/audio/speech and src/audio/speech.json
# 'add': only the lines speech.json does not have yet, everything else stays as it is
import json,sys,os,shutil,subprocess,collections
from concurrent.futures import ThreadPoolExecutor as T
from all import jobs,same,there,key
from cut import cut
from scene import C,ROOT
D=ROOT;ADD='add' in sys.argv;out=json.load(open(D+'src/audio/speech.json')) if ADD else {'de':{},'en':{}};old={l:set(out[l]) for l in out};have=there();want=collections.defaultdict(set)
miss=[(l,x[0]) for _,l,k in jobs for x in k if key(l,x) not in have and x[0] not in old[l]]
if miss:sys.exit(f'not recorded: {miss}')
for l in () if ADD else out:shutil.rmtree(f'{D}public/audio/speech/{l}',ignore_errors=True)
for _,l,k in jobs:
    for x in k:
        if x[0] not in old[l]:n,i=have[key(l,x)];want[n].add(i)
for lang,r in T(4).map(lambda n:(n[:2],cut(n,f'{D}public/audio/speech/{n[:2]}',want[n])),want):out[lang].update(r)
for lang in out:
    p=f'{D}public/audio/speech/{lang}/'
    for a,b in same.items():
        if b in out[lang] and a not in old[lang]:shutil.copy(p+b+'.mp3',p+a+'.mp3');out[lang][a]=out[lang][b]
    # the echo of Hromm's last word
    if 'l3.north' in out[lang] and 'l3.joke1' not in old[lang]:
        t=out[lang]['l3.north'];w=C['l3.north'][lang].split();j=C['l3.joke1'][lang];k=next(i for i,x in enumerate(w) if x.strip('!.,…').upper()==j.strip('!.,…').upper())
        a,b=t[k]/1000,t[k+1]/1000
        subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(max(0,a-.03)),'-t',str(b-a+.05),'-i',p+'l3.north.mp3','-af','apad=pad_dur=1.6,aecho=0.7:0.6:320|640|980:0.45|0.28|0.15,lowpass=f=2600','-ac','1','-b:a','64k',p+'l3.joke1.mp3'],check=True);out[lang]['l3.joke1']=[30,round((b-a)*1000)+30]
    # the cow speaks with the voice she has in the game
    if 'l4.in2' in old[lang]:c=None
    else:c=json.load(open(D+'src/audio/clips.json'))['cowCall'];o,d=c['clips'][0]
    if c:subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(o),'-t',str(d),'-i',D+'public/audio/cow.mp3','-ac','1','-b:a','64k',p+'l4.in2.mp3'],check=True);out[lang]['l4.in2']=[0,round(d*1000)]
    order=[i for i in C if i in out[lang]];out[lang]={i:out[lang][i] for i in order}
    bad=[i for i in out[lang] if len(out[lang][i])!=len(C[i][lang].split())+1];print(lang,len(out[lang]),'Wortzahl falsch:',bad)
open(D+'src/audio/speech.json','w').write('{\n'+',\n'.join(f' "{l}": {{\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(v,separators=(",",":"))}' for k,v in out[l].items())+'\n }' for l in out)+'\n}\n')
