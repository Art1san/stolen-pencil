/* Records one-player fights and checks that another build plays exactly the same ones.
     node tests/fights.mjs record index.html    writes tests/fights.json
     node tests/fights.mjs check  index.html    compares a build with it
     node tests/fights.mjs find   old.html new.html wave-3    shows where two builds first differ
     node tests/fights.mjs reach  index.html    lists the functions no fight ever runs
   Any number of fight names may follow, to run only those. */
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {open, testable} from './chrome.mjs';
import {FIGHTS} from './scripts.mjs';
const file=fileURLToPath(new URL('./fights.json',import.meta.url)),[,,cmd,...args]=process.argv,CHUNK=150,LANES=+process.env.LANES||6;
const builds=args.filter(a=>/\.html$/.test(a)),only=args.filter(a=>!/\.html$/.test(a)),names=Object.keys(FIGHTS).filter(k=>!only.length||only.includes(k)),read=f=>readFileSync(f,'utf8');
const start=async(chrome,name,html,tag='')=>{const f=FIGHTS[name],p=await chrome.page(name+tag,html,{cfg:f,...(f.phone?{phone:true,...f.phone}:{})});return p};
const pack=a=>Buffer.from(new Uint32Array(a).buffer).toString('base64'),unpack=s=>[...new Uint32Array(new Uint8Array(Buffer.from(s,'base64')).buffer)];
async function play(chrome,name,html,each){
  const p=await start(chrome,name,html);await p.go();await p.run('__fight.begin()');const all=[];let last;
  for(let n=0;n<FIGHTS[name].frames;n+=CHUNK){last=await p.run(`__fight.step(${CHUNK})`);all.push(...last.out);if(last.errors.length||p.errors.length||each&&!each(all))break}
  const errors=[...last.errors,...p.errors];await p.close();return{all,at:last.at,errors}}
async function lanes(list,fn){const q=[...list];await Promise.all(Array.from({length:LANES},async()=>{while(q.length)await fn(q.shift())}))}

if(cmd==='record'||cmd==='check'){
  const chrome=await open(),html=read(builds[0]),saved=existsSync(file)?JSON.parse(read(file)):{},t0=Date.now();let bad=0;
  await lanes(names,async name=>{
    const old=saved[name]&&unpack(saved[name].frames),r=await play(chrome,name,html,cmd==='check'?a=>a.every((v,i)=>v===old[i]):null);
    if(r.errors.length){bad++;console.log('ERROR ',name,r.errors[0])}
    if(cmd==='record'){saved[name]={frames:pack(r.all),end:r.at};console.log('wrote ',name,JSON.stringify(r.at));return}
    const i=r.all.findIndex((v,i)=>v!==old[i]);if(i>=0||r.all.length!==old.length){bad++;console.log('DIFFERS',name,'at frame',i+1,'of',old.length)}else console.log('same  ',name,old.length,'frames',JSON.stringify(r.at))});
  if(cmd==='record')writeFileSync(file,JSON.stringify(Object.fromEntries(Object.keys(FIGHTS).filter(k=>saved[k]).map(k=>[k,saved[k]])),null,1)+'\n');
  await chrome.close();console.log(bad?bad+' of '+names.length+' failed':'All '+names.length+' fine',Math.round((Date.now()-t0)/1000)+' s');process.exitCode=bad?1:0}
else if(cmd==='find'){
  const chrome=await open();
  for(const name of names){const a=await start(chrome,name,read(builds[0]),'-a'),b=await start(chrome,name,read(builds[1]),'-b');await a.go();await b.go();await a.run('__fight.begin()');await b.run('__fight.begin()');let hit=false;
    for(let n=0;n<FIGHTS[name].frames&&!hit;n+=25){let before=[await a.run('__fight.dump()'),await b.run('__fight.dump()')];
      for(let i=0;i<25&&!hit;i++){const[x,y]=[await a.run('__fight.step(1,1)'),await b.run('__fight.step(1,1)')],d=Object.keys(x.out[0]).filter(k=>x.out[0][k]!==y.out[0][k]);
        if(d.length||y.errors.length){hit=true;console.log(name,'frame',n+i+1,'differs in',d.join(', '),y.errors[0]||'');const p=await a.run('__fight.dump()'),q=await b.run('__fight.dump()');for(const k of d)if(k in p)walk(k,p[k],q[k])}}}
    if(!hit)console.log(name,'plays the same');await a.close();await b.close()}
  function walk(k,x,y,d=0){if(JSON.stringify(x)===JSON.stringify(y)||d>5)return;if(x&&y&&typeof x==='object'&&typeof y==='object'){let c=0;for(const q of new Set([...Object.keys(x),...Object.keys(y)]))if(JSON.stringify(x[q])!==JSON.stringify(y[q])&&c++<6)walk(k+'.'+q,x[q],y[q],d+1)}else console.log('   ',k,JSON.stringify(x)?.slice(0,90),'->',JSON.stringify(y)?.slice(0,90))}
  await chrome.close()}
else if(cmd==='reach'){
  const chrome=await open(),text=testable(read(builds[0])),skip=text.indexOf('<script>')+8,ran=new Uint8Array(text.length+1),known=new Uint8Array(text.length+1);
  await lanes(names,async name=>{const p=await start(chrome,name,read(builds[0]),'-r');await p.go();await p.cmd('Profiler.enable');await p.cmd('Profiler.startPreciseCoverage',{callCount:true,detailed:true});await p.run('__fight.begin()');for(let n=0;n<FIGHTS[name].frames;n+=CHUNK)await p.run(`__fight.step(${CHUNK})`);
    const {result}=await p.cmd('Profiler.takePreciseCoverage'),src=result.filter(s=>s.url.includes('.html')).sort((a,b)=>b.functions.length-a.functions.length)[0];
    /* inner ranges speak for themselves, so the widest are painted first */
    const one=new Uint8Array(text.length+1);for(const r of src.functions.flatMap(f=>f.ranges).sort((a,b)=>a.startOffset-b.startOffset||b.endOffset-a.endOffset)){one.fill(r.count?1:0,r.startOffset+skip,r.endOffset+skip);known.fill(1,r.startOffset+skip,r.endOffset+skip)}
    for(let i=0;i<one.length;i++)ran[i]|=one[i];await p.close()});
  let n=0;for(let i=0;i<text.length;i++)if(known[i]&&!ran[i]){let j=i;while(known[j]&&!ran[j])j++;const t=text.slice(i,j).replace(/\s+/g,' ').trim();if(t.length>3){n++;console.log(text.slice(0,i).split('\n').length,t.length,'|',t.slice(0,150))}i=j}
  console.log(n+' stretches never ran');await chrome.close()}
else console.log('record, check, find or reach');
