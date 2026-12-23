"""Cache only the three public image tables in a supplied Hive Builder snapshot."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,json,re,sys,hashlib,struct
D=Path(__file__).resolve().parents[1]/'data'
def urls(g):
    for table in ['BEES','BEEQUIPS','REWARD_ICONS']:
        for k,row in g[table].items():
            u=row if isinstance(row,str) else row['url']
            if not re.fullmatch(r'https://tr\.rbxcdn\.com/[a-zA-Z0-9_/-]+',u): raise ValueError(k)
            yield table,k,u
def local(u):
    return D/'images'/(hashlib.sha256(u.encode()).hexdigest()[:20]+'.png')
def fetch(item):
    table,k,url=item
    if local(url).exists():return
    r=subprocess.run(['curl','-fsS','--retry','1','--max-time','15',url],capture_output=True)
    data=r.stdout
    if not data.startswith(b'\x89PNG\r\n\x1a\n') or max(struct.unpack('>II',data[16:24]))>1024:
        print('Unavailable',table,k,r.returncode,len(data));return
    local(url).write_bytes(data)
if __name__=='__main__':
    (D/'images').mkdir(exist_ok=True)
    g=json.load(open(sys.argv[1] if len(sys.argv)>1 else D/'snapshot.json'))['globals']
    if g['BEES']!=json.load(open(D/'snapshot.json'))['globals']['BEES']:raise ValueError('Review changed bee data before replacing the cached artwork')
    with ThreadPoolExecutor(6) as ex:list(ex.map(fetch,urls(g)))
    for table in ('BEES','BEEQUIPS','REWARD_ICONS'):
        print(table,sum(local(u).exists() for t,k,u in urls(g) if t==table))
