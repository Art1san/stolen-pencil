/* Links two games: finds the other one with a friend code, then talks to it directly. A plain script, so it can be pasted into the game's one file.
   sure() always arrives and in order (card picks, drawings). fast() may get lost and is never sent twice (where everyone is right now) */
function makeLink({base='',ice=[],patience=20000,onState=()=>{},onSure=()=>{},onFast=()=>{}}={}){
  let room=null,pc=null,sure=null,fast=null,host=false,state='',over=false,after=0,early=[],timer;
  const set=(s,why)=>{if(state!==s){state=s;onState(s,why)}};
  const ask=async(job,o={})=>{const r=await fetch(base+'/api/'+job,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...room,...o})}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'server error'),{status:r.status});return d};
  const tell=msg=>ask('send',{msg}).catch(()=>{});
  const drop=()=>{clearTimeout(timer);const p=pc;pc=sure=fast=null;early=[];p?.close()};
  const end=(s,why)=>{if(over)return;over=true;drop();if(room)ask('leave').catch(()=>{});set(s,why)};
  function wire(c){if(c.label==='sure')sure=c;else fast=c;c.onmessage=e=>{if(e.data==='"hello"'){if(host)ask('leave').catch(()=>{});return}let d;try{d=JSON.parse(e.data)}catch{return}(c.label==='sure'?onSure:onFast)(d)};
    c.onopen=()=>{if(sure?.readyState!=='open'||fast?.readyState!=='open')return;clearTimeout(timer);if(!host)sure.send('"hello"');set('linked')};c.onclose=()=>{if(pc&&(c===sure||c===fast))end('lost')}}
  function start(){
    drop();const p=pc=new RTCPeerConnection({iceServers:ice});set('linking');timer=setTimeout(()=>end('failed','blocked'),patience);
    p.onicecandidate=e=>{if(e.candidate&&p===pc)tell({ice:e.candidate.toJSON()})};p.onconnectionstatechange=()=>{if(p!==pc)return;if(p.connectionState==='failed')state==='linked'?end('lost'):end('failed','blocked')};
    if(host){wire(p.createDataChannel('sure'));wire(p.createDataChannel('fast',{ordered:false,maxRetransmits:0}))}else p.ondatachannel=e=>wire(e.channel)}
  async function hear(m){
    if(m.joined&&host){start();const p=pc;await p.setLocalDescription();if(p===pc)tell({sdp:p.localDescription.toJSON()});return}
    if(m.left){if(state!=='linked'){drop();set('waiting')}return}
    const g=m.msg;if(!g||!pc)return;const p=pc;
    if(g.sdp){await p.setRemoteDescription(g.sdp);if(!host){await p.setLocalDescription();tell({sdp:p.localDescription.toJSON()})}for(const c of early.splice(0))await p.addIceCandidate(c).catch(()=>{})}
    else if(g.ice){if(p.remoteDescription)await p.addIceCandidate(g.ice).catch(()=>{});else early.push(g.ice)}}
  /* ask the server for news until the two are linked */
  async function listen(){
    let bad=0;while(!over&&state!=='linked'){
      let d;try{d=await ask('wait',{after});bad=0}catch(e){if(over||state==='linked')return;if(e.status===404){if(!pc)end('lost','closed');return}if(++bad>5){end('failed','server');return}await new Promise(r=>setTimeout(r,800*bad));continue}
      for(const [n,m] of d.box){after=n;try{await hear(m)}catch{if(!over){end('failed','blocked');return}}}}}
  const put=(c,d)=>{if(c?.readyState!=='open')return false;c.send(JSON.stringify(d));return true};
  return{
    async host(){host=true;const d=await ask('new');room={code:d.code,key:d.key};set('waiting');listen();return d.code},
    async join(code){const d=await ask('join',{code});room={code:d.code,key:d.key};start();listen()},
    sure:d=>put(sure,d),
    /* skip a beat rather than pile up behind a slow connection */
    fast:d=>fast&&fast.bufferedAmount<65536?put(fast,d):false,
    close(){end('closed')},get state(){return state},get code(){return room?.code}}}
