function about(){const how=document.querySelector('[name=how]:checked').value;
 $('about').textContent={build:'List the bees you want and how many. It builds the whole hive.',fill:'Keeps the bees you’ve placed and fills the rest with the best combos.',reorder:'Keeps your active combos in place and rearranges your other bees into new ones.'}[how];
 $('go').textContent={build:'Build my hive',fill:'Fill my hive',reorder:'Reorder my bees'}[how]}
$('go').onclick=arrange;
$('mut').onchange=draw;
$('count').onchange=e=>{resize(+e.target.value);release();draw()};
$('edit').onclick=()=>{editing=!editing;sel=null;release();
 $('edit').textContent=editing?'Done':'Edit shape';
 $('msg').textContent=editing?'Tap a slot, then tap a dashed space to move it there.':'Shape saved.';draw()};
const N=[[-2,0],[2,0],[-1,1],[1,1],[-1,-1],[1,-1]];
const P=[];shapes.forEach((s,i)=>{for(let n=0;n<50;n++){const [r,c]=pos(n),m=s.map(([dr,dc])=>slot(r+dr,c+dc));if(m.every(x=>x>=0))P.push({i,m,k:s.map(a=>a[2])})}});
let pref=[],shown=[];
const key=p=>p.i+':'+p.m.join(),overlap=(a,b)=>a.m.some(m=>b.m.includes(m));
function evaluate(H){
 const f=P.filter(p=>(!D.combos[p.i].mutation||$('mut').checked)&&p.m.every((m,j)=>H[m]===p.k[j]));
 const rank=p=>pref.indexOf(key(p))+1;
 const V=values();f.sort((a,b)=>rank(b)-rank(a)||V[b.i]-V[a.i]);
 const pick=[],on=new Set();
 for(const p of f){if(on.has(p.i))continue;if(pick.every(q=>!overlap(p,q))){pick.push(p);on.add(p.i)}}
 let total=0;
 return {pick,f,on:[...on],off:[...new Set(f.map(p=>p.i))].filter(i=>!on.has(i)),total}
}


