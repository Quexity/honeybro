function hive(c){let p='',W=0;c.matrix.forEach((r,i)=>r.forEach((k,j)=>{if(!k)return;const x=34+j*48,y=30+i*28,b=D.bees[k];W=Math.max(W,x+34);
const v=[[x-32,y],[x-16,y-28],[x+16,y-28],[x+32,y],[x+16,y+28],[x-16,y+28]];
p+=`<polygon data-k="${k}" data-r="${i}" data-c="${j}" class="${b.rarity}" stroke="#777" points="${v.join(' ')}"/><text data-name="${k}" x="${x}" y="${y+4}" text-anchor="middle">${b.name}</text><image data-img="${k}" href="${b.image}" x="${x-20}" y="${y-20}" width="40" height="40" pointer-events="none"/>`}));
return `<svg width="${W}" viewBox="0 0 ${W} ${c.matrix.length*28+32}">${p}</svg>`}
const fx=c=>c.effects.map(e=>'[Hive Bonus] '+e).join('<br>');
const rankLine=c=>{const t=['red','blue','white'].map(k=>{const r=((D.rankings||{})[k]||[]).indexOf(c.id);return r>=0?k[0].toUpperCase()+k.slice(1)+' #'+(r+1):''}).filter(Boolean);return t.length?`<small>${t.join(' · ')}</small>`:''};
const cards=D.combos.map(c=>{const e=document.createElement('div');e.className='c';
e.innerHTML=`<h2>${c.name}</h2><div>${fx(c)}</div>${c.mutation?`<small>☢ Requires ${c.mutation} Mutation</small>`:''}${rankLine(c)}${hive(c)}`;
e.dataset.s=[c.id,c.name,...c.effects,c.mutation||'',...c.matrix.flat().filter(k=>k).map(k=>D.bees[k].name)].join(' ').toLowerCase();g.append(e);return e});
document.getElementById('dl').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download='hive-combos.json';a.click()};
function f(){let n=0;cards.forEach(e=>{e.hidden=!e.dataset.s.includes(q.value.toLowerCase());n+=!e.hidden});document.getElementById('n').textContent=n+' of '+cards.length+' combos'}
q.oninput=f;f();
for(const [id,b] of Object.entries(D.bees)){const s=document.createElement('span');s.className=b.rarity;s.style.cssText='background:var(--c);color:#111;padding:3px 8px;border-radius:5px';s.textContent=id+'  '+b.name;document.getElementById('key').append(s)}

const ids=Object.keys(D.bees).map(Number);
