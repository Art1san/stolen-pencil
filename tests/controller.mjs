/* Checks controllers: menus, every action, the ink wheel, drawing, changing buttons, and two on one screen.
   node tests/controller.mjs index.html [picture folder] */
import {readFileSync} from 'node:fs';
import {open} from './chrome.mjs';
const html=readFileSync(process.argv[2]||'index.html','utf8'),pics=process.argv[3],chrome=await open();let n=0,bad=0;
const ok=(yes,what,more='')=>{n++;if(!yes)bad++;console.log(yes?'ok     ':'FAILED ',what,yes?'':JSON.stringify(more))};
/* Runs before the game does. Frames only pass when a test asks for them. press_(buttons, axes, frames, pad) sets what a pad holds and lets time pass */
const FAKE=`requestAnimationFrame=()=>0;window.pads=[];Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads,configurable:true});
window.plug_=(i=0,id='Xbox 360 Controller (XInput STANDARD GAMEPAD)')=>{pads[i]={id,index:i,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))}};
window.pull_=i=>{pads[i]=null};
window.steps_=n=>{for(let i=0;i<n;i++)__in('frame(last+1000/60,true)')};
window.press_=(b=[],a=[0,0,0,0],n=1,i=0)=>{if(!pads[i])plug_(i);pads[i].axes=a;pads[i].buttons.forEach((q,j)=>{q.pressed=b.includes(j);q.value=+q.pressed});steps_(n)};
window.tap_=(b,i=0)=>{press_([b],undefined,2,i);press_([],undefined,2,i)};
window.key_=(type,code)=>dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true}));`;
async function game(name,{pre='',...o}={}){
  const p=await chrome.page(name,html,o);await p.cmd('Page.addScriptToEvaluateOnNewDocument',{source:FAKE+pre});await p.go();
  /* everything runs inside the game, so P, me, S and the rest are at hand */
  const run=s=>p.run(`__in(${JSON.stringify(s)})`);
  /* a quiet Test mode room: no enemies, on the floor, all ink */
  const room=()=>run("pads.length=0;steps_(1);if(S.mode!=='play'||!S.test)playTest();setFight(false);E.length=B.length=0;for(const p of players){Object.assign(p.P,{x:p.no?900:600,y:FLOOR,vx:0,vy:0,f:1,item:null,back:null,atk:null,stun:0,inv:0,trip:null});as(p,()=>{if(P.form)become(P.form);me.tcd=0;me.ink=me.INKMAX;me.stam=me.STMAX})}steps_(40);1");
  const shot=async f=>{if(pics)await p.shot(pics+'/'+f+'.png')};
  return{...p,run,room,shot,clean:what=>ok(!p.errors.length,'no page errors: '+what,p.errors)}}
const X=0,B=1,ITEM=2,Y=3,SLOW=4,GUARD=5,GRAB=6,HIT=7,VIEW=8,MENU=9,L3=10,R3=11,UP=12,DOWN=13,LEFT=14,RIGHT=15;

/* ---------- menus ---------- */
{ const g=await game('pad-menus'),{run}=g;
  await run('steps_(3);1');ok(await run("S.mode==='menu'&&!padManager.using()"),'nothing happens with no controller');
  await run(`press_([${DOWN}],undefined,2);press_();1`);ok(await run("$('start').contains(document.activeElement)&&document.activeElement.tagName==='BUTTON'"),'the D-pad walks to a button on the start screen');
  ok(await run("getComputedStyle(document.activeElement).outlineStyle==='solid'&&document.body.classList.contains('rxPadOn')"),'and that button has a ring around it');
  const was=await run('(document.activeElement.id||document.activeElement.textContent).slice(0,20)');await run(`press_([${DOWN}],undefined,2);press_();1`);ok(await run('(document.activeElement.id||document.activeElement.textContent).slice(0,20)')!==was,'down goes on to the next one',was);
  await run("press_([],[0,.9,0,0],2);press_();1");ok(await run("$('start').contains(document.activeElement)"),'the stick walks too');
  await run(`$('setA').focus();tap_(${X});1`);ok(await run("!$('set').hidden"),'A opens Settings');
  await run(`$('vol').focus();window.v0=opts.vol;tap_(${LEFT});1`);ok(await run('opts.vol===v0-5'),'left turns the volume down',await run('opts.vol'));await run(`tap_(${RIGHT});1`);
  await run(`press_([${DOWN}],undefined,130);press_();1`);ok(await run("$('set').scrollTop>0||$('set').contains(document.activeElement)&&document.activeElement.id!=='vol'"),'holding down keeps walking');
  await run(`$('rxPadOpen').focus();tap_(${X});1`);ok(await run("sheetOpen()&&modalName==='controller'"),'A opens the Controller page');
  await run(`tap_(${B});1`);ok(await run("!sheetOpen()&&!$('set').hidden&&document.activeElement===$('rxPadOpen')"),'B closes it, back on its button');
  await run(`tap_(${B});1`);ok(await run("$('set').hidden&&!$('start').hidden"),'B closes Settings');
  await run("$('howA')?.click?.();1");if(await run("sub?.id!=='how'"))await run("openSub('how','setA');1");
  await run('press_([],[0,0,0,1],40);press_();1');ok(await run("[...document.querySelectorAll('#how,#how *')].some(e=>e.scrollTop>50)"),'the right stick scrolls a long page');await run(`tap_(${B});1`);ok(await run("$('how').hidden&&!$('start').hidden"),'B closes that page');
  await run(`$('guideMenu').focus();tap_(${X});1`);ok(await run('fieldBook.open'),'A opens the encyclopedia');await run(`tap_(${B});1`);ok(await run('!fieldBook.open'),'B closes it');
  await run(`press_([${MENU}],undefined,2);press_();1`);ok(await run("S.mode==='play'"),'Menu starts a run');
  await run(`tap_(${MENU});1`);ok(await run("S.mode==='pause'&&!$('over').hidden"),'Menu pauses');
  await run(`$('guidePause').click();tap_(${MENU});1`);ok(await run("S.mode==='pause'&&!fieldBook.open"),'Menu in the encyclopedia closes it and stays paused',await run('[S.mode,fieldBook.open]'));
  await run(`$('setB').click();tap_(${MENU});1`);ok(await run("S.mode==='pause'&&$('set').hidden&&!$('over').hidden"),'Menu in Settings closes them and stays paused');
  await run(`$('shopB').click();tap_(${MENU});1`);ok(await run("S.mode==='pause'"),'Menu on the Upgrades page does not start the fight behind it');await run(`tap_(${B});1`);ok(await run("$('shop').hidden&&S.mode==='pause'"),'B closes Upgrades');
  await run(`press_([${B}],undefined,6);1`);ok(await run("S.mode==='play'&&!P.db&&!me.keys.dash"),'B goes back to the fight, and does not dash as well',await run('[S.mode,P.db,me.keys.dash]'));await run('press_();1');
  /* cards after a wave */
  await run(`press_([${HIT}],[1,0,0,0],4);offer();1`);await run(`press_([${HIT}],[1,0,0,0],2);press_();1`);ok(await run('!me.keys.right&&!me.keys.hold'),'cards coming up lets go of everything held');
  await run('steps_(60);1');await run(`tap_(${X});1`);ok(await run("S.mode==='pick'&&$('cards').contains(document.activeElement)"),'A first points at a card');
  await run(`tap_(${RIGHT});1`);ok(await run("document.activeElement===$('cards').children[1]"),'right points at the next card');await g.shot('cards');
  const [k,had]=await run('[me.offered[1],lv(me.offered[1])]');await run(`press_([${X}],undefined,3);1`);
  ok(await run(`S.mode==='play'&&lv(${JSON.stringify(k)})===${had+1}`),'A takes that card');
  await run('steps_(3);1');ok(await run('P.y===FLOOR&&!me.keys.jump'),'and does not jump as well');await run(`press_();tap_(${X});1`);ok(await run('P.y<FLOOR'),'the next A does jump');
  /* beaten */
  await run("run.undone=true;P.inv=0;hurt(P,99999,0,0,true);steps_(60);1");for(let i=0;i<60&&await run("$('over').hidden");i++)await new Promise(r=>setTimeout(r,100));ok(await run("S.mode==='over'&&!$('over').hidden"),'beaten',await run('[S.mode,P.dead,P.hp,P.inv,me.UP]'));await run(`tap_(${X});tap_(${X});1`);ok(await run("S.mode==='play'&&!P.dead"),'A plays again');
  g.clean('menus');await g.close()}

/* ---------- playing ---------- */
{ const g=await game('pad-play'),{run,room}=g;await room();
  await run('press_([],[.09,.075,.09,.08],5);1');ok(await run('!me.keys.right&&!me.keys.left&&!me.rxPadAim'),'a small drift of the sticks does nothing');
  await run('window.x0=P.x;press_([],[.9,0,0,0],20);1');ok(await run('P.x>x0+40&&me.keys.right'),'the left stick runs');
  await run('press_([],[.4,0,0,0],2);window.a=me.keys.ax;press_([],[1,0,0,0],2);1');ok(await run('a<.4&&me.keys.ax===1'),'a little tilt is slower',await run('[a,me.keys.ax]'));
  await run('press_([],[.7,.7,0,0],2);1');ok(await run('me.keys.right&&!me.keys.down')||await run('me.keys.down'),'a slanted stick works');
  await run('press_([],[.9,.62,0,0],2);1');ok(await run('me.keys.right&&!me.keys.down'),'running with the stick a bit low does not drop down');
  await run('press_([],[0,1,0,0],2);1');ok(await run('me.keys.down'),'straight down is down');await run('press_();1');ok(await run('!me.keys.down&&!me.keys.right'),'letting go stops');
  await room();await run(`me.mouse.x=5;me.mouse.y=5;you.rxPadAim=false;P.f=1;press_([${HIT}],undefined,2);1`);ok(await run('me.rxPadAim&&Math.cos(aim())>.9'),'a hit without the right stick goes ahead, not to the mouse',await run('aim()'));await run('press_();1');
  await room();await run('press_([],[0,0,0,-1],30);1');ok(await run('Math.abs(aim()+Math.PI/2)<.12'),'the right stick aims up',await run('aim()'));
  await run('press_([],[0,0,-1,0],30);press_([],undefined,10);1');ok(await run('Math.cos(aim())<-.95'),'and it keeps that aim',await run('aim()'));
  await run('press_([],[1,0,0,0],3);1');ok(await run('Math.cos(aim())>.95'),'running turns the aim ahead');
  await run("cv.dispatchEvent(new PointerEvent('pointermove',{clientX:300,clientY:300,pointerType:'mouse',bubbles:true}));1");ok(await run('!you.rxPadAim'),'moving the mouse takes the aim back');
  await room();await run(`press_([${X}],undefined,6);1`);ok(await run('P.y<FLOOR-10'),'A jumps');await run('press_([],undefined,90);1');
  await room();await run(`press_([${B}],[1,0,0,0],4);1`);ok(await run('P.dash>0||P.vx>500'),'B dashes',await run('[P.dash,P.vx]'));await run('press_([],undefined,60);1');
  await room();await run(`press_([${GUARD}],undefined,3);1`);ok(await run('guarding()&&me.keys.guard'),'RB blocks');await run('press_();1');ok(await run('!me.keys.guard'),'until it is let go');
  await room();await run("window.e=fighter('grunt',645,FLOOR);Object.assign(e,{dummy:true,spawn:0,hp:900,mh:900});E.push(e);1");await run(`press_([${HIT}],undefined,70);1`);
  ok(await run('e.hp<850'),'RT hits, and keeps hitting while held',await run('e.hp'));await run('press_();1');ok(await run('!me.keys.hold&&!me.keys.auto'),'until it is let go');
  await room();await run(`press_([${SLOW}],undefined,3);1`);ok(await run('me.foc'),'LB is bullet time');await run('press_([],undefined,3);1');ok(await run('!me.foc'),'until it is let go');
  /* things in your hands */
  await room();await run("window.sword=()=>{const b=makeBody([[{x:0,y:0},{x:150,y:-5}]],'solid');b.own=me;b.x=P.x+30;b.y=P.y-20;B.push(b);return b};window.w=sword();1");
  await run(`tap_(${GRAB});1`);ok(await run('P.item===w'),'LT picks a drawing up');await run(`tap_(${ITEM});1`);ok(await run('!P.item&&!w.thrown'),'X puts it down');
  await run(`steps_(30);tap_(${GRAB});1`);ok(await run('P.item===w'),'and LT picks it up again');await run(`tap_(${GRAB});1`);ok(await run('!P.item&&Math.abs(w.vx)>200'),'LT throws it',await run('w.vx'));
  /* forms */
  await room();await run(`setInk('solid');tap_(${Y});1`);ok(await run("P.form==='solid'"),'Y becomes the ink');
  await run(`steps_(20);w=sword();steps_(10);tap_(${GRAB});1`);ok(await run('P.item===w'),'in a form with hands, LT still picks things up');
  ok(await run("padManager.name('alt')")==='X twice','the hint says X drops the thing first');await run(`tap_(${ITEM});1`);ok(await run('!P.item&&!P.rxMove'),'X does drop it');
  await run(`w.x=P.x+600;steps_(10);press_([${ITEM}],undefined,2);1`);ok(await run("P.rxMove?.k==='rush'"),'X is the second attack of the form');await run('press_([],undefined,60);1');
  await run(`B.length=0;press_([${GRAB}],undefined,2);1`);ok(await run("me.tcd>0||!!trickOf('magnet')"),'LT is the special move when there is nothing to grab');await run('press_([],undefined,200);1');
  await run(`tap_(${Y});1`);ok(await run('!P.form'),'Y turns you back');
  await room();await run(`setInk('bounce');tap_(${Y});steps_(10);press_([${GRAB}],[0,0,1,0],10);1`);ok(await run("P.trip?.k==='sling'&&P.trip.ph==='pull'"),'holding LT in Rubber pulls the slingshot');await run('press_([],undefined,2);1');ok(await run("P.trip?.ph==='fly'"),'and letting go fires it',await run('P.trip'));
  /* staying melted */
  await room();await run(`setInk('water');tap_(${Y});steps_(10);tap_(${L3});steps_(20);1`);ok(await run('P.melt&&!me.keys.down'),'a tap on LS melts, and you stay melted',await run('[P.form,P.ground,P.y,P.puddle,P.stun,P.trip,me.tricks.length]'));
  await run('x0=P.x;press_([],[1,0,0,0],20);press_();1');ok(await run('P.melt&&P.x>x0+20'),'you can move like that');await run(`tap_(${L3});steps_(5);1`);ok(await run('!P.melt'),'a second tap stands you up');
  await run('press_([],[0,1,0,0],4);1');ok(await run('P.melt'),'the stick held down melts too');await run('press_([],undefined,4);1');ok(await run('!P.melt'),'only while it is held');
  /* choosing inks */
  await room();await run("setInk('solid');1");await run(`tap_(${RIGHT});1`);ok(await run("me.sel===INKS[1]&&!P.form"),'D-pad right is the next ink');await run(`tap_(${LEFT});tap_(${LEFT});1`);ok(await run('me.sel===INKS[10]'),'left is the one before, and it goes around');
  await run(`setInk('solid');tap_(${Y});steps_(5);tap_(${RIGHT});1`);ok(await run("P.form==='solid'&&me.sel===INKS[1]"),'in a form the next ink only picks',await run('[P.form,me.sel]'));
  ok(await run("padManager.hint('Hold {focus}. Press {dash}. {alt} {grab} {melt} {inks} {pause}')")==='Hold LB. Press B. X LT LS View and the right stick P','hints name the buttons',await run("padManager.hint('Hold {focus}. Press {dash}. {alt} {grab} {melt} {inks} {pause}')"));
  ok(!/click|mouse/i.test(await run("HINTS.map(h=>padManager.hint(h[1])).join(' ')+padManager.hint('Jump, then click below you to stomp.')")),'and no hint speaks of a mouse',await run("HINTS.map(h=>padManager.hint(h[1]))"));
  await run("key_('keydown','KeyD');key_('keyup','KeyD');1");ok(await run("!padManager.using()&&padManager.hint('{dash}')==='Shift'"),'after a key the hints name keys');
  /* Test mode */
  await room();await run(`press_([${VIEW}]);press_([${VIEW},${DOWN}],undefined,2);press_();1`);ok(await run('E.length===1&&$("rxWheel").hidden'),'View and down adds an enemy',await run('E.length'));await run(`press_([${VIEW}]);press_([${VIEW},${UP}],undefined,2);press_();1`);ok(await run('!E.length'),'View and up clears all');
  g.clean('playing');

  /* ---------- the ink wheel ---------- */
  await room();await run(`setInk('solid');press_([${VIEW}],undefined,2);1`);ok(await run("padManager.choosing()&&!$('rxWheel').hidden"),'View opens the wheel');
  ok(await run("$('rxWheel').children.length===12&&$('rxWheel').lastChild.textContent==='Solid'"),'with all eleven inks, by their usual names');
  await run('window.t0=now;steps_(30);1');const slow=await run('now-t0');ok(slow>0&&slow<.12,'time is slow while it is open',slow);
  await run('press_([],undefined,2);1');ok(await run("me.sel==='solid'&&!P.form&&$('rxWheel').hidden&&!padManager.choosing()"),'letting go without the stick changes nothing');
  const way=i=>`[0,0,${Math.sin(2*Math.PI*i/11)},${-Math.cos(2*Math.PI*i/11)}]`;
  let right=0;for(let i=0;i<11;i++){await run(`press_([${VIEW}],undefined,1);press_([${VIEW}],${way(i)},2);press_([${VIEW}],undefined,2);press_([],undefined,2);1`);right+=await run(`me.sel===INKS[${i}]`)}ok(right===11,'every ink can be picked, also when the stick goes back first',right);
  await run(`press_([${VIEW}],undefined,1);press_([${VIEW}],[0,0,.3,0],2);1`);ok(await run("$('rxWheel').querySelector('.chosen').textContent===$('rxWheel').lastChild.textContent"),'a small tilt keeps the ink you have');await run('press_();1');
  await run(`setInk('solid');tap_(${Y});steps_(5);press_([${VIEW}],${way(5)},3);1`);ok(await run("P.form==='solid'&&$('rxWheel').lastChild.textContent===FORM[INKS[5]].n"),'in a form the wheel shows the forms, and waits');await g.shot('wheel');await run('press_([],undefined,2);1');ok(await run('P.form===INKS[5]'),'letting go changes your form',await run('P.form'));
  await run(`press_([${VIEW}],${way(2)},3);tap_(${MENU});1`);ok(await run("S.mode==='pause'&&$('rxWheel').hidden&&P.form===INKS[5]"),'pausing closes the wheel and changes nothing');await run(`tap_(${B});1`);
  g.clean('the wheel');

  /* ---------- drawing ---------- */
  await room();await run(`setInk('solid');tap_(${R3});1`);ok(await run('me.sketch&&!me.sketch.on&&me.pen'),'RS starts a drawing');
  await run(`press_([${HIT}],[0,0,1,0],12);1`);ok(await run('me.sketch?.on&&me.sketch.st.length===1&&me.sketch.st[0].length>5'),'RT and the right stick draw a line');await g.shot('drawing');
  await run("you.rxPadAim=false;me.mouse.wx=5;me.mouse.wy=5;1");await run(`press_([${HIT}],[0,0,1,0],2);1`);ok(await run('me.sketch.st[0].every(p=>p.x>400)'),'a bump of the mouse does not spoil it');
  await run('press_();1');ok(await run('me.sketch&&!me.sketch.on'),'letting RT go lifts the pencil');
  await run(`press_([${X}],undefined,4);1`);ok(await run("!me.sketch&&!me.pen&&P.item?.kind==='blade'"),'A finishes it',await run('P.item?.kind'));ok(await run('P.y===FLOOR'),'and does not jump as well');await run('press_();1');
  await room();await run(`setFree(false);window.i0=me.ink;tap_(${R3});press_([${HIT}],[0,0,1,0],12);press_();1`);const spent=await run('me.ink<i0');await run(`press_([${B}],undefined,4);1`);ok(spent&&await run('!me.sketch&&!B.length&&!P.item&&me.ink>=i0-1&&!(P.dash>0)'),'B cancels it, gives the ink back and does not dash',await run('[B.length,me.ink,i0,P.dash]'));await run('press_();1');
  await room();await run(`tap_(${R3});press_([],[0,0,1,0],10);window.d1=me.mouse.wx;press_([${SLOW}],[0,0,1,0],10);window.d2=me.mouse.wx-d1;d1-=P.x+16;1`);ok(await run('d2>0&&d2<d1*.6'),'LB slows the pencil',await run('[d1,d2]'));await run(`press_();tap_(${R3});1`);ok(await run('!me.sketch'),'RS finishes too');
  await room();await run(`tap_(${R3});press_([${HIT},${X}],[0,0,.3,0],2);1`);await room();await run(`tap_(${R3});press_([${HIT}],[0,0,1,0],8);press_([${HIT}],undefined,420);1`);ok(await run('!me.sketch&&!me.pen'),'a drawing also ends when time runs out');await run('press_();1');
  g.clean('drawing');

  /* ---------- unplugging ---------- */
  await room();await run(`press_([${GUARD},${HIT},${SLOW}],[1,0,0,1],4);1`);ok(await run('me.keys.right&&me.keys.guard&&me.rxPadAim'),'holding a lot of things');await run('pull_(0);steps_(2);1');
  ok(await run("!['left','right','down','jump','dash','guard','focus','hold','auto','alt'].some(k=>me.keys[k])&&!me.rxPadAim&&!padManager.using()"),'pulling the plug lets go of all of them',await run('me.keys'));
  await room();await run(`press_([${VIEW}],[0,0,1,0],3);pull_(0);steps_(2);1`);ok(await run("$('rxWheel').hidden&&!padManager.choosing()"),'and closes the wheel');
  await room();await run(`tap_(${R3});press_([${HIT}],[0,0,1,0],10);pull_(0);steps_(2);1`);ok(await run('!me.sketch&&!me.pen'),'and finishes a drawing');
  /* two plugged in, one of them idle */
  await room();await run("plug_(0);plug_(1);press_([],[1,0,0,0],3,1);1");ok(await run('me.keys.right'),'alone, the controller you touch is the one that counts');await run('press_([],undefined,2,1);press_([],[-1,0,0,0],3,0);1');ok(await run('me.keys.left&&!me.keys.right'),'and you can take the other one');
  g.clean('unplugging');await g.close()}

/* ---------- changing buttons ---------- */
{ const g=await game('pad-binds'),{run}=g;
  const page=()=>run("plug_(0);steps_(2);$('setA').click();$('rxPadOpen').click();steps_(2);1");await page();
  ok(await run("$('rxPadState').textContent")==='Controller connected','the page says a controller is there');ok(await run("!document.querySelector('[data-bind=swap]')&&!document.querySelector('[data-bind=rub]')"),'actions you do not own yet are left out');
  await run(`document.querySelector('[data-bind=hit]').focus();tap_(${X});1`);ok(await run("/Press a button for Hit/.test($('rxPadMsg').textContent)"),'A on an action asks for a button',await run("$('rxPadMsg').textContent"));await g.shot('binds-listening');
  await run(`tap_(${X});1`);ok(await run("padManager.name('hit')==='A'&&padManager.name('jump')==='RT'"),'a taken button swaps',await run("[padManager.name('hit'),padManager.name('jump')]"));
  ok(await run("$('rxPadMsg').textContent")==='Hit is now A. Jump is now RT.','and the page says so',await run("$('rxPadMsg').textContent"));ok(await run("document.activeElement.dataset.bind==='hit'"),'and stays on that action');
  await run(`document.querySelector('[data-bind=dash]').click();tap_(${MENU});1`);ok(await run("sheetOpen()&&padManager.name('dash')==='B'&&!$('rxBindPick')"),'Menu cancels');
  await run("document.querySelector('[data-bind=alt]').click();document.querySelector('[data-assign=\"17\"]').click();1");ok(await run("padManager.name('alt')==='Extra'"),'a button can be picked with the mouse');
  await run("document.querySelector('[data-bind=melt]').click();$('rxUnassign').click();1");ok(await run("document.querySelector('[data-bind=melt] kbd').textContent==='Not set'"),'an action can be left without a button');
  await run("document.querySelector('[data-tab=Sticks]').click();press_([],[.6,0,0,.7],3);1");ok(await run("document.activeElement.dataset.tab==='Sticks'"),'trying the sticks does not walk through the page');await g.shot('sticks');await run('press_();1');
  await run("const r=document.querySelector('[data-range=move]');r.value=30;r.oninput();1");await run("document.querySelector('[data-tab=Options]').click();const l=$('rxLayout');l.value='PlayStation';l.dispatchEvent(new Event('change'));1");ok(await run("padManager.name('hit')==='Cross'&&document.activeElement.id==='rxLayout'"),'PlayStation names');
  await g.go();await page();ok(await run("padManager.name('hit')==='Cross'&&padManager.name('jump')==='R2'&&padManager.name('alt')==='Touchpad'&&padManager.name('melt')==='Not set'"),'all of it is still there after a reload');
  await run("document.querySelector('[data-tab=Sticks]').click();1");ok(await run("document.querySelector('[data-range=move]').value==='30'"),'the dead zone too');
  await run("$('rxDone').click();$('sdone').click();playTest();steps_(3);press_([0],undefined,3);1");ok(await run('me.keys.hold&&P.y===FLOOR'),'and the buttons really do the new thing');await run('press_();press_([7],undefined,5);1');ok(await run('P.y<FLOOR'),'both of them');
  await run("press_();toMenu();$('setA').click();$('rxPadOpen').click();$('rxPadReset').click();1");ok(await run("padManager.name('hit')==='Cross'"),'one press on Reset only asks');await run("$('rxPadReset').click();1");ok(await run("padManager.name('hit')==='RT'&&padManager.name('melt')==='LS'"),'the second one resets');
  /* names */
  const names=async id=>run(`$('rxDone').click();pads[0].id=${JSON.stringify(id)};tap_(3);padManager.name('jump')+' '+padManager.name('melt')`);
  ok(await names('Some Gamepad (Vendor: 1234 Product: 5678)')==='A LS','an unknown controller gets Xbox names');ok(await names('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')==='Cross L3','a PlayStation one gets its own');
  g.clean('changing buttons');
  /* settings from before "stay melted" */
  const old={jump:0,dash:1,drop:2,morph:3,focus:4,guard:5,grab:6,hit:7,down:10,draw:11,swap:12,rub:13,prev:14,next:15,alt:null,special:null};
  const load=async(map,more={})=>{await run(`localStorage.setItem('stolen-pencil-controller',${JSON.stringify(JSON.stringify({map,...more}))});1`);await g.go();return run("['hit','dash','melt','down'].map(padManager.name).join()")};
  ok(await load({...old,hit:1,dash:7},{layout:'Thor',move:25})==='B,RT,LS,Not set','old settings load, and LS becomes stay melted');
  ok(await load({...old,down:17})==='RT,B,LS,Extra','a changed down button stays');ok(await load({...old,down:17,dash:10})==='RT,LS,Not set,Extra','a button in use is not taken away');
  ok(await load({hit:'x',dash:99,jump:0,drop:0})==='Not set,Not set,LS,Not set','broken settings do no harm');await run("localStorage.setItem('stolen-pencil-controller','{');1");await g.go();ok(await run("padManager.name('hit')==='RT'"),'nor does a broken save');
  g.clean('old settings');await g.close()}

/* ---------- two on one screen ---------- */
{ const g=await game('pad-two',{query:'?two'}),{run,room}=g;await room();
  await run('window.a=players[0];window.b=players[1];press_([],[1,0,0,0],10);1');ok(await run('b.keys.right&&!a.keys.right&&b.P.x>910&&Math.abs(a.P.x-600)<2'),'one controller is the second player',await run('[a.P.x,b.P.x]'));
  await run("key_('keydown','KeyA');steps_(8);1");ok(await run('a.keys.left&&b.keys.right&&a.P.x<598'),'next to the keyboard');ok(await run('!padManager.using()'),'whose player still sees keys in the hints');await run("key_('keyup','KeyA');press_();1");
  await run(`press_([${VIEW}],undefined,2);t0=now;steps_(30);1`);const dt=await run('now-t0');ok(dt>.4,'with two the wheel does not slow time',dt);await run('press_();1');
  await run(`a.sel=b.sel='solid';press_([${VIEW}],[0,0,0,1],2);press_();1`);ok(await run("b.sel!=='solid'&&a.sel==='solid'"),'and it picks for that player only',await run('[a.sel,b.sel]'));
  await room();await run(`as(b,()=>setInk('solid'));tap_(${R3});press_([${HIT}],[0,0,1,0],12);press_();tap_(${X});1`);ok(await run("b.P.item?.kind==='blade'&&!a.P.item"),'the second player draws with it',await run('b.P.item?.kind'));
  /* a second controller */
  await room();await run('press_([],[1,0,0,0],3,0);plug_(1);press_([],[-1,0,0,0],4,1);1');ok(await run('b.keys.right&&a.keys.left&&!b.keys.left'),'a second controller becomes the first player, and nobody changes places');
  await run('press_([],undefined,2,0);press_([],undefined,2,1);1');await run(`press_([${VIEW}],[0,0,1,0],3,0);press_([${VIEW}],undefined,2,1);press_([${VIEW},${X}],[.9,0,0,0],6,1);1`);ok(await run("!$('rxWheel').hidden&&a.keys.right&&a.P.y<FLOOR-5"),'one wheel at a time, and the other player keeps playing',await run('[a.keys,a.P.y]'));await run('press_([],undefined,60,1);press_([],undefined,2,0);1');
  await run('pull_(0);steps_(2);press_([],[-1,0,0,0],3,1);1');ok(await run('a.keys.left&&!b.keys.left&&!b.keys.right'),'when one is unplugged the other stays the first player');await run('plug_(0);press_([],[1,0,0,0],3,0);1');ok(await run('b.keys.right'),'and plugged in again it is the second player again');
  await run(`press_([],undefined,2,0);press_([],undefined,2,1);tap_(${MENU},0);1`);ok(await run("S.mode==='pause'"),'either one pauses');await run(`tap_(${MENU},0);1`);ok(await run("S.mode==='play'"),'and goes on');
  /* both there from the start */
  await run('pads.length=0;steps_(2);plug_(0);plug_(1);press_([],[1,0,0,0],3,0);press_([],[-1,0,0,0],3,1);1');ok(await run('a.keys.right&&b.keys.left'),'two controllers from the start: the first is the first player');
  /* cards */
  await run("press_([],undefined,1,0);press_([],undefined,1,1);play(2,0,{},0);steps_(20);offer();steps_(60);1");
  await run(`tap_(${RIGHT},0);tap_(${LEFT},1);1`);ok(await run("a.at===1&&b.at===2&&document.activeElement===$('cards').children[1]&&$('cards2').children[2].classList.contains('at')"),'each points in their own row',await run('[a.at,b.at]'));await g.shot('two-cards');
  await run(`tap_(${X},1);1`);ok(await run("b.picked&&!a.picked&&S.mode==='pick'"),'the second player picks');await run(`press_([${X}],undefined,3,0);1`);ok(await run("S.mode==='play'&&!a.keys.jump"),'then the first, and the wave starts',await run('S.mode'));
  g.clean('two on one screen');await g.close()}

/* ---------- a guest in an online game only asks ---------- */
{ const g=await game('pad-guest'),{run,room}=g;await room();
  const asks=async b=>{await run(`window.said=[];net.tell=(...a)=>{said.push(a);return true};net.role='guest';for(const b of [[${b}],[]]){press_(b,undefined,0);padManager.step(1/60)}net.role='';1`);return run('JSON.stringify(said)')};
  for(const[b,want]of[[X,'["press","jump"]'],[GUARD,'["press","guard"]'],[GRAB,'["grab"]'],[GRAB,'["go"]'],[L3,'["melt"]'],[Y,'["morph","solid"]'],[RIGHT,''],[R3,'["begin",']]){const s=await asks(b);ok(s.includes(want)&&await run('!P.form&&!P.puddle'),'a guest asks the other game: '+want,s)}
  g.clean('guest');await g.close()}

/* ---------- the Thor app has its own ---------- */
{ const g=await game('pad-thor',{pre:'window.Thor={};'}),{run}=g;
  await run(`steps_(2);tap_(${MENU});tap_(${X});1`);ok(await run("S.mode==='menu'&&!document.body.classList.contains('rxPadOn')"),'in the Thor app a controller does nothing in menus');
  await run("$('setA').click();1");ok(await run("!$('rxPadOpen').offsetParent"),'and Settings has no Controller button');await run("$('sdone').click();playTest();steps_(5);1");
  await run(`press_([${GUARD},${HIT}],[1,0,1,0],10);1`);ok(await run("!me.keys.right&&!me.keys.guard&&!me.rxPadAim&&!padManager.using()"),'nor in a fight');ok(await run("$('hint').textContent!==undefined&&padManager.hint('{dash}')==='Shift'"),'the hints still work');
  g.clean('Thor');await g.close()}
await chrome.close();console.log(bad?`${bad} of ${n} FAILED`:`All ${n} fine`);process.exitCode=bad?1:0;
