const events=ids.filter(k=>D.bees[k].rarity==='event');
$('own').innerHTML=events.map(k=>`<div><label><input type="checkbox" checked data-own="${k}"> ${D.bees[k].name}</label></div>`).join('');
$('cn').innerHTML=D.combos.map(c=>`<option value="${c.name}">`).join('');
const mine=()=>{const c={};H.forEach((k,n)=>k&&!F[n]&&(c[k]=(c[k]||0)+1));return c};
const gname=k=>D.bees[k].name+' ('+D.bees[k].gift+')';
const isGift=t=>typeof t==='string';
function values(){   // your priorities first, then the chosen colour's ranking, then everything else
 const on=$('gtog').checked&&!$('mode').checked,mine=wish.filter(t=>on||!isGift(t)),idx={};D.combos.forEach((c,i)=>idx[c.id]=i);
 const ranked=((D.rankings||{})[$('col').value]||[]).map(id=>idx[id]).filter(i=>i!==undefined&&!mine.includes(i)),v=D.combos.map(()=>.05);
 [...mine,...ranked].forEach((t,r)=>{if(!isGift(t))v[t]=.05+.8**r});return v}
function wishes(){$('gtog').checked=wish.some(isGift);const off=$('mode').checked;
 $('wish').innerHTML=wish.map(t=>`<li data-i="${t}" tabindex="0"${isGift(t)&&off?' class="dim" title="Not used when reordering"':''}><span aria-hidden="true">⠿</span><span class="name">${isGift(t)?'★ Gifted '+D.bees[t.slice(1)].name+' <small>'+D.bees[t.slice(1)].gift+'</small>':D.combos[t].name}</span><button data-x="${t}" aria-label="Remove">✕</button></li>`).join('');draw()}
let drag=null;
const tok=s=>s[0]==='g'?s:+s;
const order_=()=>{wish=[...$('wish').children].map(li=>tok(li.dataset.i));wishes()};
$('wish').addEventListener('pointerdown',e=>{const li=e.target.closest('li');if(!li||e.target.closest('button'))return;e.preventDefault();drag=li;li.classList.add('dragging')});
addEventListener('pointermove',e=>{if(!drag)return;const t=document.elementFromPoint(e.clientX,e.clientY),li=t&&t.closest('#wish li');
 if(li&&li!==drag){const down=drag.compareDocumentPosition(li)&Node.DOCUMENT_POSITION_FOLLOWING;$('wish').insertBefore(drag,down?li.nextSibling:li)}});
const drop=()=>{if(drag){drag=null;order_()}};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
$('wish').addEventListener('keydown',e=>{const li=e.target.closest('li'),up=e.key==='ArrowUp';if(!li||(!up&&e.key!=='ArrowDown'))return;e.preventDefault();
 const other=up?li.previousElementSibling:li.nextElementSibling;if(!other)return;const i=li.dataset.i;$('wish').insertBefore(li,up?other:other.nextSibling);order_();$('wish').querySelector(`[data-i="${i}"]`).focus()});
$('cn').innerHTML=[...D.combos.map(c=>`<option value="${c.name}">`),...ids.map(k=>`<option value="★ ${gname(k)}">`)].join('');
$('add').onclick=()=>{const raw=$('cq').value.trim(),v=raw.replace(/^★\s*/,'').toLowerCase(),k=ids.find(k=>gname(k).toLowerCase()===v)||ids.find(k=>D.bees[k].name.toLowerCase()===v&&raw.startsWith('★')),i=D.combos.findIndex(c=>c.name.toLowerCase()===v);
 const t=(raw.startsWith('★')||i<0)&&k?'g'+k:i>=0?i:null;
 if(t===null||wish.includes(t)){$('status').textContent='Pick a combo or ★ gifted ability from the suggestions that isn’t already listed.';return}
 wish.push(t);$('cq').value='';wishes()};
$('wish').onclick=e=>{if(!e.target.dataset.x)return;wish=wish.filter(t=>t!==tok(e.target.dataset.x));wishes()};
