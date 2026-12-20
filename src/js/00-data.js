
async function loadData(){
 if(window.HIVE_DATA)return window.HIVE_DATA;
 try{const r=await fetch('data/combos.json');if(r.ok){const d=await r.json();try{const k=await fetch('data/rankings.json');if(k.ok)d.rankings=await k.json()}catch(e){}return d}}catch(e){}
 return new Promise(done=>{const box=document.createElement('div');box.id='dataload';
  box.innerHTML='<div><h2>Choose combos.json</h2><p>Browsers can’t read <code>data/combos.json</code> when the page is opened as a file. Either choose it here, or run <code>python3 -m http.server</code> in this folder and open <code>http://localhost:8000</code>.</p><input type="file" accept=".json"></div>';
  box.querySelector('input').onchange=e=>e.target.files[0].text().then(t=>{box.remove();done(JSON.parse(t))});document.body.append(box)})}
(async()=>{
const D=await loadData();
