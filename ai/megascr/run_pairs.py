# 段階2：メガ1つについて、味方の組（範囲 k/K）を各n試合打ち、組ごとの勝ち数を書き出す。CPUの数だけ並べて動かす
import json,os,subprocess,sys,time
from concurrent.futures import ThreadPoolExecutor
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(here)
setNo,k,K,n,out=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4],sys.argv[5]
PEGAME=os.environ.get('PEGAME',os.path.join(root,'..','pebench','target','release','pegame'))
NP=int(os.environ.get('NPROC',os.cpu_count() or 2))
T0=time.time()
g=subprocess.run(['node',os.path.join(here,'gen_pairs.js'),setNo,k,K,n,str(7000+int(setNo)*100+int(k))],capture_output=True,text=True,check=True).stdout.split('\n')
info=json.loads(g[0]); meta=info['meta']; lines=[x for x in g[1:] if x.strip()]
env=dict(os.environ,PE_NB='4')
def run(ch): return subprocess.run([PEGAME,os.path.join(here,'cands_mega.txt')],input='\n'.join(ch)+'\n',capture_output=True,text=True,env=env).stdout.strip().split('\n')
parts=[lines[i::NP] for i in range(NP)]
with ThreadPoolExecutor(NP) as ex: res=list(ex.map(run,parts))
outv=[None]*len(lines)
for i in range(NP): outv[i::NP]=res[i]
agg={}
for m,o in zip(meta,outv):
    v=float(o.split(':')[0]); r=0.5 if v==0 else ((1.0 if v>0 else 0.0) if not m['swap'] else (0.0 if v>0 else 1.0))
    key=(m['a'],m['b']); x=agg.setdefault(key,[0.0,0,[]]); x[0]+=r; x[1]+=1; x[2].append([m['rank'],m['kind'][0],r])
with open(out,'w') as f:
    for (a,b),(w,gm,d) in agg.items(): f.write(json.dumps({'set':int(setNo),'a':a,'b':b,'wins':w,'games':gm,'d':d},ensure_ascii=False)+'\n')
print(f'型{setNo} 範囲{k}/{K} 組{len(agg)} 試合{len(lines)} {time.time()-T0:.0f}秒 並列{NP}')
