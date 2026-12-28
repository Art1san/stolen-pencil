/* Friend codes. One player makes a room and gets a code, the other joins with it, and the server carries the few messages the two games need
   to find each other. After that the games talk directly and the room is thrown away. No game data comes through here.
   It takes a Request and gives a Response, so the same file can run on this PC or on a hosted service. Nothing is written to disk */
const LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789',LONG=6; /* no I, L, O, 0 or 1, which look alike */
const pick=n=>{let s='';while(s.length<n)for(const v of crypto.getRandomValues(new Uint8Array(n*2)))if(v<248&&s.length<n)s+=LETTERS[v%31];return s};
const secret=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join('');
export const BIG=64*1024;
export function makeRooms({hold=20000,idle=60000,oldest=2*3600e3,most=200,tries=20,clock=Date.now}={}){
  const rooms=new Map(),misses=new Map();
  const head={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':'*','access-control-allow-headers':'content-type','access-control-allow-methods':'POST'};
  const say=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:head}),no=(status,error)=>say({error},status);
  const side=()=>({key:secret(),box:[],n:0,wake:null,seen:clock()});
  /* a message for one side. Whoever is waiting for it gets it at once */
  const give=(s,m)=>{if(!s)return;s.box.push([++s.n,m]);s.wake?.()};
  const shut=r=>{rooms.delete(r.code);for(const s of r.sides){if(s){s.over=true;s.wake?.()}}};
  const sweep=()=>{const t=clock();for(const r of rooms.values()){const [a,b]=r.sides;if(t-r.born>oldest||!a.wake&&t-a.seen>idle)shut(r);else if(b&&!b.wake&&t-b.seen>idle){r.sides[1]=null;b.over=true;give(a,{left:1})}}
    for(const [k,m] of misses)if(t-m.t>60000)misses.delete(k)};
  const jobs={
    new(){if(rooms.size>=most)return no(503,'busy');let code;do code=pick(LONG);while(rooms.has(code));const r={code,born:clock(),sides:[side(),null]};rooms.set(code,r);return say({code,key:r.sides[0].key})},
    join(q,who){
      const m=misses.get(who);if(m&&m.n>=tries)return no(429,'slow down');
      const r=rooms.get(String(q.code??'').toUpperCase().replace(/[^A-Z0-9]/g,''));
      if(!r){misses.set(who,{n:(m?.n||0)+1,t:m?.t??clock()});return no(404,'no such code')}
      if(r.sides[1])return no(409,'full');r.sides[1]=side();give(r.sides[0],{joined:1});return say({code:r.code,key:r.sides[1].key})},
    send(q,who,r,i){const to=r.sides[1-i];if(!to)return no(409,'nobody there');if(to.box.length>=200)return no(429,'slow down');if(q.msg===undefined)return no(400,'nothing to send');give(to,{msg:q.msg});return say({ok:1})},
    /* answers as soon as there is something newer than `after`, or with nothing after a while, so the game asks again */
    async wait(q,who,r,i){const s=r.sides[i],after=+q.after||0;s.box=s.box.filter(([n])=>n>after);
      if(!s.box.length&&!s.over){s.wake?.();await new Promise(ok=>{const done=()=>{clearTimeout(t);if(s.wake===done)s.wake=null;ok()},t=setTimeout(done,hold);s.wake=done});s.seen=clock()}
      return s.over&&!s.box.length?no(404,'closed'):say({box:s.box})},
    leave(q,who,r,i){if(i)(r.sides[1].over=true,r.sides[1].wake?.(),r.sides[1]=null,give(r.sides[0],{left:1}));else shut(r);return say({ok:1})}};
  /* who: the address the request came from, only used to slow down guessing */
  async function handle(req,who=''){
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers:head});
    const name=new URL(req.url).pathname.replace(/^\/api\//,'');if(!Object.hasOwn(jobs,name))return no(404,'unknown');if(req.method!=='POST')return no(405,'use POST');
    let q;try{const t=await req.text();if(t.length>BIG)return no(413,'too big');q=JSON.parse(t||'{}')}catch{return no(400,'bad request')}
    if(!q||typeof q!=='object')return no(400,'bad request');sweep();
    if(name==='new'||name==='join')return jobs[name](q,who);
    const r=rooms.get(q.code),i=r?r.sides.findIndex(s=>s&&s.key===q.key):-1;if(i<0)return no(404,'closed');r.sides[i].seen=clock();return jobs[name](q,who,r,i)}
  return{handle,sweep,get size(){return rooms.size}}}
