/* Runs inside the game page before the game does. It swaps chance, time, sound and frames for versions that
   always behave the same, plays a scripted fight through real key and pointer events, and turns everything
   that happens into one number per frame. Two builds that play the same give the same numbers. */
(()=>{
const T=window.__fight={},C=window.__cfg||{};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let clock=1e6,calls=0,noises=0;const dice=rng(C.seed||1),pick=rng((C.seed||1)*7919+13);
Math.random=()=>{calls++;return dice()};
Date.now=()=>1.79e12+Math.floor(clock);performance.now=()=>clock;
let frames=[],timers=[],tid=1,sizer=null,sizeKey='';
window.requestAnimationFrame=f=>{frames.push(f);return frames.length};
window.setTimeout=(f,ms=0)=>{timers.push({f,at:clock+ms,id:tid});return tid++};window.clearTimeout=i=>{timers=timers.filter(t=>t.id!==i)};
window.ResizeObserver=class{constructor(f){sizer=f}observe(){}disconnect(){}};
Element.prototype.setPointerCapture=()=>{};
try{Object.defineProperty(Navigator.prototype,'keyboard',{get:()=>undefined,configurable:true})}catch{}
const param=()=>({value:0,setValueAtTime(){noises++},exponentialRampToValueAtTime(v){noises+=v>1?3:1}});
const node=()=>({connect:o=>o,start(){noises+=7},stop(){},frequency:param(),gain:param()});
window.AudioContext=class{constructor(){this.sampleRate=800;this.currentTime=0;this.destination={}}createGain(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createBiquadFilter(){return node()}createBuffer(){const d=new Float32Array(800);return{getChannelData:()=>d}}resume(){}};
if(!localStorage.getItem('__set')){for(const k in C.store||{})localStorage.setItem(k,typeof C.store[k]==='string'?C.store[k]:JSON.stringify(C.store[k]));localStorage.setItem('__set','1')}
T.errors=[];addEventListener('error',e=>T.errors.push(String(e.error?.stack||e.message)));addEventListener('unhandledrejection',e=>T.errors.push(String(e.reason?.stack||e.reason)));

/* ---------- reading the fight ---------- */
const NAMES='now real score best combo comboT queue waveT wave ink INKMAX STMAX stam foc cine stop shake sketch banner step1 helper usedFocus trailT zoom flood UP offered pickAt drafts samples prestige run SV news note tricks tcd tired rubbed back swapBy slots holdSlot keys mouse stick S pencil spill simT live fires grains bangs twT lastTw uid P E B R FX pals shots PLAT camx camy Z OX OY big tk holdAt seekOil touch wayT damT dams sizz'.split(' ');
/* left out: things worked out from the rest. Links from a thing to its player are left out too (they have INKMAX), older builds have none */
const SKIP=new Set(['pl','st','pts','ghost','J','pose','len','tr','pid','p2']);
let get=null,cells=null;
function reader(){const ev=window.__in,mine=new Set(ev('typeof me==="undefined"?[]:Object.keys(me)')),from=n=>mine.has(n)&&n!=='touch'?'me.'+n:n;
  /* newer builds keep the picked ink with the player, older ones in S */
  get=ev('()=>({'+NAMES.map(n=>n+':'+(n==='S'&&mine.has('sel')?'{...S,ink:me.sel}':from(n))).join(',')+',trail:('+from('trail')+').map(t=>[t.x,t.y,t.hp,t.ink,t.pen])})');cells=ev('()=>[M,L,GN]')}
let h=0;const f64=new Float64Array(1),u32=new Uint32Array(f64.buffer);
const mix=v=>{h=Math.imul(h^v,0x01000193);h^=h>>>15};
const num=v=>{f64[0]=v===0?0:v;mix(u32[0]);mix(u32[1])},str=s=>{for(let i=0;i<s.length;i++)mix(s.charCodeAt(i))};
function eat(v,d=0){
  if(v===undefined||v===null||v===false){mix(0);return}
  switch(typeof v){case'number':num(v);return;case'boolean':mix(1);return;case'string':str(v);return;case'function':return}
  if(d>0&&v.id!==undefined&&typeof v.id==='number'){mix(77);num(v.id);return}if(d>7){mix(5);return}
  if(v instanceof Map){mix(v.size);for(const[k,x]of v){eat(k,d+1);eat(x,d+1)}return}
  if(v instanceof Set){mix(v.size);for(const x of v)eat(x,d+1);return}
  if(Array.isArray(v)){mix(v.length);for(const x of v)eat(x,Array.isArray(v)&&d===0?0:d+1);return}
  /* a missing field and one set to nothing count as the same */
  for(const k of Object.keys(v).sort()){if(SKIP.has(k))continue;const x=v[k];if(x?.INKMAX||x===undefined||x===null||x===false||x===0)continue;str(k);eat(x,d+1)}}
const cv=()=>document.getElementById('c');
function look(n){const s=get(),parts={};let all=0x811c9dc5;
  for(const k in s){h=0x811c9dc5;eat(s[k]);parts[k]=h>>>0}
  const[M,L,GN]=cells();h=0x811c9dc5;const a=new Uint32Array(M.buffer,0,GN>>2),b=new Uint32Array(L.buffer,0,GN>>2);for(let i=0;i<a.length;i++)if(a[i]){mix(i);mix(a[i]);mix(b[i])}parts.cells=h>>>0;
  parts.calls=calls;parts.noises=noises;
  if(n%6===0){h=0x811c9dc5;str(document.body.className.split(' ').sort().join(' '));for(const id of ['hint','hpn','inkn','inkl','fon','wave','score','morphb','pt','pp','ot','op','ups','gain'])str(id+(document.getElementById(id)?.textContent||''));for(const id of ['pick','over','start','undoAsk','set','shop'])mix(document.getElementById(id).hidden?1:2);str(document.getElementById('cards').innerHTML);parts.page=h>>>0}
  if(n%(C.look||150)===0){h=0x811c9dc5;const c=cv(),d=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);for(let i=0;i<d.length;i++)mix(d[i]);parts.picture=h>>>0}
  h=all;for(const k in parts){str(k);mix(parts[k])}return[h>>>0,parts]}
T.dump=()=>{const s=get(),seen=(v,d)=>v===null||typeof v!=='object'?(typeof v==='function'?undefined:v):d>0&&typeof v.id==='number'?'#'+v.id:v instanceof Map?[...v].map(x=>seen(x,d+1)):v instanceof Set?[...v].map(x=>seen(x,d+1)):Array.isArray(v)?v.map(x=>seen(x,d>0?d+1:0)):d>6?'...':Object.fromEntries(Object.keys(v).sort().filter(k=>!SKIP.has(k)&&v[k]&&!v[k].INKMAX).map(k=>[k,seen(v[k],d+1)]));
  return Object.fromEntries(Object.keys(s).map(k=>[k,seen(s[k],0)]))};

/* ---------- pressing things ---------- */
const down=new Set(),key=(type,code)=>dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true}));
const hold=(c,on)=>{if(on&&!down.has(c)){down.add(c);key('keydown',c)}else if(!on&&down.has(c)){down.delete(c);key('keyup',c)}},tap=c=>{key('keydown',c);key('keyup',c)};
const free=()=>{for(const c of [...down])hold(c,false)};
const G=()=>window.stolenPencil;
const at=(x,y)=>{const v=G().view,r=cv().getBoundingClientRect();return{clientX:r.left+x*v.Z+v.OX,clientY:r.top+y*v.Z+v.OY}};
const ptr=(type,x,y,o={},el=cv())=>el.dispatchEvent(new PointerEvent(type,{pointerId:o.id||1,pointerType:C.phone?'touch':'mouse',button:o.b||0,buttons:1,bubbles:true,cancelable:true,isPrimary:true,...at(x,y)}));
const pad=(k,on)=>{const b=document.querySelector(`#pad [data-k=${k}]`);if(b)b.dispatchEvent(new PointerEvent(on?'pointerdown':'pointerup',{pointerId:20,pointerType:'touch',bubbles:true,cancelable:true}))};
const stick=(x,y)=>{const s=document.getElementById('stick'),q=s.getBoundingClientRect(),R=q.width*.36,o={pointerId:30,pointerType:'touch',bubbles:true,cancelable:true,clientX:q.left+q.width/2+x*R,clientY:q.top+q.height/2+y*R};
  if(!stick.on){stick.on=1;s.dispatchEvent(new PointerEvent('pointerdown',o))}else s.dispatchEvent(new PointerEvent('pointermove',o))};

/* ---------- the bot ---------- */
const rr=(a,b)=>a+pick()*(b-a),one=a=>a[Math.floor(pick()*a.length)];
const lineTo=(p,q)=>Array.from({length:9},(_,i)=>[p[0]+(q[0]-p[0])*i/8,p[1]+(q[1]-p[1])*i/8]),path=(...p)=>p.slice(1).flatMap((q,i)=>lineTo(p[i],q));
const arc=(x,y,rx,ry,a,b,n=26)=>Array.from({length:n+1},(_,i)=>[x+Math.cos(a+(b-a)*i/n)*rx,y+Math.sin(a+(b-a)*i/n)*ry]),PI=Math.PI;
const SHAPES={
  blade:()=>[path([0,0],[rr(90,190),rr(-20,8)])],tiny:()=>[path([0,0],[44,-3])],boomerang:()=>[path([-60,0],[0,-52],[60,0])],shield:()=>[arc(0,0,38,38,0,2*PI)],bow:()=>[[...path([0,-60],[0,60]),...arc(0,0,48,60,PI/2,-PI/2)]],
  spring:()=>[path([0,0],[18,-32],[36,0],[54,-32],[72,0],[90,-32],[108,0])],hammer:()=>[path([0,0],[0,-104]),path([-46,-104],[46,-104])],club:()=>[[...path([0,0],[30,-60],[62,10],[95,-50])]],
  spike:()=>[Array.from({length:11},(_,i)=>{const a=-PI/2+i*PI/5,r=i%2?22:58;return[Math.cos(a)*r,Math.sin(a)*r]}).reduce((o,p,i,s)=>i?[...o,...lineTo(s[i-1],p)]:o,[])],
  big:()=>[[...path([0,0],[150,-20],[30,60],[160,70],[10,110],[150,130])]],ramp:()=>['floor',arc(0,0,60,48,PI,2*PI)],fan:()=>['floor',arc(0,-90,26,26,0,2*PI),path([0,-62],[0,-1])],gun:()=>['floor',arc(0,-28,26,26,0,2*PI),path([28,-24],[92,-24])]};
const POURS=['sand','water','fire','oil','powder','lava','acid','ice'],INK=['solid','boom','bounce',...POURS],inkKey=k=>{const i=INK.indexOf(k);return i<10?'Digit'+(i+1)%10:'Minus'};
let job=null,until={},clicking=0,seenPick=0;
const setInk=k=>C.phone?document.querySelector(`[data-ink=${k}]`).click():tap(inkKey(k));
const setGoing=(n,k,len)=>{until[k]=n+len;hold(k,true)};
/* one drawing is a list of small steps, one for each frame */
function draw(shape,ink){const g=G(),P=g.P,s=SHAPES[shape](),onFloor=s[0]==='floor';if(onFloor)s.shift();
  const f=P.f,ox=onFloor?P.x+f*90:P.x+rr(-12,12),oy=onFloor?g.FLOOR-3:P.y-rr(28,50),W=(p)=>[ox+(onFloor?p[0]:p[0]*f),oy+p[1]],steps=[()=>setInk(ink)],right=!C.phone&&s.length===1&&pick()<.6;
  if(!right)steps.push(()=>C.phone?pad('draw',1)||pad('draw',0):key('keydown','Tab'));
  for(const st of s){steps.push(()=>ptr('pointerdown',...W(st[0]),{b:right?2:0,id:4}));for(let i=1;i<st.length;i+=2)steps.push(()=>{ptr('pointermove',...W(st[i]),{id:4});if(st[i+1])ptr('pointermove',...W(st[i+1]),{id:4})});steps.push(()=>ptr('pointerup',...W(st[st.length-1]),{b:right?2:0,id:4}))}
  if(!right&&!C.phone)steps.push(()=>key('keyup','Tab'));if(C.phone)steps.push(()=>pad('draw',1)||pad('draw',0));return steps}
function pourOut(ink){const P=G().P,x=P.x+P.f*rr(90,320),y=Math.max(G().P.y-rr(150,320),80),s=lineTo([x,y],[x+rr(-120,120),y+rr(-20,20)]);
  return[()=>setInk(ink),()=>C.phone?pad('draw',1)||pad('draw',0):0,()=>ptr('pointerdown',...s[0],{b:C.phone?0:2,id:4}),...[...s,...s.slice().reverse(),...s].map(p=>()=>ptr('pointermove',...p,{id:4})),()=>ptr('pointerup',...s[0],{b:C.phone?0:2,id:4}),()=>C.phone?pad('draw',1)||pad('draw',0):0]}
const near=()=>{const P=G().P;let b=null,d=1e9;for(const e of G().E){const q=Math.hypot(e.x-P.x,e.y-P.y);if(q<d){d=q;b=e}}return[b,d]};
function bot(n){
  const g=G(),S=g.S,P=g.P,w=C.do||{},is=(k,r)=>pick()<(w[k]??r);
  if(S.mode==='pick'){free();job=null;if(S.test){document.getElementById('pdone').click();return}if(++seenPick>50){seenPick=0;const c=[...document.querySelectorAll('#cards button')];if(C.phone)c[Math.floor(pick()*c.length)].click();else tap('Digit'+(1+Math.floor(pick()*c.length)))}return}
  if(S.mode==='over'){free();job=null;if(!document.getElementById('undoAsk').hidden){if(++seenPick>50){seenPick=0;document.getElementById('uyes').click()}}else if(!document.getElementById('over').hidden&&++seenPick>60){seenPick=0;if(C.after)C.after==='again'?document.getElementById('again').click():T.start()}return}
  if(S.mode==='pause'){if(++seenPick>20){seenPick=0;document.getElementById('again').click()}return}
  if(S.mode!=='play')return;
  for(const k in until)if(until[k]<=n){hold(k,false);delete until[k]}
  const[t,d]=near();
  if(job){const f=job.shift();f();if(!job.length)job=null;return}
  /* run at them, or away for a while */
  if(n%10===0){const back=is('flee',.14),x=t?Math.sign(t.x-P.x)*(back?-1:1)*(d<46&&!back?0:1):one([-1,0,1]),pen=g.pencil;let go=x;if(pen.by!==P)go=Math.sign((pen.by?pen.by.x:pen.x)-P.x);
    const up=t&&t.y<P.y-60?.35:.07,dn=t&&t.y>P.y+60?.4:.02;
    if(C.phone)stick(go*.9,is('down',dn)?.95:is('jump',up)?-.7:0);else{hold('KeyA',go<0);hold('KeyD',go>0);if(is('jump',up))setGoing(n,'KeyW',10+pick()*16);if(is('down',dn))setGoing(n,'KeyS',8+pick()*20)}
    if(C.phone&&is('jump',up)){pad('jump',1);until.pj=n+9}}
  if(C.phone&&until.pj===n+1)pad('jump',0);
  if(t&&!C.phone&&n%3===0){const e=w.stomp&&!P.ground?{x:P.x+3,y:P.y+90}:{x:t.x,y:t.y-46*t.s};ptr('pointermove',e.x,e.y)}
  if(t&&d<(P.item?.kind==='bow'?700:200)&&n%11===0&&is('hit',.75)){if(C.phone){pad('hit',1);pad('hit',0)}else{clicking=n+(P.item?.kind==='bow'?22:4);ptr('pointerdown',t.x,t.y-46*t.s)}}
  if(clicking===n+1&&!C.phone)ptr('pointerup',t?t.x:P.x,t?t.y-46*t.s:P.y);
  if(n%15)return;
  const r=(k,p,f)=>{if(!job&&is(k,p))f()};
  if(t)r('guard',t.wind>0||t.aim>0||g.shots.some(q=>q.team==='foe')?.4:.02,()=>C.phone?(pad('guard',1),job=Array(14).fill(()=>0).concat(()=>pad('guard',0))):setGoing(n,'KeyX',6+pick()*34));
  r('dash',.09,()=>C.phone?(pad('dash',1),pad('dash',0)):tap(one(['ShiftLeft','ShiftRight'])));
  r('dodge',.03,()=>{if(C.phone)return;hold('KeyA',false);hold('KeyD',false);tap('ShiftLeft')});
  r('focus',.03,()=>C.phone?(pad('focus',1),pad('focus',0)):setGoing(n,'KeyC',20+pick()*60));
  r('draw',P.item||P.form?.012:.12,()=>{job=draw(one(w.shapes||Object.keys(SHAPES)),one(w.inks||['solid','solid','boom','bounce']))});
  r('pour',.03,()=>{job=pourOut(one(w.pours||POURS))});
  r('grab',.09,()=>C.phone?(pad('grab',1),pad('grab',0)):P.form?setGoing(n,'KeyE',4+pick()*40):tap('KeyE'));
  r('drop',.012,()=>C.phone?(pad('drop',1),pad('drop',0)):tap('KeyB'));
  r('morph',P.form?.006:.02,()=>{setInk(one(w.forms||INK));C.phone?(pad('morph',1),pad('morph',0)):tap('KeyF')});
  if(P.form)r('alt',.3,()=>C.phone?(pad('alt',1),job=Array(12).fill(()=>0).concat(()=>pad('alt',0))):setGoing(n,'KeyQ',8+pick()*30));
  r('slot',.03,()=>{const c=one(['KeyZ','KeyN','KeyV']);if(C.phone)return;if(pick()<.25)setGoing(n,c,36);else tap(c)});
  r('swap',.02,()=>C.phone||tap('KeyK'));r('rub',.02,()=>C.phone||tap('KeyL'));
  r('wheel',.02,()=>C.phone||cv().dispatchEvent(new WheelEvent('wheel',{deltaY:one([-100,100,30]),bubbles:true,cancelable:true})));
  r('pause',.002,()=>tap('KeyP'));
  if(S.test){r('free',.01,()=>tap('KeyY'));r('fight',.01,()=>tap('KeyG'));r('ups',.01,()=>tap('KeyU'));r('clear',.004,()=>tap('KeyR'));
    r('add',.12,()=>{const k=document.getElementById('tkind');k.value=one([...k.options].map(o=>o.value));tap('KeyT')})}
}

/* the second fighter, through the hidden test switch: chases, hits, and tries everything now and then */
let fjob={};
function friend(n){const g=G(),p=g.players?.[1];if(!p||g.S.mode!=='play'){fjob={};return}const X=p.P,on=(a,len)=>{g.second(a,true);fjob[a]=n+len};
  for(const a in fjob)if(fjob[a]<=n){g.second(a,false);delete fjob[a]}
  if(n%12===0){let b=null,d=1e9;for(const e of g.E){const q=Math.hypot(e.x-X.x,e.y-X.y);if(q<d){d=q;b=e}}const to=p.pencil.by!==X?(p.pencil.by||p.pencil).x:b?b.x:X.x+(pick()<.5?-90:90);
    if(Math.abs(to-X.x)>40)on(to>X.x?'right':'left',12);if(b&&d<240&&pick()<.8)on('hit',5);
    for(const[a,r,len]of[['jump',.12,12],['down',.03,8],['dash',.08,2],['grab',.12,6],['draw',X.item?.01:.12,1],['guard',.06,20],['morph',.03,1],['alt',.08,12],['focus',.02,30],['ink',.1,1],['drop',.01,1]])if(!fjob[a]&&pick()<r)on(a,len)}}

/* ---------- running it ---------- */
T.start=()=>{const s=C.start||{};window.__in('(n,sc,up,pr)=>{play(n,sc,up,pr)}')(s.wave||1,s.score||0,s.up||{},s.prestige||0)};
let n=0;
T.begin=()=>{reader();if(C.test)document.getElementById('test').click();else if(C.start)T.start();else document.getElementById('play').click()};
T.step=(m,keep)=>{const out=[];for(let i=0;i<m;i++){n++;
    if(!C.quiet)bot(n);if(C.fill&&n%20===0)G().ink=1400;if(C.two)friend(n);const poke=C.poke?.[n];if(poke&&G().S.mode==='play')(0,eval)(poke);
    /* most frames are a sixtieth of a second, some are late */
    clock+=n%97===0?41:n%31===0?25:1000/60;
    const due=timers.filter(t=>t.at<=clock);timers=timers.filter(t=>t.at>clock);for(const t of due)t.f();
    const r=cv().getBoundingClientRect(),k=[r.width,r.height].join();if(k!==sizeKey){sizeKey=k;sizer?.()}
    const f=frames;frames=[];for(const q of f)q(clock);
    const[v,p]=look(n);out.push(keep?p:v)}
  const g=G();return{out,errors:T.errors,at:{n,mode:g.S.mode,wave:g.wave,score:g.score,hp:Math.round(g.P.hp),E:g.E.length,B:g.B.length}}};
})();
