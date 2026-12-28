/* The friend-code server, for running on your own PC.
     node server/server.mjs          only this PC can reach it
     node server/server.mjs --lan    also phones and computers on the same Wi-Fi
     add --port 9000 for another port
   It hands out the game itself too. Stop it with Ctrl+C */
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {networkInterfaces} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {makeRooms,BIG} from './rooms.mjs';

/* the only files it gives away */
const FILES={'/':['../index.html','text/html'],'/link':['link.html','text/html'],'/link.js':['link.js','text/javascript']};
/* tells the game that this server can find friends. dress: a test may change the page on its way out */
export const withFriends=t=>t.replace('<script>','<script>window.FRIENDS=""</script>\n<script>');
export function serve({port=8787,lan=false,dress=t=>t,...rules}={}){
  const rooms=makeRooms(rules),broom=setInterval(rooms.sweep,15000);broom.unref();
  const server=createServer(async(q,r)=>{
    try{
      const path=q.url.split('?')[0];
      if(path.startsWith('/api/')){
        const parts=[];let size=0;for await(const c of q){size+=c.length;if(size>BIG){r.writeHead(413,{connection:'close'}).end();q.destroy();return}parts.push(c)}
        const a=await rooms.handle(new Request('http://server'+path,{method:q.method,...(size?{body:Buffer.concat(parts)}:{})}),q.socket.remoteAddress);
        r.writeHead(a.status,Object.fromEntries(a.headers));r.end(await a.text());return}
      const f=Object.hasOwn(FILES,path)&&FILES[path];if(!f||q.method!=='GET'){r.writeHead(404,{'content-type':'text/plain'}).end('Not here');return}
      let text=await readFile(fileURLToPath(new URL(f[0],import.meta.url)),'utf8');if(path==='/')text=dress(withFriends(text));r.writeHead(200,{'content-type':f[1]+'; charset=utf-8','cache-control':'no-store'}).end(text)
    }catch(e){if(!r.headersSent)r.writeHead(500);r.end();if(e.code!=='ECONNRESET')console.error(e.message)}});
  return new Promise((y,n)=>{server.once('error',n);server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>y({server,rooms,port:server.address().port,close:()=>{clearInterval(broom);server.closeAllConnections();return new Promise(d=>server.close(d))}}))})}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const a=process.argv.slice(2),i=a.indexOf('--port'),lan=a.includes('--lan'),want=i<0?8787:+a[i+1];
  try{const {port}=await serve({port:want,lan});console.log(`The server is running.\n\n  This PC:     http://localhost:${port}/link`);
    if(lan)for(const n of Object.values(networkInterfaces()).flat())if(n.family==='IPv4'&&!n.internal)console.log(`  Same Wi-Fi:  http://${n.address}:${port}/link`);
    console.log('\nPress Ctrl+C to stop it.')}
  catch(e){console.error(e.code==='EADDRINUSE'?`Port ${want} is in use. Is the server already running? If not, add --port 9000.`:e.message);process.exit(1)}}
