"""Validate a mixante globals export and stage reviewable, structured changes."""
import csv,hashlib,json,re,sys
from pathlib import Path
from rankings import reviewed
D=Path(__file__).resolve().parents[1]/'data'
def read(file): return json.loads(Path(file).read_text())
def write(file,data):
    tmp=file.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    tmp.replace(file)
def check(ok,msg):
    if not ok: raise ValueError(msg)
def shape(c):
    cells=sorted((s['c'],2*s['r']+(s['c']%2==0),s['bee'],s['gifted']) for s in c['slots'])
    return [(x-cells[0][0],y-cells[0][1],b,g) for x,y,b,g in cells]
def effect(line):
    m=re.fullmatch(r'([+x-])([\d.]+)(%?) (.+)',line)
    rec={'raw':line,'op':'trigger' if re.search(' grants | lob| chance | spawn',line) else 'unknown','confidence':'conditional'}
    if m and ' per ' not in line.lower():
        stat=m[4]
        rec.update(op='multiply' if m[1]=='x' else 'capDelta' if stat.startswith('Max ') else 'add',
           amount=float(m[2])*(-1 if m[1]=='-' else 1),unit=m[3] or m[1],stat=stat,confidence='literal')
    return rec
def parse(src):
    g=src['globals']
    bees=g['BEES']
    combos={}
    for c in g['COMBOS']:
        i=c['id']
        check(re.fullmatch('HC[0-9]+',i) and i not in combos and c['name'].strip('" ') and c['effect'].strip(),i)
        check(c.get('mutation') in [None,'Energy','Gather Amount','Ability Rate','Critical Chance','Instant Conversion','Attack','Movespeed','Convert Rate'],i)
        check(type(c['level']) is int and c['level']>=1 and c['reward']['Type'] and c['reward']['Amount']>0,i)
        seen=set(); events=set()
        for s in c['slots']:
            b=s['bee']; x=s['c']; r=s['r']
            check(b in bees and type(s['gifted']) is bool and type(x)==type(r)==int and 1<=x<=5 and 1<=r<=10,i)
            if bees[b]['rarity']=='Event':
                check(b not in events,i);events.add(b)
            seen.add((x,2*r+(x%2==0)))
        check(len(seen)==len(c['slots'])>0,i)
        todo=[min(seen)]
        while todo:
            x,y=todo.pop()
            if (x,y) not in seen: continue
            seen.remove((x,y));todo.extend([(x,y-2),(x,y+2),(x-1,y-1),(x-1,y+1),(x+1,y+1),(x+1,y-1)])
        check(not seen,i+' disconnected')
        combos[i]={**c,'name':c['name'].strip('"'),'lines':[effect(t) for t in c['effect'].splitlines()]}
    check(combos and bees and g['BEEQUIPS'],'Missing tables')
    for name,item in g['BEEQUIPS'].items():
        check(item['lvl']>=1 and item['limit']>=1 and isinstance(item['stats'],list),name)
        for s in item['stats']:check(s['stat'] and (s.get('fixed') or min(s['min'],s['max'])<=s['val']<=max(s['min'],s['max'])),name)
    return combos
def diff(old,new):
    a,b=parse(old),parse(new); changes={}
    for k in sorted(a.keys()|b.keys()):
        if k not in a or k not in b: changes[k]='added' if k in b else 'removed'
        else:
            d={f:[a[k].get(f),b[k].get(f)] for f in a[k].keys()|b[k].keys() if (shape(a[k])!=shape(b[k]) if f=='slots' else a[k].get(f)!=b[k].get(f))}
            if d:changes[k]=d
    for key in ['FR_COMBOS','BEEQUIPS','BEES','REWARD_ICONS']:
        if old['globals'].get(key)!=new['globals'].get(key): changes[key]=[old['globals'].get(key),new['globals'].get(key)]
    return changes
def generate():
    src=read(D/'snapshot.json'); c=parse(src); g=src['globals']
    ratings={i:{} for i in c}
    for row in reviewed(D/'Hive_Overall.csv', c):
        i=row['ID']; col=row['Hive']
        check(col in ['Red','White','Blue'] and col not in ratings[i],i)
        ratings[i][col]={k:float(row[k]) for k in ('Ability','Size','Synergy','Overall','Overall_rank','Swaps','Ability_rank')}
        ratings[i][col]['note']=row['Assessment']
    check(all(len(a)==3 for a in ratings.values()),'Missing ratings')
    srcHash=hashlib.sha256((D/'snapshot.json').read_bytes()).hexdigest()
    check((D/'reviewed.txt').read_text().strip()==srcHash,'Snapshot changed. Review ratings and approve checksum before building.')
    bees={k:{'rarity':b['rarity'],'fc':b['fc'],'color':{'243,73,45':'Red','59,142,209':'Blue'}.get(b['fc'],'Colorless')} for k,b in g['BEES'].items()}
    gifts=read(D/'gifted.json')
    points=read(D/'gifted-ratings.json')
    check(gifts.keys()==points.keys()==bees.keys(),'Gifted species mismatch')
    for name,row in points.items():
        check(set(row)=={'Blue','Red','White'} and all(type(x)==int and 0<=x<=36 for x in row.values()),name)
    producers=read(D/'producers.json')
    skills=[k for group in producers.values() for k in group]
    check(len(skills)==len(set(skills)) and all(b=='*All' or b.lstrip('*') in bees for group in producers.values() for row in group.values() for b in row),'Invalid ability source')
    check(all(r['stat'] in skills for item in g['BEEQUIPS'].values() for r in item['stats'] if r['kind']=='ability'),'Unmapped beequip ability')
    return dict(producers=producers,version='2026-12-20',reviewDate=src['scrapedAt'][:10],hash=srcHash,bees=bees,combos=list(c.values()),gear=g['BEEQUIPS'],gift=gifts,giftRatings=points,legacy=read(D/'legacy.json'),ratings=ratings)
if __name__=='__main__':
    raw=read(sys.argv[1])
    new={k:raw[k] for k in ['globals','scrapedAt','url']}
    delta=diff(read(D/'snapshot.json'),new)
    write(D/'pending.json',new)
    write(D/'review.json',dict(changes=delta,needsReview=list(delta),checksum=hashlib.sha256((D/'pending.json').read_bytes()).hexdigest()))
    print('Staged only. Review data/review.json.',len(delta),'changes.')
