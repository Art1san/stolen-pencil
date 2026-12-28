/* A small driver for headless Chrome over the DevTools protocol. No packages needed. */
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync, existsSync, rmSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const CHROME=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const PAGE=readFileSync(fileURLToPath(new URL('./page.js',import.meta.url)),'utf8');

/* the game as it is, plus one line at the very end that lets a test read what is inside it */
export function testable(html){
  const end=html.lastIndexOf('}\n</script>')<0?html.lastIndexOf('}\r\n</script>'):html.lastIndexOf('}\n</script>');if(end<0)throw Error('No end of script');
  return(html.slice(0,end)+'window.__in=s=>eval(s);\n'+html.slice(end)).replace(/<link [^>]*fonts\.g[^>]*>/g,'')}

export async function open(){
  const dir=mkdtempSync(join(tmpdir(),'pencil-')),builds=new Map();
  const server=createServer((q,r)=>{const b=builds.get(q.url.split('?')[0]);r.writeHead(b?200:404,{'content-type':'text/html; charset=utf-8'});r.end(b||'')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const proc=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check','--disable-gpu','--hide-scrollbars','--mute-audio','--disable-extensions','--force-device-scale-factor=1','--force-color-profile=srgb','--disable-background-timer-throttling','--disable-renderer-backgrounding','about:blank'],{stdio:'ignore'});process.on('exit',()=>proc.kill());
  const portFile=join(dir,'DevToolsActivePort');for(let i=0;i<200&&!existsSync(portFile);i++)await sleep(50);await sleep(100);
  const [port,path]=readFileSync(portFile,'utf8').trim().split('\n'),ws=new WebSocket(`ws://127.0.0.1:${port}${path}`);await new Promise((y,n)=>{ws.onopen=y;ws.onerror=n});
  let id=0;const wait=new Map(),events=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const w=wait.get(d.id);wait.delete(d.id);d.error?w.n(Error(w.m+': '+d.error.message)):w.y(d.result)}else for(const f of events)f(d)};
  const send=(method,params={},sessionId)=>new Promise((y,n)=>{wait.set(++id,{y,n,m:method});ws.send(JSON.stringify({id,method,params,sessionId}))});
  return{
    /* html: the game's text. cfg: what page.js should do. Leave cfg out to run the game untouched */
    async page(name,html,{cfg,w=1280,h=800,phone=false,query='',context}={}){
      const url='/'+encodeURIComponent(name)+'.html';builds.set(url,testable(html));
      const browserContextId=context||(await send('Target.createBrowserContext')).browserContextId,{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
      const cmd=(m,p)=>send(m,p,sessionId),errors=[];events.push(d=>{if(d.sessionId!==sessionId)return;if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')errors.push(d.params.args.map(a=>a.value??a.description).join(' '))});
      await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Emulation.setFocusEmulationEnabled',{enabled:true});
      await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:phone});if(phone)await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
      if(cfg)await cmd('Page.addScriptToEvaluateOnNewDocument',{source:'window.__cfg='+JSON.stringify(cfg)+';'+PAGE});
      const run=async(expression)=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
      const go=async()=>{await cmd('Page.navigate',{url:`http://127.0.0.1:${server.address().port}${url}${query}`});for(let i=0;i<300;i++){await sleep(30);try{if(await run('document.readyState==="complete"&&!!window.__in'))return}catch{}}throw Error('The game did not start: '+errors.join('\n'))};
      return{cmd,run,go,errors,context:browserContextId,shot:async file=>{const {data}=await cmd('Page.captureScreenshot',{format:'png'});(await import('node:fs')).writeFileSync(file,Buffer.from(data,'base64'))},close:()=>send('Target.closeTarget',{targetId})}},
    async close(){try{await send('Browser.close')}catch{}server.close();await sleep(400);try{rmSync(dir,{recursive:true,force:true})}catch{}}}}
