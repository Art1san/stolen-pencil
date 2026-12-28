/* Links two games: finds the other one with a friend code, then talks to it directly. A plain script, so it can be pasted into the game's one file.
   sure(value,bytes) always arrives and in order (card picks, drawings). fast(value,bytes) may get lost or overtaken and is never sent twice (where everyone is right now).
   The value is anything JSON can hold, bytes is an optional Uint8Array. Both are copied at once, so the game may change them right after */
function makeLink({base='',ice=[],patience=20000,onState=()=>{},onSure=()=>{},onFast=()=>{}}={}){
  /* what travels: one byte that says what it is, then the rest. DEFLATED and BYTES are marks on an ordinary message, the others stand alone */
  const DEFLATED=1,BYTES=2,PIECE=4,LAST=5,HELLO=8,PING=16,PONG=17,SMALL=400,CAP=8<<20,FASTMAX=200*1024,CHUNK=16384,QUIET=8000;
  let room=null,pc=null,sure=null,fast=null,host=false,state='',over=false,used=false,after=0,turn=0,early=[],timer;
  let held=[],parts=[],size=0,packing=0,opening=0,heard=0,last=0,trips=[],ms=0,beat,clock,clockUrl;
  const now=()=>performance.now(),nap=t=>new Promise(r=>setTimeout(r,t)),enc=new TextEncoder,dec=new TextDecoder;
  const set=(s,why)=>{if(state!==s){state=s;onState(s,why)}};
  const ask=async(job,o={})=>{const r=await fetch(base+'/api/'+job,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...room,...o})}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'server error'),{status:r.status});return d};
  /* every try to link has a number, so a late message meant for a friend who left does not confuse the next one */
  const tell=msg=>ask('send',{msg:{...msg,turn}}).catch(()=>{}),leave=()=>ask('leave').catch(()=>{});
  const drop=()=>{clearTimeout(timer);clearInterval(beat);clock?.terminate();if(clockUrl)URL.revokeObjectURL(clockUrl);clock=clockUrl=null;const p=pc;pc=sure=fast=null;held=[];parts=[];size=0;p?.close()};
  const end=(s,why)=>{if(over)return;over=true;drop();if(room)leave();set(s,why)};

  /* packing. The input goes in by small steps and the output is counted, so a bad packet cannot unpack into something huge */
  const glue=(list,n)=>{const a=new Uint8Array(n);let i=0;for(const p of list){a.set(p,i);i+=p.length}return a};
  async function squeeze(Kind,a,step){
    const s=new Kind('deflate-raw'),w=s.writable.getWriter(),r=s.readable.getReader(),list=[];let n=0;
    for(let i=0;i<a.length;i+=step)w.write(a.subarray(i,i+step)).catch(()=>{});w.close().catch(()=>{});
    for(;;){const {done,value}=await r.read();if(done)return glue(list,n);n+=value.length;if(n>CAP){r.cancel().catch(()=>{});throw Error('too big')}list.push(value)}}
  /* mark, length of the JSON text, the text, the bytes */
  const flat=(d,b)=>{const t=enc.encode(JSON.stringify(d)??'null'),a=new Uint8Array(5+t.length+(b?b.length:0));a[0]=b?BYTES:0;new DataView(a.buffer).setUint32(1,t.length);a.set(t,5);if(b)a.set(b,5+t.length);return a};
  const pack=async a=>{try{const z=await squeeze(CompressionStream,a.subarray(1),65536);if(z.length+1<a.length)return glue([[a[0]|DEFLATED],z],z.length+1)}catch{}return a};
  async function unpack(a){
    if(!a.length||a[0]>(DEFLATED|BYTES))throw Error('not a message');const b=a[0]&DEFLATED?await squeeze(DecompressionStream,a.subarray(1),8192):a.subarray(1);
    const n=4+new DataView(b.buffer,b.byteOffset,b.length).getUint32(0);if(n>b.length)throw Error('cut short');return[JSON.parse(dec.decode(b.subarray(4,n))),a[0]&BYTES?b.slice(n):undefined]}
  /* a mistake in the game's own code is shown as usual but does not stop the next message */
  const pass=(fn,m)=>{if(!over)try{fn(...m)}catch(e){reportError(e)}};
  /* a line: one job at a time, in the order they came */
  const line=job=>{const q=[];let busy=false;return async x=>{q.push(x);if(busy)return;busy=true;while(q.length)try{await job(q.shift())}catch(e){reportError(e)}busy=false}};

  /* sending. link.bad pretends the connection is worse than it is */
  const lag=()=>{const {ms=0,jitter=0}=link.bad||{};return ms||jitter?ms+Math.random()*jitter:0};
  const toss=a=>{if(link.bad?.loss&&Math.random()<link.bad.loss)return;const c=fast,go=()=>{if(c===fast&&c?.readyState==='open')try{c.send(a)}catch{}},t=lag();t?setTimeout(go,t):go()};
  /* big messages go in pieces, so the fast ones can slip in between, and never too many at once */
  const out=line(async({a,due})=>{
    if(!over&&a.length>SMALL)a=await pack(a);if(due&&!over)await nap(Math.max(0,due-now()));
    const max=Math.min(CHUNK,pc?.sctp?.maxMessageSize||CHUNK),whole=a.length<=max;
    for(let i=0;i<a.length;i+=whole?max:max-1){
      const c=sure;if(over||!c)return;while(c.bufferedAmount>262144){await new Promise(r=>c.onbufferedamountlow=r);if(over)return}
      /* a hole in the sure messages would be worse than no link */
      try{c.send(whole?a:glue([[i+max-1<a.length?PIECE:LAST],a.subarray(i,i+max-1)],Math.min(max,a.length-i+1)))}catch{end('lost');return}}});

  /* receiving */
  const takeSure=line(async a=>{
    if(over)return;if(a[0]===HELLO){if(host)leave();return}
    if(a[0]===PIECE||a[0]===LAST){size+=a.length-1;if(size>CAP+1)parts=[];else parts.push(a.subarray(1));if(a[0]===PIECE)return;const fits=size<=CAP+1;a=fits&&glue(parts,size);parts=[];size=0;if(!fits)return}
    let m;try{m=await unpack(a)}catch{return}pass(onSure,m)});
  async function takeFast(a){
    if((a[0]===PING||a[0]===PONG)&&a.length!==9)return;
    if(a[0]===PING){a[0]=PONG;toss(a);return}
    if(a[0]===PONG){const t=now()-new DataView(a.buffer).getFloat64(1);if(t>=0){trips.push(t);if(trips.length>9)trips.shift();ms=[...trips].sort((x,y)=>x-y)[trips.length>>1]}return}
    if(opening>7)return;opening++;let m;try{m=await unpack(a)}catch{}opening--;if(m)pass(onFast,m)}
  /* about four pings a second. Called by a timer, by a worker's timer (not slowed down when the page is in the background) and by whatever comes in */
  function tick(){
    const t=now();if(state!=='linked'||t-last<230)return;if(t-heard>QUIET){end('lost');return}
    last=t;const a=new Uint8Array(9);a[0]=PING;new DataView(a.buffer).setFloat64(1,t);toss(a)}
  function opened(){
    if(state==='linked'||sure?.readyState!=='open'||fast?.readyState!=='open')return;
    clearTimeout(timer);if(!host)sure.send(new Uint8Array([HELLO]));heard=now();last=-1e9;beat=setInterval(tick,250);
    try{clockUrl=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'],{type:'text/javascript'}));clock=new Worker(clockUrl);clock.onmessage=tick;clock.onerror=e=>e.preventDefault()}catch{}
    set('linked');tick();for(const a of held.splice(0))takeSure(a)}
  function wire(c){
    if(c.label==='sure')sure=c;else fast=c;c.binaryType='arraybuffer';c.bufferedAmountLowThreshold=65536;
    /* the other side may be linked a moment earlier: its first sure messages wait until this side is too */
    c.onmessage=e=>{if(c!==sure&&c!==fast||!(e.data instanceof ArrayBuffer)||!e.data.byteLength)return;const a=new Uint8Array(e.data);heard=now();if(state!=='linked'){if(c===sure)held.push(a);return}tick();if(c===sure)takeSure(a);else takeFast(a)};
    /* before the two are linked the server tells who left, so then a closing channel means nothing */
    c.onclose=()=>{if(state==='linked'&&(c===sure||c===fast))end('lost')};c.onopen=opened;opened()}

  /* finding each other */
  function start(){
    drop();const p=pc=new RTCPeerConnection({iceServers:ice});if(host)turn++;timer=setTimeout(()=>end('failed','blocked'),patience);set('linking');if(p!==pc)return;
    p.onicecandidate=e=>{if(e.candidate&&p===pc)tell({ice:e.candidate.toJSON()})};p.onconnectionstatechange=()=>{if(p!==pc)return;if(p.connectionState==='failed')state==='linked'?end('lost'):end('failed','blocked')};
    if(host){wire(p.createDataChannel('sure'));wire(p.createDataChannel('fast',{ordered:false,maxRetransmits:0}))}else p.ondatachannel=e=>{if(p===pc)wire(e.channel)}}
  async function offer(){const p=pc;if(!p)return;await p.setLocalDescription();if(p===pc)tell({sdp:p.localDescription.toJSON()})}
  async function hear(m){
    if(state==='linked')return;
    if(m.joined&&host){start();await offer();return}
    if(m.left){drop();set('waiting');return}
    const g=m.msg;if(!g||!pc||!(host?g.turn===turn:g.turn>=turn))return;
    if(g.sdp){
      if(!host){if(g.turn===turn)return;if(turn)start();turn=g.turn}
      const p=pc;if(!p)return;await p.setRemoteDescription(g.sdp);if(!host)await offer();
      for(const c of early)if(c.turn===turn)await p.addIceCandidate(c.ice).catch(()=>{});early=early.filter(c=>c.turn>turn)}
    else if(g.ice){if(g.turn===turn&&pc.remoteDescription)await pc.addIceCandidate(g.ice).catch(()=>{});else early.push(g)}}
  /* ask the server for news until the two are linked */
  async function listen(){
    let bad=0;while(!over&&state!=='linked'){
      let d;try{d=await ask('wait',{after});bad=0}catch(e){
        if(over||state==='linked')return;
        /* the room is gone. If the two were already finding each other they get a last moment to finish */
        if(e.status===404){if(pc){clearTimeout(timer);timer=setTimeout(()=>end('lost','closed'),Math.min(patience,4000))}else end('lost','closed');return}
        if(++bad>5){end('failed','server');return}await nap(800*bad);continue}
      for(const [n,m] of d.box){if(over)return;after=n;try{await hear(m)}catch{if(!over){end('failed','blocked');return}}}}}
  /* one link is for one game. After a wrong code the same link may try again. Closing while the server is still answering gives the place back */
  async function enter(job,o){
    if(over||used)throw Error(over?'closed':'already used');used=true;let d;try{d=await ask(job,o)}catch(e){used=false;throw over?Error('closed'):e}
    room={code:d.code,key:d.key};if(over){leave();throw Error('closed')}}
  const ready=c=>state==='linked'&&c?.readyState==='open';
  const link={
    async host(){await enter('new');host=true;set('waiting');listen();return room.code},
    async join(code){await enter('join',{code});start();listen()},
    /* true: it is on its way. false: not linked, or over 8 MB */
    sure(d,b){if(!ready(sure))return false;const a=flat(d,b),t=lag();if(a.length>CAP)return false;out({a,due:t&&now()+t});return true},
    /* false: not linked, over 200 KB before packing, or skipped rather than pile up behind a slow connection */
    fast(d,b){
      if(!ready(fast)||fast.bufferedAmount>=65536||packing>3)return false;const a=flat(d,b);if(a.length>Math.min(FASTMAX,pc.sctp?.maxMessageSize||FASTMAX))return false;
      if(a.length>SMALL){packing++;pack(a).then(z=>{packing--;toss(z)})}else toss(a);return true},
    /* for tests: ms one way, up to jitter ms more, and the share of fast messages that vanish. Only for what this side sends */
    bad:{ms:0,jitter:0,loss:0},
    close(){end('closed')},get state(){return state},get code(){return room?.code},
    /* there and back in milliseconds (0 until known), and the seconds since anything was heard */
    get ms(){return ms},get quiet(){return state==='linked'?(now()-heard)/1000:0}};
  return link}
