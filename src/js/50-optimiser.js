const WORKERS=4,STEPS={fill:20000,build:20000,reorder:4500};   // fixed, so the same request always gives the same result
function request(){
 return {version:1,mode:document.querySelector('[name=how]:checked').value,slots:A.map(Number),hive:[...H],auto:[...F],
  priorities:[...wish],ownedEvents:[...document.querySelectorAll('[data-own]:checked')].map(e=>+e.dataset.own),colour:$('col').value,buildList:blist,includeMutation:$('mut').checked,
  active:shown.map(p=>({combo:p.i,cells:p.m})),seed:1}}
function applyResult(r){
 H=r.hive;F=r.auto;pref=(r.picked||[]).map(p=>p.combo+':'+p.cells.join());release();draw();$('status').textContent=r.status}
function optimise(req){   // the search lives in src/worker.js; several copies run in parallel and the best result wins
 const url=URL.createObjectURL(new Blob([document.getElementById('worker-src').textContent],{type:'text/javascript'}));
 const jobs=Array.from({length:WORKERS},(_,j)=>new Promise((resolve,reject)=>{
  const w=new Worker(url);
  w.onmessage=e=>{w.terminate();resolve(e.data)};
  w.onerror=e=>{w.terminate();reject(new Error(e.message||'The optimiser failed to start.'))};
  w.postMessage({req,db:D,seed:req.seed+j,steps:STEPS[req.mode]})}));
 return Promise.all(jobs).finally(()=>URL.revokeObjectURL(url)).then(outs=>{
  const bad=outs.find(o=>o.error);if(bad)throw new Error(bad.error);
  const best=outs.reduce((a,b)=>b.score>a.score?b:a);   // the first of equals wins
  return {...best.result,version:D.version}})}
async function arrange(){
 $('go').disabled=true;$('status').textContent='Arranging\u2026';
 try{applyResult(await optimise(request()))}catch(e){$('status').textContent=e.message}
 $('go').disabled=false}
