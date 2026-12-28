/* Checks the hidden test mode with two fighters (?two).   node tests/two.mjs index.html [picture folder] */
import {readFileSync} from 'node:fs';
import {open} from './chrome.mjs';
import {FIGHTS} from './scripts.mjs';
const html=readFileSync(process.argv[2],'utf8'),pics=process.argv[3],chrome=await open();let bad=0,done=0;
const ok=(what,yes,more='')=>{done++;if(!yes)bad++;console.log(yes?'ok    ':'FAILED',what,yes?'':JSON.stringify(more))};
/* a quiet room: test mode, no bot, both fighters in it. g() returns what the page expression gives */
async function room(size={}){
  const p=await chrome.page('two',html,{cfg:{seed:5,quiet:1,store:{},test:1},query:'?two',...size});await p.go();await p.run('__fight.begin()');await p.run('__fight.step(30)');
  await p.run(`window.g=stolenPencil;window.a=g.players[0];window.b=g.players[1];window.add=(k,x,y=g.FLOOR)=>{const e=g.fighter(k,x,y);e.spawn=0;g.E.push(e);return e};
    window.clean=()=>{g.E.length=0;g.B.length=0;for(const p of g.players){p.P.item=p.P.back=null;p.P.hp=p.P.mh;p.P.inv=0;p.P.stun=0;p.P.vx=p.P.vy=0;p.P.y=g.FLOOR;p.ink=p.INKMAX;p.stam=p.STMAX;p.pencil.by=p.P}a.P.x=500;b.P.x=1100};0`);return p}
const go=(p,n)=>p.run(`__fight.step(${n}).errors`);
{ const p=await room(),r=x=>p.run(x);
  ok('two fighters are there, each with their own bundle',await r('g.players.length===2&&a.P!==b.P&&a.keys!==b.keys&&a.pencil.by===a.P&&b.pencil.by===b.P'));
  await r('__in("setFree(false)");clean();g.second("right");0');await go(p,30);
  ok('the second runs, the first stays',await r('b.P.x>1130&&Math.abs(a.P.x-500)<1'),await r('[a.P.x,b.P.x]'));
  await r('g.second("right",false);clean();dispatchEvent(new KeyboardEvent("keydown",{code:"KeyD"}));0');await go(p,30);
  ok('the first runs, the second stays',await r('a.P.x>530&&Math.abs(b.P.x-1100)<1'),await r('[a.P.x,b.P.x]'));await r('dispatchEvent(new KeyboardEvent("keyup",{code:"KeyD"}));0');
  await go(p,40);await r('clean();g.second("jump");0');await go(p,8);ok('the second jumps',await r('b.P.y<g.FLOOR-20&&a.P.y===g.FLOOR'));await r('g.second("jump",false);0');await go(p,90);
  await r('clean();window.e=add("grunt",1150);e.cd=9;b.P.f=1;g.second("hit");0');await go(p,60);await r('g.second("hit",false);0');
  ok('the second hurts an enemy with punches',await r('e.hp<e.mh||e.dead'),await r('[e.hp,e.mh]'));
  await r('clean();g.second("draw");0');await go(p,3);
  ok('the second draws and holds a blade, with its own ink',await r('b.P.item?.kind==="blade"&&b.ink<b.INKMAX&&a.ink===a.INKMAX&&!a.P.item&&b.P.item.own===b'),await r('[b.P.item?.kind,b.ink,a.ink]'));
  await r('window.w=b.P.item;g.second("grab");0');await go(p,4);await r('g.second("grab",false);0');await go(p,30);
  ok('the second throws it',await r('!b.P.item&&w.held!==b.P'));
  for(const[name,me,you]of[['first','a','b'],['second','b','a']]){
    await r(`clean();${you}.P.x=300;${me}.P.x=1000;window.e=add("grunt",1040);e.mark=${me};e.cd=0;0`);for(let i=0;i<20&&await r(`${me}.P.hp===${me}.P.mh`);i++)await go(p,10);
    ok('an enemy hurts the '+name+', not the other',await r(`${me}.P.hp<${me}.P.mh&&${you}.P.hp===${you}.P.mh`),await r('[a.P.hp,b.P.hp]'))}
  await r('clean();a.P.x=1060;b.P.x=1000;b.P.f=1;g.second("hit");0');await go(p,60);await r('g.second("hit",false);0');ok('hitting a friend does nothing',await r('a.P.hp===a.P.mh'));
  /* any punch still swinging would knock the bullet back */
  await go(p,60);await r('clean();a.P.x=1060;b.P.x=1000;b.P.f=1;g.shoot({x:900,y:g.FLOOR,s:1,f:1,id:1},b.P);0');await go(p,40);ok('a bullet hits the fighter in front, not both',await r('b.P.hp<b.P.mh&&a.P.hp===a.P.mh'),await r('[a.P.hp,b.P.hp]'));
  await r('clean();a.P.x=1060;b.P.x=1000;__in("(()=>{const q=makeBody([ring(10,12)],\'boom\',\'hero\');q.x=1030;q.y=FLOOR-20;q.own=players[1];B.push(q);explode(q)})()");0');await go(p,3);
  ok('a bomb hurts both, whoever drew it',await r('a.P.hp<a.P.mh&&b.P.hp<b.P.mh'),await r('[a.P.hp,b.P.hp]'));
  await r('clean();__in("as(players[1],()=>dropPencil(0))");0');await go(p,2);ok('the second loses only its own pencil',await r('b.pencil.by===null&&a.pencil.by===a.P'));
  await r('clean();a.pencil.by=null;a.pencil.x=b.P.x;a.pencil.y=g.FLOOR-20;0');await go(p,30);ok('each picks up only its own pencil',await r('a.pencil.by===null&&b.pencil.by===b.P'));
  await r('clean();a.P.x=900;window.t=[add("thief",600),add("grunt",1300),add("grunt",1500),add("suit",1700)];0');await go(p,2);
  ok('enemies share themselves out',await r('t.filter(e=>e.mark===a).length===2&&t.filter(e=>e.mark===b).length===2'),await r('t.map(e=>e.mark?.no)'));
  await r('clean();b.sel="fire";g.second("morph");0');await go(p,3);ok('the second becomes fire, the first does not',await r('b.P.form==="fire"&&!a.P.form'));
  await r('g.second("morph");0');await go(p,3);await r('clean();a.P.x=850;g.second("draw");g.second("draw");0');await go(p,20);
  if(pics)await p.shot(pics+'/two.png');ok('no page errors',!(await go(p,1)).length&&!p.errors.length,p.errors);await p.close()}
/* a real run: it goes on while one is standing */
{ const p=await chrome.page('two-run',html,{cfg:{seed:6,quiet:1,store:{},start:{wave:3}},query:'?two'});await p.go();await p.run('__fight.begin()');await go(p,30);const r=x=>p.run(x);
  await r('window.g=stolenPencil;window.h=(i,d)=>__in(`P.inv=0;players[${i}].P.inv=0;hurt(players[${i}].P,${d},0,-100,true)`);h(1,9999);0');await go(p,120);
  ok('the run goes on when one is beaten',await r('g.S.mode==="play"&&g.players[1].P.dead&&!g.players[0].P.dead'));
  await r('h(0,9999);0');await go(p,140);ok('the run ends when both are',await r('g.S.mode==="over"&&!document.getElementById("over").hidden'));
  await r('__fight.start();0');await go(p,20);ok('a new run brings both back',await r('g.players.every(p=>!p.P.dead&&p.P.hp===p.P.mh)'));await r('__in("offer()");0');await go(p,60);await r('for(const t of ["keydown","keyup"])dispatchEvent(new KeyboardEvent(t,{code:"Numpad1",bubbles:true,cancelable:true}));0');ok('the number pad picks a card for the second only',await r('g.players[1].picked&&!g.players[0].picked'));ok('no page errors in a run',!p.errors.length,p.errors);await p.close()}
/* everything at once, for a long time */
const sane=`(()=>{const g=stolenPencil,bad=[];for(const p of g.players)for(const v of [p.P.x,p.P.y,p.P.hp,p.ink,p.stam,p.pencil.x])if(!Number.isFinite(v))bad.push(v);for(const o of [...g.E,...g.B])if(!Number.isFinite(o.x+o.y))bad.push(o.kind);if(g.B.some(b=>b.held&&b.held.pl&&b.held.item!==b&&b.held.back!==b&&!g.players.some(p=>p.tricks.some(t=>t.arms?.includes(b)))))bad.push('held by nobody');return bad})()`;
const jobs=['fresh-start','wave-5-boss','wave-13','wave-20-boss','wave-26','wave-30-boss','drawings','loose-inks','form-fire-lava','tricks-ice-gunmen','late-panels','test-mode','phone-upright','phone-sideways'];
/* a few at a time, each in its own window */
const lane=async()=>{for(let name;name=jobs.shift();){
  const f=FIGHTS[name],p=await chrome.page(name,html,{cfg:{...f,two:1},query:'?two',...(f.phone?{phone:true,...f.phone}:{})});await p.go();await p.run('__fight.begin()');let at,wrong=[],down=0,items=0;
  for(let n=0;n<3000&&!p.errors.length&&!wrong.length;n+=60){at=await p.run('__fight.step(60)');wrong=await p.run(sane);const s=await p.run('[stolenPencil.players.filter(p=>p.P.dead).length,+!!stolenPencil.players[1].P.item]');down+=s[0];items+=s[1]}
  ok('long fight '+name+' '+JSON.stringify({...at.at,out:undefined,down,items}),!p.errors.length&&!at.errors.length&&!wrong.length,[p.errors[0],at.errors[0],wrong]);if(pics&&/wave-13|upright/.test(name))await p.shot(pics+'/'+name+'.png');await p.close()}};
await Promise.all(Array.from({length:+process.env.LANES||4},lane));
await chrome.close();console.log(bad?bad+' of '+done+' failed':'All '+done+' fine');process.exitCode=bad?1:0;
