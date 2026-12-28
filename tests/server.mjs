/* Checks the friend-code server and really links two browser windows through it.  node tests/server.mjs [picture folder] */
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';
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
const game=await (await fetch(base+'/')).text();ok(game.includes('stolenPencil')&&game.includes('window.FRIENDS='),'it hands out the game, which knows it can find friends');
const mine=(await readFile(new URL('../server/link.js',import.meta.url),'utf8')).replaceAll('\r\n','\n').trim();ok(game.replaceAll('\r\n','\n').includes(mine),'the link code inside the game is the same as server/link.js');
for(let i=0;i<4;i++)await ask('join',{code:'AAAAAA'});ok((await ask('join',{code:'AAAAAA'})).status===429,'guessing codes is slowed down');t+=61000;ok((await ask('join',{code:'AAAAAA'})).status===404,'and allowed again after a minute');
for(let i=0;i<5;i++)await ask('new');ok((await ask('new')).status===503,'there is a limit to the number of rooms');t+=61000;s.rooms.sweep();ok(s.rooms.size===0,'rooms nobody uses are cleared away');await s.close();
/* two real windows, each its own browser profile */
const s2=await serve({port:0}),c=await open(),url=`http://127.0.0.1:${s2.port}/link`,until=async(p,x,ms=15000)=>{for(let i=0;i<ms/50;i++){if(await p.run(x))return true;await sleep(50)}return false};
const win=async(name,at=url)=>{const p=await c.page(name,'<script>{\n}\n</script>');await p.cmd('Page.navigate',{url:at});await until(p,'document.readyState==="complete"&&!!document.getElementById("make")');return p},say='document.getElementById("say").textContent';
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
/* the link itself, without the test page's own script around it. Each page can hold several links by name in L, with all they heard */
const s3=await serve({port:0}),handle=s3.rooms.handle;let slow=0;s3.rooms.handle=async(q,w)=>{if(slow&&q.url.endsWith('/send'))await sleep(slow);return handle(q,w)};
const TOOLS=`
window.L={};window.wire=[];window.chan={};{const send=RTCDataChannel.prototype.send;RTCDataChannel.prototype.send=function(d){chan[this.label]=this;wire.push([this.label,d.byteLength,new Uint8Array(d)[0]]);return send.call(this,d)}}
window.mk=(n,o={})=>{const r=L[n]={states:[],sure:[],fast:[]};r.link=makeLink({onState:(s,w)=>r.states.push(w?s+' '+w:s),onSure:(d,b)=>{r.sure.push([d,b]);r.onSure?.(d,b)},onFast:(d,b)=>r.fast.push([d,b]),...o});return r.link};
window.nap=ms=>new Promise(r=>setTimeout(r,ms));window.till=async(f,ms=10000)=>{for(const t=performance.now();performance.now()-t<ms;await nap(10))if(f())return true;return false};
/* message number i, the same on both sides: small and large, easy and hard to compress, with and without bytes */
window.noise=(n,x)=>{const a=new Uint8Array(n);x=x*7919+1|0;for(let i=0;i<n;i++){x^=x<<13;x^=x>>>17;x^=x<<5;a[i]=x}return a};
window.gen=i=>{const n=[0,20,390,410,3000,17000,50000][i*5%7];return[{i,t:'pencil é✏ '.repeat(n/20|0)},i%3===0?undefined:i%3===1?noise(n,i):new Uint8Array(n).fill(i)]};
window.same=(a,b)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
window.pair=async(a,b,o)=>{await L[b].link.join(await L[a].link.host());return till(()=>L[a].link.state==='linked'&&L[b].link.state==='linked')};0`;
const base3=`http://127.0.0.1:${s3.port}/link`,g=await win('three',base3),h=p1;await h.cmd('Page.navigate',{url:base3});await until(h,`location.port==="${s3.port}"&&document.readyState==="complete"&&!!window.makeLink`);await g.run(TOOLS);await h.run(TOOLS);
const link=async()=>{const k=await h.run('mk("a").host()');await g.run(`mk("a").join("${k}")`);return await until(h,'L.a.link.state==="linked"')&&await until(g,'L.a.link.state==="linked"')};
/* the host talks the moment it is linked, perhaps before the friend is */
await h.run('window.first=setInterval(()=>{if(L.a?.link.sure({first:1}))clearInterval(first)},0)');
ok(await link(),'two plain links link');ok(await until(g,'L.a.sure.length===1&&L.a.sure[0][0].first===1',3000),'the very first message is not lost');
await sleep(1200);let m1=await h.run('L.a.link.ms'),q1=await h.run('L.a.link.quiet');ok(m1>0&&m1<40&&q1<.6,'link.ms and link.quiet are kept up to date',[m1,q1]);ok(await g.run('L.a.fast.length')===0,'pings are not shown to the game');
/* sure */
await g.run('L.a.sure.length=0;0');ok(await h.run('(()=>{let all=true;for(let i=0;i<500;i++)all=L.a.link.sure(...gen(i))&&all;return all})()'),'500 sure messages of mixed sizes are accepted');
await g.run('(()=>{for(let i=0;i<100;i++)L.a.link.sure({k:i})})()');
ok(await until(g,'L.a.sure.length>=500',15000)&&await g.run('L.a.sure.length===500&&L.a.sure.every(([d,b],i)=>{const [x,y]=gen(i);return d.i===i&&d.t===x.t&&same(b,y)})'),'they arrive in order and byte for byte the same',await g.run('L.a.sure.length'));
ok(await until(h,'L.a.sure.length===100&&L.a.sure.every(([d],i)=>d.k===i)'),'and the other way at the same time');
await g.run('L.a.sure.length=0;0');await h.run('wire.length=0;L.a.link.sure({big:1},noise(1<<20,5))&&L.a.link.sure({next:1})');
ok(await until(g,'L.a.sure.length===2')&&await g.run('L.a.sure[0][0].big===1&&same(L.a.sure[0][1],noise(1<<20,5))&&L.a.sure[1][0].next===1'),'a sure message of 1 MB arrives whole, and the next one after it');ok(await h.run('wire.filter(w=>w[0]==="sure").length>50&&Math.max(...wire.map(w=>w[1]))<=16384'),'it went in small pieces');
ok(await h.run('L.a.link.sure(1,new Uint8Array(9<<20))')===false,'a message over 8 MB is refused');
await g.run('L.a.sure.length=0;0');await h.run('{const o={v:1},b=new Uint8Array(900).fill(7);L.a.link.sure(o,b);o.v=2;b.fill(0)}');await until(g,'L.a.sure.length===1');ok(await g.run('L.a.sure[0][0].v===1&&L.a.sure[0][1].every(v=>v===7)'),'changing a value after sending does not change the message');
/* fast */
const STATE='({f:Array.from({length:300},(_,i)=>({id:i,x:i*3.25,y:i%7*40,vx:0,vy:1,pose:"run",team:i%2}))})';await h.run('wire.length=0;L.a.link.fast('+STATE+',new Uint8Array(4000))');await until(g,'L.a.fast.length===1',3000);
const raw=await h.run('JSON.stringify('+STATE+').length+4000'),sent=await h.run('Math.max(...wire.filter(w=>w[0]==="fast").map(w=>w[1]))');ok(await g.run('JSON.stringify(L.a.fast[0][0])===JSON.stringify('+STATE+')&&L.a.fast[0][1].length===4000')&&sent<raw/4,'a large fast message is compressed',[raw,sent]);console.log(`        ${raw} bytes went as ${sent}`);
await h.run('wire.length=0;L.a.link.fast({k:"a"})');ok(await h.run('wire.some(w=>w[0]==="fast"&&w[2]===0&&w[1]===14)'),'a small one goes at once and as it is');
ok(await h.run('L.a.link.fast(1,new Uint8Array(210*1024))')===false,'a fast message over 200 KB is refused');ok(await h.run('(()=>{let no=0;for(let i=0;i<400;i++)if(!L.a.link.fast(1,noise(30000,i)))no++;return no})()')>300,'fast skips instead of piling up');
/* bad packets, among them 60 MB of nothing that packs into 60 KB */
await sleep(300);await g.run('L.a.sure.length=L.a.fast.length=0;0');await h.run(`(async()=>{const z=new CompressionStream('deflate-raw'),w=z.writable.getWriter();for(let i=0;i<60;i++)w.write(new Uint8Array(1<<20));w.close();const bomb=new Uint8Array(await new Response(z.readable).arrayBuffer());
  for(const c of [chan.sure,chan.fast]){for(const a of [[1,...bomb],[1,9,9,9,9],[0,255,255,255,255,1],[0],[2,0,0,0,1,123],[99,1],[16],[17,1],[5],[4,1],[5,1]])c.send(new Uint8Array(a));c.send(new ArrayBuffer(0))}L.a.link.sure({fine:1});L.a.link.fast({fine:1})})()`);
ok(await until(g,'L.a.sure.length===1&&L.a.sure[0][0].fine===1&&L.a.fast.length===1&&L.a.fast[0][0].fine===1'),'bad packets are thrown away and the next message still arrives',await g.run('[L.a.sure.length,L.a.fast.length]'));
/* a pretended bad connection */
await h.run('L.a.link.bad={ms:80};0');await g.run('L.a.link.bad.ms=40;0');await sleep(2700);const m2=[await h.run('L.a.link.ms'),await g.run('L.a.link.ms')];ok(m2.every(v=>v>=119&&v<165),'a fake delay of 80 and 40 ms shows in link.ms on both sides',m2);
await g.run('L.a.sure.length=L.a.fast.length=0;L.a.link.bad={};0');await h.run('L.a.link.bad={ms:20,jitter:60,loss:.3};(async()=>{for(let i=0;i<1500;i++){L.a.link.fast({i});if(i%10===0){L.a.link.sure({i});await nap(5)}}})()');await sleep(400);
const got=await g.run('L.a.fast.length')/1500;ok(got>.64&&got<.76,'about three in ten fast messages are lost when asked',got);ok(await g.run('L.a.sure.length===150&&L.a.sure.every(([d],i)=>d.i===i*10)'),'no sure message is, and they stay in order',await g.run('L.a.sure.length'));await h.run('L.a.link.bad={ms:0,jitter:0,loss:0};0');
/* timers asleep on both sides, as in a page in the background */
await h.run('wire.length=0;0');for(const p of [h,g])await p.run('{const many=setInterval(()=>0,1e6);for(let i=1;i<=many;i++)clearInterval(i)}');await sleep(2000);const beats=await h.run('wire.filter(w=>w[2]===16).length');ok(beats>=6&&beats<=10,'pings go on when the page has no timers',beats);
/* closing in the middle of packing */
await h.run('L.a.link.sure({big:1},new Uint8Array(4<<20));L.a.link.fast({x:"y".repeat(9000)});L.a.link.close()');ok(await h.run('L.a.link.state==="closed"&&L.a.link.sure(1)===false&&L.a.link.fast(1)===false'),'nothing is accepted after closing');ok(await until(g,'L.a.link.state==="lost"'),'closing while packing tells the other');
/* races, with both sides in one page */
const race=x=>h.run(`(async()=>{${x}})()`),rooms0=async()=>{for(let i=0;i<40&&s3.rooms.size;i++)await sleep(50);return s3.rooms.size===0};
ok(await race('const l=mk("b"),e=l.host().catch(e=>e.message);l.close();return await e==="closed"&&L.b.states.join()==="closed"')&&await rooms0(),'closing while the code is being made leaves no room behind',await h.run('L.b.states'));
ok(await race('mk("b");mk("c");const k=await L.b.link.host(),t=[L.c.link.join(k),L.c.link.join(k)],r=await Promise.allSettled(t);const again=await L.b.link.host().catch(e=>e.message);return r[0].status==="fulfilled"&&r[1].reason.message==="already used"&&again==="already used"&&await till(()=>L.b.link.state==="linked"&&L.c.link.state==="linked")'),'joining twice at once joins once');await race('L.b.link.close()');
ok(await race('mk("b");mk("c");const k=await L.b.link.host();const no=await L.c.link.join("ZZZZZZ").catch(e=>e.message);await L.c.link.join(k);const y=await till(()=>L.c.link.state==="linked");L.b.link.close();return no==="no such code"&&y'),'after a wrong code the same link can try again');
const turns=await race(`const res=[];for(const wait of [0,3,8,15,25,40]){mk('b');mk('c');mk('d');const k=await L.b.link.host(),j=L.c.link.join(k).catch(()=>{});if(wait)await j;await nap(wait);L.c.link.close();await j;
  let y=false;if(await till(()=>['waiting','lost'].includes(L.b.link.state),3000)){if(L.b.link.state==='waiting')y=await L.d.link.join(k).then(()=>till(()=>L.d.link.state==='linked'&&L.b.link.state==='linked',5000),e=>e.message);else y=L.b.states.includes('linked')}res.push([wait,y,L.b.states.join('>')]);L.b.link.close();L.d.link.close()}return res`);
ok(turns.every(r=>r[1]===true),'when a friend leaves at any moment the next one can link',turns);
/* the host's messages for the first friend reach the server only when the second one is there */
await race('mk("b",{patience:6000});mk("c");mk("d",{patience:6000});window.k=await L.b.link.host()');slow=600;await race('await L.c.link.join(k);await nap(200);L.c.link.close();await till(()=>L.b.link.state==="waiting")');slow=900;
ok(await race('await L.d.link.join(k);return till(()=>L.b.link.state==="linked"&&L.d.link.state==="linked",8000)'),'late messages for a friend who left do not confuse the next one',await h.run('[L.b.states,L.d.states]'));slow=0;await race('L.b.link.close()');
/* the host leaves before the two found each other */
slow=1500;ok(await race('mk("b");mk("c");await L.c.link.join(await L.b.link.host());await nap(150);L.b.link.close();const t=performance.now();return await till(()=>L.c.link.state==="lost",7000)&&L.c.states.at(-1)==="lost closed"'),'when the host leaves while linking the friend soon knows',await h.run('L.c.states'));slow=0;
/* the other side vanishes without a word */
ok(await link(),'a new link between the two windows');await sleep(500);const t0=Date.now();g.cmd('Page.crash').catch(()=>{});await sleep(4000);const q2=await h.run('[L.a.link.state,L.a.link.quiet]');ok(q2[0]==='linked'&&q2[1]>3,'link.quiet counts the silence',q2);
const lost=await until(h,'L.a.link.state==="lost"',9000),took=(Date.now()-t0)/1000;ok(lost&&took>7&&took<10,'after 8 seconds of silence the link is lost',[took,await h.run('L.a.states')]);
ok(await rooms0(),'no rooms are left over',s3.rooms.size);ok(!h.errors.length&&!g.errors.length,'no page errors in all this',[h.errors,g.errors]);await s3.close();
await c.close();console.log(bad?`${bad} of ${n} FAILED`:`All ${n} fine`);process.exit(bad?1:0);
