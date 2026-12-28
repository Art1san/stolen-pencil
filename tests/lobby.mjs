/* Checks the "Play with a friend" screens against a pretend net.   node tests/lobby.mjs [part] */
import {readFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {open} from './chrome.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8').replaceAll('\r\n','\n'),part=process.argv[2]||'all',dir=join(tmpdir(),'pencil-lobby/');mkdirSync(dir,{recursive:true});
/* the pretend net. It writes down every call; how each one ends is set by the test */
const MOCK=`window.N=net;Object.defineProperties(net,Object.getOwnPropertyDescriptors({can:window.__can!==false,role:'',state:'',why:'',code:'',ms:0,calls:[],next:null,slow:0,changed:null,after(){},show(){},log(){},fresh(){},tell:()=>false,
  set(o){Object.assign(net,o);net.changed?.()},
  async go(name,o){net.calls.push(name);if(net.slow)await new Promise(r=>window.__let=r);if(net.next){const m=net.next;net.next=null;throw Error(m)}net.set(o)},
  async host(){await net.go('host',{role:'host',state:'waiting',code:'K7MPQ4',why:''});return net.code},
  async join(c){await net.go('join '+c,{role:'guest',state:'linking',why:''})},
  leave(){net.calls.push('leave');net.set({role:'',state:'',why:'',code:'',ms:0})},
  start(){net.calls.push('start');play();net.changed()},
  alone(){net.calls.push('alone');net.set({state:'',role:''})},
  async wait(){await net.go('wait',{state:'waiting',code:'WX2RT9'});return net.code}}));
`;
const mocked=html.replace('/* ---------- boot, keeping',()=>MOCK+'/* ---------- boot, keeping');
const chrome=await open();let bad=0,done=0;
const ok=(what,yes,more='')=>{done++;if(!yes)bad++;console.log(yes?'ok    ':'FAILED',what,yes?'':JSON.stringify(more))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const VIEW={vis:`(()=>{window.vis=id=>{const e=document.getElementById(id);if(!e)return false;const r=e.getClientRects();return r.length>0&&getComputedStyle(e).visibility==='visible'};window.txt=id=>document.getElementById(id).textContent;window.act=()=>document.activeElement?.id;window.$i=id=>document.getElementById(id);window.mode=()=>__in('S.mode')})()`};
async function page(o={}){const p=await chrome.page('lobby',mocked,o);await p.go();await p.run(VIEW.vis);
  p.key=async(code,key,text)=>{const vk={Enter:13,Escape:27}[code]??(text?text.toUpperCase().charCodeAt(0):0);await p.cmd('Input.dispatchKeyEvent',{type:text?'keyDown':'rawKeyDown',code,key,text,windowsVirtualKeyCode:vk});await p.cmd('Input.dispatchKeyEvent',{type:'keyUp',code,key,windowsVirtualKeyCode:vk})};
  p.type=async s=>{for(const c of s)await p.key(c===' '?'Space':c==='-'?'Minus':/\d/.test(c)?'Digit'+c:'Key'+c.toUpperCase(),c,c)};
  p.click=async id=>{const r=await p.run(`(()=>{const e=$i('${id}');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);return[x,y,!!t&&(e===t||e.contains(t))]})()`);if(!r[2])throw Error(id+' cannot be clicked');for(const type of['mousePressed','mouseReleased'])await p.cmd('Input.dispatchMouseEvent',{type,x:r[0],y:r[1],button:'left',clickCount:1});await sleep(30)};
  p.set=async o=>{await p.run(`N.set(${JSON.stringify(o)});0`);await sleep(20)};return p}
/* nothing sticks out sideways, no text is cut, no button is too small */
const FIT=`(()=>{const bad=[],W=innerWidth;for(const e of document.querySelectorAll('.veil:not([hidden]) *')){if(!e.getClientRects().length||e.closest('svg'))continue;if(getComputedStyle(e).visibility!=='visible')continue;const r=e.getBoundingClientRect();if(r.right>W+1||r.left<-1)bad.push((e.id||e.tagName)+' sideways');if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).display!=='inline')bad.push((e.id||e.className||e.tagName)+' wide '+e.scrollWidth+'>'+e.clientWidth);if(e.tagName==='BUTTON'&&r.height<43)bad.push((e.id||e.textContent)+' low')}return bad})()`;
const SIZES={wide:{w:1280,h:800},small:{w:1024,h:700},up:{w:390,h:844,phone:true},side:{w:844,h:390,phone:true},tiny:{w:320,h:568,phone:true}};

if(part==='use'||part==='all'){
  const p=await page(),r=x=>p.run(x);
  ok('the button is there',await r('vis("coopA")'));await p.click('coopA');
  ok('the panel opens with focus',await r('vis("coop")&&!vis("start")&&act()==="coop"'));
  await p.key('Escape','Escape');ok('Escape closes it and focus goes back',await r('!vis("coop")&&vis("start")&&act()==="coopA"&&!N.calls.length'),await r('[act(),N.calls]'));
  await p.click('coopA');await p.click('coin');await r(`window.hits=[];for(const t of['keydown','keyup'])addEventListener(t,e=>hits.push(e.code));0`);await p.type('k7m-pq 4');
  ok('typing goes in the field and not to the game',await r('$i("coin").value==="k7m-pq 4"&&!hits.length'),await r('[$i("coin").value,hits]'));
  await r('N.next="no such code"');await p.key('Enter','Enter','\r');await sleep(40);ok('Enter joins with a clean code',await r('N.calls.join()==="join K7MPQ4"'),await r('N.calls'));
  ok('a wrong code is told and the field is ready again',await r('/No game has that code/.test(txt("cosay"))&&act()==="coin"&&$i("coin").getAttribute("aria-invalid")==="true"'),await r('[txt("cosay"),act()]'));
  await p.type('ab');ok('the message goes when you type',await r('txt("cosay")===""&&$i("coin").value==="ab"'),await r('[txt("cosay"),$i("coin").value]'));await p.key('Enter','Enter','\r');await sleep(30);ok('a short code is not sent',await r('N.calls.length===1&&/6 letters/.test(txt("cosay"))'),await r('[N.calls,txt("cosay")]'));
  for(const [m,t]of[['full','already joined'],['slow down','Too many tries'],['busy','Too many people'],['Failed to fetch','did not answer']]){await r(`N.next=${JSON.stringify(m)}`);await p.click('comake');ok('message: '+m,await r(`txt("cosay").includes(${JSON.stringify(t)})&&vis("comake")`),await r('txt("cosay")'))}
  await r('N.calls.length=0');await p.click('comake');ok('a code is shown, focus on Copy',await r('vis("cocode")&&txt("cocode")==="K7MPQ4"&&act()==="cocopy"&&/Waiting for your friend/.test(txt("cosay"))&&!vis("comake")&&txt("coback")==="Leave"'),await r('[act(),txt("cosay")]'));
  await p.key('Escape','Escape');ok('Escape keeps the code',await r('vis("coop")&&N.state==="waiting"&&/Press Leave/.test(txt("cosay"))'));
  await p.click('cocopy');ok('Copy answers',await r('/opied/.test(txt("cocopy"))'),await r('txt("cocopy")'));
  await p.set({state:'linking'});ok('friend joining',await r('/joining/.test(txt("cosay"))&&!vis("cobox")'));
  await p.set({state:'linked',ms:45});ok('friend here, focus on Start',await r('txt("cosay")==="Your friend is here"&&act()==="cogo"&&/Good/.test(txt("coms"))'),await r('[txt("cosay"),act(),txt("coms")]'));
  await p.set({ms:100});const w=[await r('txt("coms")')];for(const ms of[101,200,201])await p.set({ms}),w.push(await r('txt("coms")'));ok('delay words',/Good/.test(w[0])&&/Playable/.test(w[1])&&/Playable/.test(w[2])&&/Slow/.test(w[3]),w);
  await p.key('Enter','Enter','\r');await sleep(40);ok('Start begins the run and the panel is gone',await r('N.calls.at(-1)==="start"&&mode()==="play"&&!vis("coop")&&!vis("start")&&__in("sub")===null'),await r('[N.calls,mode()]'));
  /* dropped out */
  await p.set({state:'lost',why:''});ok('the host is asked',await r('vis("drop")&&txt("drt")==="Your friend dropped out"&&vis("drwait")&&vis("dralone")&&!vis("drmenu")&&act()==="drop"'));
  await p.key('Escape','Escape');await p.key('KeyP','p','p');await r('dispatchEvent(new Event("blur"));0');ok('no key and no blur gets past it',await r('vis("drop")&&mode()==="play"&&$i("over").hidden'),await r('mode()'));
  await r('N.next="busy"');await p.click('drwait');ok('waiting can fail',await r('/Too many people/.test(txt("drsay"))&&vis("drwait")'),await r('txt("drsay")'));
  await p.click('drwait');ok('waiting shows the new code',await r('vis("cocode")&&txt("cocode")==="WX2RT9"&&!vis("drwait")&&vis("dralone")&&act()==="cocopy"'),await r('[txt("drsay"),act()]'));
  await p.set({state:'failed',why:'blocked'});ok('waiting can break again',await r('vis("drwait")&&/networks/.test(txt("drsay"))'),await r('txt("drsay")'));
  await p.click('drwait');await p.set({state:'linking'});await p.set({state:'linked'});ok('the friend is back, the fight goes on',await r('!vis("drop")&&mode()==="play"&&!document.body.classList.contains("split")'));
  await p.key('Escape','Escape');await sleep(30);ok('pause says what Main menu does',await r('mode()==="pause"&&vis("again")&&vis("menun")&&/both/.test(txt("menun"))&&!vis("overw")'));
  await p.set({state:'lost',why:'left'});ok('dropping out covers the pause',await r('vis("drop")&&!vis("over")&&!vis("menu")&&/left the game/.test(txt("drp"))'));
  await r('N.slow=1');await p.click('drwait');await p.click('dralone');ok('alone, back to the pause',await r('N.calls.at(-1)==="alone"&&!vis("drop")&&vis("again")&&vis("over")&&!vis("menun")'),await r('[N.calls,mode()]'));await r('__let();N.slow=0');await sleep(40);ok('a late code is given back',await r('N.calls.at(-1)==="alone"&&!vis("drop")&&N.calls.filter(x=>x==="alone").length===2'),await r('N.calls'));
  /* game over as the host */
  await p.set({role:'host',state:'linked'});await r(`__in("pause(false)");__in("S.mode='over'");__in("gameOver()");0`);ok('the host can play again',await r('vis("again")&&!vis("overw")&&act()==="again"'));
  await p.click('shopB');await p.set({state:'lost'});ok('at game over nobody is asked',await r('!vis("drop")&&vis("shop")'));await p.key('Escape','Escape');ok('but it is told',await r('vis("overw")&&/alone/.test(txt("overw"))'));
  await r('N.calls.length=0');await p.click('again');ok('play again alone leaves first',await r('N.calls.join()==="leave"&&mode()==="play"&&!vis("over")'),await r('N.calls'));
  await r(`N.role='host';N.state='linked';__in("S.mode='over'");__in("gameOver()");N.calls.length=0`);await p.click('again');ok('play again with a friend starts both',await r('N.calls.join()==="start"&&mode()==="play"&&!vis("over")'));
  await p.key('Escape','Escape');await p.click('menu');ok('Main menu leaves',await r('N.calls.at(-1)==="leave"&&mode()==="menu"&&vis("start")&&act()==="play"&&!vis("drop")'),await r('[N.calls,mode(),act()]'));
  /* giving up while the server is slow */
  await r('N.slow=1;N.calls.length=0');await p.click('coopA');await p.click('comake');ok('making a code is told',await r('txt("cosay")==="Making a code"'));await p.click('coback');await r('__let();N.slow=0');await sleep(40);ok('a code that comes too late is thrown away',await r('N.calls.join()==="host,leave"&&N.state===""&&vis("start")'),await r('N.calls'));
  await p.click('coopA');await p.click('comake');ok('and the next one works',await r('N.state==="waiting"&&vis("cocode")'));
  await p.set({state:'failed',why:'version'});ok('other version',await r('/same version/.test(txt("cosay"))&&vis("comake")'));await p.click('coback');ok('Back leaves a broken link',await r('N.calls.at(-1)==="leave"&&vis("start")'));
  ok('no page errors (host)',!p.errors.length,p.errors);await p.close();
  /* the friend */
  const q=await page(),g=x=>q.run(x);await q.click('coopA');await q.click('coin');await q.type('K7MPQ4');await q.key('Enter','Enter','\r');await sleep(30);ok('friend joining',await g('/Joining/.test(txt("cosay"))&&N.role==="guest"'));
  await q.set({state:'linked',ms:150});ok('the friend waits, no Start',await g('!vis("cogo")&&/Waiting for your friend to start/.test(txt("cosay"))&&/purple/.test(txt("cohelp"))'));
  await g(`__in("net.role='';play();net.role='guest'");N.set({});0`);ok('the run begins for the friend',await g('mode()==="play"&&!vis("coop")&&__in("sub")===null'));
  await g(`__in("S.mode='over'");__in("gameOver()");N.set({});0`);await sleep(20);ok('no Play again for the friend',await g('!vis("again")&&vis("overw")&&txt("overw")==="Waiting for your friend"&&vis("menu")&&vis("menun")&&act()==="menu"'),await g('act()'));
  await q.click('shopB');await g(`__in("net.role='';play();net.role='guest'");N.set({});0`);ok('a new run closes the friend\'s shop',await g('mode()==="play"&&!vis("shop")&&!vis("over")&&__in("shopFrom")===null'));
  await g(`__in("S.mode='over'");__in("askUndo()");N.set({});0`);ok('the friend cannot choose Undo',await g('vis("undoAsk")&&!vis("uyes")&&vis("unw")'));
  await q.set({state:'lost',why:'left'});ok('the host left: the run is over',await g('vis("drop")&&txt("drt")==="The run is over"&&/keep your points/.test(txt("drp"))&&vis("drmenu")&&!vis("drwait")&&!vis("undoAsk")'));
  await q.click('drmenu');ok('back to the start screen',await g('N.calls.at(-1)==="leave"&&mode()==="menu"&&vis("start")&&!vis("drop")&&!vis("undoAsk")&&vis("play")'));
  await q.click('coopA');ok('the panel is clean again',await g('txt("cosay")===""&&vis("comake")&&txt("coback")==="Back"'));ok('no page errors (friend)',!q.errors.length,q.errors);await q.close()}

if(part.startsWith('look')||part==='all'){ /* pictures of every state */
  for(const [n,o] of Object.entries(SIZES)){if(part.includes(':')&&!part.split(':')[1].split(',').includes(n))continue;
    const p=await page(o),r=x=>p.run(x),pic=async name=>{await sleep(60);const f=await r(FIT);ok(n+' '+name+' fits',!f.length,f);await p.shot(dir+name+'-'+n+'.png')};
    await pic('01-start');await p.click('coopA');await pic('02-panel');await r('N.next="no such code";$i("coin").value="abc-def";$i("coform").requestSubmit()');await pic('03-wrong-code');await r('N.next="fail"');await p.click('comake');await pic('04-no-server');
    await p.click('comake');await pic('05-waiting');await p.set({state:'linking'});await pic('06-linking');await p.set({state:'linked',ms:45});await pic('07-host-ready');await p.set({role:'guest',ms:160});await pic('08-friend-ready');
    await p.set({state:'failed',why:'blocked'});await pic('09-blocked');await p.set({role:'host',state:'linked',why:''});await r('N.start()');await sleep(500);await p.set({state:'lost'});await pic('10-dropped-out');await p.click('drwait');await pic('11-wait-for-them');
    await p.set({state:'linked'});await r('__in("pause(true)");0');await pic('12-pause-host');await r('__in("pause(false)");0');await p.set({role:'guest'});await p.set({state:'lost'});await pic('13-friend-run-over');await p.set({state:'linked'});
    await r(`__in("S.mode='over'");__in("gameOver()");0`);await pic('14-over-friend');await p.set({state:'lost',why:'left'});await pic('15-over-host-left');await p.set({role:'host',state:'linked',why:''});await r('$i("over").hidden=true;__in("gameOver()");0');await pic('16-over-host');
    ok(n+' no page errors',!p.errors.length,p.errors);await p.close()}}
console.log(done-bad+' of '+done+' ok');await chrome.close();process.exit(bad?1:0);
