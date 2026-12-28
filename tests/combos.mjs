/* Checks every new ink move, the four combos, the four practice lessons and what can go wrong halfway a move, alone and with two at one screen.
     node tests/combos.mjs index.html */
import {readFileSync} from 'node:fs';
import {open} from './chrome.mjs';
const chrome=await open(),html=readFileSync(process.argv[2]||'index.html','utf8');let n=0,bad=0;
const ok=(yes,what,more='')=>{n++;if(!yes)bad++;console.log(yes?'ok     ':'FAILED ',what,yes?'':JSON.stringify(more))};
/* frames only pass when a test asks for them */
const HELP=`requestAnimationFrame=()=>0;window.steps=n=>{for(let i=0;i<n;i++)frame(last+1000/60,true)};
  window.keyDown=(...a)=>{for(const c of a)dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,cancelable:true,bubbles:true}))};window.keyUp=(...a)=>{for(const c of a)dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c,bubbles:true}))};
  window.tapKey=c=>{keyDown(c);keyUp(c)};window.point1=(x,y)=>{me.mouse.wx=x;me.mouse.wy=y;if(me===you){me.mouse.x=x*Z+OX;me.mouse.y=y*Z+OY}};
  window.scene=(ink,xs=[],o={})=>{playTest();allUp();setFree(false);each(()=>{P.x=me.no?300:o.x??700;P.y=FLOOR;P.ground=true;P.f=1;me.INKMAX=me.ink=20000;me.touch=false});
    for(const x of xs){const e=fighter(o.kind||'grunt',P.x+x,o.y??FLOOR);Object.assign(e,{hp:300,mh:300,spawn:0,dummy:true,f:-1});E.push(e)}
    if(ink){setInk(ink);become(ink)}steps(3);point1(xs.length?E[0].x:P.x+300,xs.length?E[0].y-44*E[0].s:P.y-46);steps(1);point1(xs.length?E[0].x:P.x+300,xs.length?E[0].y-44*E[0].s:P.y-46)};
  window.sword1=()=>{const b=makeBody([[{x:0,y:0},{x:159,y:-5}],[{x:26,y:-13},{x:26,y:15}]],'solid');b.own=me;take(P,b);placeItem(P)};
  window.whole1=()=>[...players.map(p=>p.P),...E].every(e=>[e.x,e.y,e.vx,e.vy,e.hp].every(Number.isFinite)&&e.x>=XL&&e.x<=XR&&e.y<=FLOOR+1&&e.y>=TOP);1`;
const start=async(name,query='')=>{const page=await chrome.page(name,html,{query});await page.go();const run=s=>page.run(`__in(${JSON.stringify(s)})`);await run(HELP);return{page,run}};
const {page,run}=await start('combos');
/* is it true, and if not, what was there */
const is=async(x,what,more='[P.form,P.x,P.y,P.vx,P.vy,me.combo,E.map(e=>[e.kind,e.x,e.y,e.vx,e.vy,e.hp])]')=>ok(await run(x),what,await run(more));

/* ---------- the moves ---------- */
await run("scene('bounce',[350]);keyDown('KeyQ');steps(8);1");await is("P.rxMove?.k==='pull'&&P.rxMove.foe===E[0]&&P.rxMove.ax>P.x+200",'Rubber: the arm reaches for the enemy you aim at');
await run('steps(24);1');await is("!P.rxMove&&!E[0].rxReel&&E[0].x<P.x+80&&E[0].hp<300&&P.x<720",'and reels it in');
await run("scene('bounce',[]);const i0=me.ink;keyDown('KeyQ');steps(30);1");await is("!P.rxMove&&me.ink<20000",'with nobody there the arm comes back');
for(const k of ['rubber','copy','anim']){await run(`scene('bounce',[330],{kind:'${k}'});keyDown('KeyQ');steps(32);1`);await is("!P.rxMove&&P.x>850&&E[0].x>950&&whole1()",`a boss (${k}) stays put and pulls you over instead`)}
await run("scene('solid',[120,200]);keyDown('KeyQ');steps(2);1");await is("P.rxMove?.k==='rush'",'Iron: a charge');
await run('steps(24);1');await is("!P.rxMove&&P.x>880&&E.every(e=>e.hp<300&&e.vx>0)",'goes through everyone in the way');
await run("scene('ice',[]);keyDown('KeyD','KeyQ');steps(20);1");await is("P.rxSkate&&P.x>820&&iceTracks.length>3",'Ice: running with the second attack held skates on new ice');
await is("P.y===FLOOR&&!P.atk&&me.ink>20000-50-160*.4",'and does not spray as well','[me.ink,P.atk]');
await run("keyDown('KeyW');steps(35);1");await is('P.y<FLOOR-100&&P.rxSkate','holding jump climbs');
await run("keyUp('KeyW');keyDown('KeyS');steps(20);1");await is('P.rxSkate.slope>.5','holding down dives');
await run("keyUp('KeyS');keyUp('KeyQ');keyUp('KeyD');steps(2);const g=fighter('grunt',iceTracks.at(-6)[0],iceTracks.at(-6)[1]-30);Object.assign(g,{spawn:0,dummy:true});E.push(g);steps(30);1");await is("!P.rxSkate&&E[0].ground&&E[0].y<FLOOR-15",'the ramp stays for a moment, and enemies can stand on it too','[E[0].y,iceTracks.length]');
await run('steps(330);1');await is('iceTracks.length===0&&E[0].y===FLOOR','then it is gone and they fall');
await run("scene('ice',[]);keyDown('KeyQ');steps(20);1");await is('!P.rxSkate&&P.x===700&&M.some(v=>v===ICE)','standing still, Ice sprays as before');
await run("scene('fire',[]);keyDown('KeyW','KeyD');steps(40);1");await is('P.rxFire&&P.y<FLOOR-30&&!P.ground&&P.x>850&&P.vx>400','Fire: jump and a direction flies that way');
await run("scene('fire',[200]);keyDown('KeyW','KeyD');steps(30);1");await is('E[0].burn>0','and sets fire to whoever is behind you');
await run("scene('water',[]);tapKey('ControlLeft');me.keys.hitq=.2;steps(60);tapKey('ControlLeft');steps(4);1");await is('!P.melt&&!P.atk','a hit pressed as a puddle is forgotten, not saved up for when you stand');

/* ---------- the combos ---------- */
await run("scene('bounce',[350]);tapKey('KeyQ');steps(9);tapKey('Digit1');tapKey('KeyJ');steps(26);1");
await is("P.form==='solid'&&P.rxImpact&&me.combo===2&&E[0].vx>900&&E[0].vy<-200",'Pull and launch: Rubber, Iron and a hit while the arm is out');
await run("scene('bounce',[350]);tapKey('KeyQ');steps(27);const im=P.rxImpact;tapKey('Digit1');steps(4);tapKey('KeyJ');steps(4);1");await is("P.rxImpact&&E[0].vx>900",'just after the arm is back still counts');
await run("scene('sand',[69,129,189]);tapKey('KeyE');steps(6);tapKey('Minus');tapKey('KeyE');steps(6);1");await is('E.every(e=>e.mire>0&&e.frozen>0)','Trap and shatter: Quicksand, then Flash freeze at once','E.map(e=>[e.mire,e.frozen])');
await run("tapKey('Digit1');tapKey('KeyQ');steps(30);1");await is('E.every(e=>!(e.frozen>0)&&!(e.mire>0)&&e.hp<245&&e.x>P.x-400)','and an Iron charge breaks all three','E.map(e=>[e.frozen,e.mire,e.hp])');
const fly=g=>run(`scene('ice',[]);P.x=300;keyDown('KeyD','KeyQ');steps(12);keyDown('KeyW');steps(28);keyUp('KeyQ','KeyW','KeyD');steps(${g});tapKey('Digit6');window.up1=P.rxLift>now;const y=P.y;steps(10);up1&&P.y<y+4`);
ok(await run("scene('ice',[]);keyDown('KeyD','KeyQ');steps(12);keyDown('KeyW');steps(28);const y=P.y;tapKey('Digit6');steps(20);P.form==='fire'&&!!P.rxFire&&P.y<y"),'Ice into Fire: off the ramp and into flight');
ok(await fly(1)&&await fly(12),'also when Skate was let go just before, for a quarter of a second');ok(!await fly(24),'but not later than that');
ok(!await run("scene('ice',[]);keyDown('KeyD');steps(20);tapKey('Digit6');P.rxLift>now"),'nor without skating');
ok(!await run("scene('ice',[]);keyDown('KeyD','KeyQ');steps(20);P.inv=0;hurt(P,5,-200,-100,false);tapKey('Digit6');P.rxLift>now"),'nor when you were knocked off the ice');
await run("scene('bounce',[100],{kind:'brute'});sword1();tapKey('KeyJ');steps(2);tapKey('Digit6');1");await is("P.item?.kind==='blade'&&P.atk?.type==='swing'",'Flaming blade: the swing goes on after you change');await run('steps(24);1');await is("!P.item&&E[0].burn>0&&me.combo===1",'sets fire to whoever it hits, and then you drop it');
await run("scene('bounce',[100]);sword1();tapKey('KeyJ');for(let i=0;i<14&&!me.combo;i++)steps(1);window.h0=E[0].hp;tapKey('Digit6');1");await is("me.combo===1&&E[0].burn>0&&E[0].hp===h0",'an instant too late still burns, without a second hit','[me.combo,E[0].burn,E[0].hp]');

/* ---------- halfway a move ---------- */
await run("scene('acid',[150]);tapKey('KeyE');steps(20);1");await is('E[0].bub===1','an enemy in an acid bubble');await run("tapKey('Digit1');tapKey('KeyQ');steps(16);1");await is("!E[0].bub&&!me.tricks.length&&E[0].vx>500&&E[0].x>P.x-300",'is knocked out of it by a charge');
await run("scene('acid',[230]);tapKey('KeyE');steps(35);window.b0=E[0].bub;tapKey('Digit3');point1(E[0].x,E[0].y-44);tapKey('KeyQ');steps(28);1");await is("b0===1&&!E[0].bub&&E[0].x<P.x+90",'and pulled out of it by Rubber');
await run("scene('acid',[150]);tapKey('KeyE');steps(20);const b=E[0].bub;setMap(true);steps(2);1");await is('!E[0].bub','changing the map does not leave it marked as caught');await run('setMap(false);1');
for(const [side,x,key] of [['right','XR-120','KeyD'],['left','XL+120','KeyA']]){await run(`scene('ice',[],{x:${x}});keyDown('${key}','KeyQ','KeyW');steps(60);keyUp('KeyW');window.y0=P.y;steps(420);1`);await is('y0<FLOOR-30&&P.y===FLOOR&&whole1()',`skating into the ${side} edge does not leave you hanging there`,'[P.x,P.y]')}
await run("scene('solid',[],{x:XR-60});tapKey('KeyQ');steps(20);1");await is('!P.rxMove&&whole1()','a charge stops at the edge');
await run("scene('bounce',[-300],{x:XR-15});tapKey('KeyQ');steps(30);1");await is('!P.rxMove&&E[0].x<P.x&&whole1()','a pull with your back to the edge');
await run("scene('bounce',[350]);tapKey('KeyQ');steps(16);window.r0=!!E[0].rxReel;die(E[0],0,-200);steps(30);1");await is('r0&&!E.length&&!P.rxMove&&!P.rxTow','the enemy dies while you reel it in');
await run("scene('bounce',[350]);tapKey('KeyQ');steps(16);P.inv=0;hurt(P,5,-300,-200,true);steps(1);1");await is('!P.rxMove&&!E[0].rxReel','a hit makes you let go');await run('steps(120);1');await is('!(E[0].stun>0)&&E[0].ground','and the enemy is free again','[E[0].stun,E[0].ground]');
await run("scene('bounce',[350]);tapKey('KeyQ');steps(16);beginSketch();steps(3);1");await is('!P.rxMove&&!E[0].rxReel&&me.sketch','starting to draw lets go as well');await run('endSketch();1');
await run("scene('bounce',[350]);tapKey('KeyQ');steps(14);pause(true);steps(30);window.a0=P.rxMove?.age;pause(false);steps(1);window.a1=P.rxMove?.age;steps(30);1");await is('a0>0&&a1-a0<.03&&!P.rxMove&&!E[0].rxReel','a pause halfway only pauses it','[a0,a1]');
await run("scene('bounce',[350]);me.ink=130;tapKey('KeyQ');steps(3);me.ink=1;steps(40);1");await is('!P.form&&!P.rxMove&&!E[0].rxReel','out of ink halfway');
await run("scene('ice',[]);keyDown('KeyD','KeyQ','KeyW');steps(30);me.ink=2;steps(30);1");await is('!P.form&&!P.rxSkate&&P.y>FLOOR-260','out of ink on the ramp','[P.y,P.form]');
await run("scene('bounce',[350]);tapKey('KeyQ');steps(16);startWave(20);steps(3);1");await is('big&&!P.rxMove&&whole1()','a new map halfway a pull');
await run("setMap(true);E=[];P.x=XR-200;P.y=PLAT.at(-1).y;setInk('ice');become('ice');steps(2);allUp();keyDown('KeyD','KeyQ','KeyW');steps(120);1");await is('whole1()&&P.x>XR-40','the edge and ceiling of the bigger map');
await run("scene('ice',[]);keyDown('KeyD','KeyQ');steps(20);window.t0=iceTracks.length;play(3);steps(2);1");await is('t0>3&&!iceTracks.length&&!P.rxSkate&&!P.form','a new run starts without old ice');
await run("scene('ice',[]);keyDown('KeyD','KeyQ');steps(20);S.test=false;offer();steps(5);window.m0=S.mode;real+=2;choose(me.offered[0]);steps(3);1");await is("m0==='pick'&&S.mode==='play'&&!P.rxSkate&&whole1()",'cards halfway a skate','[m0,S.mode]');await run('setTest(true);1');
await run("scene('sand',[]);tapKey('KeyE');steps(5);const w=me.tcd;tapKey('Minus');steps(60);window.w1=specialWait(me,'sand');startWave(4);steps(30);window.w2=specialWait(me,'sand');1");await is('w1>3&&w1<4.2&&w2>w1-.7&&w2<w1','a wait goes on into the next wave','[w1,w2]');
await run("scene('sand',[]);puddle();steps(3);window.p0=P.melt;P.hp=0;S.test=false;die(P,0,0);window.d0=[P.dead,P.form];getUp();S.mode='play';steps(3);1");await is('p0&&d0[0]&&!P.puddle&&!P.melt','a knockdown ends the puddle');await run('setTest(true);1');
await run("scene('ice',[]);for(let i=0;i<1500;i++){if(P.x>XR-200)me.keys.left=!(me.keys.right=0);else if(P.x<XL+200||!(me.keys.left||me.keys.right))me.keys.right=!(me.keys.left=0);me.keys.alt=1;me.keys.jump=i%90<45;me.keys.down=!me.keys.jump;steps(1);if(iceTracks.length>window.m1||!i)window.m1=iceTracks.length}1");await is('m1>40&&m1<200&&FX.length<450&&iceTracks.length<200','a long skate does not pile up','[m1,FX.length]');

/* ---------- the lessons, start to end ---------- */
const landed=async i=>{ok(await run(`lesson.i===${i}&&lesson.done&&$('rxDrillTitle').textContent==='Landed!'`),`lesson ${i+1} to the end: ${await run(`lessons[${i}][0]`)}`,await run('[lesson.i,lesson.stage,P.form,$("rxDrillStep").textContent,E.map(e=>e.hp)]'))};
await run("allUp();toMenu();$('rxLab').click();document.querySelector('[data-scenario=\"0\"]').click();steps(3);1");
await run("tapKey('KeyQ');steps(25);tapKey('Digit1');steps(16);tapKey('KeyJ');steps(40);1");await landed(0);
await run("$('rxNext').click();steps(3);tapKey('KeyE');steps(23);tapKey('Minus');tapKey('KeyE');steps(10);tapKey('Digit1');tapKey('KeyQ');steps(40);1");await landed(1);
await run("$('rxNext').click();steps(3);keyDown('KeyD','KeyQ');steps(11);keyDown('Space');steps(30);tapKey('Digit6');steps(16);1");await landed(2);await run("keyUp('Space','KeyD','KeyQ');1");
await run("$('rxNext').click();steps(3);tapKey('KeyJ');steps(25);tapKey('Digit6');steps(16);1");await landed(3);
ok(await run("$('rxExit').click();steps(2);S.mode==='menu'&&!lesson&&$('rxDrill').hidden&&!iceTracks.length"),'Exit goes back to the start screen');
ok(!page.errors.length,'no errors alone',page.errors.slice(0,3));await page.close();

/* ---------- two at one screen ---------- */
{const {page,run}=await start('combos two','?two=1'),is=async(x,what,more='[players.map(p=>[p.P.form,p.P.x,p.P.y,p.ink]),E.map(e=>[e.kind,e.x,e.y,e.vx,e.hp])]')=>ok(await run(x),what,await run(more));
/* both in one ink, one on each side of the same enemy */
const both=ink=>run(`scene('${ink}',[300]);window.A=players[0];window.B1=players[1];as(B1,()=>{P.x=1200;P.f=-1;setInk('${ink}');become('${ink}');me.touch=true});steps(3);point1(E[0].x,E[0].y-44);1`);
await both('bounce');await run("as(A,triggerAction);as(B1,triggerAction);steps(14);window.n0=[A,B1].filter(p=>p.P.rxMove?.locked&&p.P.rxMove.foe===E[0]).length;steps(40);1");await is("n0===1&&!A.P.rxMove&&!B1.P.rxMove&&!E[0].rxReel&&whole1()",'both pull the same enemy: only one gets it','[n0]');
await both('bounce');await run("as(A,triggerAction);steps(26);as(A,()=>chooseInk('solid'));as(B1,()=>triggerAction());window.f0=B1.P.rxMove.foe===E[0];steps(17);window.f1=!!B1.P.rxMove?.locked;as(A,()=>{P.x=E[0].x-60;P.rxTow={foe:E[0],until:now+1,d:1};me.keys.hitq=.2});steps(12);1");
await is("f0&&f1&&A.P.rxImpact&&!B1.P.rxMove?.foe&&E[0].vx>500&&!E[0].rxReel",'a launch knocks the enemy off your friend\'s arm','[f0,f1,!!A.P.rxImpact,!!B1.P.rxMove?.locked,E[0].vx]');
await both('solid');await run("E=[];B1.P.x=A.P.x+150;window.h1=B1.P.hp;as(A,()=>{point1(P.x+300,P.y-46);triggerAction()});steps(24);1");await is('A.P.x>B1.P.x&&B1.P.hp===h1&&abs(B1.P.x-850)<2','a charge goes past your friend without hurting','[A.P.x,B1.P.x,B1.P.hp,h1]');
await both('ice');await run("E=[];B1.P.x=A.P.x+100;const h=B1.P.hp;as(A,()=>{press('right');press('alt')});steps(30);window.o0=iceTracks.map(t=>t[5]);as(B1,()=>{press('right');press('jump');press('alt')});steps(20);1");await is("o0.every(v=>v===0)&&iceTracks.some(t=>t[5]===1)&&!B1.P.frozen",'both can lay ice, each their own');
await run("allUp();const t=iceTracks.filter(t=>t[5]===1).at(-3);as(A,()=>{chooseInk('solid');P.x=t[0];P.y=t[1]-8;P.vx=P.vy=0});steps(12);1");await is('A.P.rxIce&&A.P.ground','and stand on the ice of the other');
await both('bounce');await run("as(A,triggerAction);steps(16);window.r1=!!E[0].rxReel;S.test=false;as(A,()=>{P.hp=0;die(P,100,-200)});steps(2);1");await is("r1&&A.P.dead&&!A.P.rxMove&&!E[0].rxReel&&S.mode==='play'",'going down halfway a pull lets go');
await run("as(A,()=>getUp());steps(3);as(A,()=>{me.ink=me.INKMAX;become('bounce')});steps(2);1");await is("A.P.form==='bounce'&&!A.tcd&&!A.P.rxMove",'and up again everything is ready');await run('setTest(true);1');
/* bullet time and drawing slow you down with two, not the clock */
await both('bounce');await run("as(A,()=>{press('focus')});steps(2);as(A,triggerAction);steps(60);window.t1=A.P.rxTow&&A.P.rxTow.until-now;allUp();steps(5);1");await is('whole1()&&!A.P.rxMove&&!E[0].rxReel','a pull in bullet time ends like any other');
ok(!page.errors.length,'no errors with two',page.errors.slice(0,3));await page.close()}
await chrome.close();console.log(bad?`${bad} of ${n} FAILED`:`All ${n} fine`);process.exitCode=bad?1:0;
