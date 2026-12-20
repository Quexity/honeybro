function outline(res){
 shown=res.pick;$('tip').hidden=true;
 const svg=$('hive').firstChild,at=n=>{const [r,c]=pos(n);return [32+c*45,28+r*26]};
 let paths='';const used={};
 shown.forEach((p,x)=>{let e='';p.m.forEach(n=>{const [cx,cy]=at(n),v=[[-30,0],[-15,-26],[15,-26],[30,0],[15,26],[-15,26]].map(([a,b])=>[cx+a*.9,cy+b*.9]),[r,c]=pos(n);
   [[-2,0,1,2],[2,0,4,5],[-1,1,2,3],[1,1,3,4],[-1,-1,0,1],[1,-1,5,0]].forEach(([dr,dc,s,t])=>{const m=slot(r+dr,c+dc);if(m<0||!p.m.includes(m))e+=`M${v[s]}L${v[t]}`})});
  paths+=`<path data-o="${x}" d="${e}" fill="none" stroke="${HUE[x%8]}" stroke-width="3.5" stroke-linecap="round" pointer-events="none"/>`});
 svg.insertAdjacentHTML('beforeend',paths);
 shown.forEach(p=>{const alt=res.f.filter(q=>q.i!==p.i&&!res.on.includes(q.i)&&overlap(p,q));if(!alt.length)return;
  const top=p.m.map(at).sort((a,b)=>a[1]-b[1])[0];let y=top[1]-24;while(used[top[0]+','+y])y+=16;used[top[0]+','+y]=1;
  const q=alt[alt.length-1],b=document.createElement('button');b.textContent='⇄ '+D.combos[q.i].name;b.title='Switch from '+D.combos[p.i].name;
  b.style.left=Math.min(Math.max(top[0],55),190)+'px';b.style.top=Math.max(y,8)+'px';
  b.onclick=()=>{pref=pref.filter(k=>k!==key(q)&&k!==key(p));pref.push(key(q));release();draw()};$('hive').append(b)})}
addEventListener('pointermove',e=>{
 const n=e.target.dataset?e.target.dataset.n:null,x=n==null||held?-1:shown.findIndex(p=>p.m.includes(+n)),tip=$('tip');
 document.querySelectorAll('#hive [data-o]').forEach(o=>o.setAttribute('stroke-width',+o.dataset.o===x?7:3.5));
 tip.hidden=x<0;if(x<0)return;
 const c=D.combos[shown[x].i];tip.innerHTML=`<b class="tname">“${c.name}”</b><div class="bonus">${fx(c)}</div>${c.mutation?`<small>☢ Requires ${c.mutation} Mutation</small>`:''}`;
 tip.style.left=Math.max(4,e.clientX-230)+'px';tip.style.top=e.clientY+14+'px'});
function release(){if(held&&held.sticky)$('msg').textContent='';$('drop').hidden=true;held=null;painting=false;document.querySelectorAll('#key .picked').forEach(s=>s.classList.remove('picked'));$('ghost').hidden=true;unmark()}
function place(n){
 const [r,c]=pos(n),to=held.cells.map(([dr,dc,k])=>[slot(r+dr,c+dc),k]);
 if(to.some(([m])=>m<0||!A[m])){$('msg').textContent=held.name+" doesn't fit there.";return}
 if(held.from!=null){H[held.from]=0;F[held.from]=0}
 to.forEach(([m,k])=>{H[m]=k;F[m]=0});if(held.sticky){$('msg').textContent='Placing '+held.name+'. Tap or drag across slots, then press Done placing.';draw()}else{$('msg').textContent='Placed '+held.name+'.';release();draw()}}
function move(e){const g=$('ghost');g.style.left=e.clientX+12+'px';g.style.top=e.clientY+12+'px'}
addEventListener('pointerdown',e=>{
 const t=e.target,d=t.dataset||{};
 if(editing){if(d.n!=null){e.preventDefault();const n=+d.n;
   if(A[n])sel=sel===n?null:n;else if(sel!=null){A[n]=1;A[sel]=0;H[n]=H[sel];H[sel]=0;F[n]=F[sel];F[sel]=0;sel=null}draw()}return}
 if(d.n!=null&&held){if(held.sticky){e.preventDefault();painting=true;place(+d.n)}return}
 if(d.bee&&held&&held.sticky&&held.cells[0][2]===+d.bee){e.preventDefault();release();return}
 let item=null;
 if(d.bee)item={name:D.bees[d.bee].name,cells:[[0,0,+d.bee]],sticky:true};
 else if(d.n!=null&&H[d.n])item={name:D.bees[H[d.n]].name,cells:[[0,0,H[d.n]]],from:+d.n};
 else if(d.r!=null&&t.closest('.c')){const i=t.closest('.c').dataset.i,a=shapes[i],f=a[0],m=D.combos[i].matrix;let r0=m.findIndex(r=>r.some(k=>k)),c0=m[r0].findIndex(k=>k);
  const ar=+d.r-r0,ac=+d.c-c0;item={name:D.combos[i].name,cells:a.map(([r,c,k])=>[r-ar,c-ac,k])}}
 if(!item)return;
 e.preventDefault();release();held=item;if(item.sticky)t.classList.add('picked');$('drop').hidden=!item.sticky;held.x=e.clientX;held.y=e.clientY;
 $('ghost').textContent=item.name;$('ghost').hidden=false;move(e)});
addEventListener('pointermove',e=>{if(!held)return;move(e);preview(e);
 if(painting){const t=document.elementFromPoint(e.clientX,e.clientY),n=t&&t.dataset?t.dataset.n:null;if(n!=null&&H[+n]!==held.cells[0][2])place(+n)}});
addEventListener('pointerup',e=>{
 if(painting){painting=false;return}
 if(!held)return;
 const t=document.elementFromPoint(e.clientX,e.clientY),n=t&&t.dataset?t.dataset.n:null;
 if(n==null)return;
 if(held.from===+n){if(Math.hypot(e.clientX-held.x,e.clientY-held.y)<6){H[n]=0;release();draw()}else release();return}
 place(+n)});
addEventListener('pointercancel',release);
addEventListener('keydown',e=>e.key==='Escape'&&release());
$('clear').onclick=()=>{H.fill(0);F.fill(0);release();draw()};
$('drop').onclick=release;
