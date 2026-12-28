/* Checks the Cloudflare version without Cloudflare: a stand-in on this PC hands out the built page and passes /api/ to the worker, as Cloudflare would.
   node tests/cloudflare.mjs          with the stand-in
   node tests/cloudflare.mjs <address>  the same two windows against a server that is already running, on this PC or online */
import {createServer} from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import worker,{Rooms} from '../server/cloudflare/worker.mjs';
import '../server/cloudflare/build.mjs';
import {open} from './chrome.mjs';
let bad=0,n=0;const ok=(v,s,x='')=>{n++;if(!v)bad++;console.log((v?'ok      ':'FAILED  ')+s+(v?'':' '+JSON.stringify(x)))},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const at=new URL('../server/cloudflare/',import.meta.url),conf=JSON.parse(readFileSync(new URL('wrangler.jsonc',at),'utf8').replace(/^\s*\/\/.*$/gm,''));
ok(conf.durable_objects.bindings[0].class_name==='Rooms'&&conf.migrations[0].new_sqlite_classes[0]==='Rooms'&&conf.durable_objects.bindings[0].name==='ROOMS','the settings name the right class, of the free kind');
ok(readdirSync(new URL('site/',at)).sort().join()==='_headers,index.html','only the game page goes online',readdirSync(new URL('site/',at)));
const page=readFileSync(new URL('site/index.html',at),'utf8');ok(page.includes('window.FRIENDS=""'),'the page knows it can find friends');
const live=process.argv[2]?.replace(/\/$/,'');
const made=new Map(),env={ROOMS:{idFromName:s=>s,get:id=>{if(!made.has(id))made.set(id,new Rooms({},env));return made.get(id)}}};
const server=createServer(async(q,r)=>{if(q.url.split('?')[0]==='/'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(page);return}
  const parts=[];for await(const c of q)parts.push(c);const h=new Headers({'cf-connecting-ip':'203.0.113.7'});if(q.headers['content-length'])h.set('content-length',q.headers['content-length']);
  const a=await worker.fetch(new Request('https://game.example'+q.url,{method:q.method,headers:h,...(parts.length?{body:Buffer.concat(parts)}:{})}),env);r.writeHead(a.status,Object.fromEntries(a.headers)).end(await a.text())});
await new Promise(y=>server.listen(0,'127.0.0.1',y));const base=live||`http://127.0.0.1:${server.address().port}`,post=(p,b='{}')=>fetch(base+p,{method:'POST',body:b});
ok((await fetch(base+'/server.mjs')).status===404&&(await post('/api/nothing')).status===404,'anything else is refused');ok((await post('/api/new','x'.repeat(70000))).status===413,'a huge request is refused');
if(!live)for(let i=0;i<20;i++)await post('/api/join','{"code":"AAAAAA"}');if(!live)ok((await post('/api/join','{"code":"AAAAAA"}')).status===429,'guessing codes is slowed down');made.clear();
if(live){const r=await fetch(base+'/'),t=await r.text();ok(t.replaceAll('\r\n','\n')===page.replaceAll('\r\n','\n'),'it hands out this version of the game');ok(r.headers.get('x-robots-tag')==='noindex','search engines are told to leave it alone')}
/* two real windows play through it */
const c=await open(),until=async(p,x,ms=12000)=>{for(let i=0;i<ms/50;i++){try{if(await p.in(x))return true}catch{}await sleep(50)}return false};
const win=async name=>{const p=await c.page(name,'<script>{\n}\n</script>');p.in=x=>p.run(`(()=>{const {net,S,wave}=stolenPencil,$=id=>document.getElementById(id);return(${x})})()`);await p.cmd('Page.navigate',{url:base+'/'});if(!await until(p,'!!net.can'))throw Error('no game');return p};
const a=await win('host'),b=await win('friend');await a.in("$('coopA').click()||1");await a.in("$('comake').click()||1");ok(await until(a,"net.state==='waiting'&&$('cocode').textContent.length===6"),'a code is made');
const code=await a.in('net.code');await b.in("$('coopA').click()||1");await b.in(`[$('coin').value='${code}',$('coform').requestSubmit()].length`);ok(await until(a,"net.state==='linked'")&&await until(b,"net.state==='linked'"),'the two games link');
await a.in("$('cogo').click()||1");ok(await until(b,"S.mode==='play'&&wave===1"),'and share a fight');ok(!a.errors.length&&!b.errors.length,'no page errors',[a.errors,b.errors]);
await c.close();server.closeAllConnections();server.close();console.log(bad?`${bad} of ${n} FAILED`:`All ${n} fine`);process.exit(bad?1:0);
