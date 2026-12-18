// A single, fixed demo policy. Do not expose this example as a public server.
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {respond} from '../../sdk/javascript.mjs';
import {decide} from './policy.mjs';
export function exampleServer(){
 const s=http.createServer(async(req,res)=>{
  if(req.method!=='POST'||req.url!=='/decide'||req.headers.origin||
     req.headers.host!=='127.0.0.1:'+s.address().port||
     req.headers['x-splitsecond-mode']!=='test-only'||req.headers['content-type']!=='application/json'){
    res.writeHead(403).end();return;
  }
  try{
   const chunks=[];let count=0;
   for await(const chunk of req){
    if((count+=chunk.length)>16384)throw Error();
    chunks.push(chunk);
   }
   const t=JSON.parse(Buffer.concat(chunks));
   if(req.headers['x-splitsecond-episode']!==t.episodeId)throw Error();
   // Stateless policy. Stateful services must reset memory before acknowledging.
   const answer=await respond(t,decide);
   res.writeHead(200,{'Content-Type':'application/json','X-Splitsecond-Episode':t.episodeId}).end(JSON.stringify(answer));
  }catch{res.writeHead(400).end()}
 });
 return s;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const s=exampleServer();
 s.listen(0,'127.0.0.1',()=>console.log('In a second terminal run:\nnode tools/agents.mjs run --http http://127.0.0.1:'+s.address().port+'/decide --test-only\nStop this demo with Ctrl+C.'));
}
