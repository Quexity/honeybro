const narrow=()=>innerWidth<=1000,keyHome=document.createComment('key');$('key').before(keyHome);
let steps=[],at=0,frame=0;
const events_=$('own').parentElement,hivePanel=$('hive').closest('aside');
const placeStep=text=>({place:true,title:'Add only the bees you 100% need',text,els:()=>narrow()?[$('key'),$('hive')]:[$('key'),hivePanel],done:'Done'});
const HOW='Click or tap a bee in the list, then tap or drag across hive slots to place lots at once. You can also drag one bee straight onto a slot. ';
const PRI=(events)=>({title:events?'Priorities and event bees':'Priorities',text:'Choose your hive colour. Then search for combos or ★ gifted abilities and add them, then drag to rank them with your favourite at the top. These go ahead of the built-in colour ranking.'+(events?' Untick any event bees you don’t have.':''),els:()=>events?[$('col').closest('p'),$('prefs'),events_]:[$('col').closest('p'),$('prefs')],open:events?events_:null,done:'Done'});
const GO={title:'Arrange!',text:'Press the big button and wait.',els:()=>[$('go')]};
const BUILD=[{title:'Your bee list',text:'Search for a bee, press Add, then set <b>Required</b>: how many must be in the hive. Drag the second slider past it for <b>Preferred</b> bees you’d like if there’s room left after the best combos. Every bee here is treated as gifted.',els:()=>[$('autob')],done:'Done'},PRI(true),GO];
const FILL=[placeStep(HOW+'Add only the bees you 100% want, such as gifted bees or your Tadpole and Buoyant count.'),PRI(true),GO];
const REORDER=[placeStep(HOW+'Place the bees you want rearranged into combos.'),PRI(false),GO];
function card(title,text,buttons){$('ttitle').textContent=title;$('ttext').innerHTML=text;$('tbtns').replaceChildren(...buttons.map(([label,fn,main])=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(main)b.className='primary';return b}));$('card').hidden=$('shade').hidden=false;document.body.classList.add('touring')}
function restore(){document.body.classList.remove('narrow-place');keyHome.after($('key'))}
function end(){cancelAnimationFrame(frame);release();restore();steps=[];$('card').hidden=$('shade').hidden=true;document.body.classList.remove('touring')}
function center(){$('shade').style.clipPath='none';const c=$('card');c.style.left=(innerWidth-c.offsetWidth)/2+'px';c.style.top=Math.max(8,(innerHeight-c.offsetHeight)/2)+'px'}
function intro(){end();card('What would you like to do?','<p><b>Build for me</b>: list the bees you want and it builds the hive.</p><p><b>Fill my hive</b>: keep the bees you’ve placed and fill the rest.</p><p><b>Reorder</b>: rearrange the bees you’ve placed into more combos.</p>',[['Build for me',()=>{setHow('build');run(BUILD)},1],['Fill my hive',()=>{setHow('fill');run(FILL)},1],['Reorder',()=>{setHow('reorder');run(REORDER)},1],['Just browse',skip]]);center()}
const panels=[...document.querySelectorAll('.wrap>aside')].map(a=>{const name=a.classList.contains('auto')?'arrange':'hive',b=document.createElement('button');b.className='hider';a.prepend(b);
 const set=hidden=>{a.classList.toggle('min',hidden);b.textContent=(hidden?'Show ':'Hide ')+name;b.setAttribute('aria-expanded',!hidden);try{localStorage.setItem('hide-'+name,hidden?'1':'')}catch(e){}};
 b.onclick=()=>{release();set(!a.classList.contains('min'))};let was=false;try{was=!!localStorage.getItem('hide-'+name)}catch(e){}set(was);return set});
function run(list){panels.forEach(set=>set(false));steps=list;at=0;show()}
function show(){
 cancelAnimationFrame(frame);release();restore();const s=steps[at];
 if(s.open)s.open.open=true;
 if(s.place&&narrow()){$('hive').before($('key'));document.body.classList.add('narrow-place')}
 card(s.title,s.text,[...(s.done?[[s.done,()=>{if(++at<steps.length)show();else end()},1]]:[]),['Skip tutorial',skip]]);
 const first=s.els()[0];first.scrollIntoView({block:narrow()?'start':'nearest'});
 follow()}
function follow(){
 const W=innerWidth,H_=innerHeight,c=$('card'),cw=c.offsetWidth,ch=c.offsetHeight;
 const boxes=steps[at].els().map(e=>{const r=e.getBoundingClientRect();return {l:r.left-6,t:r.top-6,r:r.right+6,b:r.bottom+6}});
 $('shade').style.clipPath=`path(evenodd,"M0 0H${W}V${H_}H0Z${boxes.map(q=>`M${q.l} ${q.t}H${q.r}V${q.b}H${q.l}Z`).join('')}")`;
 const f=boxes[0],spots=[[f.r+10,f.t],[8,H_-ch-8],[W-cw-8,H_-ch-8],[(W-cw)/2,H_-ch-8],[8,8],[(W-cw)/2,8]].map(([x,y])=>[Math.max(8,Math.min(x,W-cw-8)),Math.max(8,Math.min(y,H_-ch-8))]);
 const cover=([x,y])=>boxes.reduce((s,q)=>s+Math.max(0,Math.min(x+cw,q.r)-Math.max(x,q.l))*Math.max(0,Math.min(y+ch,q.b)-Math.max(y,q.t)),0);
 const best=spots.reduce((a,b)=>cover(b)<cover(a)?b:a);c.style.left=best[0]+'px';c.style.top=best[1]+'px';
 frame=requestAnimationFrame(follow)}
$('go').addEventListener('click',()=>steps.length&&end());
function skip(){end()}
$('replay').onclick=intro;
intro();
