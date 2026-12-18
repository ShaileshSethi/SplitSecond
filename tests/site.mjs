// Exercise the exact static output via an ephemeral, GET-only loopback fixture.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdirSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,extname} from 'node:path';
import {chrome,output} from './chrome.mjs';
import {root,text} from '../tools/build.mjs';
import {localArchive} from '../tools/package.mjs';

const config=JSON.parse(text('vercel.json')),out=join(root,config.outputDirectory);
assert.equal(config.buildCommand,'node tools/build-site.mjs');
assert.equal(config.installCommand,'');
const files=['index.html','Splitsecond-Local.zip'];
const tutorial=existsSync(join(root,'recordings/Splitsecond-Tutorial.mp4'));
if(tutorial)files.push('Splitsecond-Tutorial.mp4','Splitsecond-Tutorial.en.srt','Splitsecond-Transcript.txt');
assert.deepEqual(readdirSync(out).sort(),files.sort());
assert.deepEqual(readFileSync(join(out,'Splitsecond-Local.zip')),localArchive());
const types={'.html':'text/html; charset=utf-8','.zip':'application/zip','.mp4':'video/mp4','.srt':'text/plain','.txt':'text/plain; charset=utf-8'};
const requests=[];
const server=createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1);
 requests.push(req.url);
 if(req.method!=='GET'||!files.includes(file)){res.writeHead(404);res.end();return}
 for(const {key,value} of config.headers[0].headers)res.setHeader(key,value);
 const data=readFileSync(join(out,file));
 res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':data.length});
 res.end(data);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
let b;
try{
 const base='http://127.0.0.1:'+server.address().port+'/';
 mkdirSync(output,{recursive:true});
 b=await chrome();
 const {load,js,wait,shot,click,size}=b;
 await size(1366,768);await load(base);
 assert.equal(await js('!!webViewer&&!local&&source==="example"'),true);
 assert.equal(await js('!!hasTutorial'),tutorial);
 assert(!requests.some(path=>path.endsWith('.mp4')));
 await shot('site-desktop');
 await click('examplePair');await wait('assessment.link==="linked"&&assessment.fixed===11');
 await click('tile:4');await click('compareReplay');
 assert(await js('activeCase().claims[1].issuedInr===800&&frames[frameIndex].now.result==="conflict"'));
 await click('dismiss');await click('examplePair');await wait('current.summary.fail===11');
 if(tutorial){
  await click('tutorial');
  await js('var film=document.querySelector("video");film.muted=true;film.play()');
  await wait('film.currentTime>0.3&&film.videoWidth===1920');
  assert(await js('film.duration>148&&film.duration<149'));
  await shot('site-tutorial');
  await click('dismiss');await wait('!document.querySelector("video")');
 }
 await click('go:agents');
 assert.equal(await js('document.querySelector(".webLink").href'),base+'Splitsecond-Local.zip');
 await click('go:tests');
 for(const w of [870,390,360]){
  await size(w,820);
  await shot('site-'+w);
  if(tutorial)assert(await js('document.querySelector(".watch").getClientRects().length>0'));
 }
 await click('workspaceMenu');await click('go:sim');await click('guard');
 assert(await js('guard&&runs.length===6&&outcome().issuedInr===2000'));
 assert(b.network.every(url=>!url.startsWith('http')||url.startsWith(base)));
 assert(!requests.some(url=>url.startsWith('/api')));
 assert.deepEqual(b.errors,[]);
 console.log('Web viewer, comparison, local package, responsive layout and simulation passed. Tutorial:',tutorial,'Requests:',requests);
}finally{
 if(b)await b.close();
 server.close();server.closeAllConnections();
}
