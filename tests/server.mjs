/* Checks the friend-code server and really links two browser windows through it.  node tests/server.mjs [picture folder] */
import {join} from 'node:path';
import {serve} from '../server/server.mjs';
import {open} from './chrome.mjs';
let bad=0,n=0;const ok=(v,s,x='')=>{n++;if(!v)bad++;console.log((v?'ok      ':'FAILED  ')+s+(v?'':' '+JSON.stringify(x)))},sleep=ms=>new Promise(r=>setTimeout(r,ms)),pics=process.argv[2];
let t=1e6;const s=await serve({port:0,hold:300,most:5,tries:4,clock:()=>t}),base='http://127.0.0.1:'+s.port;
const ask=async(job,o={},raw)=>{const r=await fetch(base+'/api/'+job,{method:'POST',body:raw??JSON.stringify(o)});return{status:r.status,...await r.json().catch(()=>({}))}};
/* codes and messages */
const a=await ask('new');ok(/^[A-HJKMNP-Z2-9]{6}$/.test(a.code),'a new room has a code of six clear letters',a);
const b=await ask('join',{code:' '+a.code.toLowerCase().slice(0,3)+'-'+a.code.slice(3)});ok(b.key&&b.key!==a.key,'joining works with small letters, a dash and a space',b);
ok((await ask('join',{code:a.code})).status===409,'a third player is turned away');
const A={code:a.code,key:a.key},B={code:a.code,key:b.key};let w=await ask('wait',A);ok(w.box?.[0][1].joined,'the host hears that a friend joined',w);
const late=ask('wait',{...B,after:0});await sleep(60);await ask('send',{...A,msg:{hi:1}});w=await late;ok(w.box?.[0][1].msg.hi===1,'a waiting friend gets a message at once',w);
w=await ask('wait',{...B,after:1});ok(w.box?.length===0,'a message is not given twice',w);
ok((await ask('send',{...A,key:b.key.replace(/./,c=>c==='0'?'1':'0'),msg:1})).status===404,'a wrong key gets nothing');
ok((await ask('leave',B)).ok&&(await ask('wait',{...A,after:1})).box?.[0][1].left,'the host hears that the friend left');ok((await ask('join',{code:a.code})).key,'and someone can join again');
const held=ask('wait',{...A,after:2});await sleep(60);const h0=await held;ok(h0.box,'the host is told of the new friend',h0);await ask('leave',A);ok((await ask('join',{code:a.code})).status===404&&s.rooms.size===0,'when the host leaves the code stops working');
/* bad input */
ok((await ask('new',0,'{nope')).status===400&&(await ask('new',0,'null')).status===400,'broken requests are refused');ok((await ask('constructor')).status===404&&(await ask('nothing')).status===404,'unknown jobs are refused');
ok(await ask('new',0,'x'.repeat(200000)).then(r=>r.status===413,()=>true),'a huge request is refused');ok((await fetch(base+'/api/new')).status===405,'only POST makes a room');
for(const p of ['/server.mjs','/rooms.mjs','/../index.html','/%2e%2e/index.html','/.git/config','/constructor'])ok((await fetch(base+p)).status===404,'does not give away '+p);
ok((await (await fetch(base+'/')).text()).includes('stolenPencil'),'it hands out the game');
for(let i=0;i<4;i++)await ask('join',{code:'AAAAAA'});ok((await ask('join',{code:'AAAAAA'})).status===429,'guessing codes is slowed down');t+=61000;ok((await ask('join',{code:'AAAAAA'})).status===404,'and allowed again after a minute');
for(let i=0;i<5;i++)await ask('new');ok((await ask('new')).status===503,'there is a limit to the number of rooms');t+=61000;s.rooms.sweep();ok(s.rooms.size===0,'rooms nobody uses are cleared away');await s.close();
/* two real windows, each its own browser profile */
const s2=await serve({port:0}),c=await open(),url=`http://127.0.0.1:${s2.port}/link`,until=async(p,x,ms=15000)=>{for(let i=0;i<ms/50;i++){if(await p.run(x))return true;await sleep(50)}return false};
const win=async name=>{const p=await c.page(name,'<script>{\n}\n</script>');await p.cmd('Page.navigate',{url});await until(p,'document.readyState==="complete"&&!!document.getElementById("make")');return p},say='document.getElementById("say").textContent';
const p1=await win('one'),p2=await win('two');
await p2.run('document.getElementById("in").value="ZZZZZZ";document.querySelector("#join button").click()');ok(await until(p2,say+'.startsWith("No game")'),'a wrong code says so',await p2.run(say));
await p1.run('document.getElementById("make").click()');await until(p1,'document.getElementById("code").textContent.length===6');const code=await p1.run('document.getElementById("code").textContent');
await p2.run(`document.getElementById("in").value="${code}";document.querySelector("#join button").click()`);
const both=await until(p1,say+'.startsWith("Linked")')&&await until(p2,say+'.startsWith("Linked")');ok(both,'two windows link with the code',[await p1.run(say),await p2.run(say)]);
await sleep(300);ok(s2.rooms.size===0,'the room is gone once they are linked',s2.rooms.size);
/* with the server stopped the two keep talking, so nothing goes through it */
await s2.close();const move=(p,x)=>p.run(`{const c=document.getElementById("c"),r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent("pointermove",{clientX:r.left+r.width*${x},clientY:r.top+150}))}`);
await move(p1,.25);await move(p2,.75);await sleep(1500);const seen=(p,x,ch,v)=>p.run(`(()=>{const c=document.getElementById("c"),d=c.getContext("2d").getImageData(c.width*${x}|0,150*c.height/c.clientHeight|0,1,1).data;return d[${ch}]===${v}})()`);
ok(await seen(p1,.75,0,147)&&await seen(p2,.25,0,147),'each sees the other move, with the server switched off');console.log('        '+await p1.run('document.getElementById("ping").textContent'));if(pics)await p1.shot(join(pics,'link.png'));
await p2.close();ok(await until(p1,say+'.includes("lost")',20000),'closing one window tells the other',await p1.run(say));ok(!p1.errors.length&&!p2.errors.length,'no page errors',[p1.errors,p2.errors]);
await c.close();console.log(bad?`${bad} of ${n} FAILED`:`All ${n} fine`);process.exit(bad?1:0);
