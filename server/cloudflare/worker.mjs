/* The friend-code server on Cloudflare. The game page itself is a plain file that Cloudflare hands out; only /api/ comes here.
   One Durable Object holds all the rooms in memory, so everybody asks the same place. It stores nothing */
import {makeRooms,BIG} from '../rooms.mjs';

export class Rooms{
  constructor(){this.rooms=makeRooms()}
  fetch(q){return this.rooms.handle(q,q.headers.get('cf-connecting-ip')||'')}}

export default{
  async fetch(q,env){
    if(!new URL(q.url).pathname.startsWith('/api/'))return new Response('Not here',{status:404});
    if(+q.headers.get('content-length')>BIG)return new Response('{"error":"too big"}',{status:413});
    return env.ROOMS.get(env.ROOMS.idFromName('all')).fetch(q)}};
