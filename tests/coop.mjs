/* Checks the agreed rules for two players (?two), from what a player would notice.   node tests/coop.mjs index.html [part of a group name] */
import {readFileSync} from 'node:fs';
import {open} from './chrome.mjs';
const html=readFileSync(process.argv[2]||'index.html','utf8'),only=process.argv[3]||'',chrome=await open();

/* the enemies of every wave before there were two players: waves 1 to 10 in order, later ones only counted, without the extra five of a Shrunk wave */
const ORDER=['grunt grunt grunt','grunt thief suit grunt','grunt thief suit thief suit brute','grunt thief eraser suit thief suit grunt brute','rubber grunt grunt','grunt thief eraser eraser suit thief suit thief suit grunt brute brute',
  'grunt thief eraser eraser suit thief suit thief suit grunt suit brute brute brute','grunt thief eraser eraser suit thief suit thief suit grunt suit grunt brute brute brute','grunt thief eraser eraser suit thief suit thief suit grunt suit grunt grunt brute brute brute','copy grunt grunt grunt'];
const COUNT={11:'brute1 cut4 eraser1 grunt6 suit2 thief2',12:'brute1 cut2 eraser1 grunt8 suit2 thief2',13:'brute1 cut2 eraser1 grunt5 spray4 suit2 thief2',14:'brute1 cut3 eraser2 grunt5 spray2 suit2 thief2',15:'cut2 grunt1 rubber1 spray1',17:'brute2 cut4 eraser2 grunt3 spray3 suit3 thief2',
  18:'brute2 cut4 eraser2 grunt4 spray3 suit3 thief2',20:'copy1 cut1 grunt2 rubber1',21:'brute3 cut5 eraser2 grunt2 spray4 suit4 thief2',25:'cut2 grunt2 rubber1 spray1',29:'brute4 cut5 eraser2 grunt2 spray5 suit4 thief2',30:'anim1 grunt2'};
const counted=q=>{const k={};for(const x of q)k[x]=(k[x]||0)+1;return k},BOSS=['rubber','copy','anim'];

/* tools that live in the page. a and b are the players, __in runs code inside the game */
const TOOLS=`
window.g=stolenPencil;window.a=g.players[0];window.b=g.players[1];window.I=__in;window.$=id=>document.getElementById(id);window.F=g.FLOOR;
window.step=n=>{__fight.step(n);return 0};
window.until=(f,max=600)=>{let n=0;while(!f()&&n<max){__fight.step(1);n++}return f()?n:-1};
window.wait=s=>{const t=I('now')+s;while(I('now')<t)__fight.step(1)};
/* a real run with nobody else in it: one enemy is still to come and never does, so the wave does not end */
window.fresh=(wave=3,up={})=>{for(const c of ['KeyA','KeyD','KeyC','KeyJ','KeyQ','KeyX'])key(c,0);for(const p of g.players){p.down=0;p.sel='solid'}I('setInk("solid");play('+wave+',0,'+JSON.stringify(up)+',0);queue=["grunt"];waveT=1e9;spill=null;banner=null;stop=cine=0;E=[]');put(a,800);if(b)put(b,1100);step(2);return 0};
window.put=(p,x,y=F)=>{Object.assign(p.P,{x,y,vx:0,vy:0,f:1,stun:0,inv:0,burn:0,ground:true})};
window.add=(k,x,y=F,o={})=>{const e=g.fighter(k,x,y);e.spawn=0;Object.assign(e,o);g.E.push(e);return e};
window.key=(code,on=1)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}));
window.tap=c=>{key(c);key(c,0)};
window.ptr=(type,x,y,button=2)=>{const v=g.view,c=$('c'),r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent(type,{pointerId:4,pointerType:'mouse',button,buttons:1,bubbles:true,cancelable:true,isPrimary:true,clientX:r.left+x*v.Z+v.OX,clientY:r.top+y*v.Z+v.OY}))};
window.ko=p=>{I('((p)=>{p.P.inv=0;hurt(p.P,9999,0,-100,true)})')(p);return 0};
/* the first player draws with the real pointer: one line with the right button, more with the draw key held. Points are around x, y */
window.pen=(st,x,y,open)=>{const go=(t,p,b)=>ptr(t,x+p[0],y+p[1],b),many=st.length>1;if(many)key('Tab');for(const s of st){const B=many?0:2;go('pointerdown',s[0],B);for(let i=1;i<s.length;i++){const n=Math.max(1,Math.ceil(Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1])/6));for(let k=1;k<=n;k++)go('pointermove',[0,1].map(j=>s[i-1][j]+(s[i][j]-s[i-1][j])*k/n),B)}if(!open)go('pointerup',s[s.length-1],B)}if(many&&!open)key('Tab',0)};
/* the second player draws the same way a controller does. It is mirrored when facing left */
window.pen2=(st,x,y)=>g.scrawl(st.map(s=>s.map(([X,Y])=>({x:X*b.P.f,y:Y}))),x,y);
window.start2=(pts,x,y)=>I('((q,x,y)=>as(players[1],()=>{beginSketch();me.pen=true;me.mouse.wx=x+q[0][0];me.mouse.wy=y+q[0][1];penDown();for(const p of q){me.mouse.wx=x+p[0];me.mouse.wy=y+p[1];penMove()}}))')(pts,x,y);
window.arc=(x,y,r,q,s,e,n=30)=>Array.from({length:n+1},(_,i)=>[x+Math.cos(s+(e-s)*i/n)*r,y+Math.sin(s+(e-s)*i/n)*q]);
window.hp=t=>[16*Math.sin(t)**3*3,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*3];
window.half=(s,e)=>Array.from({length:31},(_,i)=>hp(s+(e-s)*i/30));
window.HEARTS={'one line':[half(0,2*Math.PI)],'from the tip':[half(Math.PI,3*Math.PI)],'two halves':[half(0,Math.PI),half(2*Math.PI,Math.PI)],'a wobbly one':[half(.15,2*Math.PI-.1).map(([x,y],i)=>[x*1.1+Math.sin(i*2.1)*3,y*.85+Math.cos(i*1.7)*3])],'corners only':[[[0,-15],[-22,-36],[-44,-14],[0,44],[44,-14],[22,-36],[0,-15]]]};
window.OTHERS={circle:[arc(0,0,45,45,0,6.28)],line:[[[-70,0],[70,-8]]],triangle:[[[-50,-40],[50,-40],[0,45],[-50,-40]]],square:[[[-40,-40],[40,-40],[40,40],[-40,40],[-40,-40]]],'upside-down heart':[half(0,2*Math.PI).map(([x,y])=>[x,-y])],zigzag:[[[-60,0],[-40,-40],[-20,0],[0,-40],[20,0],[40,-40]]],V:[[[-45,-40],[0,40],[45,-40]]]};
window.LINE=[[[0,0],[110,-10]]];window.blade=(p,kind='solid')=>I('((p,m)=>as(p,()=>{const b=makeBody([[{x:0,y:0},{x:110,y:0}]],m);b.own=me;B.push(b);take(P,b);return b}))')(p,kind);
window.save=()=>JSON.parse(localStorage.getItem('stolen-pencil-progress')||'{}');
window.visible=id=>!!$(id)&&!$(id).hidden&&!!$(id).offsetParent;
/* beats the wave: nobody left and nobody to come */
window.win=()=>{I('queue=[];E=[]');return until(()=>g.S.mode==='pick'||g.S.mode==='play'&&g.wave!==win.w,300)};
window.beat=()=>{win.w=g.wave;const n=win();step(45);return n};
window.offered=()=>g.players.map(p=>[...p.offered]);
/* what has to be true after any new start */
window.wrong=()=>{const w=[];for(const p of g.players){const n='player '+(p.no+1);if(p.P.dead)w.push(n+' is beaten');if(Math.abs(p.P.hp-p.P.mh)>.5)w.push(n+' health '+p.P.hp);if(p.sketch)w.push(n+' is still drawing');if(p.foc)w.push(n+' is in slow motion');if(p.P.item)w.push(n+' holds something');if(p.pencil.by!==p.P)w.push(n+' has no pencil')}
  if(g.S.mode!=='play')w.push('mode '+g.S.mode);if(/down|You are out/i.test($('hint').textContent))w.push('hint: '+$('hint').textContent);for(const id of ['over','pick','start'])if(!$(id).hidden)w.push(id+' is open');return w};0`;

const groups=[],group=(name,fn)=>groups.push({name,fn});
/* at most three pages at a time, other things may be running on this computer */
let free=3;const queue=[],enter=()=>free>0?(free--,Promise.resolve()):new Promise(y=>queue.push(y)),leave=()=>queue.length?queue.shift()():free++;
async function room(T,{two=true,store={},wave=3}={}){
  await enter();T.held++;
  const p=await chrome.page('coop',html,{cfg:{seed:5,quiet:1,look:1e9,store,start:{wave,up:{}}},query:two?'?two':''});await p.go();await p.run('__fight.begin()');await p.run(TOOLS);await p.run('fresh()');T.pages.push(p);return p.run}

/* ---------- 1 slow motion ---------- */
/* how fast things go for 20 frames, compared with the same without slow motion. by is who starts it, the other one runs away from the enemies */
const MEASURE=`window.measure=(on,by=0)=>{fresh();const run=by?"KeyA":0,set=()=>{put(by?b:a,800);if(b)put(by?a:b,700)};set();on();step(2);set();const near=add('grunt',1050,F,{mark:by?b:a,markT:1e9,cd:9,jc:9}),far=add('grunt',1500,F,{mark:by?b:a,markT:1e9,cd:9,jc:9});near.vx=far.vx=-215;
  const shot=x=>({x,y:775,vx:300,vy:0,t:9,by:null,team:'foe',d:9,tr:[]}),s=shot(840),t=shot(1380);g.shots.push(s,t);const q=I('makeBody([Array.from({length:20},(_,i)=>({x:Math.cos(i/19*6.283)*14,y:Math.sin(i/19*6.283)*14}))],"solid","foe")');q.x=760;q.y=600;g.B.push(q);
  if(run)key(run);else if(b)g.second('left');a.stam=60;if(b)b.stam=60;const r=()=>({near:near.x,far:far.x,shotNear:s.x,shotFar:t.x,thrown:q.y,friend:(by?a:b)?.P.x,sa:a.stam,sb:b?.stam}),o=r(),t0=performance.now();step(20);const e=r(),T=(performance.now()-t0)/1000;if(run)key(run,0);else if(b)g.second('left',false);return Object.fromEntries(Object.keys(o).map(k=>[k,(e[k]-o[k])/T]))};0`;
const HOW={'first, bullet time':['key("KeyC")','key("KeyC",0)',.3,'sa','sb'],'first, drawing':['ptr("pointerdown",800,600)','ptr("pointerup",800,600)',.07],'second, bullet time':['g.second("focus")','g.second("focus",false)',.3,'sb','sa'],'second, drawing':['start2([[0,0]],800,600)','0',.07]};
group('1 slow motion',async T=>{
  const run=await room(T);await run(MEASURE);const base=await run('measure(()=>0)');
  for(const[name,[on,off,want,pays,free]]of Object.entries(HOW)){
    const m=await run(`measure(()=>{${on}},${+name.startsWith('second')})`);await run(off+';0');const r=k=>m[k]/base[k],about=k=>Math.abs(r(k)-want)<want*.45+.02;
    T.ok(name+': an enemy near by slows to about '+Math.round(want*100)+'%',about('near'),r('near'));T.ok(name+': a bullet near by too',about('shotNear'),r('shotNear'));T.ok(name+': a thrown enemy drawing near by falls slowly',r('thrown')<want*1.2,r('thrown'));
    T.ok(name+': an enemy and a bullet far away keep their speed',Math.abs(r('far')-1)<.12&&Math.abs(r('shotFar')-1)<.05,[r('far'),r('shotFar')]);
    T.ok(name+': the friend inside the circle keeps running at full speed',Math.abs(r('friend')-1)<.08,r('friend'));
    if(pays)T.ok(name+': only the one who started it pays stamina',m[pays]<-5&&m[free]>=0,[m[pays],m[free]])}
  const one=await room(T,{two:false});await one(MEASURE);const b1=await one('measure(()=>0)');
  for(const name of ['first, bullet time','first, drawing']){const[on,off,want]=HOW[name],m=await one(`measure(()=>{${on}})`);await one(off+';0');T.ok('alone, '+name.slice(7)+' slows the whole game, near and far',['near','far','shotNear','shotFar'].every(k=>Math.abs(m[k]/b1[k]-want)<want*.3+.02),['near','far','shotNear','shotFar'].map(k=>m[k]/b1[k]))}
  await one('fresh();beat();window.r0=I("real");until(()=>I("real")-r0>35,3000)');T.ok('alone, there is one row of cards and no time limit',await one('g.players.length===1&&g.S.mode==="pick"&&visible("cards")&&!visible("cards2")&&!visible("pickt")'));
  await one('tap("Digit1");step(3)');T.ok('alone, one pick starts the next wave',await one('g.S.mode==="play"&&g.wave===4'));await one('fresh();ko(a);step(150)');T.ok('alone, being beaten ends the run',await one('g.S.mode==="over"&&!$("over").hidden'))});

/* ---------- 2 going down ---------- */
group('2 going down',async T=>{
  const run=await room(T),third=p=>`Math.abs(${p}.P.hp-${p}.P.mh/3)<1`,down='fresh();put(a,1000);put(b,1100);ko(b);step(70);put(a,b.P.x-110);step(1);';
  await run(down+'0');T.ok('the run goes on, the friend stands, the beaten one is down',await run('g.S.mode==="play"&&!a.P.dead&&b.P.dead&&b.down>8&&b.down<=10'),await run('[g.S.mode,b.down]'));
  T.ok('both are told what to do',/heart/i.test(await run('$("hint").textContent')),await run('$("hint").textContent'));
  for(const k of await run('Object.keys(HEARTS)')){await run(down+`pen(HEARTS[${JSON.stringify(k)}],b.P.x,b.P.y-75);step(1)`);T.ok('a heart next to them helps them up with a third: '+k,await run('!b.P.dead&&'+third('b')),await run('[b.P.dead,b.P.hp,b.P.mh]'))}
  T.ok('they get their pencil back and can move',await run('(()=>{const x=b.P.x;g.second("right");step(40);g.second("right",false);return b.pencil.by===b.P&&b.P.x>x+40})()'));
  for(const k of await run('Object.keys(OTHERS)')){await run(down+`pen(OTHERS[${JSON.stringify(k)}],b.P.x,b.P.y-75);step(1)`);T.ok('no heart, no help: '+k,await run('b.P.dead&&b.down>0'))}
  await run(down+'pen(HEARTS["one line"],b.P.x-420,b.P.y-75);step(1)');T.ok('a heart too far away does nothing',await run('b.P.dead&&b.down>0'));
  await run(down+'a.pencil.by=null;a.pencil.x=200;a.pencil.y=F-9;pen(HEARTS["one line"],b.P.x,b.P.y-75);step(1)');T.ok('without a pencil a friend cannot help',await run('b.P.dead&&b.down>0'));
  await run(down+'window.t=add("thief",1700,F,{dummy:true});a.pencil.by=t;pen(HEARTS["one line"],b.P.x,b.P.y-75);step(1)');T.ok('nor while a thief has it',await run('b.P.dead&&b.down>0'));
  for(const[ink,what]of[['solid','a normal ink'],['boom','the bomb ink'],['water','a loose ink']]){await run(down+`I('setInk("${ink}")');a.ink=0;pen(HEARTS["one line"],b.P.x,b.P.y-75);step(1);I('setInk("solid")')`);T.ok('with no ink left a heart still works, with '+what+' picked',await run('!b.P.dead'))}
  await run(down+'a.ink=0;pen(OTHERS.circle,b.P.x,b.P.y-75);step(1)');T.ok('but nothing else is free',await run('b.P.dead&&!a.P.item&&!g.B.some(q=>q.own===a)'));
  await run('fresh();put(b,1000);put(a,1100);ko(a);step(70);put(b,a.P.x-110);step(1);g.second("draw");step(1)');T.ok('the second can help the first up too',await run('!a.P.dead&&'+third('a')),await run('[a.P.dead,a.P.hp]'));
  await run('fresh();put(b,1000);put(a,1100);ko(a);step(70);put(b,a.P.x-110);b.ink=0;step(1);pen2(HEARTS["one line"],a.P.x,a.P.y-75);step(1)');T.ok('also with no ink',await run('!a.P.dead'));
  /* getting up as good as new, whatever state they were beaten in */
  const hits=how=>run(`fresh();put(a,400);put(b,1300);${how};g.second("down",false);step(60);put(a,b.P.x-100);step(1);pen(HEARTS["one line"],b.P.x,b.P.y-75);step(60);b.P.f=1;window.e=add("brute",b.P.x+38,F,{dummy:true});g.second("hit");step(60);g.second("hit",false);!b.P.dead&&e.hp<e.mh`);
  T.ok('helped up, they can fight again',await hits('ko(b)'));T.ok('also when they were beaten while melted',await hits('b.sel="water";g.second("morph");g.second("down");step(10);I("dot")(b.P,999)'),await run('[b.P.dead,b.P.melt,b.P.form]'));
  /* time */
  await run('fresh();put(a,1700);put(b,900);window.t0=I("now");ko(b);wait(9.6)');T.ok('they lie there for ten seconds',await run('b.P.dead&&b.down>0'),await run('b.down'));
  await run('until(()=>!(b.down>0),120)');T.ok('and then they are out',await run('(t=>b.P.dead&&!(b.down>0)&&t>9.7&&t<10.4)(I("now")-t0)'),await run('[I("now")-t0,b.down]'));
  await run('put(a,b.P.x-110);step(1);pen(HEARTS["one line"],b.P.x,b.P.y-75);step(2)');T.ok('a heart comes too late now',await run('b.P.dead&&g.S.mode==="play"'));
  await run('beat();tap("Digit1");g.second("hit");step(3)');T.ok('they come back in the next wave with a third of their health',await run('g.S.mode==="play"&&g.wave===4&&!b.P.dead&&'+third('b')),await run('[g.S.mode,g.wave,b.P.dead,b.P.hp,b.P.mh]'));
  await run('fresh();ko(b);step(60);beat();tap("Digit1");g.second("hit");step(3)');T.ok('also when the wave ends while they are still down',await run('g.S.mode==="play"&&!b.P.dead&&!(b.down>0)&&'+third('b')),await run('[g.S.mode,b.P.dead,b.down,b.P.hp]'));
  await run('fresh();ko(b);step(30);ko(a);step(150)');T.ok('both down ends the run',await run('g.S.mode==="over"&&!$("over").hidden'));
  await run('fresh();ko(b);wait(11);ko(a);step(150)');T.ok('one out and one down ends it too',await run('g.S.mode==="over"&&!$("over").hidden'));
  /* what a beaten player can and cannot do */
  await run(`fresh();put(a,300);put(b,1300);ko(b);step(150);window.x0=b.P.x;b.ink=b.INKMAX;b.stam=50;window.n0=g.B.length;for(const k of ['right','jump','hit','grab','draw','morph','focus','guard','dash','alt','drop'])g.second(k);step(40)`);
  T.ok('a second player who is down cannot do anything',await run('b.P.dead&&Math.abs(b.P.x-x0)<4&&!b.P.item&&!b.P.form&&!b.sketch&&!b.foc&&!b.P.atk&&g.B.length===n0'),await run('[b.P.x-x0,!!b.P.item,b.P.form,!!b.sketch,b.foc,!!b.P.atk,g.B.length-n0]'));await run(`for(const k of ['right','jump','hit','grab','draw','morph','focus','guard','dash','alt','drop'])g.second(k,false);0`);
  await run(`fresh();put(b,300);put(a,1300);ko(a);step(150);window.x0=a.P.x;window.n0=g.B.length;for(const c of ['KeyD','KeyW','KeyJ','KeyE','KeyF','KeyC','KeyX','ShiftLeft','KeyQ','KeyB'])key(c);pen(LINE,a.P.x,a.P.y-40);step(40)`);
  T.ok('nor a first player who is down',await run('a.P.dead&&Math.abs(a.P.x-x0)<4&&!a.P.item&&!a.P.form&&!a.sketch&&!a.foc&&!a.P.atk&&g.B.length===n0'),await run('[a.P.x-x0,!!a.P.item,a.P.form,!!a.sketch,a.foc,!!a.P.atk,g.B.length-n0]'));await run(`for(const c of ['KeyD','KeyW','KeyJ','KeyE','KeyF','KeyC','KeyX','ShiftLeft','KeyQ','KeyB'])key(c,0);0`);
  await run('fresh();put(a,400);put(b,1300);start2([[-60,0],[60,-6]],1300,F-45);ko(b);step(60)');T.ok('beaten in the middle of a drawing: nothing stays in their hand',await run('b.P.dead&&!b.sketch&&!b.P.item'),await run('[!!b.sketch,b.P.item?.kind]'));
  await run('fresh();put(a,400);put(b,1300);b.P.hp=1;start2([[-60,0],[60,-6]],1300,F-45);I("dot")(b.P,9);step(60)');T.ok('also when it is a burn that beats them',await run('b.P.dead&&!b.sketch&&!b.P.item'),await run('[!!b.sketch,b.P.item?.kind]'));
  await run('fresh();put(a,300);put(b,1300);window.e1=add("grunt",1150,F,{mark:b,markT:1e9});window.e2=add("suit",1450,F,{mark:b,markT:1e9});ko(b);step(100)');T.ok('enemies leave them and go for the friend',await run('e1.x<1100&&e2.x<1400&&e1.mark===a&&e2.mark===a'),await run('[e1.x,e2.x,e1.mark?.no,e2.mark?.no]'));
  await run(`fresh();put(a,300);put(b,1300);ko(b);step(100);window.d0=b.down;window.t0=I('now');window.s=g.shots;I('hurt')(b.P,50,0,-100,true);I('((x,y)=>{const q=makeBody([ring(12,14)],"boom","foe");q.x=x;q.y=y;B.push(q);explode(q);pour(x-40,y,x+40,y,LAVA)})')(b.P.x,b.P.y-20);g.shots.push({x:b.P.x-100,y:b.P.y-40,vx:500,vy:0,t:3,by:null,team:'foe',d:9,tr:[]});step(60);window.d1=b.down+I('now')-t0;I('clearPowder()');put(a,b.P.x-100);step(1);pen(HEARTS['one line'],b.P.x,b.P.y-75);step(1)`);
  T.ok('nothing can hurt them: same time left, and still a third after a hit, a bomb, lava and a bullet',await run('Math.abs(d1-d0)<.1&&!b.P.dead&&'+third('b')),await run('[d0,d1,b.P.dead,b.P.hp]'));
  await run('fresh();put(a,500,550);put(b,560,550);ko(b);b.P.vx=0;I("for(const r of R)for(const n in r.pts){r.pts[n].ox=r.pts[n].x;r.pts[n].oy=r.pts[n].y}");step(120);window.y0=b.P.y;put(a,500,550);step(1);pen(HEARTS["one line"],b.P.x,b.P.y-75);step(40)');T.ok('helped up on a panel, they stay on it',await run('Math.abs(y0-550)<12&&!b.P.dead&&Math.abs(b.P.y-550)<5'),await run('[y0,b.P.dead,b.P.y]'));
});

/* ---------- 3 cards ---------- */
group('3 cards',async T=>{
  const run=await room(T),ups='JSON.stringify([a.UP,b.UP])';
  await run('fresh();beat()');T.ok('after a wave both get three cards at once',await run('g.S.mode==="pick"&&visible("cards")&&visible("cards2")&&$("cards").querySelectorAll("button").length===3&&$("cards2").querySelectorAll("button").length===3&&new Set(a.offered).size===3&&new Set(b.offered).size===3'),await run('[g.S.mode,...offered()]'));
  await run('window.oa=[...a.offered];window.ob=[...b.offered];tap("Digit2");step(5)');T.ok('the first has picked, the wave waits for the second',await run('g.S.mode==="pick"&&a.UP[oa[1]]===1&&!Object.keys(b.UP).length'),await run(ups));
  await run('tap("Digit1");$("cards").querySelectorAll("button")[2].click();step(60)');T.ok('nobody can pick twice',await run('g.S.mode==="pick"&&Object.keys(a.UP).length===1'),await run(ups));
  await run('g.second("right");g.second("right",false);g.second("right");g.second("right",false);g.second("hit");g.second("hit",false);step(3)');T.ok('the second picks its own third card, and the next wave starts',await run('g.S.mode==="play"&&g.wave===4&&b.UP[ob[2]]===1&&Object.keys(b.UP).length===1&&Object.keys(a.UP).length===1'),await run('[g.S.mode,g.wave,a.UP,b.UP,ob]'));
  await run('fresh();beat();window.ob=[...b.offered];$("cards2").querySelectorAll("button")[1].click();step(5)');T.ok('the other way round: the second first, by clicking its row',await run('g.S.mode==="pick"&&b.UP[ob[1]]===1&&!Object.keys(a.UP).length'),await run(ups));
  await run('$("cards").querySelectorAll("button")[0].click();step(3)');T.ok('then the first',await run('g.S.mode==="play"&&g.wave===4&&Object.keys(a.UP).length===1'));
  /* 30 seconds, on the game's own clock */
  await run('fresh();beat();window.r0=I("real")-.6;until(()=>I("real")-r0>28.8,3000)');T.ok('nobody picks: the game still waits after 28 seconds',await run('g.S.mode==="pick"&&!Object.keys(a.UP).length&&!Object.keys(b.UP).length'));
  await run('until(()=>g.S.mode==="play",400)');T.ok('after 30 it picks one of their three for both',await run('g.S.mode==="play"&&I("real")-r0<32&&a.offered.includes(Object.keys(a.UP)[0])&&b.offered.includes(Object.keys(b.UP)[0])&&Object.keys(a.UP).length===1&&Object.keys(b.UP).length===1'),await run('[g.S.mode,I("real")-r0,a.UP,b.UP]'));
  await run('fresh();beat();window.oa=[...a.offered];tap("Digit3");until(()=>g.S.mode==="play",3000)');T.ok('one has picked: it picks for the other only',await run('g.S.mode==="play"&&a.UP[oa[2]]===1&&Object.keys(a.UP).length===1&&Object.keys(b.UP).length===1'),await run(ups));
  for(const[what,how]of[['down','step(30)'],['sitting out','wait(10.5)']]){await run(`fresh();ko(b);${how};beat();window.ob=[...b.offered];tap("Digit1");step(5)`);T.ok('someone '+what+' is asked too',await run('g.S.mode==="pick"&&ob.length===3&&$("cards2").querySelectorAll("button").length===3'));
    await run('b.offered=["paper","bottle","breath"];g.second("hit");step(3)');T.ok('and gets the card, with a third of the new health',await run('g.S.mode==="play"&&b.UP.paper===1&&Math.abs(b.P.hp-b.P.mh/3)<1&&b.P.mh>a.P.mh'),await run('[g.S.mode,b.UP,b.P.hp,b.P.mh]'))}
  await run('fresh();window.m=[a,b].map(p=>[p.P.mh,p.INKMAX,p.STMAX]);for(const k of ["paper","bottle","breath"]){beat();a.offered=[k,"heavy","wind"];b.offered=["wind","legs","bulk"];tap("Digit1");g.second("hit");g.second("hit",false);step(3)}');
  T.ok('health, ink and stamina cards change only their own player',await run('a.P.mh>m[0][0]&&a.INKMAX>m[0][1]&&a.STMAX>m[0][2]&&b.P.mh===m[1][0]&&b.INKMAX===m[1][1]&&b.STMAX===m[1][2]'),await run('[m,[a,b].map(p=>[p.P.mh,p.INKMAX,p.STMAX])]'));
  const punch=p=>run(`(()=>{fresh();a.UP={knuck:3};b.UP={};put(a,300);put(b,1700);put(${p},900);const e=add('brute',935,F,{dummy:true});I('((p,x,y)=>as(p,()=>{me.mouse.wx=x;me.mouse.wy=y;attack(P,0)}))')(${p},960,F-46);until(()=>e.hp<e.mh,60);return e.mh-e.hp})()`),[da,db]=[await punch('a'),await punch('b')];T.ok('Bare knuckles makes only its owner hit harder',da>db*1.4&&db>0,[da,db]);
  const free=await run('(()=>{fresh();a.UP={free:1};I("startWave(4)");return[a.samples,b.samples]})()');T.ok('Free sample gives only its owner a free drawing',free[0]===1&&free[1]===0,free);
});

/* ---------- 4 points and the save, 5 prestige ---------- */
group('4 points and saving',async T=>{
  const store={'stolen-pencil-progress':{pts:500,n:{pin:3},buy:['free'],top:0,from:0,pow:[]}},run=await room(T,{store});
  T.ok('the second starts from a copy of the save',await run('b.SV!==a.SV&&b.SV.pts===500&&b.SV.buy.includes("free")'));
  await run('b.SV.pts=9000;b.SV.buy.push("carbon");b.SV.hp=5;fresh();beat()');T.ok('both earn the points of the wave',await run('a.SV.pts===508&&b.SV.pts===9008'),await run('[a.SV.pts,b.SV.pts]'));
  T.ok('only the points of the first are saved',await run('save().pts===508'),await run('save().pts'));
  await run('tap("Digit1");g.second("hit");I("as(players[1],()=>{for(let i=0;i<30;i++)bump(\\"pin\\")})");step(3)');T.ok('goals the second reaches are its own',await run('b.SV.n.pin===20&&a.SV.n.pin===3&&save().n.pin===3'),await run('[a.SV.n.pin,b.SV.n.pin,save().n.pin]'));
  await run('I("bump(\\"pin\\")");0');T.ok('a goal of the first is saved, without anything of the second',await run('(s=>s.n.pin===4&&s.pts===a.SV.pts&&!s.buy.includes("carbon")&&!s.hp)(save())'),await run('save()'));
  await run('fresh();ko(b);wait(10.5);window.p0=[a.SV.pts,b.SV.pts];beat()');T.ok('someone sitting out earns the points too',await run('a.SV.pts-p0[0]===8&&b.SV.pts-p0[1]===8&&save().pts===a.SV.pts'),await run('[p0,a.SV.pts,b.SV.pts]'));
  await run('tap("Digit1");g.second("hit");step(3);ko(a);ko(b);step(150)');T.ok('the last screen shows what the first earned and has',await run('$("gain").textContent.includes("+8 points")&&$("gain").textContent.includes(a.SV.pts.toLocaleString())'),await run('$("gain").textContent'))});
group('5 prestige',async T=>{
  const run=await room(T),win30='fresh();I("wave=30");beat();';
  await run(win30+'0');T.ok('winning wave 30: both get a prestige and three powers to choose from',await run('g.S.mode==="pick"&&I("prestige")===1&&a.SV.top===1&&b.SV.top===1&&[a,b].every(p=>p.offered.length===3&&p.offered.every(k=>I("POWERS")[k]))&&visible("cards")&&visible("cards2")'),await run('[g.S.mode,I("prestige"),a.SV.top,b.SV.top,...offered()]'));
  await run('window.oa=[...a.offered];window.ob=[...b.offered];g.second("right");g.second("right",false);g.second("hit");g.second("hit",false);step(5)');T.ok('the second has a power, the game waits for the first',await run('g.S.mode==="pick"&&b.SV.pow.join()===ob[1]&&!a.SV.pow.length'),await run('[a.SV.pow,b.SV.pow]'));
  await run('tap("Digit1");step(3)');T.ok('both have chosen: wave 1 of the next prestige, without cards',await run('g.S.mode==="play"&&g.wave===1&&a.SV.pow.join()===oa[0]&&!Object.keys(a.UP).length&&!Object.keys(b.UP).length&&$("pick").hidden'),await run('[g.S.mode,g.wave,a.SV.pow]'));
  T.ok('only the power of the first is saved',await run('save().pow.join()===oa[0]&&save().top===1&&!save().due'),await run('save()'));
  const all='["perfect","spare","eraser","hands","bookmark","undo"]';
  await run(`a.SV.pow=${all};b.SV.pow=["spare"];${win30}0`);T.ok('the first owns every power: only the second chooses',await run('g.S.mode==="pick"&&!a.offered.length&&b.offered.length===3'),await run('[g.S.mode,...offered()]'));await run('g.second("hit");g.second("hit",false);step(3)');T.ok('and the game goes on at once',await run('g.S.mode==="play"&&g.wave===1&&b.SV.pow.length===2&&a.SV.pow.length===6'),await run('[g.S.mode,g.wave,b.SV.pow]'));
  await run(`b.SV.pow=${all};a.SV.pow=["spare"];${win30}0`);T.ok('the second owns every power: only the first chooses',await run('g.S.mode==="pick"&&a.offered.length===3&&!b.offered.length'),await run('[g.S.mode,...offered()]'));await run('tap("Digit1");step(3)');T.ok('and the game goes on at once again',await run('g.S.mode==="play"&&g.wave===1&&a.SV.pow.length===2'),await run('[g.S.mode,g.wave]'));
  await run(`a.SV.pow=${all};b.SV.pow=${all};fresh();I("wave=30");win.w=30;win();step(5)`);T.ok('both own every power: straight on to wave 1',await run('g.S.mode==="play"&&g.wave===1&&I("prestige")===1'),await run('[g.S.mode,g.wave]'));
  await run('a.SV.pow=[];b.SV.pow=[];fresh();ko(b);wait(10.5);I("wave=30");beat();tap("Digit1");step(3);window.w=g.S.mode;g.second("hit");g.second("hit",false);step(3)');T.ok('someone sitting out chooses as well and is back with a third',await run('w==="pick"&&g.S.mode==="play"&&b.SV.pow.length===1&&!b.P.dead&&Math.abs(b.P.hp-b.P.mh/3)<1'),await run('[w,g.S.mode,b.SV.pow,b.P.dead,b.P.hp]'));
  await run('a.SV.pow=[];b.SV.pow=[];'+win30+'tap("Digit1");until(()=>g.S.mode==="play",2200)');T.ok('after 30 seconds the game chooses a power for whoever has not',await run('g.S.mode==="play"&&a.SV.pow.length===1&&b.SV.pow.length===1'),await run('[g.S.mode,a.SV.pow,b.SV.pow]'))});

/* ---------- 6 enemies ---------- */
group('6 enemies',async T=>{
  const queues=run=>run('Array.from({length:30},(_,i)=>{I("startWave("+(i+1)+")");return[I("queue").slice(),I("twist.has(\\"small\\")")]})'),run=await room(T),one=await room(T,{two:false}),q2=await queues(run),q1=await queues(one);
  const off=[];q1.forEach(([q,small],i)=>{const n=i+1;if(n<11){if(q.join(' ')!==ORDER[i])off.push([n,q.join(' ')])}else if(COUNT[n]){const k=counted(q);if(small)k.grunt-=5;const s=Object.keys(k).sort().map(x=>x+k[x]).join(' ');if(s!==COUNT[n])off.push([n,s])}});T.ok('alone, the enemies of every wave are what they always were',!off.length,off);
  const base=(q,s,s2)=>q.filter(k=>!BOSS.includes(k)).length+(s2?5:0)-(s?5:0),few=[],bosses=[];q2.forEach(([q,small],i)=>{const b=base(q1[i][0],q1[i][1],small),n=q.filter(k=>!BOSS.includes(k)).length;if(Math.abs(n-b*4/3)>1||n<=b)few.push([i+1,b,n]);const f=l=>l.filter(k=>BOSS.includes(k)).join();if(f(q)!==f(q1[i][0]))bosses.push([i+1,f(q)])});
  T.ok('with two there are about a third more in every wave',!few.length,few);T.ok('but no more bosses',!bosses.length,bosses);
  const pr='(()=>{I("prestige=1;startWave(5)");const n=I("queue").filter(k=>k==="rubber").length;I("prestige=0");return n})()',[b1,b2]=[await one(pr),await run(pr)];T.ok('also not after a prestige',b1===2&&b2===2,[b1,b2]);
  await run('fresh();put(a,300);put(b,1700);window.six=Array.from({length:6},(_,i)=>add("grunt",850+i*50,F,{cd:9}));step(3);window.who=()=>[0,1].map(n=>six.filter(e=>e.mark?.no===n).length)');T.ok('six enemies are shared out three and three',await run('who().join()==="3,3"'),await run('who()'));
  await run('window.at0=six.map(e=>e.x);window.m0=six.map(e=>e.mark.no);step(40)');T.ok('and each goes towards the one it is after',await run('six.every((e,i)=>m0[i]?e.x>at0[i]:e.x<at0[i])'),await run('six.map((e,i)=>[m0[i],Math.round(e.x-at0[i])])'));
  await run('ko(b);step(5)');T.ok('when one goes down all go for the other',await run('who().join()==="6,0"'),await run('who()'));
  await run('put(a,b.P.x-100);a.P.inv=9;step(1);pen(HEARTS["one line"],b.P.x,b.P.y-75);step(5)');T.ok('and they share again once the friend is back up',await run('!b.P.dead&&Math.min(...who())>1'),await run('[b.P.dead,who()]'));
  await run('fresh();ko(a);step(5);I("queue=Array(8).fill(\\"grunt\\");waveT=0");step(400)');T.ok('new enemies keep coming while one is down',await run('g.E.length+I("score")/100>=2&&g.E.every(e=>e.mark!==a)'),await run('[g.E.length,g.E.map(e=>e.mark?.no)]'))});

/* ---------- 7 friendly hits, sharing drawings ---------- */
group('7 friends and drawings',async T=>{
  const run=await room(T);
  for(const[own,name]of[['a','first'],['b','second']]){await run(`fresh();put(a,960);put(b,1040);I('((p)=>{const q=makeBody([ring(12,14)],"boom","hero");q.x=1000;q.y=FLOOR-38;q.own=p;B.push(q);explode(q)})')(${own});step(2)`);
    T.ok('a bomb of the '+name+' hurts both the same',await run('a.P.hp<a.P.mh&&Math.abs(a.P.hp-b.P.hp)<.6'),await run('[a.P.hp,b.P.hp]'))}
  /* everything one friend can do to the other. Each line sets it off, then two seconds pass. b stands right in front of a and does nothing.
     Bombs are left out: bomb ink, the bomb form and its decoy */
  const set=I=>`I('(()=>{${I}})()')`,hit='me.mouse.wx=P.x+80;me.mouse.wy=P.y-46;',near={
    'fists and weapons':{punches:'ptr("pointermove",930,F-46);key("KeyJ");for(let i=0;i<8;i++){step(8);a.keys.hitq=.2}key("KeyJ",0)','a blade':'blade(a);for(let i=0;i<4;i++){I("attack(P,0)");step(20)}','a thrown blade':'blade(a);I("toss(P,0)")','a thrown heavy drawing':'I("(()=>{const b=makeBody([[{x:0,y:0},{x:0,y:-104}],[{x:-46,y:-104},{x:46,y:-104}]],\\"solid\\");b.own=me;B.push(b);take(P,b);toss(P,0)})()")',
      arrows:'g.shots.push(...[0,1,2].map(i=>({x:a.P.x+34+i,y:F-50,vx:1250,vy:0,t:1.8,team:"hero",own:a,arrow:"solid",n:3,d:20,tr:[]})))','a bullet hit back':'(()=>{const q={x:870,y:F-50,vx:-400,vy:0,t:2,by:null,team:"foe",d:9,tr:[]};g.shots.push(q);I("deflect")(q)})()','a machine gun':'a.UP={tool:1};I("(()=>{const e=addPal(\\"gun\\",P.x-60,FLOOR,18,{f:1,ga:0,spawn:0})})()");add("brute",1300,F,{dummy:true})'},
    'touching and hitting in a form':Object.fromEntries(['solid','bounce','sand','water','fire','oil','lava','acid','ice','powder'].map(k=>[k,`I('become("${k}")');add('brute',905,F,{dummy:true,sp:0});for(let i=0;i<6;i++){I('attack(P,0)');step(15)}I('endForm()')`])),
    'special moves':Object.fromEntries(['solid','bounce','sand','water','fire','oil','lava','acid','ice','powder'].map(k=>[k,`I('become("${k}");me.mouse.wx=P.x+90;me.mouse.wy=FLOOR-20');step(2);${k==='powder'?'tap("KeyE");key("KeyD");step(14);key("KeyD",0);put(a,1010);step(2);tap("KeyE")':'key("KeyE");step(30);key("KeyE",0)'};step(60);a.ink=0`])),
    'sprays':Object.fromEntries(['sand','water','fire','oil','lava','acid','ice'].map(k=>[k,`I('become("${k}")');ptr("pointermove",960,F-46);key('KeyQ');step(40);key('KeyQ',0);I('endForm()')`])),
    'poured ink':Object.fromEntries(['sand','water','oil','powder','ice','fire','lava','acid'].map(k=>[k,`I('setInk("${k}")');pen([[[-40,0],[40,0],[-40,4]]],900,F-60);I('setInk("solid")')`]))};
  for(const[what,list]of Object.entries(near)){const hurt=[];for(const[k,how]of Object.entries(list)){await run(`fresh();put(a,850);put(b,900);I('clearPowder()');a.ink=a.INKMAX;step(1);${how};step(80);0`);const h=await run('b.P.mh-b.P.hp');if(h>0)hurt.push(k+' -'+Math.round(h*10)/10)}
    /* not decided yet: fire, lava and acid burn whoever stands in them, friends too */
    const open=hurt.filter(x=>/^(fire|lava|acid) /.test(x)),rest=hurt.filter(x=>!open.includes(x));if(open.length)T.note('burning ink still hurts a friend, '+what+': '+open.join(', '));T.ok('a friend cannot hurt you with '+what,!rest.length,rest)}
  /* drawings */
  await run('fresh();put(a,300);put(b,1100);window.w=blade(b);g.second("drop");step(60);put(a,w.x-30);step(1);tap("KeyE");step(2)');T.ok('the first picks up a drawing the second dropped',await run('a.P.item===w&&w.held===a.P'));
  await run('window.e=add("brute",a.P.x+300,F,{dummy:true});ptr("pointermove",e.x,F-60);put(b,a.P.x+150);b.P.hp=b.P.mh;tap("KeyE");step(60)');T.ok('and throws it: through the friend, into the enemy',await run('!a.P.item&&e.hp<e.mh&&b.P.hp===b.P.mh'),await run('[!!a.P.item,e.hp,e.mh,b.P.hp]'));
  await run('fresh();put(b,300);put(a,1100);window.w=blade(a);tap("KeyB");step(60);put(b,w.x-30);step(1);g.second("grab");g.second("grab",false);step(2)');T.ok('the second picks up a drawing of the first',await run('b.P.item===w'));
  await run('fresh();put(a,1080);put(b,1100);window.w=blade(b);step(2);tap("KeyE");step(2)');T.ok('nobody takes a drawing out of the hands of a friend',await run('!a.P.item&&b.P.item===w'),await run('[!!a.P.item,b.P.item===w]'));
  await run('fresh();put(a,1080);put(b,1100);window.w=blade(b);I("become(\\"solid\\")");step(2);tap("KeyE");step(60)');T.ok('nor with the magnet',await run('b.P.item===w&&w.held===b.P'));
  await run('fresh();put(a,1000);put(b,1100);window.w=blade(b);ko(b);step(60);put(a,w.x-20);step(1);tap("KeyE");step(2)');T.ok('what a beaten friend had can be picked up',await run('a.P.item===w'))});

/* ---------- 8 starting again, pausing, menu, test mode ---------- */
group('8 starting again',async T=>{
  const run=await room(T),DOWN='fresh();put(a,500);put(b,1300);ko(b);step(40)',OUT='fresh();put(a,500);put(b,1300);ko(b);wait(10.5)',DRAW='fresh();put(a,500);put(b,1300);pen(LINE,500,F-45,1);start2([[-60,0],[60,-6]],1300,F-45);step(3)',SLOW='fresh();put(a,500);put(b,1300);key("KeyC");g.second("focus");step(10)';
  const cases={'someone down':DOWN,'someone sitting out':OUT,'both in the middle of a drawing':DRAW,'both in slow motion':SLOW},up='key("KeyC",0);g.second("focus",false);';
  for(const[what,how]of Object.entries(cases)){
    await run(`${how};${up}if(!a.P.dead)ko(a);if(!b.P.dead)ko(b);step(150)`);const over=await run('g.S.mode==="over"&&!$("over").hidden');await run('$("again").click();step(5)');T.ok('Play again after losing with '+what,over&&!(await run('wrong()')).length&&await run('g.wave===1'),[over,await run('wrong()')]);
    await run(`${how};window.t0=b.down;tap("KeyP");step(90)`);const paused=await run('g.S.mode==="pause"&&!$("over").hidden&&!a.sketch&&!b.sketch&&b.down===t0');await run(`tap("KeyP");step(5);${up}step(20)`);T.ok('pausing and going on with '+what,paused&&await run('g.S.mode==="play"&&$("over").hidden&&!a.P.dead&&(t0>0?b.down<t0&&b.down>t0-1:true)'),[paused,await run('[g.S.mode,t0,b.down]')]);
    await run(`${how};${up}tap("KeyP");step(5);$("menu").click();step(20)`);const menu=await run('g.S.mode==="menu"&&!$("start").hidden&&$("over").hidden');await run('$("play").click();step(5)');T.ok('to the menu and a new game with '+what,menu&&!(await run('wrong()')).length,[menu,await run('wrong()')]);
    await run(`${how};${up}tap("KeyP");step(5);$("menu").click();step(5);$("test").click();step(30)`);T.ok('to the menu and Test mode with '+what,!(await run('wrong()')).length&&await run('g.S.test'),await run('wrong()'))}
  await run('tap("KeyY");step(2);ko(b);step(30)');T.ok('in Test mode a beaten player is refilled, not down',await run('!b.P.dead&&!(b.down>0)&&g.S.mode==="play"&&b.P.hp>b.P.mh*.9'),await run('[b.P.dead,b.down,b.P.hp]'));
  await run('tap("KeyU");step(5);window.n=$("cards").querySelectorAll("button").length;$("cards").querySelector("[data-card=knuck]").click();step(2);$("pdone").click();step(5)');T.ok('the upgrade list of Test mode opens, works and closes',await run('n>20&&a.UP.knuck===1&&g.S.mode==="play"&&$("pick").hidden'),await run('[n,a.UP,g.S.mode]'));
  await run('$("texit").click();step(5);$("play").click();step(5)');T.ok('and a real game after it is a real one',!(await run('wrong()')).length&&await run('!g.S.test'),await run('wrong()'));
  await run(DRAW+';beat()');T.ok('a wave that ends in the middle of a drawing still gives cards',await run('g.S.mode==="pick"&&!a.sketch&&!b.sketch'));await run('tap("Digit1");g.second("hit");g.second("hit",false);step(5)');T.ok('and goes on',await run('g.S.mode==="play"&&g.wave===4'));
  await run('b.UP={};0');
  /* the Undo power plays the wave again for both, each with their own cards */
  await run('a.SV.pow=["undo"];fresh();a.UP={knuck:2};b.UP={jump:1};ko(b);step(30);ko(a);step(200)');const ask=await run('!$("undoAsk").hidden');await run('$("uyes").click();step(5)');T.ok('Undo plays the wave again, both on their feet',ask&&!(await run('wrong()')).length&&await run('g.wave===3'),[ask,await run('wrong()')]);
  T.ok('and both keep their own cards',await run('JSON.stringify([a.UP,b.UP])===JSON.stringify([{knuck:2},{jump:1}])'),await run('[a.UP,b.UP]'))});

/* each group prints its lines when it is done */
let bad=0,done=0;const todo=groups.filter(x=>x.name.includes(only)),t0=Date.now();
const work=async()=>{for(let x;x=todo.shift();){const lines=[],T={pages:[],held:0,note(x){lines.push('open   '+x)},ok(what,yes,more=''){done++;if(!yes)bad++;lines.push([yes?'ok    ':'FAILED',what,...(yes?[]:[JSON.stringify(more)])].join(' '))}};
  try{await x.fn(T);const e=[];for(const p of T.pages)e.push(...p.errors,...await p.run('__fight.errors'));T.ok('no page errors',!e.length,e.slice(0,3))}catch(e){T.ok('the group ran to its end',false,[String(e.message||e).slice(0,600),...T.pages.flatMap(p=>p.errors)])}
  for(const p of T.pages)await p.close();while(T.held-->0)leave();console.log('--- '+x.name+'\n'+lines.join('\n'))}};
await Promise.all([work(),work(),work()]);
await chrome.close();console.log((bad?bad+' of '+done+' failed':'All '+done+' fine')+', '+Math.round((Date.now()-t0)/1000)+' s');process.exitCode=bad?1:0;
