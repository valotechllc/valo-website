{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app'),au=$('#au');
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const by=id=>LETTERS.find(l=>l.id===id);
const day=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
const ic={x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3 6.5 12l9 9 2-2-7-7 7-7z"/></svg>',s:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9zm12.5-.8v7.6a4.4 4.4 0 0 0 0-7.6zm0-4.2v2.2a6.2 6.2 0 0 1 0 11.6V20a8.3 8.3 0 0 0 0-16z"/></svg>'};

/* ---------- saved progress ----------
   Every number only ever goes up, so two devices merge by taking the larger one.
   kid = {id,name,face, L:{letter:0-5}, W:{letter:misses}, A:{"112:1":1 heard, 2 by heart}, T:{"date:L|G|Q":1}} */
const KEY='bustan-v1';let S={kids:{},cur:null,gone:{}},db=null,busy={},again={};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const me=()=>S.kids[S.cur];
const max=(a={},b={})=>{const o={...a};for(const k in b)o[k]=Math.max(+o[k]||0,+b[k]||0);return o};
// An early version saved "by heart" for ayah 4 as "112:31" (index 3 with a 1 after it). Move those to the right ayah.
const mend=A=>{const o={};for(const k in A){const m=k.match(/^(\d+):(\d)1$/),q=m?m[1]+':'+(+m[2]+1):k;o[q]=Math.max(o[q]||0,+A[k]||0)}return o};
// P is the profile {at,name,full,face,color,photo}. Unlike progress it can change both ways, so the newest one wins whole.
const merge=(a,b)=>{const P=(b.P?.at||0)>(a.P?.at||0)?b.P:a.P||{};return {id:a.id,P:{...P},name:String(P.name||a.name||b.name||'').slice(0,16),face:P.face||a.face||b.face,L:max(a.L,b.L),W:max(a.W,b.W),A:mend(max(a.A,b.A)),T:max(a.T,b.T),V:max(a.V,b.V),B:max(a.B,b.B),G:max(a.G,b.G),C:max(a.C,b.C),R:max(a.R,b.R)}};
const fresh=(id,name,face)=>({id,name,face,L:{},W:{},A:{},T:{},V:{},B:{},G:{},C:{},R:{},P:{}});
for(const id in S.kids){S.kids[id]={...fresh(id,'',''),...S.kids[id]};S.kids[id].A=mend(S.kids[id].A)} // progress saved by an earlier version still loads
const isTeen=(k=me())=>(k.G.teen||0)>(k.G.young||0),setAge=(k,t)=>{k.G[t?'teen':'young']=Date.now()};
async function push(id){
  if(!db||!S.kids[id])return;if(busy[id]){again[id]=1;return}busy[id]=1;
  try{await db.doc('kids/'+id).set(JSON.parse(JSON.stringify(S.kids[id])))}catch(e){console.warn('not synced',e)}
  busy[id]=0;if(again[id]){again[id]=0;push(id)}
}
let timer;const save=()=>{local();const id=S.cur;famMark(id);clearTimeout(timer);timer=setTimeout(()=>push(id),800)};
(async()=>{try{
  db=await window.claude?.use?.('db')||null;if(!db)return;
  db.collection('kids').onSnapshot(s=>{
    const first=!Object.keys(S.kids).length;
    s.docs.forEach(d=>{const v=d.data();if(!v||S.gone[d.id])return;const r={...fresh(d.id,'',''),...v,id:d.id};
      const m=S.kids[d.id]?merge(S.kids[d.id],r):merge(r,r);S.kids[d.id]=m;});
    S.sent??={};if(!s.metadata?.fromCache)Object.keys(S.kids).forEach(id=>{const d=s.docs.find(x=>x.id===id);
      if(d)S.sent[id]=1;else if(S.sent[id]){delete S.kids[id];if(S.cur===id){S.cur=null;people()}return} // removed on another device
      if(!d||(S.kids[id].P.at||0)>(d.data().P?.at||0)||['L','W','A','T','V','B','G','C','R'].some(k=>Object.keys(S.kids[id][k]).some(n=>(S.kids[id][k][n]||0)>((d.data()[k]||{})[n]||0))))setTimeout(()=>push(id),500)});
    local();if(first&&Object.keys(S.kids).length&&!$('#nm')?.value)people();
  },e=>console.warn(e));
}catch(e){console.warn(e)}})();
const learn=(id,n=1)=>{const k=me();k.L[id]=Math.min(5,(k.L[id]||0)+n);save()};
const meet=id=>{const k=me();k.L[id]=Math.max(1,k.L[id]||0);save()};
const tick=t=>{me().T[day()+':'+t]=1;save()};
const lv=id=>me().L[id]||0;

/* ---------- family dashboard ----------
   Only in the installed app, and only after a grown-up types the family code. Sends first name, picture choice, color and progress.
   Photos and full names stay on the device. What could not be sent is kept in S.famd and tried again. */
const FAM=window.BUSTAN_FAMILY||'';let famT,famBusy=false;
const famKid=k=>({id:k.id,name:k.name,face:k.face,color:k.P.color||'green',pat:k.P.at||0,L:k.L,W:k.W,A:k.A,T:k.T,V:k.V,B:k.B,C:k.C,R:k.R});
const famMark=id=>{if(!FAM||!S.fam||!id)return;(S.famd??={})[id]=1;local();clearTimeout(famT);famT=setTimeout(famSend,6000)};
async function famPost(code,ids){const r=await fetch(FAM+'/api/push',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,kids:ids.map(i=>famKid(S.kids[i]))})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.e||'It could not connect. Try again.'),{s:r.status})}
async function famSend(){
  if(!FAM||!S.fam||S.famx||famBusy)return;const ids=Object.keys(S.famd||{}).filter(i=>S.kids[i]);if(!ids.length)return;
  famBusy=true;S.famd={};let ok=false;
  try{await famPost(S.fam,ids);S.fama=Date.now();S.famx=0;ok=true}catch(e){ids.forEach(i=>S.famd[i]=1);if(e.s===403)S.famx=1;console.warn('dashboard not updated',e.message)}
  famBusy=false;local();if(ok&&Object.keys(S.famd).length)famT=setTimeout(famSend,6000);
}
addEventListener('online',()=>famSend());document.addEventListener('visibilitychange',()=>famSend());setTimeout(famSend,2000);
// Finds the code inside a pasted message such as "Family code: ABCDE-FGHJK".
const famCode=t=>{t=String(t).toUpperCase();const m=t.match(/(?:^|[^A-Z0-9])([A-HJKMNP-Z2-9]{5})[-\u2010-\u2015]([A-HJKMNP-Z2-9]{5})(?![A-Z0-9])/);return m?m[1]+'-'+m[2]:t.replace(/[^A-Z0-9-]/g,'')};
function famBox(){if(!FAM)return '';const n=Object.keys(S.kids).length;
  return `<h2>Family dashboard</h2>${S.fam?`<p style="margin:8px 0">${S.famx?'The family code has changed. Disconnect, then type the new code.':`Connected. ${Object.keys(S.famd||{}).length?'New progress will be sent when there is internet.':'Progress is up to date.'}`}</p><p style="margin:0 0 20px"><button class="b" id="fx">Disconnect this device</button></p>`
  :`<p style="margin:8px 0">Type the family code to show ${n===1?'this learner':`all ${n} learners`} on the family dashboard. It sends first names and progress, not photos or full names.</p><p class="lab"><label for="fc">Family code</label></p><input id="fc" maxlength="300" autocomplete="off" autocapitalize="characters" spellcheck="false"><p style="margin:12px 0 0"><button class="b" id="fj">Connect</button></p>`}<p class="note" id="fm" role="status" hidden></p><br>`}
function famOn(){if(!FAM)return;const say=t=>{const e=$('#fm');if(e){e.hidden=!t;e.textContent=t}};
  on('#fx',()=>{S.fam='';S.famd={};S.famx=0;local();adults()});
  on('#fj',async()=>{const c=famCode($('#fc').value),n=c.replace(/[^A-Z0-9]/g,'').length;if(!n)return say('Type the family code first.');
    if(n!==10)return say(`The family code has 10 letters and numbers. This has ${n}.`);$('#fc').value=c;say('Connecting…');
    try{await famPost(c,Object.keys(S.kids));S.fam=c;S.famd={};S.famx=0;S.fama=Date.now();local();if($('#fc'))adults()}catch(e){say(e.s?e.message:'No connection. Check the internet and try again.')}})}

/* ---------- profile picture and color ---------- */
const COLORS={green:'#14603a',blue:'#1b5fa8',teal:'#0b6b78',purple:'#6b3fa0',red:'#b32640',orange:'#a84600',pink:'#a92c69',grey:'#3a454d'};
const tint=k=>COLORS[k?.P.color]||COLORS.green;
const src=k=>{const c=S.ph?.[k.id],id=k.P.photo;return c&&(c.id===id||c.only&&!id)?c.d:/^[\w-]{8,64}$/.test(id||'')?'/_blob/'+id:''}; // this device's copy first, then the stored one
const pic=(k,z=40)=>{const u=src(k);return `<span class="av" style="width:${z}px;height:${z}px;font-size:${z*.62}px;border-color:${tint(k)}">${u?`<img src="${esc(u)}" alt="" data-e="${esc(k.face)}">`:esc(k.face)}</span>`};
document.addEventListener('error',e=>{const t=e.target;if(t.matches?.('.av img'))t.replaceWith(t.dataset.e)},true);
let as=null;const asReady=(async()=>{try{as=await window.claude?.use?.('assets')||null}catch{}return as})();

/* ---------- sound ---------- */
let run=0; // bumping this cancels whatever is playing or waiting
const stop=()=>{run++;au.pause()};
function play(src,mine){ // resolves true when it ends; false if cancelled or it failed
  return new Promise(res=>{const my=mine??++run;let seen=-1,idle=0;
    const yes=()=>end(true),no=()=>end(false);
    const end=v=>{clearInterval(t);au.removeEventListener('ended',yes);au.removeEventListener('error',no);res(v&&my===run)};
    const t=setInterval(()=>{if(my!==run)return no();idle=au.currentTime===seen?idle+1:0;seen=au.currentTime;if(idle>80)no()},120); // about 10 s with no progress
    au.src=src;au.addEventListener('ended',yes);au.addEventListener('error',no);au.play().catch(()=>{if(my===run)no()})});
}
const sayL=id=>play(`audio/l/${id}.mp3`),sayW=id=>play(`audio/w/${id}.mp3`);
let ac;const blip=(f,f2,t=.13)=>{try{ac??=new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(.16,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(ac.destination);o.start();o.stop(n+t)}catch{}};
const good=()=>blip(380,900),bad=()=>blip(240,150);

/* ---------- drawing ---------- */
const HUE=['#d92f4b','#ff8a3c','#ffc531','#f06fa8','#8a5bd6','#fff','#e2485f'];
function plant(l,n){
  const c=HUE[l.bed],st=n?`<path d="M50 108V${n<3?78:58}" stroke="#1c7a3c" stroke-width="6" stroke-linecap="round"/><path d="M50 98c-4-16-20-18-28-14 4 12 16 18 28 14zM50 92c4-14 18-18 28-12-4 12-16 16-28 12z" fill="#2f9e54"/>`:'<path d="M30 109q20-18 40 0z" fill="#6b4023"/>';
  const fl=n>=5?[0,45,90,135,180,225,270,315].map(a=>`<ellipse cx="50" cy="17" rx="13" ry="17" fill="${c}" stroke="#0002" transform="rotate(${a} 50 38)"/>`).join('')+'<circle cx="50" cy="38" r="21" fill="#fff6d2"/>'
   :n>=3?`<path d="M22 42Q18 14 34 10q6 8 16-4 10 12 16 4 16 4 12 32-4 22-28 22T22 42z" fill="${c}"/><circle cx="50" cy="38" r="20" fill="#fff6d2"/>`
   :`<rect x="25" y="${n?22:42}" width="50" height="42" rx="10" fill="#fff6d2" stroke="#8a5533" stroke-width="3"/>${n?'':'<path d="M50 84v24" stroke="#8a5533" stroke-width="6"/>'}`;
  return `<svg viewBox="0 0 100 110" aria-hidden="true">${st}${fl}<text x="50" y="${n>=3?47:n?51:71}" text-anchor="middle" font-family="Naskh,serif" font-weight="600" font-size="29" fill="#12352d">${l.ch}</text></svg>`;
}
const SCENE=`<svg viewBox="0 0 760 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<circle cx="560" cy="88" r="46" fill="#ffc531"/><g fill="#fff" opacity=".85"><path d="M250 130q4-24 28-22 12-26 40-14 26-6 30 20 22 0 20 18H250z"/><path d="M430 180q2-16 20-15 9-18 28-9 20-2 20 24h-68z"/></g>
<path d="M0 290Q150 205 330 275T760 240V420H0z" fill="#8fd3a0"/>
<g><path d="M330 300v-52h110v52z" fill="#fff"/><path d="M345 248q-8-40 40-62 48 22 40 62z" fill="#16a0b5"/><path d="M385 186q26 14 40 62h-22q0-40-18-62z" fill="#0e7f92"/><path d="M385 187v-14" stroke="#ffc531" stroke-width="4"/><path d="M390 160a9 9 0 1 0 4 12 8 8 0 0 1-4-12z" fill="#ffc531"/><path d="M455 300V190h22v110z" fill="#f3f6ee"/><path d="M466 300V190h11v110z" fill="#d4e2d8"/><path d="M451 190h30l-15-32z" fill="#16a0b5"/><path d="M371 300v-22q14-20 28 0v22z" fill="#14603a"/><path d="M341 290v-16q8-12 16 0v16zM413 290v-16q8-12 16 0v16z" fill="#bfe6ee"/></g>
<path d="M0 330Q200 262 420 312T760 290V420H0z" fill="#53b56b"/>
<g id="palm"><path d="M253 372q8-50-3-98" stroke="#8a5533" stroke-width="13" fill="none"/><path d="M256 372q8-50-3-98" stroke="#6b4023" stroke-width="5" fill="none"/><g fill="#1c7a3c"><path d="M250 278q-40-34-72 8 38-16 72-8zM250 278q-50-4-56 44 24-34 56-44zM250 278q36-36 72 4-38-14-72-4zM250 278q48 0 54 44-24-32-54-44z"/><path d="M250 278q-18-46-56-38 34 10 56 38zM250 278q14-46 54-40-32 10-54 40z" fill="#2f9e54"/></g><circle cx="244" cy="284" r="6" fill="#d92f4b"/><circle cx="256" cy="286" r="6" fill="#d92f4b"/></g><use href="#palm" x="285" y="12"/>
<path d="M0 378Q240 336 470 368T760 356V420H0z" fill="#2f9e54"/>
${[[205,392,'#d92f4b'],[290,402,'#ffc531'],[330,384,'#fff'],[452,400,'#f06fa8'],[500,384,'#ffc531'],[560,404,'#d92f4b'],[120,404,'#fff'],[640,388,'#fff']].map(([x,y,c])=>`<g fill="${c}"><circle cx="${x-6}" cy="${y}" r="6"/><circle cx="${x+6}" cy="${y}" r="6"/><circle cx="${x}" cy="${y-6}" r="6"/><circle cx="${x}" cy="${y+6}" r="6"/></g><circle cx="${x}" cy="${y}" r="4" fill="#8a5533"/>`).join('')}</svg>`;

/* ---------- moving between screens ---------- */
let back=null,cleanup=null,where=null;
function show(html,tab,b){$$('.pet').forEach(p=>p.remove());cleanup?.();cleanup=null;stop();app.innerHTML=html;back=b;where=tab;$('#nav').hidden=!me()||!tab;document.body.style.setProperty('--mine',tint(me()));$$('#nav button').forEach(x=>x.classList.toggle('on',x.dataset.go===tab));scrollTo(0,0)}
const top=(t,x='')=>`<div class="top"><button class="x" data-back aria-label="Back">${ic.x}</button><h2>${t}</h2>${x}</div>`;
app.addEventListener('click',e=>{if(e.target.closest('[data-back]'))back?.()});
$('#nav').addEventListener('click',e=>{const g=e.target.dataset.go;g==='home'?home():g==='quran'?quran():g&&gate()});
const on=(s,f,r=app)=>$$(s,r).forEach(b=>b.addEventListener('click',e=>f(b,e)));

/* ---------- who is learning ---------- */
function people(add){
  const ks=Object.values(S.kids);if(add||!ks.length)return edit(null,ks.length?()=>people():null);
  show(`<div class="w"><h1>Who is learning?</h1><div class="who2">${ks.map(k=>`<button data-k="${esc(k.id)}" style="background:${tint(k)}">${pic(k,96)}<b>${esc(k.name)}</b></button>`).join('')}</div><p style="margin-top:18px"><button class="b" id="new">Add a learner</button></p></div>`);
  on('[data-k]',b=>{S.cur=b.dataset.k;local();home()});on('#new',()=>people(1));
}
function profile(){
  const k=me(),days=new Set(Object.keys(k.T).map(t=>t.split(':')[0])).size,n=[[LETTERS.filter(l=>lv(l.id)>=5).length,'letters learned'],[qwn(),'Quran words'],[Object.values(k.A).filter(x=>x>1).length,'ayat by heart'],[Object.keys(k.C).filter(x=>certs()[x]).length,'certificates'],[days,days===1?'day of practice':'days of practice'],[k.B.race||0,'best race']];
  show(`<div class="head"><div class="w" style="text-align:center"><div style="text-align:left"><button class="x" data-back aria-label="Back" style="color:var(--ink)">${ic.x}</button></div>${pic(k,150)}<h1 style="margin-top:12px">${esc(k.name)}</h1></div></div><div class="w"><div class="stat">${n.map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join('')}</div><div class="row" style="margin-top:20px"><button class="go" id="ed">Edit profile</button><button class="b" id="cs">Certificates</button><button class="b" id="sw">Switch learner</button><button class="b" id="bk">Save my progress</button></div></div>`,'home',home);
  on('#ed',()=>edit(k.id,profile));on('#cs',shelf);on('#sw',()=>people());on('#bk',()=>backup(profile));
}
function edit(id,b){
  const old=S.kids[id],P=old?{name:old.name,face:old.face,full:'',color:'green',photo:'',...old.P}:{name:'',full:'',color:Object.keys(COLORS)[Object.keys(S.kids).length%8],photo:'',face:FACES[Object.keys(S.kids).length%12]};
  let teen=old&&(old.G.teen||old.G.young)?isTeen(old):null,im=null,z=1,cx=.5,cy=.5,gone=false,busy=false;const had=old?src(old):'';
  show(`<div class="w">${b?top(old?'Edit profile':'Add a learner'):'<h1>Bustan</h1><p class="soft" style="margin:6px 0 16px">An Arabic garden. Who is learning first?</p>'}
  <div class="pe"><canvas id="pc" width="400" height="400" aria-label="Profile picture"></canvas><div><label class="b file" for="pf">${had?'Change photo':'Add a photo'}</label><input type="file" id="pf" accept="image/jpeg,image/png,image/webp"><button class="b" id="pr" style="margin-top:8px">Remove photo</button></div></div>
  <div id="pz" hidden><p class="soft">Drag the photo to center the face.</p><label for="zz">Zoom</label><input type="range" id="zz" min="1" max="4" step="0.02" value="1"></div>
  <p class="lab"><label for="nm">First name or nickname</label></p><input id="nm" maxlength="16" autocomplete="off">
  <p class="lab"><label for="fn">Full name for certificates (optional)</label></p><input id="fn" maxlength="40" autocomplete="off">
  <p class="lab">Age</p><div class="row"><button class="b" data-t="0">Under 13</button><button class="b" data-t="1">13 and up</button></div>
  <p class="lab">Favorite color</p><div class="cols">${Object.entries(COLORS).map(([n,c])=>`<button data-c="${n}" style="background:${c}" aria-label="${n}"></button>`).join('')}</div>
  <p class="lab">Picture to use without a photo</p><div class="faces">${FACES.map(f=>`<button data-f="${f}">${f}</button>`).join('')}</div>
  <button class="go" id="ok" style="width:100%">${old?'Save':'Start'}</button><p class="note" id="need" role="status" hidden></p>${Object.keys(S.kids).length?'':'<p style="margin-top:18px"><button class="b" id="rs">Restore from a backup</button></p>'}</div>`,null,b);on('#rs',()=>backup(()=>people()));
  $('#nm').value=P.name;$('#fn').value=P.full;const say=t=>{const e=$('#need');if(e){e.hidden=!t;e.textContent=t}};
  const cv=$('#pc'),x=cv.getContext('2d');
  const draw=()=>{x.fillStyle=COLORS[P.color]||COLORS.green;x.fillRect(0,0,400,400);
    if(im){const w=im.naturalWidth,h=im.naturalHeight,q=Math.min(w,h)/z;cx=Math.min(1-q/2/w,Math.max(q/2/w,cx));cy=Math.min(1-q/2/h,Math.max(q/2/h,cy));x.drawImage(im,cx*w-q/2,cy*h-q/2,q,q,0,0,400,400)}
    else{x.font='230px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(P.face,200,215)}
    $('#pr').hidden=!im;$('#pz').hidden=!im||im.kept;cv.style.touchAction=im&&!im.kept?'none':'auto';
    $$('[data-t]').forEach(e=>e.classList.toggle('on',teen!==null&&(e.dataset.t==='1')===teen));$$('[data-c]').forEach(e=>e.classList.toggle('on',e.dataset.c===P.color));$$('[data-f]').forEach(e=>e.classList.toggle('on',e.dataset.f===P.face))};
  draw();
  const load=(u,kept)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{i.kept=kept;ok(i)};i.onerror=no;i.src=u});
  if(had)load(had,true).then(i=>{if(!im&&!gone&&cv.isConnected){im=i;draw()}}).catch(()=>{});
  $('#pf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f);
    try{im=await load(u);z=1;cx=.5;cy=im.naturalHeight>im.naturalWidth?.4:.5;$('#zz').value=1;gone=false;say('');draw()}catch{say('That file could not be opened as a photo. Try a JPEG or PNG.')}setTimeout(()=>URL.revokeObjectURL(u),2000)};
  on('#pr',()=>{im=null;gone=true;draw()});$('#zz').oninput=e=>{z=+e.target.value;draw()};
  let at=null;cv.onpointerdown=e=>{if(!im||im.kept)return;at=[e.clientX,e.clientY];try{cv.setPointerCapture(e.pointerId)}catch{}};
  cv.onpointermove=e=>{if(!at||!im)return;const q=Math.min(im.naturalWidth,im.naturalHeight)/z/cv.clientWidth;cx-=(e.clientX-at[0])*q/im.naturalWidth;cy-=(e.clientY-at[1])*q/im.naturalHeight;at=[e.clientX,e.clientY];draw()};cv.onpointerup=cv.onpointercancel=()=>at=null;
  on('[data-t]',e=>{teen=e.dataset.t==='1';say('');draw()});on('[data-c]',e=>{P.color=e.dataset.c;draw()});on('[data-f]',e=>{P.face=e.dataset.f;draw()});
  const ok=async()=>{if(busy)return;const n=$('#nm').value.trim();if(!n){say('Type a name first.');$('#nm').focus();return}if(teen===null){say('Choose an age group.');return}
    busy=true;const kid=id||'k'+Date.now().toString(36);P.name=n;P.full=$('#fn').value.trim();S.ph??={};let drop='',warn='';
    if(im&&!im.kept){say('Saving the photo…');const d=cv.toDataURL('image/jpeg',.85);const a=as||await Promise.race([asReady,wait(8000)]);let up='';
      if(a)try{up=(await a.upload(new Blob([Uint8Array.from(atob(d.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/jpeg'}))).id}catch(e){console.warn(e)}
      drop=P.photo;P.photo=up;S.ph[kid]={d,id:up,only:!up};if(!up)warn='The photo is saved on this device only.'}
    else if(gone){drop=P.photo;P.photo='';delete S.ph[kid]}
    const k=S.kids[kid]??=fresh(kid,n,P.face);k.name=n;k.face=P.face;k.P={at:Date.now(),name:n,full:P.full,face:P.face,color:P.color,photo:P.photo};
    if(!old||isTeen(k)!==teen||!(k.G.teen||k.G.young))setAge(k,teen);S.cur=old?S.cur:kid;local();push(kid);famMark(kid);
    if(drop&&as)as.delete(drop).catch(()=>{});
    if(warn){say(warn);await wait(1800)}
    if(cv.isConnected)old&&b?b():home()};
  on('#ok',ok);
}

/* ---------- backup ----------
   One text file with every learner on this device. Restoring merges: the higher number wins, so it never lowers anyone's progress. */
const backupDue=()=>{const last=S.bk||0,d=new Set(Object.values(S.kids).flatMap(k=>Object.keys(k.T).map(t=>t.split(':')[0]))).size;return d>=3&&Date.now()-last>14*864e5};
const backupText=()=>JSON.stringify({app:'bustan',v:1,made:Date.now(),kids:S.kids,ph:S.ph||{}});
function readBackup(t){ // throws on anything that is not a Bustan backup; keeps only the fields and types the app uses
  const o=JSON.parse(t);if(o?.app!=='bustan'||typeof o.kids!=='object'||!o.kids)throw Error('not a backup');
  const nums=m=>{const q={};for(const k of Object.keys(m||{}))if(/^[\w:-]{1,24}$/.test(k)&&k!=='__proto__'&&Number.isFinite(m[k])&&m[k]>=0)q[k]=m[k];return q},str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
  const kids=[],ph={};
  for(const id of Object.keys(o.kids)){const k=o.kids[id];if(!/^\w{1,24}$/.test(id)||id==='__proto__'||!k||typeof k.name!=='string'||!k.name)continue;const P=k.P||{};
    const face=FACES.includes(k.face)?k.face:FACES[0],out=fresh(id,str(k.name,16),face);for(const f of['L','W','A','T','V','B','G','C','R'])out[f]=nums(k[f]);
    out.P=P.at>0?{at:+P.at,name:str(P.name,16)||out.name,full:str(P.full,40),face:FACES.includes(P.face)?P.face:face,color:COLORS[P.color]?P.color:'green',photo:str(P.photo,64)}:{};kids.push(out);
    const c=o.ph?.[id];if(typeof c?.d==='string'&&c.d.length<4e5&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.d))ph[id]={d:c.d,id:str(c.id,64),only:!!c.only}}
  if(!kids.length)throw Error('empty');return{kids,ph,made:+o.made||0};
}
function applyBackup(b){S.ph??={};S.sent??={};
  for(const k of b.kids){const cur=S.kids[k.id],newer=!cur||(k.P.at||0)>(cur.P.at||0);S.kids[k.id]=cur?merge(cur,k):merge(k,k);famMark(k.id);if(b.ph[k.id]&&(newer||!S.ph[k.id]&&S.kids[k.id].P.photo===k.P.photo))S.ph[k.id]=b.ph[k.id];delete S.gone[k.id];delete S.sent[k.id];push(k.id)}
  if(!me())S.cur=b.kids[0].id;local()}
function backup(b=home){
  const n=Object.keys(S.kids).length,when=t=>new Date(t).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});let found=null;
  show(`<div class="w">${top('Backup')}${n?`<h3>Save</h3><p style="margin:6px 0 12px">Makes one small file with ${n===1?'the learner':`all ${n} learners`} on this device: progress, certificates and photos.</p><button class="go" id="bs" style="width:100%">Save my progress</button><p class="soft" id="bl" style="margin-top:12px">${S.bk?'Last saved '+when(S.bk)+'.':'Not saved yet.'}</p><p class="note">Keep the file somewhere other than this device, such as iCloud, Google Drive or an email to yourself. It holds names and photos, so keep it private.</p>`:''}
  <h3 style="margin-top:26px">Restore</h3><p style="margin:6px 0 12px">Choose a backup file. It adds to what is here and never lowers anyone’s progress.</p><label class="b file" for="pf">Choose a backup file</label><input type="file" id="pf" accept=".txt,.json,text/plain,application/json"><div id="bf"></div><p class="note" id="bm" role="status" hidden></p></div>`,null,b);
  const say=t=>{const e=$('#bm');if(e){e.hidden=!t;e.textContent=t;if(t)e.scrollIntoView({block:'nearest'})}};
  on('#bs',async()=>{if(!dl)return say('Saving is not available here.');const d=new Date(),f=`Bustan backup ${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.txt`;
    try{await dl.save({filename:f,data:new Blob([backupText()],{type:'text/plain'})});S.bk=Date.now();local();$('#bl')&&($('#bl').textContent='Last saved '+when(S.bk)+'.');say(`Saved as “${f}”.`)}catch(e){console.warn(e);say('It was not saved. Tap to try again.')}});
  $('#pf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say('');$('#bf').innerHTML='';
    try{if(f.size>5e6)throw Error('big');found=readBackup(await f.text())}catch(x){console.warn(x);return say('That is not a Bustan backup file. Nothing was changed.')}
    $('#bf').innerHTML=`<div class="note"><b>${found.made?'Saved '+when(found.made):'Backup'}</b>${found.kids.map(k=>`<div class="lb"><span>${esc(k.name)}</span><span>${LETTERS.filter(l=>k.L[l.id]>=5).length} letters, ${Object.keys(k.C).length} certificates</span></div>`).join('')}<button class="go" id="br" style="width:100%;margin-top:14px">Restore</button></div>`;
    on('#br',()=>{applyBackup(found);const c=found.kids.length;$('#bf').innerHTML='';people();const p=document.createElement('p');p.className='note';p.setAttribute('role','status');p.textContent=c===1?'Restored 1 learner.':`Restored ${c} learners.`;$('.w',app).append(p)})};
}

/* ---------- garden ---------- */
/* Lessons open in order. A lesson is finished when its certificate is earned, which takes PASSES good tries.
   Whatever a learner had already met or finished stays open, and a grown-up can open everything. */
const PASSES=2,free=(k=me())=>(k.G.open||0)>(k.G.order||0),got=k=>!!me().C[k];
const bedOpen=b=>b===0||free()||got('L'+(b-1))||got('L'+b)||BEDS[b].every(l=>lv(l.id)>0);
const nextBed=()=>{const b=BEDS.findIndex((_,b)=>!got('L'+b));return b<0?Math.random()*7|0:b};
const STAGE={join:['L1','Finish letters 5 to 8 first'],marks:['join','Finish Join letters first'],read:['marks','Finish Vowel marks first'],qw:['read','Finish Read words first'],race:['L1','Finish letters 5 to 8 first']};
const stageOpen=g=>free()||got(STAGE[g][0])||got(g)||g==='qw'&&Object.keys(me().V).length>0||g==='race'&&me().B.race>0;
const sDone=s=>got('s'+s.n),sOpen=s=>{const i=QURAN.indexOf(s);return i===0||free()||sDone(s)||sDone(QURAN[i-1])||heart(s)>0};
const known=()=>LETTERS.filter(l=>lv(l.id)>0);
const nextSura=()=>QURAN.find(s=>!sDone(s))||QURAN[Math.random()*QURAN.length|0];
const lock='<svg class="lk" viewBox="0 0 24 24" aria-label="Locked"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z"/></svg>';
function plan(){ // the three steps for today
  const k=me(),b=nextBed(),left=BEDS.some((_,b)=>!got('L'+b)),su=nextSura();
  const up=[['join','Join letters',joinGame],['marks','Vowel marks',marks],['read','Read words',readGame]].find(x=>!got(x[0]));
  const learn=left?[BEDS[b].map(l=>l.ch).join(' '),()=>lesson(b),1]:up&&stageOpen(up[0])?[up[1],up[2]]:['Quran words',qwords];
  const games=[['Find it',()=>quiz(b)],['Pairs',()=>pairs(b)],...[['race','60-second race',race],['join','Join letters',joinGame],['read','Read words',readGame]].filter(x=>stageOpen(x[0])).map(x=>x.slice(1))];
  const g=games[(new Date().getDate()+Object.keys(k.T).length)%games.length];
  return [['L','Learn',...learn],['G','Play',...g],['Q','Surah',SURAS[su.n][0],()=>sura(su.n)]];
}
function home(){
  const k=me();if(!k)return people();if(!k.G.teen&&!k.G.young)return askAge();
  sweep();
  const d=day(),done=t=>k.T[d+':'+t],teen=isTeen(),blooms=LETTERS.filter(l=>lv(l.id)>=5).length,n=known().length,vw=Object.values(k.V).filter(x=>x>=3).length;
  const st=plan(),nx=st.find(x=>!done(x[0])),ks=Object.values(S.kids).sort((a,b)=>(b.B.race||0)-(a.B.race||0));
  const stage=[['join','Join letters','Build a word from its letters'],['marks','Vowel marks','a, i and u'],['read','Read words','Read it, then pick the meaning'],['qw','Quran words',`${vw} of ${QWORDS.length} learned`],['race','60-second race',k.B.race?`Your best: ${k.B.race}`:'How many letters in a minute?']];
  const steps=`<h2 style="margin-bottom:10px">${nx?'Today':'All done today. Masha’Allah!'}</h2><div class="steps">${st.map(x=>`<button data-s="${x[0]}" class="${done(x[0])?'done':''}">${done(x[0])?'Done: ':''}${x[1]}<small ${x[4]?'class="ar" style="font-size:20px"':''}>${x[2]}</small></button>`).join('')}</div>`;
  const go=`<button class="go" id="go">${nx?(teen?'Continue':'Go!'):'Keep going'}</button>`,who=`<button class="who" id="who">${pic(k,44)}${esc(k.name)}</button>`;
  show(`${teen?`<div class="head"><div class="w"><div class="row" style="justify-content:space-between;color:var(--ink)">${who}</div><p class="ar" style="font-size:min(15vw,72px);white-space:nowrap;line-height:1.6;margin:0;max-width:none;text-align:center">${(BEDS[nextBed()]||BEDS[0]).map(l=>l.ch).join(' ')}</p><div style="text-align:center">${go}</div></div></div>`:`<div class="scene">${SCENE}<div class="w">${who}${go}</div></div>`}
  <div class="w">${steps}
  <h2>${teen?'1. The alphabet':'Your garden'}</h2><p class="soft">${blooms} of 28 letters learned. Arabic goes from right to left.${BEDS.every((_,i)=>bedOpen(i))?'':` Pass each set ${PASSES} times to open the next one.`}</p>
  ${teen?`<div class="sets">${BEDS.map((ls,i)=>`<button data-b="${i}" class="ar" ${bedOpen(i)?'':'disabled'} aria-label="Letters ${ls.map(l=>l.name).join(', ')}${bedOpen(i)?'':', locked'}">${ls.map(l=>`<span class="${lv(l.id)>=5?'g5':lv(l.id)?'g1':''}">${l.ch}</span>`).join('')}</button>`).join('')}</div>`
   :BEDS.map((ls,i)=>`<button class="bed" data-b="${i}" ${bedOpen(i)?'':'disabled'} aria-label="Letters ${ls.map(l=>l.name).join(', ')}${bedOpen(i)?'':', locked'}"><span class="p">${ls.map(l=>plant(l,lv(l.id))).join('')}</span></button>`).join('')}
  ${blooms<28?'<p style="margin:14px 0 26px"><button class="b" id="check">I know some already: check me</button></p>':'<br>'}
  <h2>${teen?'2. Reading':'Start reading'}</h2>${stage.map(x=>`<button class="sura" data-g="${x[0]}" ${stageOpen(x[0])?'':'disabled'}><span><b style="font-size:20px">${x[1]}</b><br><span class="soft">${stageOpen(x[0])?x[2]+(got(x[0])?'. Finished':(k.R[x[0]]?`. Passed ${k.R[x[0]]} of ${PASSES}`:'')):STAGE[x[0]][1]}</span></span>${stageOpen(x[0])?'':lock}</button>`).join('')}
  <p style="margin-top:26px"><button class="b" id="cs" style="width:100%;min-height:60px">Certificates: ${Object.keys(k.C).filter(x=>certs()[x]).length} of ${Object.keys(certs()).length}</button></p>
  ${backupDue()?`<p class="note">${S.bk?'It has been over two weeks since the last backup.':'Progress is only saved on this device.'} <button class="b" id="bk" style="display:block;margin-top:10px;background:var(--bg)">Save my progress</button></p>`:''}
  ${ks.length>1&&ks[0].B.race?`<h2 style="margin:26px 0 6px">Family race board</h2>${ks.map(x=>`<div class="lb"><span style="display:flex;align-items:center;gap:10px">${pic(x,40)}${esc(x.name)}</span><b>${x.B.race||0}</b></div>`).join('')}`:''}</div>`,'home');
  on('#go',()=>nx?nx[3]():(stageOpen('race')?race():quiz(nextBed())));on('[data-s]',x=>st.find(y=>y[0]===x.dataset.s)[3]());on('[data-b]',x=>bed(+x.dataset.b));on('#who',profile);on('#check',check);on('#cs',shelf);on('#bk',()=>backup());
  const G={join:joinGame,marks,read:readGame,qw:qwords,race};on('[data-g]',x=>G[x.dataset.g]());
}
function askAge(){show(`<div class="w"><h1>How old is ${esc(me().name)}?</h1><p style="margin:12px 0" class="soft">This changes the look and the games. You can change it later under Grown-ups.</p><div class="row"><button class="go" data-t="0">Under 13</button><button class="go" data-t="1">13 and up</button></div></div>`);on('[data-t]',b=>{setAge(me(),b.dataset.t==='1');save();home()})}
function bed(b){
  const gs=[['Meet the letters','Hear them and see them',lesson],['Find it','Listen and choose',quiz],['Pairs','Letter and picture',pairs],['Trace','Go over each letter',b=>trace(b)],...(isTeen()?[]:[['Balloons','Pop the right letter',balloons]])];
  show(`<div class="w">${top('Letters '+(b*4+1)+' to '+(b*4+4))}<p style="margin-bottom:12px">${got('L'+b)?'Finished. Come back any time to repeat it.':`Pass Find it ${PASSES} times to finish. Passed ${me().R['L'+b]||0} of ${PASSES}.`}</p><div class="four">${BEDS[b].map(l=>`<button class="ar" data-l="${l.id}" aria-label="${l.name}">${l.ch}</button>`).join('')}</div><div class="games">${gs.map(g=>`<button>${g[0]}<small>${g[1]}</small></button>`).join('')}</div></div>`,'home',home);
  on('[data-l]',x=>{sayL(x.dataset.l);x.classList.remove('pop');x.offsetWidth;x.classList.add('pop')});
  $$('.games button').forEach((x,i)=>x.onclick=()=>gs[i][2](b));
}
function forms(l){const z='\u200d',nj=NOJOIN.has(l.id);return[['Start',nj?l.ch:l.ch+z],['Middle',nj?z+l.ch:z+l.ch+z],['End',z+l.ch]]}
function lesson(b,i=0){
  if(i===0&&b>0&&!BEDS[b].some(l=>lv(l.id))){const old=known().sort((x,y)=>(me().W[y.id]||0)-(me().W[x.id]||0));
    if(old.length>=4)return quiz(b-1,{list:mix([...BEDS[b-1].filter(l=>lv(l.id)),...old.filter(l=>l.bed!==b-1).slice(0,3)]),end:()=>{meet(BEDS[b][0].id);lesson(b)}})}
  if(i>3){tick('L');return quiz(b)}
  const l=BEDS[b][i];meet(l.id);
  show(`<div class="w">${top(l.name,`<span class="soft">${i+1} of 4</span>`)}<button class="big pop" id="L" aria-label="Hear ${l.name}"><span class="ar">${l.ch}</span></button>
  <button class="pic" id="W"><i>${l.pic}</i><span><b>${l.en}</b><br><span class="soft">Tap to hear</span></span><span class="ar">${l.word}</span></button>
  <p style="margin-bottom:6px">Its shape in a word${NOJOIN.has(l.id)?' (it never joins the letter after it)':''}</p><div class="forms">${forms(l).map(([n,c])=>`<div><span class="ar">${c}</span>${n}</div>`).join('')}</div>
  <button class="go" id="n" style="width:100%">${i<3?'Next letter':'Now test yourself'}</button></div>`,'home',()=>i?lesson(b,i-1):bed(b));
  on('#L',()=>sayL(l.id));on('#W',()=>sayW(l.id));on('#n',()=>lesson(b,i+1));
  (async()=>{const m=++run;if(await play(`audio/l/${l.id}.mp3`,m)){await wait(350);if(m===run)play(`audio/w/${l.id}.mp3`,m)}})();
}
function finish(msg,again,label='Play again',ce){ // ce = [certificate key, passed, what it takes, [next lesson's name, open it]]
  let note='',next=null;const k=me();
  if(ce){const c=ce[0],was=got(c),need=ce[3]?PASSES:1;
    if(ce[1]&&!was){k.R[c]=(k.R[c]||0)+1;if(k.R[c]>=need)award(c);save()}
    if(got(c)){next=ce[3];note=was?'':'Lesson finished!'}
    else if(ce[1]){note=`Passed ${k.R[c]} of ${need}. Pass it once more to finish this lesson.`;label='Repeat it now'}
    else{note=ce[2]+' to pass.';label='Try again'}}
  const has=ce&&got(ce[0]);
  show(`<div class="w end">${isTeen()?'':`<div class="pop">${plant(LETTERS[Math.random()*28|0],5)}</div>`}<h1>${ce&&!ce[1]&&!has?'Good try':'Masha’Allah!'}</h1><p>${msg}</p>${note?`<p class="note" style="max-width:420px;margin-inline:auto">${note}</p>`:''}${has?`<p style="margin-top:22px"><button class="go" id="ce" style="background:var(--sun);color:#3b2a00;box-shadow:0 5px 0 #c98f00">See my certificate</button></p>`:''}<div class="row">${next?`<button class="go" id="nx">Next: ${next[0]}</button><button class="b" id="a">${label}</button>`:`<button class="go" id="a">${label}</button>`}<button class="b" id="h">Done</button></div></div>`,'home',home);
  on('#a',again);on('#nx',()=>next[1]());on('#h',home);on('#ce',()=>certificate(ce[0]));if(!isTeen()&&!(ce&&!ce[1]))petals();good();
}
function petals(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;for(let i=0;i<26;i++){const p=document.createElement('i');p.className='pet';p.style.cssText=`left:${Math.random()*96}%;background:${HUE[i%7]};animation-duration:${2+Math.random()*2}s;animation-delay:${Math.random()*.8}s`;document.body.append(p);setTimeout(()=>p.remove(),5200)}}

/* ---------- trace ---------- */
async function trace(b,i=0,end){
  const l=BEDS[b][i];
  show(`<div class="w">${top('Trace '+l.name,`<span class="soft">${i+1} of 4</span>`)}<canvas id="c" width="440" height="440" aria-label="Trace the letter ${l.name}"></canvas><p class="soft" style="text-align:center;margin:10px 0">${'احدرسصطعكلمهو'.includes(l.ch)?'Fill the whole letter.':'Fill the whole letter. Don’t forget the dots.'}</p><div class="row" style="justify-content:center"><button class="b" id="s">Hear it</button><button class="b" id="r">Start over</button><button class="b" id="k">Skip</button></div></div>`,'home',()=>bed(b));
  const cv=$('#c'),x=cv.getContext('2d');sayL(l.id);
  const next=()=>i<3?trace(b,i+1,end):end?end():finish('All four letters done.',()=>trace(b),'Trace again');
  on('#s',()=>sayL(l.id));on('#r',()=>trace(b,i,end));on('#k',next);
  try{await document.fonts.load('600 100px Naskh',l.ch)}catch{}
  if(!cv.isConnected)return;
  const mk=()=>{const c=document.createElement('canvas');c.width=c.height=440;return c.getContext('2d')};
  const g=mk(),p=mk();let f=300;g.font=`600 ${f}px Naskh,serif`;let m=g.measureText(l.ch);
  const gw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,gh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  f*=Math.min(330/gw,330/gh);g.font=`600 ${f}px Naskh,serif`;m=g.measureText(l.ch);
  g.fillStyle=getComputedStyle(cv).color;
  g.fillText(l.ch,220-(m.actualBoundingBoxRight-m.actualBoundingBoxLeft)/2,220+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  const px=g.getImageData(0,0,440,440).data,pts=[];for(let yy=4;yy<440;yy+=9)for(let xx=4;xx<440;xx+=9)if(px[(yy*440+xx)*4+3]>200)pts.push([xx,yy,0]);
  const draw=()=>{x.clearRect(0,0,440,440);x.globalAlpha=.2;x.drawImage(g.canvas,0,0);x.globalAlpha=1;const t=mk();t.drawImage(p.canvas,0,0);t.globalCompositeOperation='destination-in';t.drawImage(g.canvas,0,0);x.drawImage(t.canvas,0,0)};draw();
  p.strokeStyle=['#d92f4b','#0e8fb0','#e07a00','#7a49c9'][i];p.lineWidth=52;p.lineCap=p.lineJoin='round';
  let last=null,done=false;const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*440/r.width,(e.clientY-r.top)*440/r.height]};
  const seg=(a,c)=>{p.beginPath();p.moveTo(...a);p.lineTo(c[0]+.01,c[1]);p.stroke();const n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/10)||1;
    for(let j=0;j<=n;j++){const X=a[0]+(c[0]-a[0])*j/n,Y=a[1]+(c[1]-a[1])*j/n;for(const q of pts)if(!q[2]&&Math.hypot(q[0]-X,q[1]-Y)<27)q[2]=1}draw();
    if(!done&&pts.filter(q=>q[2]).length>=pts.length*.96){done=true;last=null;learn(l.id);good();cv.classList.add('pop');sayL(l.id).then(()=>setTimeout(()=>cv.isConnected&&next(),500))}};
  cv.onpointerdown=e=>{if(done)return;try{cv.setPointerCapture(e.pointerId)}catch{}last=at(e);seg(last,last)};
  cv.onpointermove=e=>{if(last&&!done){const c=at(e);seg(last,c);last=c}};cv.onpointerup=cv.onpointercancel=()=>last=null;
}

/* ---------- find it ---------- */
const alike=(a,b)=>ALIKE.some(s=>s.includes(a)&&s.includes(b));
function others(l,n,b){
  const seen=LETTERS.filter(x=>x.id!==l.id&&(x.bed===b||lv(x.id)>0));
  const easy=seen.filter(x=>!alike(x.id,l.id)),pool=lv(l.id)>=4?mix(seen):[...mix(easy),...mix(seen.filter(x=>!easy.includes(x)))];
  return [...pool,...mix(LETTERS.filter(x=>x.id!==l.id&&!pool.includes(x)))].slice(0,n);
}
function quiz(b,warm){ // warm = {list,end}: a review of earlier letters before new ones
  const bedL=BEDS[b],rev=known().filter(l=>l.bed!==b).sort((x,y)=>(me().W[y.id]||0)-lv(y.id)-((me().W[x.id]||0)-lv(x.id))).slice(0,2);
  const list=warm?.list||mix([...bedL,...bedL,...rev]),n=list.length;let i=0,right=0;
  const step=()=>{
    if(i>=n){if(warm)return warm.end();tick('G');return finish(`${right} of ${n} on the first try.`,()=>quiz(b),undefined,['L'+b,right/n>=.75,`Get ${Math.ceil(n*.75)} of ${n} right first time`,b<6?[`letters ${b*4+5} to ${b*4+8}`,()=>lesson(b+1)]:['Join letters',joinGame]])}
    const l=list[i],type=(['hear','hear','first','pic','shape'])[lv(l.id)<2?0:Math.random()*5|0],cnt=lv(l.id)<3?3:4;
    const os=mix([l,...others(l,cnt-1,b)]),fm=forms(l)[Math.random()*3|0][1];let miss=0;
    const ask={hear:'Which letter do you hear?',first:'Which letter starts this word?',pic:'Which picture starts with this letter?',shape:'Which letter is hiding in this shape?'}[type];
    const hear=()=>type==='first'?sayW(l.id):sayL(l.id);
    show(`<div class="w">${top(warm?'Warm-up':'Find it',`<div class="bar" style="max-width:150px"><b style="width:${i/n*100}%"></b></div>`)}<h2 style="text-align:center;margin:8px 0 16px">${ask}</h2>
    ${type==='first'?`<p style="font-size:92px;text-align:center;line-height:1.2">${l.pic}</p>`:type==='pic'||type==='shape'?`<p class="ar" style="font-size:96px;text-align:center;line-height:1.6">${type==='pic'?l.ch:fm}</p>`:''}
    ${type==='shape'?'':`<button class="say" id="s" aria-label="Hear it again">${ic.s}</button>`}
    <div class="opts">${os.map(o=>`<button class="opt ar" data-o="${o.id}" aria-label="${type==='pic'?o.en:o.name}">${type==='pic'?`<i>${o.pic}</i>`:o.ch}</button>`).join('')}</div></div>`,'home',()=>bed(b));
    if(type!=='shape'){hear();on('#s',hear)}
    let ok=false;
    on('[data-o]',async x=>{if(ok)return;const id=x.dataset.o;
      if(id===l.id){ok=true;x.classList.add('yes','pop');good();if(!miss){right++;learn(l.id)}i++;await wait(180);const m=run+1;await(type==='pic'?sayW(l.id):sayL(l.id));if(m===run)setTimeout(()=>x.isConnected&&step(),350)}
      else{miss++;if(miss===1){me().W[l.id]=(me().W[l.id]||0)+1;save()}bad();x.classList.add('no');x.disabled=true;setTimeout(()=>x.isConnected&&!ok&&type!=='shape'&&hear(),500)}});
  };step();
}

/* ---------- balloons ---------- */
function balloons(b){
  const ls=BEDS[b];let i=0;const goals=mix([...ls,...ls]).slice(0,7);
  show(`<div class="w">${top('Balloons',`<div class="bar" style="max-width:150px"><b id="pb" style="width:0"></b></div>`)}<div class="row" style="margin-bottom:12px;flex-wrap:nowrap"><button class="say" id="s" style="width:60px;height:60px;margin:0;flex:none" aria-label="Hear it again">${ic.s}</button><h3>Pop the letter you hear</h3></div><div class="air" id="air"></div></div>`,'home',()=>bed(b));
  const air=$('#air'),H=air.clientHeight,W=air.clientWidth,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cols=mix([0,1,2,3,4,5].filter(c=>W>=500||c<4)),N=cols.length;
  const bs=cols.map((c,j)=>{const e=document.createElement('button');e.innerHTML=`<svg viewBox="0 0 84 112"><path d="M42 82q-5 14 2 28" stroke="#0005" fill="none" stroke-width="2"/><path d="M42 84C14 72 4 50 4 38a38 36 0 0 1 76 0c0 12-10 34-38 46z" fill="${['#d92f4b','#0e7fa3','#c25d00','#7a49c9','#1c7a3c','#c23a7c'][j]}"/><path d="M18 34q2-16 16-20" stroke="#fff9" stroke-width="5" fill="none" stroke-linecap="round"/></svg><span class="ar"></span>`;air.append(e);
    const o={e,x:(W/N)*(c+.5)-42,y:still?30+(j%3)*(H-150)/2:H*.15+j*H/N,v:34+Math.random()*20};e.onclick=()=>hit(o);return o});
  const put=(o,l)=>{o.l=l;$('span',o.e).textContent=l.ch;o.e.setAttribute('aria-label',l.name)};
  const deal=()=>{const g=goals[i],a=mix(bs);a.forEach((o,j)=>put(o,j===0?g:mix(ls.filter(l=>l!==g))[0]));};
  const ask=()=>sayL(goals[i].id);deal();ask();on('#s',ask);let miss=0,lock=false;
  async function hit(o){if(lock)return;const g=goals[i];
    if(o.l===g){lock=true;good();if(!miss)learn(g.id);miss=0;o.e.style.visibility='hidden';i++;$('#pb').style.width=i/7*100+'%';await wait(650);if(!air.isConnected)return;
      if(i>=7){tick('G');return finish('Seven balloons popped!',()=>balloons(b))}o.y=still?o.y:H;o.e.style.visibility='';deal();lock=false;ask()}
    else{if(!miss++){me().W[g.id]=(me().W[g.id]||0)+1;save()}bad();o.e.firstChild.classList.add('no');setTimeout(()=>{o.e.firstChild.classList.remove('no');if(air.isConnected&&!lock)ask()},450)}}
  let t0=performance.now(),raf;const loop=t=>{const dt=Math.min(.05,(t-t0)/1000);t0=t;for(const o of bs){if(!still){o.y-=o.v*dt;if(o.y<-115)o.y=H}o.e.style.transform=`translate(${o.x}px,${o.y}px)`}raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);cleanup=()=>cancelAnimationFrame(raf);
}

/* ---------- pairs ---------- */
function pairs(b){
  const cs=mix(BEDS[b].flatMap(l=>[{l,t:l.ch,a:1},{l,t:l.pic}]));let up=[],won=0,tries=0;
  show(`<div class="w">${top('Pairs')}<p style="margin-bottom:14px">Match each letter with the picture that starts with it.</p><div class="pairs">${cs.map((c,i)=>`<button data-i="${i}" class="${c.a?'ar':''}" aria-label="Card ${i+1}"></button>`).join('')}</div></div>`,'home',()=>bed(b));
  on('[data-i]',async x=>{const c=cs[x.dataset.i];if(up.length>1||x.className.match(/up|ok/))return;x.textContent=c.t;x.classList.add('up','pop');x.setAttribute('aria-label',c.a?c.l.name:c.l.en);up.push([x,c]);c.a?sayL(c.l.id):sayW(c.l.id);
    if(up.length<2)return;tries++;const[p,q]=up;await wait(900);if(!x.isConnected)return;
    if(p[1].l===q[1].l){[p,q].forEach(y=>y[0].classList.add('ok'));learn(p[1].l.id);good();up=[];if(++won===4){tick('G');setTimeout(()=>x.isConnected&&finish(`Four pairs in ${tries} turns.`,()=>pairs(b)),900)}}
    else{await wait(300);[p,q].forEach(y=>{y[0].textContent='';y[0].classList.remove('up','pop')});up=[]}});
}

/* ---------- certificates ----------
   kid.C = {key: time earned}. L0-L6 letter sets, ALL alphabet, join, marks, read, q10/q20/q34 Quran words, s<n> surah by heart */
let CERTS;const qwn=()=>QWORDS.filter(w=>(me().V[qk(w)]||0)>=3).length;
const certs=()=>CERTS??=Object.fromEntries([
  ...BEDS.map((ls,b)=>['L'+b,{t:`Letters ${b*4+1} to ${b*4+4}`,ar:ls.map(l=>l.ch).join('  '),d:`for learning the Arabic letters ${ls.slice(0,3).map(l=>l.name).join(', ')} and ${ls[3].name}`}]),
  ['ALL',{t:'The whole alphabet',ar:'ا  ب  ت … ي',d:'for learning all 28 letters of the Arabic alphabet'}],
  ['join',{t:'Joining letters',ar:'ك ت ا ب ← كتاب',d:'for joining Arabic letters into words'}],
  ['marks',{t:'Vowel marks',ar:'بَ  بِ  بُ',d:'for learning the short vowel marks: fatha, kasra and damma'}],
  ['read',{t:'Reading words',ar:'قَمَر  شَمْس  كِتَاب',d:'for reading whole words in Arabic'}],
  ...[10,20,QWORDS.length].map(n=>['q'+n,{t:n+' Quran words',ar:'كَلِمَات',d:`for learning the meaning of ${n} words from the Quran`}]),
  ...QURAN.map(s=>['s'+s.n,{t:'Surah '+SURAS[s.n][0],ar:'سورة '+s.ar,d:`for learning Surah ${SURAS[s.n][0]} by heart`}])]);
const award=k=>{const c=me().C;if(!c[k]){c[k]=Date.now();save()}if(BEDS.every((_,b)=>c['L'+b])&&!c.ALL){c.ALL=Date.now();save()}};
const sweep=()=>{BEDS.forEach((ls,b)=>{if(!me().C['L'+b]&&ls.every(l=>lv(l.id)>=5))award('L'+b)})};
function shelf(){const c=me().C;
  show(`<div class="w">${top('Certificates')}<p class="soft">Finish a lesson to earn its certificate, then print it.</p>${Object.entries(certs()).map(([k,x])=>`<button class="sura" ${c[k]?`data-c="${k}"`:'disabled'} style="${c[k]?'':'cursor:default'}"><span><b style="font-size:20px">${x.t}</b><br><span class="soft">${c[k]?'Earned '+new Date(c[k]).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'Not yet'}</span></span>${c[k]?'<span style="margin-left:auto;font-weight:700;color:var(--leafd)">Open</span>':''}</button>`).join('')}</div>`,'home',home);
  on('[data-c]',x=>certificate(x.dataset.c,shelf))}
async function drawCert(k,name,ph){
  const c=certs()[k],W=1650,H=1275,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),teen=isTeen();
  try{await Promise.all([document.fonts.load('600 60px Naskh','ب'),document.fonts.load('700 60px Baloo'),document.fonts.load('400 40px Baloo')])}catch{}
  x.fillStyle='#fff';x.fillRect(0,0,W,H);
  if(!teen){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(SCENE.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="840" ').replace('<circle cx="560" cy="88" r="46" fill="#ffc531"/>',''));
    try{await im.decode();x.save();x.beginPath();x.rect(76,880,W-152,H-957);x.clip();const w=912,h=318,X=(W-w)/2,Y=H-76-h; // scene in the middle, mirrored at both sides
      x.drawImage(im,0,310,1520,530,X,Y,w,h);for(const e of[X,X+w]){x.save();x.translate(2*e,0);x.scale(-1,1);x.drawImage(im,0,310,1520,530,X,Y,w,h);x.restore()}x.restore()}catch{}}
  // border: green frame, thin gold line, eight-pointed stars in the corners
  x.strokeStyle='#14603a';x.lineWidth=26;x.strokeRect(45,45,W-90,H-90);x.strokeStyle='#e0a400';x.lineWidth=5;x.strokeRect(74,74,W-148,H-148);
  for(const[X,Y]of[[58,58],[W-58,58],[58,H-58],[W-58,H-58]])for(const a of[0,Math.PI/4]){x.save();x.translate(X,Y);x.rotate(a);x.fillStyle='#e0a400';x.fillRect(-32,-32,64,64);x.restore()}
  for(const[X,Y]of[[58,58],[W-58,58],[58,H-58],[W-58,H-58]]){x.fillStyle='#14603a';x.beginPath();x.arc(X,Y,17,0,7);x.fill()}
  const T=(t,y,f,col,max=W-300,X=W/2,rtl)=>{x.direction=rtl?'rtl':'ltr';x.textAlign='center';x.fillStyle=col;let z=f[1];do{x.font=`${f[0]} ${z}px ${f[2]||'Baloo'},sans-serif`;z-=2}while(x.measureText(t).width>max&&z>18);x.fillText(t,X,y)};
  T('Certificate of Achievement',215,[700,92],'#14603a');T('This certificate is given to',300,[400,38],'#4b6a61');
  T(name,425,[700,118],'#d92f4b',ph?W-820:W-360);if(ph)try{const i=new Image();i.src=ph;await i.decode();x.save();x.beginPath();x.arc(262,372,118,0,7);x.clip();x.drawImage(i,144,254,236,236);x.restore();x.strokeStyle='#e0a400';x.lineWidth=7;x.beginPath();x.arc(262,372,118,0,7);x.stroke()}catch{}x.strokeStyle='#e0a400';x.lineWidth=4;x.beginPath();x.moveTo(430,462);x.lineTo(W-430,462);x.stroke();
  T(c.d,535,[400,44],'#12352d',W-260);T(c.ar,700,[600,teen?130:120,'Naskh'],'#14603a',W-420,W/2,true);
  const y=teen?1010:850,dt=new Date(me().C[k]||Date.now()).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
  T(dt,y-14,[700,38],'#12352d',440,460);x.strokeStyle='#12352d';x.lineWidth=3;x.beginPath();x.moveTo(240,y);x.lineTo(680,y);x.moveTo(W-680,y);x.lineTo(W-240,y);x.stroke();
  T('Date',y+38,[400,30],'#4b6a61',440,460);T('Parent or teacher',y+38,[400,30],'#4b6a61',440,W-460);
  return cv;
}
// One landscape US Letter page holding the picture, so it prints the same on any printer.
function pdf(cv){
  const bin=atob(cv.toDataURL('image/jpeg',.93).split(',')[1]),draw='q 792 0 0 612 0 0 cm /I Do Q';let o='%PDF-1.4\n',at=[];
  const ob=b=>{at.push(o.length);o+=`${at.length} 0 obj\n${b}\nendobj\n`};
  ob('<</Type/Catalog/Pages 2 0 R>>');ob('<</Type/Pages/Kids[3 0 R]/Count 1>>');ob('<</Type/Page/Parent 2 0 R/MediaBox[0 0 792 612]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>');
  ob(`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);ob(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${bin.length}>>\nstream\n${bin}\nendstream`);
  const xr=o.length;o+=`xref\n0 6\n0000000000 65535 f \n${at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
  return new Blob([Uint8Array.from(o,c=>c.charCodeAt(0))],{type:'application/pdf'});
}
let dl=null;(async()=>{try{dl=await window.claude?.use?.('downloads')||null;$('#sv')?.dispatchEvent(new Event('ready'))}catch{}})();
async function certificate(k,b=home){
  const K=me();let name=K.P.full||S.cn?.[S.cur]||K.name,wp=!!src(K),cv,seq=0;
  show(`<div class="w">${top('Certificate')}<img id="im" alt="Certificate for ${esc(certs()[k].t)}" style="width:100%;aspect-ratio:22/17;border-radius:10px;background:#fff;display:block"><p style="margin:14px 0 4px"><label for="cn">Name on the certificate</label></p><input id="cn" maxlength="40" autocomplete="off">${wp?'<label class="chk"><input type="checkbox" id="wp" checked> Put the photo on it</label>':''}<button class="go" id="sv" style="width:100%;margin-top:14px">Save to print</button><p class="note" id="ms" role="status">Saves a one-page PDF. Open it and choose Print.</p></div>`,'home',b);
  if(!isTeen()&&!S.seen?.[S.cur+k]){petals();good();(S.seen??={})[S.cur+k]=1;local()}
  $('#cn').value=name;const msg=t=>{const m=$('#ms');if(m)m.textContent=t};
  const paint=async()=>{const q=++seq,c=await drawCert(k,name,wp&&src(K));if(q!==seq)return;cv=c;const i=$('#im');if(i)i.src=c.toDataURL('image/png')};
  if($('#wp'))$('#wp').onchange=e=>{wp=e.target.checked;seq++;cv=null;paint()};
  await paint();let t;const cn=$('#cn');if(!cn)return;
  cn.oninput=()=>{name=cn.value.trim()||me().name;K.P={name:K.name,face:K.face,...K.P,full:cn.value.trim(),at:Date.now()};save();seq++;cv=null;clearTimeout(t);t=setTimeout(paint,250)};
  const ready=()=>{if(!dl)msg('Saving is not available here. Press and hold the picture (or right-click it) to save it, then print it.')};$('#sv').addEventListener('ready',()=>msg('Saves a one-page PDF. Open it and choose Print.'));
  on('#sv',async()=>{if(!dl)return ready();if(!cv){clearTimeout(t);await paint()}
    try{msg('Saving…');await dl.save({filename:`Certificate - ${name} - ${certs()[k].t}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu,''),data:pdf(cv)});msg('Saved. Open the PDF and choose Print, landscape.')}
    catch(e){console.warn(e);msg('It was not saved. Tap to try again, or press and hold the picture to save it.')}});
}

/* ---------- check what they know ---------- */
function check(){
  const list=mix(LETTERS.filter(l=>lv(l.id)<5));let i=0,right=0;
  const end=()=>finish(`${right} letters you already know. We will skip those.`,home,'Continue');
  const step=()=>{if(i>=list.length)return end();const l=list[i],os=mix([l,...mix(LETTERS.filter(x=>x!==l&&alike(x.id,l.id))).slice(0,2),...mix(LETTERS.filter(x=>x!==l&&!alike(x.id,l.id)))].slice(0,5));let ok=0;
    show(`<div class="w">${top('Quick check',`<div class="bar" style="max-width:150px"><b style="width:${i/list.length*100}%"></b></div>`)}<h2 style="text-align:center;margin-bottom:16px">Which letter do you hear?</h2><button class="say" id="s" aria-label="Hear it again">${ic.s}</button><div class="opts" style="grid-template-columns:repeat(3,1fr)">${os.map(o=>`<button class="opt ar" data-o="${o.id}" aria-label="${o.name}">${o.ch}</button>`).join('')}<button class="opt" data-o="" style="font-size:18px;font-weight:700">Not sure</button></div><p style="text-align:center;margin-top:20px"><button class="b" id="stop">Stop here</button></p></div>`,'home',home);
    sayL(l.id);on('#s',()=>sayL(l.id));on('#stop',end);
    on('[data-o]',x=>{if(ok)return;ok=1;if(x.dataset.o===l.id){right++;learn(l.id,5);x.classList.add('yes')}else x.style.opacity=.4;i++;setTimeout(()=>x.isConnected&&step(),320)})};
  step();
}

/* ---------- 60-second race ---------- */
function race(){
  const pool=known().length>=6?known():LETTERS.slice(0,8);let n=0,left=60,l=null,going=false,lock=false,t;
  show(`<div class="w">${top('60-second race','<b id="tm" style="font-size:28px">60</b>')}<div id="rc" style="text-align:center"><p style="font-size:20px;margin:8vh 0 20px">See the letter, tap its name. A wrong tap costs two seconds.${me().B.race?` Your best is ${me().B.race}.`:''}</p><button class="go" id="st">Start</button></div></div>`,'home',home);
  cleanup=()=>clearInterval(t);
  const next=()=>{const o=l;do l=pool[Math.random()*pool.length|0];while(l===o);
    const os=mix([l,...mix(pool.filter(x=>x!==l)).slice(0,3)]);lock=false;
    $('#rc').innerHTML=`<p class="soft" style="font-size:20px">${n} right</p><p class="ar" style="font-size:130px;line-height:1.6">${l.ch}</p><div class="opts" style="margin-top:6px">${os.map(x=>`<button class="opt" style="font-size:28px;font-weight:700;min-height:92px" data-o="${x.id}">${x.name}</button>`).join('')}</div>`;
    on('[data-o]',x=>{if(lock||left<=0)return;if(x.dataset.o===l.id){lock=true;n++;good();x.classList.add('yes');setTimeout(()=>left>0&&x.isConnected&&next(),110)}else{bad();left=Math.max(0,left-2);x.disabled=true;x.classList.add('no');me().W[l.id]=(me().W[l.id]||0)+1}})};
  on('#st',()=>{if(going)return;going=true;next();t=setInterval(()=>{left--;const e=$('#tm');if(e)e.textContent=Math.max(0,left);if(left<=0){clearInterval(t);const k=me(),old=k.B.race||0;k.B.race=Math.max(old,n);tick('G');finish(n>old?`${n} right. That is your new best!`:`${n} right. Your best is ${old}.`,race)}},1000)});
}

/* ---------- join letters into a word ---------- */
const plain=w=>w.replace(/[\u064b-\u0652\u0670]/g,'');
function joinGame(){
  const seen=new Set(known().map(l=>l.ch));const score=l=>[...plain(l.word)].filter(c=>!seen.has(c.replace('أ','ا').replace('ة','ت'))).length;
  const list=mix(LETTERS).sort((a,b)=>score(a)-score(b)).slice(0,6);let i=0,right=0;
  const step=()=>{if(i>=6){tick('G');return finish(`${right} of 6 words with no mistakes.`,joinGame,undefined,['join',right>=5,'Build 5 of 6 words with no mistakes',['Vowel marks',marks]])}
    const l=list[i],w=[...plain(l.word)];let at=0,miss=0;
    show(`<div class="w">${top('Join letters',`<div class="bar" style="max-width:150px"><b style="width:${i/6*100}%"></b></div>`)}<div class="pic"><i>${l.pic}</i><b style="flex:1;font-size:22px">${l.en}</b><button class="x" id="s" aria-label="Hear the word" style="background:var(--sun);color:#3b2a00">${ic.s}</button></div><p>Tap the letters in order. The first one goes on the right.</p><p class="ar" id="in" style="font-size:72px;text-align:center;min-height:125px;line-height:1.7"></p><div class="tray" id="tr">${mix(w).map(c=>`<button class="ar" style="font-size:40px;min-width:64px">${c}</button>`).join('')}</div></div>`,'home',home);
    sayW(l.id);on('#s',()=>sayW(l.id));
    on('#tr button',async x=>{if(x.textContent!==w[at]){if(!miss++)bad();x.classList.remove('no');x.offsetWidth;x.classList.add('no');return}
      at++;good();x.remove();$('#in').textContent=w.slice(0,at).join('');if(at<w.length)return;
      if(!miss)right++;i++;$('#in').textContent=l.word;const e=$('#in');e.style.color='var(--leafd)';await wait(250);await sayW(l.id);setTimeout(()=>e.isConnected&&step(),600)})};
  step();
}

/* ---------- read whole words ---------- */
function readGame(){
  const list=mix(LETTERS).slice(0,10);let i=0,right=0;
  const step=()=>{if(i>=10){tick('G');return finish(`${right} of 10 on the first try.`,readGame,undefined,['read',right>=8,'Get 8 of 10 right first time',['Quran words',qwords]])}
    const l=list[i],see=i%2===0,os=mix([l,...mix(LETTERS.filter(x=>x!==l)).slice(0,3)]);let miss=0,ok=false;
    show(`<div class="w">${top('Read words',`<div class="bar" style="max-width:150px"><b style="width:${i/10*100}%"></b></div>`)}<h2 style="text-align:center;margin-bottom:12px">${see?'Read it aloud. What does it mean?':'Which word do you hear?'}</h2>${see?`<p class="ar" style="font-size:78px;text-align:center;line-height:1.7">${l.word}</p>`:`<button class="say" id="s" aria-label="Hear it again">${ic.s}</button>`}
    <div class="opts">${os.map(o=>`<button class="opt ${see?'':'ar'}" data-o="${o.id}" style="font-size:${see?20:44}px">${see?`<span><i>${o.pic}</i><br>${o.en}</span>`:o.word}</button>`).join('')}</div></div>`,'home',home);
    if(!see){sayW(l.id);on('#s',()=>sayW(l.id))}
    on('[data-o]',async x=>{if(ok)return;if(x.dataset.o!==l.id){miss=1;bad();x.disabled=true;x.classList.add('no');return}
      ok=true;good();x.classList.add('yes','pop');if(!miss)right++;i++;await wait(200);await sayW(l.id);setTimeout(()=>x.isConnected&&step(),400)})};
  step();
}

/* ---------- words from the ten surahs ---------- */
const qw=w=>QURAN.find(s=>s.n===w[0]).v[w[1]-1].split(' ')[w[2]],qk=w=>w.slice(0,3).join(':');
function qwords(){
  const V=me().V,weak=QWORDS.filter(w=>(V[qk(w)]||0)<3),set=(weak.length>=5?weak:mix(QWORDS)).slice(0,5);
  show(`<div class="w">${top('Quran words')}<p style="margin-bottom:8px">Five words from the surahs you listen to. Tap one to hear its whole ayah.</p>${set.map((w,i)=>`<button class="sura" data-i="${i}"><span><b style="font-size:20px">${w[3]}</b><br><span class="soft">${SURAS[w[0]][0]}, ayah ${w[1]}</span></span><span class="q" style="font-size:34px">${qw(w)}</span></button>`).join('')}<button class="go" id="p" style="width:100%;margin-top:18px">Test me</button></div>`,'home',home);
  on('[data-i]',x=>{const w=set[x.dataset.i];play(ay(w[0],w[1]))});
  on('#p',()=>{const list=mix([...set,...set]);let i=0,right=0;
    const step=()=>{if(i>=list.length){tick('L');const got=qwn(),q=[QWORDS.length,20,10].find(x=>got>=x),up=[10,20,QWORDS.length].find(x=>got<x);if(q)[10,20].forEach(x=>got>=x&&award('q'+x));return finish(`${right} of ${list.length} on the first try. You know ${got} Quran words.${up&&q?` Next certificate at ${up}.`:''}`,qwords,'More words',['q'+(q||10),!!q,'Learn 10 words'])}
      const w=list[i],os=mix([w,...mix(QWORDS.filter(x=>x!==w)).slice(0,3)]);let miss=0,ok=false;
      show(`<div class="w">${top('Quran words',`<div class="bar" style="max-width:150px"><b style="width:${i/list.length*100}%"></b></div>`)}<p class="q" style="font-size:58px;text-align:center">${qw(w)}</p><div class="opts" style="grid-template-columns:1fr">${os.map((o,j)=>`<button class="opt" data-j="${j}" style="font-size:21px;min-height:62px;font-weight:700">${o[3]}</button>`).join('')}</div><div id="ay"></div></div>`,'home',qwords);
      on('[data-j]',x=>{if(ok)return;if(os[x.dataset.j]!==w){miss=1;x.disabled=true;x.classList.add('no');return}
        ok=true;x.classList.add('yes');if(!miss){right++;V[qk(w)]=Math.min(5,(V[qk(w)]||0)+1);save()}i++;
        const t=QURAN.find(s=>s.n===w[0]).v[w[1]-1].split(' ');
        $('#ay').innerHTML=`<div class="aya" style="margin-top:16px"><div class="q">${t.map((y,j)=>j===w[2]?`<mark>${y}</mark>`:y).join(' ')}</div></div><button class="go" id="nx" style="width:100%">Next</button>`;$('#nx').scrollIntoView({block:'end'});on('#nx',step);play(ay(w[0],w[1]))})};
    step()});
}

/* ---------- short vowels ---------- */
function marks(){
  show(`<div class="w">${top('Vowel marks')}<p style="margin-bottom:12px">Letters need a little mark to tell us how to open our mouth.</p>${MARKS.map(m=>`<div class="pic"><span class="ar" style="font-size:56px;margin:0">ب${m[0]}</span><span><b style="font-size:22px">b${m[1]}</b><br>${m[2]}</span></div>`).join('')}<p class="note">These have no recording yet, so a grown-up reads the sounds aloud here.</p><button class="go" id="p" style="width:100%">Play</button></div>`,'home',home);
  on('#p',()=>{let i=0,right=0;const step=()=>{if(i>=8){tick('G');return finish(`${right} of 8 on the first try.`,marks,undefined,['marks',right>=7,'Get 7 of 8 right first time',['Read words',readGame]])};const[c,r]=MARKBASE[Math.random()*8|0],m=MARKS[Math.random()*3|0];let miss=0,ok=0;
    show(`<div class="w">${top('Vowel marks',`<div class="bar" style="max-width:150px"><b style="width:${i/8*100}%"></b></div>`)}<h2 style="text-align:center">Which one says</h2><p style="text-align:center;font-size:72px;font-weight:700;line-height:1.3">${r}${m[1]}</p><div class="opts" style="grid-template-columns:repeat(3,1fr)">${mix(MARKS).map(o=>`<button class="opt ar" data-m="${o[1]}">${c}${o[0]}</button>`).join('')}</div></div>`,'home',marks);
    on('[data-m]',x=>{if(ok)return;if(x.dataset.m===m[1]){ok=1;x.classList.add('yes','pop');good();if(!miss)right++;i++;setTimeout(()=>x.isConnected&&step(),900)}else{miss=1;bad();x.classList.add('no');x.disabled=true}})};step()});
}

/* ---------- Quran ---------- */
const pad=n=>String(n).padStart(3,'0'),ay=(s,v)=>`audio/q/${pad(s)}${pad(v)}.mp3`,num=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const heart=s=>s.v.filter((_,i)=>(me().A[s.n+':'+(i+1)]||0)>1).length;
function quran(){
  show(`<div class="head"><div class="w"><h1>Quran</h1><p>Ten short surahs, recited by Sheikh Mahmoud Khalil Al-Husary. Repeat each ayah, say it from memory, then the next surah opens.</p></div></div><div class="w">${QURAN.map(s=>`<button class="sura" data-n="${s.n}" ${sOpen(s)?'':'disabled'}><span><b style="font-size:20px">${SURAS[s.n][0]}</b><br><span class="soft">${sOpen(s)?(sDone(s)?'Finished. Repeat it often':`${heart(s)} of ${s.v.length} ayat by heart`):'Finish '+SURAS[QURAN[QURAN.indexOf(s)-1].n][0]+' first'}</span><span class="bar" style="display:block"><b style="width:${heart(s)/s.v.length*100}%"></b></span></span><span class="q">${s.ar}</span>${sOpen(s)?'':lock}</button>`).join('')}</div>`,'quran');
  on('[data-n]',x=>sura(+x.dataset.n));
}
let rep=1;
function sura(n){
  const s=QURAN.find(x=>x.n===n),A=me().A,key=i=>n+':'+(i+1);let hide=0,on_=false;
  const words=t=>t.split(' ');
  show(`<div class="w">${top(SURAS[n][0],`<span class="q" style="font-size:26px;line-height:1.6">${s.ar}</span>`)}<p class="note">${SURAS[n][1]}</p>
  <button class="go" id="ln" style="width:100%;margin-bottom:14px">${sDone(s)?'Repeat it from memory':heart(s)===s.v.length?'Take the final test':heart(s)?`Continue: ayah ${s.v.findIndex((_,i)=>!(A[key(i)]>1))+1}`:'Learn this surah'}</button>
  <div class="row">${sDone(s)||heart(s)===s.v.length?'':'<button class="b" id="kn">I already know it</button>'}<button class="b" id="hide">Hide some words</button><button class="b" id="ord">Put in order</button>${me().C['s'+n]?'<button class="b" id="ce">Certificate</button>':''}</div>
  ${n===1?'':`<p class="q basm">${QURAN[0].v[0]}</p>`}<div id="vs"></div>
  <p class="soft">Tap an ayah to hear it.</p>
  <div class="ctl row"><button class="b on" id="pl" style="flex:1;min-height:56px">Listen</button><button class="b" id="me" style="min-height:56px">My turn after</button><button class="b" id="rp" style="min-height:56px">Each ×${rep}</button></div></div>`,'quran',quran);
  const draw=()=>{$('#vs').innerHTML=s.v.map((t,i)=>`<div class="aya" data-i="${i}" role="button" tabindex="0"><div class="q">${words(t).map((w,j)=>`<span class="${hide&&(j+i+1)%4<hide?'h':''}">${w}</span>`).join(' ')} <span style="color:var(--leafd)">${num(i+1)}</span></div><div class="f"><span class="soft" id="st${i}"></span>${A[key(i)]>1?'<b style="color:var(--leafd)">By heart</b>':''}</div></div>`).join('');
    on('.aya',(x,e)=>{const h=e.target.closest('.h');if(h){h.classList.remove('h');return}seq([+x.dataset.i],false,1)});
    $$('.aya').forEach(x=>x.onkeydown=e=>{if(e.target===x&&e.key==='Enter')seq([+x.dataset.i],false,1)});
  };
  draw();
  const clear=()=>{$$('.aya').forEach(x=>{x.classList.remove('now');$('[id^=st]',x).textContent=''});on_=false;$('#pl')&&($('#pl').textContent='Listen')};
  async function seq(is,turn,times){stop();clear();const m=++run;on_=true;$('#pl').textContent='Stop';let whole=true;
    const alive=()=>m===run&&app.contains($('#vs'));
    if(is.length>1&&n!==1)whole=await play(ay(1,1),m);
    for(const i of is){const c=$$('.aya')[i];if(!alive()||!c)return;c.classList.add('now');c.scrollIntoView({block:'center',behavior:'smooth'});
      for(let r=0;r<times;r++){$('#st'+i).textContent='Listen';const ok=await play(ay(n,i+1),m);if(!alive())return;if(!ok){clear();$('#st'+i).textContent='The sound did not load. Check the internet.';return}
        if(!A[key(i)]){A[key(i)]=1;save()}
        if(turn){$('#st'+i).textContent='Your turn!';await wait((au.duration||4)*1300+600);if(!alive())return}}
      c.classList.remove('now');$('#st'+i).textContent=''}
    if(!alive())return;clear();if(is.length>1&&whole)tick('Q');}
  const all=s.v.map((_,i)=>i),halt=()=>{stop();clear()};
  on('#pl',()=>on_?halt():seq(all,false,rep));on('#me',()=>seq(all,true,rep));on('#rp',x=>{rep=rep===1?3:rep===3?5:1;x.textContent='Each ×'+rep});
  on('#hide',x=>{hide=(hide+1)%5;halt();draw();x.textContent=['Hide some words','Hide more','Hide more','Hide all','Show words'][hide]});
  on('#ord',()=>order(s,0));on('#ce',()=>certificate('s'+n,()=>sura(n)));
  on('#ln',()=>study(s));on('#kn',()=>recite(s,all,{title:'Show what you know',note:'Say the whole surah without looking.',done:()=>{all.forEach(i=>A[key(i)]=2);save();order(s,0,{bad:0})}}));
}

/* ---------- learning a surah ----------
   Each ayah: hear and repeat it 3 times, say it from memory, then say everything so far. The whole surah ends with a put-in-order test. */
const TIMES=3,upTo=n=>Array.from({length:n},(_,i)=>i);
function study(s){
  const i=s.v.findIndex((_,i)=>!((me().A[s.n+':'+(i+1)]||0)>1)),old=QURAN.slice(0,QURAN.indexOf(s)).filter(sDone).pop();
  if(sDone(s))return recite(s,upTo(s.v.length),{title:'From memory',note:'Say the whole surah without looking.',done:()=>{tick('Q');sura(s.n)}});
  if(i<0)return order(s,0,{bad:0});
  if(i>0)return recite(s,upTo(i),{title:'Warm-up',note:i===1?'First, repeat ayah 1 from memory.':`First, repeat ayat 1 to ${i} from memory.`,done:()=>teach(s,i)});
  if(old)return recite(old,upTo(old.v.length),{title:'Warm-up',note:`Before the new surah, repeat ${SURAS[old.n][0]} from memory.`,back:s,done:()=>teach(s,0)});
  teach(s,0);
}
function teach(s,i){
  const n=s.n;let c=0;
  show(`<div class="w">${top(`Ayah ${i+1} of ${s.v.length}`)}<p style="margin-bottom:12px">Listen, then say it out loud. Repeat it ${TIMES} times.</p><div class="aya now" style="cursor:auto"><div class="q">${s.v[i]} <span style="color:var(--leafd)">${num(i+1)}</span></div></div>
  <div class="reps">${upTo(TIMES).map(()=>'<i></i>').join('')}</div><p id="ms" role="status" style="text-align:center;font-size:24px;font-weight:700;min-height:40px"></p><button class="go" id="g" style="width:100%">Start</button></div>`,'quran',()=>sura(n));
  const say=t=>{const e=$('#ms');if(e)e.textContent=t},g=$('#g');
  const go=async()=>{const m=++run;g.disabled=true;g.textContent='Repeating…';
    while(c<TIMES){say('Listen');const ok=await play(ay(n,i+1),m);if(m!==run||!g.isConnected)return;if(!ok){say('The sound did not load.');g.disabled=false;g.textContent='Try again';return}
      say('Your turn! Say it.');await wait((au.duration||4)*1400+900);if(m!==run||!g.isConnected)return;$$('.reps i')[c++].className='on'}
    if(!me().A[n+':'+(i+1)]){me().A[n+':'+(i+1)]=1;save()}
    say('Now without looking');g.disabled=false;g.textContent='Say it from memory';g.onclick=memory};
  const redo=()=>teach(s,i);
  const memory=()=>recite(s,[i],{title:'From memory',note:`Say ayah ${i+1} without looking.`,redo,done:()=>i?recite(s,upTo(i+1),{title:'Put it together',note:`Now say ayat 1 to ${i+1} without looking.`,redo,done:mark}):mark()});
  const mark=()=>{me().A[n+':'+(i+1)]=2;tick('Q');if(i+1<s.v.length)
      show(`<div class="w end"><h1>Masha’Allah!</h1><p>You know ${i?`ayat 1 to ${i+1}`:'ayah 1'} of ${SURAS[n][0]}.</p><div class="row"><button class="go" id="a">Next ayah</button><button class="b" id="h">Stop for today</button></div></div>`,'quran',()=>sura(n));
    else show(`<div class="w end"><h1>Masha’Allah!</h1><p>You have learned every ayah of ${SURAS[n][0]}. One test is left: put the words in order.</p><div class="row"><button class="go" id="a">Take the test</button><button class="b" id="h">Later</button></div></div>`,'quran',()=>sura(n));
    on('#a',()=>i+1<s.v.length?teach(s,i+1):order(s,0,{bad:0}));on('#h',()=>sura(n))};
  g.onclick=go;
}
function recite(s,is,o){ // words are covered; say them, then check against the recitation
  const n=s.n;
  show(`<div class="w">${top(o.title,`<span class="soft">${SURAS[n][0]}</span>`)}<p style="font-size:20px;font-weight:700">${o.note}</p><p class="soft" style="margin:4px 0 8px">Stuck? Tap a covered word to peek.</p>${is.map(i=>`<div class="aya" data-i="${i}" style="cursor:auto"><div class="q">${s.v[i].split(' ').map(w=>`<span class="h">${w}</span>`).join(' ')} <span style="color:var(--leafd)">${num(i+1)}</span></div></div>`).join('')}
  <p id="ms" role="status" style="text-align:center;min-height:28px"></p><div class="ctl"><button class="go" id="ck" style="width:100%">I said it. Check me</button><div class="row" id="rt" hidden><button class="go" id="y" style="flex:1;padding-inline:10px">I got it right</button><button class="b" id="z" style="min-height:56px">Practice again</button></div></div></div>`,'quran',()=>sura((o.back||s).n));
  on('.h',x=>x.classList.remove('h'));
  on('#ck',async()=>{const m=++run;$('#ck').hidden=true;$$('.h').forEach(x=>x.classList.remove('h'));$('#ms').textContent='Listen and compare.';
    let ok=true;if(is.length>1&&n!==1)ok=await play(ay(1,1),m);
    for(const i of is){if(m!==run||!ok)break;const c=$(`.aya[data-i="${i}"]`);if(!c)return;c.classList.add('now');c.scrollIntoView({block:'center',behavior:'smooth'});ok=await play(ay(n,i+1),m);c.classList.remove('now')}
    if(m!==run||!$('#rt'))return;$('#ms').textContent=ok?'Was every word right?':'The sound did not load. Compare with the words above.';$('#rt').hidden=false});
  on('#y',()=>o.done());on('#z',()=>o.redo?o.redo():recite(s,is,o));
}
function order(s,i,test){ // test = {bad}: the final test of a surah, with one mistake allowed per ayah
  const vs=s.v.map((t,j)=>[t.split(' '),j]).filter(x=>x[0].length>1);
  if(i>=vs.length){tick('Q');const ok=!test||test.bad<=vs.length,nx=QURAN[QURAN.indexOf(s)+1],name=SURAS[s.n][0];if(test&&ok){me().R['s'+s.n]=(me().R['s'+s.n]||0)+1;award('s'+s.n);save()}
    show(`<div class="w end"><h1>${ok?'Masha’Allah!':'Good try'}</h1><p>${test?(ok?`You finished ${name}.${nx?` ${SURAS[nx.n][0]} is open now.`:' That was the last one!'}`:`${test.bad} mistakes. Up to ${vs.length} are allowed. Listen to it again, then retake the test.`):`You put ${name} in order.`}</p><div class="row">${test&&ok?'<button class="go" id="ce">See my certificate</button>':`<button class="go" id="a">${test?'Take it again':'Listen to it'}</button>`}<button class="b" id="h">${test&&!ok?'Listen first':'All surahs'}</button></div></div>`,'quran',quran);
    on('#ce',()=>certificate('s'+s.n,quran));on('#a',()=>test?order(s,0,{bad:0}):sura(s.n));on('#h',()=>test&&!ok?sura(s.n):quran());return}
  const[w,j]=vs[i];let at=0,slip=-1;
  show(`<div class="w">${top(test?'Final test':'Put in order',`<span class="soft">${i+1} of ${vs.length}</span>`)}<p>Listen, then tap the words in order, starting on the right.</p><button class="say" id="s" style="margin:16px auto" aria-label="Hear the ayah">${ic.s}</button><div class="tray in q" id="in" style="font-size:28px"></div><div class="tray" id="tr">${mix(w).map(x=>`<button class="q">${x}</button>`).join('')}</div></div>`,'quran',()=>sura(s.n));
  const hear=()=>play(ay(s.n,j+1));hear();on('#s',hear);
  on('#tr button',async x=>{if(x.textContent===w[at]){at++;$('#in').append(Object.assign(document.createElement('span'),{textContent:w[at-1]}));x.remove();if(at===w.length){await wait(300);const ok=await hear();if($('#in')&&(ok||au.error))setTimeout(()=>$('#in')&&order(s,i+1,test),300)}}else{if(test&&slip!==at){slip=at;test.bad++}x.classList.remove('no');x.offsetWidth;x.classList.add('no')}});
}

/* ---------- grown-ups ---------- */
function gate(){const a=3+Math.random()*6|0,c=4+Math.random()*5|0,r=mix([a*c,a*c+a,a*c-c]);
  show(`<div class="w"><h1>For grown-ups</h1><p style="margin:16px 0;font-size:22px">What is ${a} × ${c}?</p><div class="row">${r.map(x=>`<button class="b" data-r="${x}" style="font-size:24px;min-width:84px">${x}</button>`).join('')}</div></div>`,'adults');on('[data-r]',x=>+x.dataset.r===a*c?adults():home())}
function adults(){
  const ks=Object.values(S.kids);
  show(`<div class="w"><h1>Progress</h1>${ks.map(k=>{const hard=LETTERS.filter(l=>(k.W[l.id]||0)>0&&(k.L[l.id]||0)<5).sort((a,b)=>k.W[b.id]-k.W[a.id]).slice(0,4),days=new Set(Object.keys(k.T).map(t=>t.split(':')[0])).size,h=Object.values(k.A).filter(x=>x>1).length;
    return `<section class="kid"><div class="row">${pic(k,52)}<h2 style="flex:1">${esc(k.name)}</h2><button class="b" data-a="${esc(k.id)}">Edit</button><button class="b" data-d="${esc(k.id)}">Remove</button></div><p>${LETTERS.filter(l=>k.L[l.id]>=5).length} letters learned, ${h} ayat by heart, ${days} ${days===1?'day':'days'} of practice.</p><div class="mini ar">${LETTERS.map(l=>`<span class="${(k.L[l.id]||0)>=5?'g5':k.L[l.id]?'g1':''}">${l.ch}</span>`).join('')}</div><p class="soft">${hard.length?'Practise together: '+hard.map(l=>l.name).join(', '):'Green is learned, yellow is started.'}</p><p style="margin-top:8px"><button class="b" data-o="${esc(k.id)}">${free(k)?'All lessons are open. Go back to in order':'Lessons open in order. Open them all'}</button></p></section>`}).join('')}
  <p style="margin:16px 0"><button class="b" id="new">Add a learner</button></p>
  <h2>Backup</h2><p style="margin:8px 0">${S.bk?'Last saved '+new Date(S.bk).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})+'.':'Not saved yet.'}</p><p style="margin:0 0 20px"><button class="b" id="bk">Save or restore progress</button></p>
  ${famBox()}
  <h2>How to use it</h2><p style="margin:8px 0">Ten minutes a day works better than an hour on Saturday. Follow the three steps under Today: four letters, one game, one surah. Each lesson has to be passed twice before the next one opens, and new lessons start with a short review of old ones. After all 28 letters, Learn moves on to reading. Tap Edit beside a name to change the photo, color or age group.</p>
  <p class="note"><b>What the app can’t do.</b> It does not listen to your child, so it can’t correct pronunciation or tajweed. In the surah lessons it trusts them when they tap “I got it right”; only the final word-order test is checked. A teacher, or someone who reads well, should hear them recite. Tracing here does not teach the pen’s stroke order. The word meanings are short glosses, not a translation.</p>
  <details><summary>Where the text and voices come from</summary><p>Quran text: Uthmani script from The Noble Quran Encyclopedia, through <a href="https://github.com/risan/quran-json">quran-json</a> (CC BY 4.0), compared word by word with a second edition. Recitation: Mahmoud Khalil Al-Husary, Hafs, from <a href="https://github.com/QuranHub/quran-audio-hafs-husary">QuranHub</a>. The line under each surah name is a child’s summary, not a translation.</p><p>Letter names: Ibraheem alex, Arabic Wikipedia, <a href="audio/COPYING-GFDL.txt">GFDL</a>. Words: Lingua Libre speakers Fenakhay, Fjmustak, Spotless Mind1988, Raghda (Akbarali) (CC BY-SA 4.0), Zinou2go (CC BY-SA 3.0), Rashed Aljahdali (CC BY 4.0), AlNatiq and Annisa Tiara Ramadhani (CC0). Clips were trimmed and levelled by <a href="https://github.com/la-bells24/huroof-safari/blob/HEAD/audio/CREDITS.md">Huroof Safari</a>, which lists each source.</p><p>Fonts: Amiri Quran, Noto Naskh Arabic, Baloo Bhaijaan 2 (OFL).</p></details></div>`,'adults');
  famOn();on('#bk',()=>backup(adults));on('#new',()=>people(1));on('[data-a]',x=>edit(x.dataset.a,adults));on('[data-o]',x=>{const k=S.kids[x.dataset.o];k.G[free(k)?'order':'open']=Date.now();local();push(k.id);adults()});
  on('[data-d]',x=>{if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Tap again to erase';return}const id=x.dataset.d,ph=S.kids[id].P.photo;if(ph&&as)as.delete(ph).catch(()=>{});delete S.ph?.[id];S.gone[id]=1;delete S.kids[id];if(S.cur===id)S.cur=Object.keys(S.kids)[0]||null;local();db?.doc('kids/'+id).delete().catch(()=>{});me()?adults():people()});
}
const start=d=>{if(d?.w==='quran'&&me())quran();else me()?home():people();const n=$('#nm');if(n&&d?.n)n.value=d.n};
const h=window.claude?.hot;h?.snapshot?.(()=>({w:where,n:$('#nm')?.value||''}));
h?.ready?h.ready(start):start(h?.data);
}
