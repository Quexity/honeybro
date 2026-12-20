const css=document.head.appendChild(document.createElement('style')).sheet;
for(const [k,b] of Object.entries(D.bees)){const im=new Image();im.onload=()=>{
 css.insertRule(`[data-img="${k}"]{display:inline}`);css.insertRule(`[data-name="${k}"]{display:none}`);
 const i=document.createElement('img');i.src=b.image;i.alt='';document.querySelector(`#key [data-bee="${k}"]`).append(i)};im.src=b.image}
wishes();
const beeMax=k=>events.includes(+k)?1:25;
function saveB(){draw()}
function renderBl(){
 $('bl').innerHTML=Object.entries(blist).map(([k,[R,Pp]])=>`<div class="bee" data-k="${k}"><div class="bh"><b>${D.bees[k].name}</b><button data-rm aria-label="Remove ${D.bees[k].name}">✕</button></div>
 <label>Required: <output>${R}</output><input type="range" min="0" max="${beeMax(k)}" value="${R}" data-req aria-label="Required ${D.bees[k].name}"></label>
 <label>Preferred up to: <output>${Pp}</output><input type="range" min="${R}" max="${beeMax(k)}" value="${Pp}" data-pref aria-label="Preferred ${D.bees[k].name}"></label></div>`).join('')||'<small class="muted">No bees yet. Add some above.</small>';
 $('bn').innerHTML=ids.filter(k=>!blist[k]).map(k=>`<option value="${D.bees[k].name}">`).join('')}
$('bl').addEventListener('input',e=>{const box=e.target.closest('.bee');if(!box)return;const k=box.dataset.k,r=box.querySelector('[data-req]'),q=box.querySelector('[data-pref]');
 blist[k][0]=+r.value;q.min=r.value;if(+q.value<+r.value)q.value=r.value;blist[k][1]=+q.value;
 box.querySelectorAll('output')[0].textContent=r.value;box.querySelectorAll('output')[1].textContent=q.value;saveB()});
$('bl').addEventListener('click',e=>{const box=e.target.closest('.bee');if(!box||!e.target.hasAttribute('data-rm'))return;delete blist[box.dataset.k];renderBl();saveB()});
$('badd').onclick=()=>{const v=$('bq').value.trim().toLowerCase(),k=ids.find(k=>D.bees[k].name.toLowerCase()===v&&!blist[k]);
 if(!k){$('status').textContent='Pick a bee name from the suggestions that isn’t already listed.';return}blist[k]=[1,1];$('bq').value='';renderBl();saveB()};
function setHow(v){$('src').checked=v==='build';$('mode').checked=v==='reorder';document.querySelector(`[name=how][value=${v}]`).checked=true;
 $('fromhive').hidden=v==='build';$('autob').hidden=v!=='build';about();wishes()}
document.querySelectorAll('[name=how]').forEach(r=>r.onchange=()=>setHow(r.value));
renderBl();setHow(srcOn?'build':'fill');
