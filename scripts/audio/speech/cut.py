# Cuts a recorded scene into lines and gives the start of every word in ms: cut(name, folder) -> {id: [start…, end]}
import json,re,subprocess,os,array,math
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
STEP=.01
def loud(name):
    """Level of the recording in dB, every 10 ms"""
    p=array.array('h',subprocess.run(['ffmpeg','-loglevel','error','-i',f'raw/{name}.mp3','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True,check=True).stdout)
    return [10*math.log10(sum(x*x for x in p[i:i+160])/160+1) for i in range(0,len(p)-160,160)]
def edges(L,dB):
    """(start, end) of every line. The times of the letters are not exact: between two lines the cut is where it is quietest, so that none carries a sound of the other"""
    n=len(dB);at=lambda t:max(0,min(n-1,round(t/STEP)));floor=max(dB)-38;quiet=[0]
    for l,m in zip(L,L[1:]):
        a,b=at(max(l['last']-.45,l['words'][-1]+.1)),at(m['words'][0]+.03);a=min(a,b)
        level={i:sum(dB[max(0,i-2):i+3])/len(dB[max(0,i-2):i+3]) for i in range(a,b+1)};low=min(level.values())+5
        quiet.append(min((i for i in level if level[i]<=low),key=lambda i:abs(i*STEP-l['last']))*STEP)
    quiet.append(n*STEP);out=[]
    for k,l in enumerate(L):
        i,j=at(l['words'][0]),at(l['last'])
        while i*STEP>quiet[k] and dB[i-1]>floor:i-=1
        while j*STEP<quiet[k+1] and j<n-1 and dB[j]>floor:j+=1
        out.append((max(quiet[k],min(l['words'][0]-.08,i*STEP-.04)),min(quiet[k+1],max(l['last']+(.18 if k+1<len(L) else .35),j*STEP+.06))))
    return out
def cut(name,folder,want=None,bitrate='64k'):
    # one loudness for every scene, so that whispering and shouting inside it stay what they are
    m=subprocess.run(['ffmpeg','-hide_banner','-i',f'raw/{name}.mp3','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    gain=max(-12,min(12,-18-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',m)[-1])))
    os.makedirs(folder,exist_ok=True);res={};L=lines(name);E=edges(L,loud(name));ps=[]
    for n,l in enumerate(L):
        if want is not None and n not in want:continue
        a,b=E[n];f=l['id']
        ps.append(subprocess.Popen(['ffmpeg','-y','-loglevel','error','-ss',f'{a:.3f}','-t',f'{b-a:.3f}','-i',f'raw/{name}.mp3','-af',f'volume={gain:.1f}dB,alimiter=limit=0.89:level=disabled,afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse','-ac','1','-ar','44100','-b:a',bitrate,'-map_metadata','-1',f'{folder}/{f}.mp3']))
        res[f]=[max(0,round((x-a)*1000)) for x in l['words']]+[round((min(l['last'],b)-a)*1000)]
    for p in ps: assert p.wait()==0
    return res
