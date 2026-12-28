/* Checks the ink moves, the combos and staying melted.   node tests/moves.mjs index.html */
import {readFileSync} from 'node:fs';
import {open} from './chrome.mjs';
const chrome=await open(),html=readFileSync(process.argv[2]||'index.html','utf8');let n=0,bad=0;
const ok=(yes,what,more='')=>{n++;if(!yes)bad++;console.log(yes?'ok     ':'FAILED ',what,yes?'':JSON.stringify(more))};
const page=await chrome.page('moves',html,{});await page.go();
const run=s=>page.run(`__in(${JSON.stringify(s)})`);
const start=()=>run("window.steps=n=>{for(let i=0;i<n;i++)frame(last+1000/60,true)};window.down=(c,o={})=>dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,cancelable:true,bubbles:true,...o}));window.lift=(c,o={})=>dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c,bubbles:true,...o}));window.tapKey=c=>{down(c,{ctrlKey:c.startsWith('Control')});lift(c)};playTest();E=[];P.x=500;P.y=FLOOR;steps(5);1");
await start();
/* staying melted */
await run("setInk('water');become('water');steps(5);tapKey('ControlLeft');steps(10);1");
ok(await run("P.melt===true&&!me.keys.down"),'a tap on Ctrl melts');
await run('steps(60);1');ok(await run('P.melt===true'),'and you stay melted without holding a key');
const x0=await run('P.x');await run("down('KeyD',{ctrlKey:true});steps(20);lift('KeyD');1");ok(await run('P.x')>x0+20,'you can move as a puddle, even with Ctrl still down',[x0,await run('P.x')]);
await run("tapKey('ControlLeft');steps(5);1");ok(await run('!P.melt'),'a second tap stands you up');
await run("tapKey('ControlRight');steps(5);chooseInk('fire');steps(5);1");ok(await run("P.form==='fire'&&!P.melt&&!P.puddle"),'changing into an ink that cannot melt ends it');
await run("tapKey('ControlLeft');steps(5);1");ok(await run('!P.puddle'),'Fire does not melt');
await run("down('KeyS');steps(3);1");ok(await run("P.form==='fire'&&!P.melt"),'holding down in Fire does not either');await run("lift('KeyS');1");
/* switching */
await run("tapKey('KeyF');steps(3);tapKey('Digit1');steps(3);1");ok(await run("!P.form&&me.sel==='solid'"),'without a form, a number key only picks the ink',await run('[P.form,me.sel]'));
await run("tapKey('KeyF');steps(3);tapKey('Digit3');steps(3);1");ok(await run("P.form==='bounce'"),'in a form it changes you at once',await run('P.form'));
await run("cv.dispatchEvent(new WheelEvent('wheel',{deltaY:120,cancelable:true,bubbles:true}));steps(3);1");ok(await run("P.form==='bounce'&&me.sel!=='bounce'"),'the wheel only picks',await run('[P.form,me.sel]'));
await run("tapKey('KeyY');1");ok(await run('S.free===false'),'Y is still Unlimited in Test mode');await run("tapKey('KeyY');1");
/* each ink has its own wait */
await run("chooseInk('sand');steps(3);tapKey('KeyE');steps(3);1");const w1=await run('me.tcd');await run("chooseInk('ice');steps(3);1");const w2=await run('me.tcd');
ok(w1>4&&!(w2>0),'a special move only makes its own ink wait',[w1,w2]);await run("chooseInk('sand');steps(3);1");ok(await run('me.tcd>3'),'and that wait is still there when you come back');
ok(!(page.errors||[]).length,'no errors',page.errors);
await page.close();await chrome.close();console.log(bad?`${bad} of ${n} FAILED`:`All ${n} fine`);process.exitCode=bad?1:0;
