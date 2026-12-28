/* Makes the folder Cloudflare hands out: the game, told that this server can find friends. Nothing else goes in.  node server/cloudflare/build.mjs */
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {withFriends} from '../server.mjs';
const site=new URL('./site/',import.meta.url);rmSync(site,{recursive:true,force:true});mkdirSync(site,{recursive:true});
writeFileSync(new URL('index.html',site),withFriends(readFileSync(new URL('../../index.html',import.meta.url),'utf8')));
/* search engines should leave it alone: it is for you and your friends */
writeFileSync(new URL('_headers',site),'/*\n  X-Robots-Tag: noindex\n');
console.log('The page is ready in server/cloudflare/site');
