# Cuts a recorded scene into lines and gives the start of every word in ms: cut(name, folder) -> {id: [start…, end]}
import json,re,subprocess,os
def lines(name):
    d=json.load(open(f'raw/{name}.json'));a=d['alignment'];ch,s,e=a['characters'],a['character_start_times_seconds'],a['character_end_times_seconds']
    seg={}
    for v in d['voice_segments']:
        k=v['dialogue_input_index'];p=seg.get(k)
        seg[k]=(v['character_start_index'],v['character_end_index'],v['start_time_seconds'],v['end_time_seconds']) if not p else (p[0],v['character_end_index'],p[2],v['end_time_seconds'])
    out=[]
    for k,(i,r,_) in enumerate(d['rows']):
        a0,a1,t0,t1=seg[k];txt=''.join(ch[a0:a1]);m=re.match(r'\s*(\[[^\]]*\]\s*)*',txt);b=a0+m.end()
        w=[];was=True
        for n in range(b,a1):
            sp=ch[n].isspace()
            if not sp and was:w.append(s[n])
            was=sp
        last=max(e[b:a1]);out.append(dict(id=i,role=r,start=t0,end=max(t1,last),words=w,last=last,text=''.join(ch[b:a1])))
    return out
def cut(name,folder,want=None,bitrate='64k'):
    # one loudness for every scene, so that whispering and shouting inside it stay what they are
    m=subprocess.run(['ffmpeg','-hide_banner','-i',f'raw/{name}.mp3','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    gain=max(-12,min(12,-18-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',m)[-1])))
    os.makedirs(folder,exist_ok=True);res={};L=lines(name);ps=[]
    for n,l in enumerate(L):
        if want is not None and n not in want:continue
        a=max(0,l['words'][0]-.08);b=min(l['last']+.18,L[n+1]['words'][0]-.03) if n+1<len(L) else l['last']+.35
        b=max(b,l['last']);f=l['id']
        ps.append(subprocess.Popen(['ffmpeg','-y','-loglevel','error','-ss',f'{a:.3f}','-t',f'{b-a:.3f}','-i',f'raw/{name}.mp3','-af',f'volume={gain:.1f}dB,alimiter=limit=0.89:level=disabled,afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse','-ac','1','-ar','44100','-b:a',bitrate,'-map_metadata','-1',f'{folder}/{f}.mp3']))
        res[f]=[round((x-a)*1000) for x in l['words']]+[round((l['last']-a)*1000)]
    for p in ps: assert p.wait()==0
    return res
