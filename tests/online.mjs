/* Links two real windows of the game and checks that both show the same fight.  node tests/online.mjs [group] [ms one way] [loss 0..1] */
import {serve} from '../server/server.mjs';import {open,testable} from './chrome.mjs';
const only=process.argv[2]&&process.argv[2]!=='all'?process.argv[2].split(','):null,ms1=+(process.argv[3]||0),loss=+(process.argv[4]||0),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let bad=0,n=0;const ok=(v,s,x='')=>{n++;if(!v)bad++;console.log((v?'ok      ':'FAILED  ')+s+(v?'':' '+JSON.stringify(x)))};
const until=async(p,x,ms=12000)=>{for(let i=0;i<ms/50;i++){if(await p.in(x))return true;await sleep(50)}return false};
const s=await serve({port:0,dress:testable}),c=await open(),url=`http://127.0.0.1:${s.port}/`;
const win=async(name,sv,o={})=>{const p=await c.page(name,'<script>{\n}\n</script>',o);await p.cmd('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.protocol!=='about:')if(${!!sv}&&!localStorage.getItem('stolen-pencil-test'))for(const [k,v] of Object.entries(${JSON.stringify(sv||{})}))localStorage.setItem(k,v);if(location.protocol!=='about:')localStorage.setItem('stolen-pencil-test',1)`});
  p.in=x=>p.run(`__in(${JSON.stringify(x)})`);p.key=(code,down)=>p.cmd('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code});p.tap=async(code,ms=70)=>{await p.key(code,true);await sleep(ms);await p.key(code,false)};
  p.mouse=(type,x,y,buttons=0,button='none')=>p.cmd('Input.dispatchMouseEvent',{type,x,y,button,buttons});p.open=async()=>{await p.cmd('Page.navigate',{url});for(let i=0;i<200;i++){await sleep(40);if(await p.run('!!window.__in'))return}throw Error('no game')};await p.open();return p};
const slow=p=>p.in(`net.link.bad={ms:${ms1},jitter:${ms1/3},loss:${loss}}`);
const link=async(a,b,code)=>{code??=await a.in('net.host()');await b.in(`net.join('${code}')`);const r=await until(a,`net.state==='linked'`)&&await until(b,`net.state==='linked'`);if(r){await slow(a);await slow(b)}return r};
/* stop the fight, give the last pictures time to arrive, and compare what both know */
const LOOK=`(()=>{const r=v=>Math.round(v),pl=p=>[p.no,r(p.P.x),r(p.P.y),r(p.P.hp),r(p.ink),r(p.stam),!!p.P.dead,p.P.form||'',p.P.item?.id||0,p.P.back?.id||0,p.INKMAX,JSON.stringify(p.UP),p.pencil.by?1:0,p.tricks.map(t=>t.k).join()];
  return JSON.stringify({mode:S.mode,wave,score,prestige,P:[...players].sort((a,b)=>a.no-b.no).map(pl),E:E.map(e=>[e.kind,r(e.x),r(e.y),r(e.hp),!!e.boss,e.item?.id||0,e.atk?.type||'']),pals:pals.map(e=>[e.kind,r(e.x),r(e.y),e.own.no]),B:B.map(b=>[b.id,b.kind,b.mat,r(b.x),r(b.y),r(b.hp),b.st.length,b.st.flat().length,b.own?.no??-1]),shots:shots.length,big,plat:PLAT.map(q=>[r(q.x),r(q.y),!!q.off]),tw:[...twist],cells:[...M].join('')})})()`;
/* numbers are sent rounded, so one apart is the same */
const near=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<=1:Array.isArray(a)&&Array.isArray(b)?a.length===b.length&&a.every((v,i)=>near(v,b[i])):a===b;
async function same(a,b,what,quiet){
  await a.in('net.hold=true');await sleep(350+ms1*6);let x,y,d;for(let i=0;i<8;i++){x=JSON.parse(await a.in(LOOK));y=JSON.parse(await b.in(LOOK));d=Object.keys(x).filter(k=>!near(x[k],y[k]));if(!d.length)break;await sleep(150)}
  await a.in('net.hold=false');const off=d.map(k=>k==='cells'?['cells',[...x.cells].filter((v,i)=>v!==y.cells[i]).length]:[k,JSON.stringify(x[k]).slice(0,400),JSON.stringify(y[k]).slice(0,400)]);if(!quiet||d.length)ok(!d.length,'both see the same: '+what,off);return!d.length}
const clean=(p,w)=>{ok(!p.errors.length,'no errors in '+w,p.errors.slice(0,3));p.errors.length=0};
const fresh=async(sv1,sv2)=>{const a=await win('host',sv1),b=await win('friend',sv2);return[a,b,await link(a,b)]};
const begin=async(a,b,wave)=>{await a.in('net.start()');const r=await until(b,`S.mode==='play'`);if(wave)await a.in(`startWave(${wave})`);return r};
const strong='each(()=>{P.mh=P.hp=9999;me.INKMAX=me.ink=20000;me.STMAX=me.stam=2000})';
const SV=o=>({'stolen-pencil-save':JSON.stringify(o)});
const groups={
async start(){
  const [a,b,l]=await fresh();ok(l,'two games link with a code');ok(await b.in('you.no===1&&you.col!==COL.hero&&players.length===2'),'the friend is player two');
  ok(await begin(a,b),'both start when the host starts');ok(await a.in('E.length===0&&wave===1')&&await b.in('$("start").hidden&&!document.body.classList.contains("home")'),'at wave 1, start screen gone');
  const x0=await a.in('net.far().P.x');await b.key('KeyD',true);await sleep(500+ms1);await b.key('KeyD',false);await sleep(300+ms1*2);const x1=await a.in('net.far().P.x');ok(x1>x0+120,'the friend can run',[x0,x1]);ok(await a.in('P.x')<700,'and only their own fighter moves');
  await b.key('KeyW',true);ok(await until(a,'net.far().P.y<FLOOR-60',2000+ms1*2),'the friend can jump');await b.key('KeyW',false);
  await a.key('KeyA',true);await sleep(500);await a.key('KeyA',false);await sleep(300+ms1*2);ok(Math.abs(await b.in('players[1].P.x')-await a.in('P.x'))<3,'the friend sees the host run');
  await same(a,b,'start of a run');
  await b.tap('Digit6');await sleep(200+ms1*2);ok(await a.in('net.far().sel')==='fire'&&await a.in('you.sel')==='solid','inks are picked apart',await a.in('net.far().sel'));await b.tap('Digit1');await sleep(100+ms1*2);
  /* draw a blade in front, with the mouse */
  const at=await b.in('({x:P.x*Z+OX,y:(P.y-40)*Z+OY+cv.getBoundingClientRect().top})');await b.mouse('mousePressed',at.x+30,at.y,2,'right');for(let i=1;i<=10;i++){await b.mouse('mouseMoved',at.x+30+i*8,at.y-i*2,2,'right');await sleep(16)}
  ok(await until(a,'!!net.far().sketch?.on',2000+ms1*2),'the host sees the pen');const pen=await b.in('you.sketch.st[0].length');await b.mouse('mouseReleased',at.x+110,at.y-20,0,'right');
  ok(await until(a,'!net.far().sketch',2000+ms1*3),'and that it is finished');await sleep(300+ms1*2);ok(await a.in('B.length+(net.far().P.item?1:0)')>=1&&pen>8,'it became a drawing',[pen,await a.in('B.length')]);await same(a,b,'a drawing by the friend');
  await a.in(strong);await a.in('E=[];queue=["grunt"];waveT=1e6;net.far().P.x=900;P.x=700;B=B.slice(0,1);if(!net.far().P.item)as(net.far(),()=>{B[0].x=P.x;B[0].y=P.y-40;B[0].own=me})');if(!await a.in('!!net.far().P.item')){await b.tap('KeyE');await sleep(400+ms1*3)}
  ok(await a.in('!!net.far().P.item')&&await b.in('!!P.item&&P.item.held===P'),'the friend holds it');await b.mouse('mouseMoved',1200,300);await b.tap('KeyE');await sleep(500+ms1*2);ok(await a.in('!net.far().P.item'),'and throws it');await same(a,b,'after a throw');
  /* hitting */
  await a.in('(()=>{const e=fighter("grunt",net.far().P.x+45,net.far().P.y);e.spawn=0;e.dummy=1;e.hp=e.mh=500;E.push(e)})()');await b.mouse('mouseMoved',1200,560);for(let i=0;i<4;i++){await b.mouse('mousePressed',1200,560,1,'left');await sleep(50);await b.mouse('mouseReleased',1200,560,0,'left');await sleep(250)}
  ok(await a.in('E[0].hp')<500,'the friend can hit');await same(a,b,'after hitting');
  await b.key('KeyC',true);ok(await until(a,'net.far().foc',1500+ms1*2)&&!await a.in('you.foc'),'bullet time is their own');await b.key('KeyC',false);await until(a,'!net.far().foc');
  await b.key('KeyX',true);ok(await until(a,'net.far().keys.guard',1500+ms1*2),'and so is guarding');await b.run('window.dispatchEvent(new Event("blur"))');ok(await until(a,'!net.far().keys.guard',1500+ms1*2)&&await a.in('S.mode')==='play','leaving the window lets go of the keys and does not pause');await b.key('KeyX',false);
  await b.tap('KeyP');ok(await until(a,`S.mode==='pause'`)&&await until(b,`S.mode==='pause'&&!$('over').hidden`),'the friend can pause both');await a.tap('KeyP');ok(await until(b,`S.mode==='play'&&$('over').hidden`),'and the host can go on');
  await b.tap('KeyH');ok(!await b.in('fieldBook.open'),'the encyclopedia stays shut while linked');
  clean(a,'the host');clean(b,'the friend');await a.close();await b.close()},
async ink(){
  const [a,b]=await fresh();await begin(a,b);await a.in(strong);await a.in('E=[];queue=["grunt"];waveT=1e6');
  for(const m of ['sand','water','fire','oil','powder','lava','acid','ice'])await a.in(`pour(XL+200+140*${['sand','water','fire','oil','powder','lava','acid','ice'].indexOf(m)},300,XL+300+140*${['sand','water','fire','oil','powder','lava','acid','ice'].indexOf(m)},300,POUR.${m})`);
  for(let i=0;i<3;i++){await sleep(700);await same(a,b,'loose ink '+(i+1))}
  await a.in('each(()=>{me.INKMAX=980;me.ink=980})');await b.tap('Digit4');await b.mouse('mousePressed',500,300,2,'right');for(let i=1;i<9;i++){await b.mouse('mouseMoved',500+i*14,300,2,'right');await sleep(20)}await b.mouse('mouseReleased',620,300,0,'right');await sleep(400+ms1*2);await same(a,b,'sand poured by the friend');ok(await b.in('you.ink<975'),'which costs the friend ink',await b.in('you.ink'));
  await a.in('setMap(true)');await sleep(300+ms1*2);await a.in('pour(XR-300,200,XR-100,200,2)');await sleep(500);await same(a,b,'the bigger canvas');
  clean(a,'the host');clean(b,'the friend');await a.close();await b.close()},
async waves(){
  const [a,b]=await fresh();await begin(a,b);let bad1=0;
  for(const w of [2,4,5,8,10,13,15,18,20,23,25,28,30]){await a.in(strong);await a.in(`E=[];pals=[];startWave(${w});waveT=.1`);await sleep(w%5?1700:3200);await a.in('P.atk||(me.keys.hitq=.2)');if(!await same(a,b,'wave '+w,true))bad1++}
  ok(!bad1,'the same enemies in thirteen waves, bosses too');clean(a,'the host');clean(b,'the friend');await a.close();await b.close()},
async forms(){
  const [a,b]=await fresh();await begin(a,b);await a.in(strong);let bad1=0;
  for(const k of ['solid','boom','bounce','sand','water','fire','oil','powder','lava','acid','ice']){
    /* flames from the last form would light the oil */
    await a.in(`clearPowder();each(()=>{P.burn=0;P.mh=P.hp=9999;me.INKMAX=me.ink=20000;me.STMAX=me.stam=2000;me.tcd=0;P.form=null});waveT=1e6;queue=["grunt"];E=[];(()=>{for(const d of [-160,160]){const e=fighter('grunt',net.far().P.x+d,FLOOR);e.spawn=0;e.hp=e.mh=900;E.push(e)}})()`);
    await b.in(`setInk('${k}')`);await sleep(120+ms1);await b.tap('KeyF');const on=await until(a,`net.far().P.form==='${k}'`,2500+ms1*3);if(!on){ok(0,'the friend becomes '+k);continue}await sleep(250);await b.tap('KeyE');await sleep(350);await b.tap('KeyQ');await sleep(250);if(!await same(a,b,k+' form',true))bad1++;await b.tap('KeyF');await sleep(200+ms1)}
  ok(!bad1,'all eleven ink forms and their moves look the same');clean(a,'the host');clean(b,'the friend');await a.close();await b.close()},
async combos(){
  const [a,b]=await fresh();await begin(a,b);
  /* a clean floor, the friend at 760 with enemies that far away from them */
  const prep=async(xs,more='')=>{await a.in(`allUp();clearPowder();clearTracks();B=[];E=[];queue=["grunt"];waveT=1e6;P.x=400;P.form=null;as(net.far(),()=>{clearTricks();P.x=760;P.y=FLOOR;P.vx=P.vy=0;P.f=1;P.form=null;P.item=null;${more}for(const d of ${JSON.stringify(xs)}){const e=fighter('grunt',P.x+d,FLOOR);Object.assign(e,{hp:300,mh:300,dummy:true,spawn:0,ground:true,f:-1});E.push(e)}});${strong}`);
    await until(b,`abs(P.x-760)<2&&!P.form&&E.length===${xs.length}`);await sleep(150+ms1);await point()};
  const point=async(dx=235)=>{const q=await b.in(`({x:(P.x+${dx})*Z+OX,y:(P.y-44)*Z+OY+cv.getBoundingClientRect().top})`);await b.mouse('mouseMoved',q.x,q.y)};
  const become=async(code,k)=>{await b.tap(code);await sleep(60);await b.tap('KeyF');ok(await until(a,`net.far().P.form==='${k}'`)&&await until(b,`P.form==='${k}'`),'the friend becomes '+k);await point()};
  await prep([330]);await become('Digit3','bounce');await b.in('window.arm=[];window.look1=setInterval(()=>{if(P.rxMove)arm.push(P.rxMove.ax)},8)');await b.tap('KeyQ');ok(await until(b,`P.rxMove?.k==='pull'&&P.rxMove.foe===E[0]`,2000+ms1*3),'the friend sees their own arm reach out');await b.tap('Digit1');await b.tap('KeyJ');
  ok(await until(a,`net.far().P.rxImpact&&net.far().P.form==='solid'&&net.far().combo===2`),'Rubber into Iron launches',await a.in('[net.far().P.form,net.far().combo,net.far().P.x,E.map(e=>[e.x,e.vx,e.hp])]'));ok(await until(b,'P.rxImpact&&E[0].hp<280')&&!await a.in('P.rxImpact||you.combo'),'on both screens, and only for the friend');
  ok(await b.in('clearInterval(look1);arm.length>5&&Math.max(...arm)>P.x+200&&arm.every(Number.isFinite)'),'the arm went all the way',await b.in('arm'));
  await prep([72,130,187]);await become('Digit4','sand');await b.tap('KeyE');ok(await until(b,'E.every(e=>e.mire>0)'),'Quicksand holds three');await b.tap('Minus');await b.tap('KeyE');ok(await until(b,'E.every(e=>e.frozen>0)'),'Flash freeze right after it');
  await b.tap('Digit1');await b.tap('KeyQ');ok(await until(a,'E.every(e=>!(e.frozen>0)&&e.hp<250)')&&await until(b,'E.every(e=>!(e.frozen>0)&&e.hp<250)'),'and an Iron charge breaks them',await a.in('E.map(e=>[e.frozen,e.hp])'));
  ok(await b.in("['sand','ice'].every(k=>{const v=specialWait(me,k);return v>0&&v<5&&$('ink-'+k).classList.contains('rxCold')})&&!specialWait(me,'fire')"),'the friend sees which inks still have to wait',await b.in('me.reserve'));
  const wait=await a.in("specialWait(net.far(),'sand')")-await b.in("specialWait(me,'sand')");ok(Math.abs(wait)<.5+ms1/500,'and for how long',wait);
  /* skating. What it sends is counted */
  const TRACKS=`JSON.stringify(iceTracks.filter(t=>t[4]>now+.6).map(t=>t.map(v=>Math.round(v))))`,same1=async what=>{await a.in('net.hold=true');await sleep(400+ms1*6);const x=JSON.parse(await a.in(TRACKS)),y=JSON.parse(await b.in(TRACKS));await a.in('net.hold=false');ok(x.length>2&&near(x,y),'both see the same ice: '+what,[x.length,y.length,x.slice(-2),y.slice(-2)])};
  await prep([]);await become('Minus','ice');await a.in(`window.sent1=0;net.link.sure=(f=>(d,q)=>{sent1+=JSON.stringify((d.ev||[]).filter(e=>e[0]==='ice')).length;return f(d,q)})(net.link.sure);window.go1=clock1();function clock1(){return performance.now()/1000}`);
  await b.key('KeyD',true);await b.key('KeyQ',true);ok(await until(b,'P.rxSkate&&iceTracks.length>3'),'the friend skates');await b.key('KeyW',true);ok(await until(b,'P.y<FLOOR-90'),'and climbs');const kb=await a.in('sent1/1000/(performance.now()/1000-go1)');ok(kb>0&&kb<4,'without sending much ice',kb.toFixed(2)+' kB/s');
  await b.key('KeyQ',false);await b.tap('Digit6');ok(await until(a,"net.far().P.form==='fire'&&net.far().P.rxLift>now-.5",2500+ms1*3)&&await until(b,'P.rxFire'),'off the ramp into Fire, with Skate let go first',await a.in('[net.far().P.form,net.far().P.rxLift-now]'));await b.key('KeyW',false);await b.key('KeyD',false);await same1('a ramp');
  await prep([100],"const w=makeBody([[{x:0,y:0},{x:159,y:-5}],[{x:26,y:-13},{x:26,y:15}]],'solid');w.own=me;take(P,w);");await become('Digit3','bounce');ok(await until(b,"P.item?.kind==='blade'"),'the friend has a blade');await b.tap('KeyJ',30);await b.tap('Digit6',30);
  if(ms1<20)ok(await until(b,'E[0].burn>0&&E[0].hp<300')&&await a.in("net.far().P.form==='fire'&&net.far().combo===1"),'and swings it burning',await a.in('[net.far().P.form,net.far().combo,E[0].burn]'));
  await prep([]);await become('Digit5','water');await b.tap('ControlLeft');ok(await until(b,'P.melt&&P.puddle')&&await a.in('!P.puddle'),'a tap on Ctrl keeps the friend melted');await sleep(400);ok(await a.in('net.far().P.melt'),'until');await b.tap('ControlLeft');ok(await until(b,'!P.melt&&!P.puddle'),'the next');
  await b.tap('ControlLeft');await until(b,'P.melt');await a.in('as(net.far(),()=>{P.hp=0;die(P,0,-100)})');await until(b,'P.dead');await a.in('as(net.far(),()=>getUp())');ok(await until(b,'!P.dead')&&!await b.in('P.puddle||P.melt'),'and a knockdown ends it');
  clean(a,'the host');clean(b,'the friend');
  /* gone halfway: the host lets go for them, and they see the ice that was there when they come back */
  await prep([330]);await become('Digit3','bounce');await a.in('as(net.far(),()=>{triggerAction()})');ok(await until(a,'!!E[0].rxReel',2000),'the friend reels someone in');await a.in('net.hold=true;each(()=>{P.x=me.no?1000:400;P.y=FLOOR;P.form="ice"});as(net.far(),()=>{const t={tail:null};for(let i=0;i<30;i++)extendTrack(t,1000+i*30,700-i*3,1030+i*30,697-i*3)});for(const t of iceTracks)t[4]=now+60;net.hold=false');
  await b.close();ok(await until(a,`net.state==='lost'&&net.hold`,14000),'and is gone');const code=await a.in('net.wait()'),b2=await win('friend again');ok(await link(a,b2,code)&&await until(b2,`S.mode==='play'`),'the friend comes back');await until(b2,'iceTracks.length>20',3000);
  ok(await a.in('iceTracks.length')===await b2.in('iceTracks.length')&&await b2.in('iceTracks.length')>=30,'and sees the old ice',[await a.in('iceTracks.length'),await b2.in('iceTracks.length')]);
  await a.in('E=[];const e=fighter("grunt",net.far().P.x+300,FLOOR);Object.assign(e,{hp:300,mh:300,dummy:true,spawn:0});E.push(e);as(net.far(),()=>{switchBody(P,"bounce");P.shot=0;P.y=FLOOR;P.rxMove=null;me.keys.hitq=0;me.mouse.wx=e.x;me.mouse.wy=e.y-44;triggerAction()})');await until(a,'!!E[0].rxReel',2000);await b2.in('net.leave()');await until(a,`net.state==='lost'`,6000);await a.in('net.alone()');await sleep(500);ok(await a.in("players.length===1&&!E[0].rxReel&&S.mode==='play'"),'left for good halfway a pull: the enemy is free');
  clean(a,'the host');clean(b2,'the friend');await a.close();await b2.close()},
/* nonsense from the other side must not crash, cheat or stay */
async nonsense(){
  const [a,b]=await fresh();await begin(a,b);await a.in(strong);await a.in('E=[];queue=["grunt"];waveT=1e6');await b.in("setInk('water')");await b.tap('KeyF');await until(a,"net.far().P.form==='water'");
  await b.in(`(()=>{const odd=[null,undefined,0,-1,1e308,'','solid2','__proto__','constructor',{},[],['ice'],{k:'ice'},true];const q=[];for(const n of ['pickInk','power','melt','press','morph','sel','go'])for(const v of odd)q.push([n,'x',{},v,v]);for(const v of odd)q.push(['keys',null,null,v],['keys',null,null,{alt:v,right:v,ax:v}],['pickInk',v,v,'bounce'],['press',v,v,'alt']);net.link.sure({a:q});net.link.fast({n:1e9,x:'a',y:null,sx:{},sy:'9',p:'x',t:[],pad:{}})})()`);
  await sleep(700+ms1*3);ok(await a.in(`players.every(p=>['x','y','vx','vy'].every(k=>Number.isFinite(p.P[k]))&&Number.isFinite(p.ink)&&INKS.includes(p.sel)&&(!p.P.form||!!FORM[p.P.form]))&&S.mode==='play'`),'the host stays whole after odd requests',await a.in('[S.mode,...players.map(p=>[p.P.x,p.P.y,p.P.vx,p.P.vy,p.P.form,p.sel,p.ink])].map(String)'));
  await a.in('each(()=>{for(const k in me.keys)me.keys[k]=0;me.ink=100;P.form="solid";P.shot=0;P.rxMove=P.atk=null});as(net.far(),()=>{me.tcd=4})');await b.in("net.link.sure({a:Array.from({length:60},()=>['power',null,null]).concat(Array.from({length:60},()=>['pickInk',null,null,'fire']))})");await sleep(300+ms1*3);ok(await a.in("!net.far().tricks.length&&net.far().P.form!=='fire'"),'asking often does not get around the wait or the ink',await a.in('[net.far().tricks.length,net.far().P.form,net.far().ink]'));
  clean(a,'the host');
  await a.in(`net.link.sure({t:performance.now()/1000,ev:[['ice','abc'],['ice',null],['ice',[null,5,'x',{},[NaN,'a',{},null],['1',2,3,4,1e99,9,7],Array(9).fill(1e308)]],['ice',Array.from({length:5000},(_,i)=>[i,1,i+1,1,1e9,0,i+50])]],i:-1})`);await sleep(500+ms1*3);ok(await b.in(`iceTracks.length<=288&&iceTracks.every(t=>Array.isArray(t)&&t.length===7&&t.every(Number.isFinite))&&S.mode==='play'`),'nor does odd ice hurt the friend',await b.in('iceTracks.slice(0,3)'));
  clean(b,'the friend');await a.close();await b.close()},
async cards(){
  const [a,b]=await fresh(null,null);await b.in(`(()=>{you.SV=readSave({pts:500,buy:[]});store()})()`);await b.in(`net.link.sure({a:[['sv',null,null,you.SV]]})`);await sleep(200+ms1*2);ok(await a.in('net.far().SV.pts')===500,'the host knows the friend\'s own save');
  await begin(a,b);await a.in('E=[];queue=[];waveT=0;wave=1;offer()');ok(await until(b,`S.mode==='pick'&&!$('pick').hidden`),'cards come up for both');
  ok(await b.in('$("cards").children.length===3&&$("cards2").hidden')&&JSON.stringify(await b.in('you.offered'))===JSON.stringify(await a.in('net.far().offered')),'the friend sees their own three');await sleep(800);
  const mine=await b.in('you.offered[1]'),his=await a.in('you.offered[0]');await b.run('document.querySelectorAll("#cards button")[1].click()');await sleep(200+ms1*2);ok(await a.in('net.far().picked&&!you.picked&&S.mode==="pick"'),'the friend picks first');ok(await b.in('$("pickt").textContent.startsWith("Waiting")'),'and is told to wait');
  await a.run('document.querySelectorAll("#cards button")[0].click()');ok(await until(b,`S.mode==='play'&&$('pick').hidden`),'then the wave starts');await sleep(200+ms1*2);ok(await a.in(`net.far().UP['${mine}']>=1&&you.UP['${his}']>=1`)&&await b.in(`you.UP['${mine}']>=1`),'each has their own card');await same(a,b,'after picking');
  await a.in('each(()=>pay(3))');ok(await until(b,'you.SV.pts>500'),'points earned reach the friend\'s save');ok(await b.in('JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>localStorage.getItem(k)===JSON.stringify(you.SV))||"x")||"{}").pts>500'),'and are stored there');ok(await a.in('you.SV.pts<500'),'the host only gets their own');
  await a.in('prestige=0;wave=30;E=[];rise()');ok(await until(b,`S.mode==='pick'&&you.offered.length>0&&you.offered[0] in POWERS`),'wave 30 gives the friend a power too');await sleep(800);const pw=await b.in('you.offered[0]');await b.run('document.querySelector("#cards button").click()');await a.run('document.querySelector("#cards button").click()');
  ok(await until(b,`S.mode==='play'&&you.SV.pow.includes('${pw}')&&!you.SV.due`),'which they keep',await b.in('JSON.stringify(you.SV)'));ok(await b.in('prestige')===1,'and both are at prestige 1');
  clean(a,'the host');clean(b,'the friend');await a.close();await b.close()},
async ends(){
  const [a,b]=await fresh();await begin(a,b);await a.in('E=[];queue=["grunt"];waveT=1e6;as(net.far(),()=>{P.hp=0;die(P,100,-200)})');ok(await until(b,'you.P.dead&&you.down>0'),'the friend goes down');await sleep(500);await same(a,b,'one down');
  await a.in('as(net.far(),()=>getUp())');ok(await until(b,'!you.P.dead'),'and gets up');await same(a,b,'up again');
  await a.in('each(()=>{P.hp=0;die(P,100,-200)})');ok(await until(b,`S.mode==='over'&&!$('over').hidden`),'when both are down the run ends for both');ok(await a.in('!$("over").hidden'),'on both screens');
  await a.in('net.start()');ok(await until(b,`S.mode==='play'&&$('over').hidden&&wave===1`),'the host starts another');await sleep(300);await same(a,b,'the second run');
  /* Undo */
  await a.in(`you.SV.pow.push('undo');E=[];each(()=>{P.hp=0;die(P,0,0)})`);ok(await until(a,`!$('undoAsk').hidden`),'the host is asked about Undo');await sleep(300+ms1*2);ok(await b.in(`$('over').hidden&&S.mode==='over'`),'the friend waits');await sleep(700);await a.in('answerUndo(true)');ok(await until(b,`S.mode==='play'&&!you.P.dead`),'and plays on after it');await sleep(200);await same(a,b,'after Undo');
  clean(a,'the host');clean(b,'the friend');await a.close();await b.close()},
async leave(){
  const [a,b]=await fresh();await begin(a,b);await a.in(strong);await sleep(1500);await a.in('startWave(6)');await b.close();ok(await until(a,`net.state==='lost'&&net.hold`,14000),'the host hears that the friend is gone and the fight waits');const t=await a.in('now');await sleep(400);ok(await a.in('now')===t,'nothing moves meanwhile');
  const code=await a.in('net.wait()'),b2=await win('friend again');ok(await link(a,b2,code),'the friend comes back with a new code');ok(await until(b2,`S.mode==='play'&&wave===6`)&&!await a.in('net.hold'),'into the same fight');await sleep(500);await same(a,b2,'after coming back');
  await b2.in('net.leave()');ok(await until(a,`net.state==='lost'&&net.why==='left'`,6000),'the host hears that they left');ok(await b2.in(`S.mode==='menu'&&you.no===0&&you.col===COL.hero&&players.length===1&&!net.role`),'the friend is back at the start, alone');
  await a.in('net.alone()');const t2=await a.in('now');await sleep(400);ok(await a.in(`S.mode==='play'&&players.length===1&&!net.role&&now>${t2}`),'the host goes on alone');
  await a.in('toMenu()');ok(await link(a,b2),'and they can link again');await begin(a,b2);await sleep(400);await same(a,b2,'a new game');await a.in('net.leave()');ok(await until(b2,`net.state==='lost'&&net.why==='left'`,6000),'the friend hears that the host left');
  await b2.in('net.leave()');await b2.in('play()');await sleep(500);ok(await b2.in(`S.mode==='play'&&players.length===1&&now>.2&&opts.diff===opts.diff`),'and can play alone after it');
  /* Undo when the friend has just gone */
  ok(await a.in('S.mode')==='menu','the host is at the start again');await link(a,b2);await begin(a,b2);await a.in(`you.SV.pow.push('undo');E=[];each(()=>{P.hp=0;die(P,0,0)})`);await until(a,`!$('undoAsk').hidden`);await b2.in('net.leave()');await until(a,`net.state==='lost'`);await sleep(700);await a.in('answerUndo(true)');await sleep(300);ok(await a.in(`S.mode==='play'&&players.length===1&&!P.dead&&!net.role`),'Undo after the friend has gone plays on alone');
  clean(a,'the host');clean(b2,'the friend');await a.close();await b2.close()},
/* the same with real clicks on the real buttons */
async screens(){
  const [a,b]=[await win('host'),await win('friend')],click=(p,id)=>p.in(`(()=>{const q=$('${id}'),r=q.getBoundingClientRect();if(!r.width||q.disabled)return'not there';q.click();return 1})()`),shows=id=>`!!$('${id}').getClientRects().length`;
  ok(await a.in(shows('coopA')),'the button is on the start screen');await click(a,'coopA');await click(a,'comake');ok(await until(a,"$('cocode').textContent.length===6"),'making a code');const code=await a.in("$('cocode').textContent");
  await click(b,'coopA');await b.in("$('coin').focus()");await b.cmd('Input.insertText',{text:'zzzzzz'});await b.in("$('coform').requestSubmit()");ok(await until(b,"$('cosay').classList.contains('bad')"),'a wrong code says so',await b.in("$('cosay').textContent"));
  await b.in("$('coin').value=''");await b.cmd('Input.insertText',{text:code.toLowerCase().slice(0,3)+' '+code.slice(3)});await b.in("$('coform').requestSubmit()");ok(await until(a,shows('cogo')),'Start appears for the host');ok(!await b.in(shows('cogo')),'and not for the friend');await slow(a);await slow(b);
  await click(a,'cogo');ok(await until(b,`S.mode==='play'&&$('coop').hidden`)&&await a.in(`S.mode==='play'&&$('coop').hidden`),'both go into the fight');await sleep(400);await same(a,b,'started from the screens');
  await b.tap('KeyP');await until(a,`S.mode==='pause'`);await until(b,shows('over'));await click(b,'again');ok(await until(a,`S.mode==='play'`),'the friend can end the pause with the button');
  await b.cmd('Page.navigate',{url:'about:blank'});ok(await until(a,shows('drwait'),14000),'the host is asked when the friend drops out',await a.in("$('drt').textContent"));if(process.env.PICS)await a.shot(process.env.PICS+'/dropped.png');
  await click(a,'drwait');ok(await until(a,"net.state==='waiting'&&$('cocode').textContent.length===6&&"+shows('cocode')),'waiting shows a new code');const code2=await a.in("$('cocode').textContent");await b.open();await click(b,'coopA');await b.in(`$('coin').value='${code2}';$('coform').requestSubmit()`);
  ok(await until(b,`S.mode==='play'`)&&await until(a,"$('drop').hidden&&!net.hold"),'the friend is back in the fight');await sleep(300);await same(a,b,'back in with the new code');
  await b.cmd('Page.navigate',{url:'about:blank'});await until(a,shows('dralone'),14000);await click(a,'dralone');ok(await until(a,"$('drop').hidden&&S.mode==='play'&&!net.role&&players.length===1"),'going on alone');
  await b.open();await a.in('toMenu()');ok(await a.in("!$('start').hidden"),'back at the start screen');await click(a,'coopA');await click(a,'comake');await until(a,"$('cocode').textContent.length===6&&net.state==='waiting'");await click(b,'coopA');await b.in(`$('coin').value='${await a.in('net.code')}';$('coform').requestSubmit()`);await until(a,shows('cogo'));await click(a,'cogo');await until(b,`S.mode==='play'`);
  await a.cmd('Page.navigate',{url:'about:blank'});ok(await until(b,shows('drmenu'),14000),'the friend hears that the run is over');if(process.env.PICS)await b.shot(process.env.PICS+'/over.png');await click(b,'drmenu');ok(await until(b,"S.mode==='menu'&&!$('start').hidden&&!net.role&&you.no===0"),'and gets back to the start');await click(b,'play');ok(await b.in("S.mode==='play'"),'and can play alone');
  clean(a,'the host');clean(b,'the friend');await a.close();await b.close()}};
for(const k in groups)if(!only||only.includes(k)){console.log('\n'+k);try{await groups[k]()}catch(e){ok(0,k+' stopped',e.message)}}
await c.close();await s.close();console.log(bad?`\n${bad} of ${n} FAILED`:`\nAll ${n} fine`);process.exit(bad?1:0);
