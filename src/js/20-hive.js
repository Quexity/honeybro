let H=Array(50).fill(0),F=Array(50).fill(0),wish=[],blist={},srcOn=false,painting=false,held=null,A=null,editing=false,sel=null;
try{const s=JSON.parse(localStorage.getItem('hive'));if(s&&s.H.length===50){H=s.H;A=s.A;F=s.F||F;wish=s.wish||wish;blist=s.blist||blist;srcOn=!!s.src}}catch(e){}
cards.forEach((e,i)=>e.dataset.i=i);
[...document.getElementById('key').children].forEach((s,i)=>s.dataset.bee=Object.keys(D.bees)[i]);
const $=id=>document.getElementById(id),off=c=>(c+1)%2;
const slot=(r,c)=>{const l=(r-off(c))/2;return c>=0&&c<5&&Number.isInteger(l)&&l>=0&&l<10?l*5+c:-1};
const pos=n=>[2*Math.floor(n/5)+off(n%5),n%5];
const shapes=D.combos.map(c=>{const a=[];c.matrix.forEach((r,i)=>r.forEach((k,j)=>k&&a.push([i,j,k])));return a.map(([i,j,k])=>[i-a[0][0],j-a[0][1],k])});
const order=[...Array(50).keys()].sort((a,b)=>pos(b)[0]-pos(a)[0]||a-b);
const size=()=>A.filter(Boolean).length;
function resize(v){
 v=Math.min(50,Math.max(25,Math.round(v)||size()));
 for(const n of order){if(size()>=v)break;A[n]=1}
 const rev=[...order].reverse();
 for(const n of [...rev.filter(n=>!H[n]),...rev]){if(size()<=v)break;A[n]=0;H[n]=0}
 sel=null}
if(!A||A.length!==50){A=Array(50).fill(0);H.forEach((k,n)=>k&&(A[n]=1));if(!size())A.fill(1);resize(size())}
function draw(){
 $('hive').innerHTML='<svg width="244" viewBox="0 0 244 550">'+H.map((k,n)=>{if(!A[n]&&!editing)return '';const [r,c]=pos(n),x=32+c*45,y=28+r*26,b=D.bees[k];
  return `<polygon data-n="${n}" class="${b?b.rarity:'empty'}" ${b?'stroke="#222"':''} ${F[n]?'fill-opacity=".55"':''} stroke-width="${editing&&sel===n?6:2}" ${A[n]?'':'style="fill:none;stroke-dasharray:4;pointer-events:all"'} points="${x-30},${y} ${x-15},${y-26} ${x+15},${y-26} ${x+30},${y} ${x+15},${y+26} ${x-15},${y+26}"/>`+(b?`<text data-name="${k}" x="${x}" y="${y+4}" text-anchor="middle" style="font-size:10px">${b.name}</text><image data-img="${k}" href="${b.image}" x="${x-19}" y="${y-19}" width="38" height="38" pointer-events="none"/>`:'')}).join('')+'</svg>';
 const res=evaluate(H);
 $('boosts').innerHTML=`<h2>Active boosts (${res.on.length})</h2>`+(res.on.map(i=>`<p><b>${D.combos[i].name}</b><br>${fx(D.combos[i])}</p>`).join('')||'No combos formed yet.')+(res.off.length?`<p><small>Formed but not counted (shared bee): ${res.off.map(i=>D.combos[i].name).join(', ')}</small></p>`:'');
 outline(res);
 const c={};H.forEach((k,n)=>k&&!F[n]&&(c[k]=(c[k]||0)+1));
 $('mine').innerHTML=Object.keys(c).map(k=>`<span class="chip ${D.bees[k].rarity}" style="background:var(--c)">${c[k]}× ${D.bees[k].name}</span>`).join('')||'<small class="muted">Add bees to your hive and they appear here.</small>';
 $('count').value=size();
 try{localStorage.setItem('hive',JSON.stringify({H,A,F,wish,blist,src:$("src")?$("src").checked:srcOn}))}catch(e){}
}
function unmark(){document.querySelectorAll('#hive .hl,#hive .bad').forEach(p=>p.classList.remove('hl','bad'))}
function preview(e){
 unmark();
 const t=document.elementFromPoint(e.clientX,e.clientY),n=t&&t.dataset?t.dataset.n:null;
 if(!held||n==null)return;
 const [r,c]=pos(+n),to=held.cells.map(([dr,dc])=>slot(r+dr,c+dc)),fits=to.every(m=>m>=0&&A[m]);
 to.forEach(m=>m>=0&&document.querySelector(`#hive [data-n="${m}"]`).classList.add(fits?'hl':'bad'))}
const HUE=['#ff2d55','#007aff','#00a651','#af52de','#ff7a00','#00a8b5','#8b5a00','#d000a0'];
