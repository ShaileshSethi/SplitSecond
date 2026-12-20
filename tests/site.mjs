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
const tutorial=existsSync(join(root,'recordings/Splitsecond-Tutorial.mp4.001'));
if(tutorial)files.push('Splitsecond-Tutorial.mp4','Splitsecond-Tutorial.en.srt','Splitsecond-Transcript.txt');
assert.deepEqual(readdirSync(out).sort(),files.sort());
assert.deepEqual(readFileSync(join(out,'Splitsecond-Local.zip')),localArchive());
const types={'.html':'text/html; charset=utf-8','.zip':'application/zip','.mp4':'video/mp4','.srt':'text/plain','.txt':'text/plain; charset=utf-8'};
const requests=[];
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0];
 const file=path==='/'?'index.html':path.slice(1);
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
 assert(!requests.some(path=>path.split('?')[0].endsWith('.mp4')));
 assert(await js('view==="home"&&!!document.getElementById("homeTitle")&&!document.querySelector(".workspace")'));
 await shot('home-desktop');await shot('home-mobile',390,844);
 await click('guide');await wait('document.getElementById("collisionGuide").open');
 await click('exitGuide');await wait('view==="home"&&!exercise');
 if(tutorial){
  await click('tutorial');await wait('document.querySelector("#modal video")?.duration===120');
  await click('dismiss');await wait('view==="home"&&!document.querySelector("video")');
 }
 const enter=async()=>{
  for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':''});
 };
 assert(await js(`document.querySelectorAll('a[href="#dashboard"]').length>=2 &&
  document.querySelector('.enterApp').offsetWidth>=innerWidth*.8 &&
  document.querySelector('.enterApp').offsetHeight>=44`));
 await js('document.querySelector(".enterApp").focus()');
 await enter();await wait('view==="tests"&&location.hash==="#dashboard"');
 assert(await js(`document.querySelector('nav [aria-current="page"]').innerText.trim()==='Dashboard' &&
  [...document.querySelectorAll('nav button')].every(el=>el.offsetHeight>=44) &&
  document.querySelectorAll('.referenceTiles button').length===14 &&
  [...document.querySelectorAll('.referenceTiles button')].every(el=>el.offsetWidth>=34 && el.offsetHeight>=36)`));
 await click('go:agents');await wait('view==="agents"');
 await click('go:tests');await wait('view==="tests"');
 await js('history.back()');await wait('view==="home"');
 await js('history.forward()');await wait('view==="tests"');
 await click('go:home');await wait('view==="home"&&!location.hash');
 await size(1366,768);
 await click('how');assert(await js('document.activeElement.id==="how"'));
 await js('document.querySelector("#header .enter").click()');await wait('view==="tests"');
 await click('go:home');await click('go:agents');await wait('view==="agents"');
 await click('go:home');await click('testedFix');
 await wait('view==="tests"&&activeCase().id==="mixed"&&document.getElementById("modal").open');
 await click('dismiss');
 await load(base+'?test=entry#dashboard');
 await wait('view==="tests"&&current.summary.pass===3');
 await shot('site-desktop');
 assert(await js('document.querySelector(".incident h1").innerText.includes("Two payouts.")&&document.querySelector(".controls").getBoundingClientRect().bottom<=innerHeight'));
 for(const width of [320,390,670,671,826,850,1001,1081,1366]){
  await size(width,800);
  assert(await js('document.querySelector("nav").offsetHeight>0 && document.querySelector(".referenceTiles").scrollWidth<=document.querySelector(".referenceTiles").clientWidth'), 'All example cases visible at '+width);
 }
 await shot('site-entry-phone',390,844);
 await size(1366,768);
 // Put a non-default, unsaved simulator state behind the exercise, then test native focus return.
 await js(`loadSim(assets.scenarios[3]);scenario.title="Local copy";guard=true;orderIndex=3;
  var untouched=JSON.stringify([scenario,orderIndex,guard,simCursor,step,current,query,filter,draft]);
  document.querySelector('[data-do="guide"]').focus()`);
 await enter();await wait('document.querySelector("#collisionGuide").open',2500);
 assert(await js('document.activeElement.id==="moveCheck"'));
 const total=()=>js('document.querySelector(".ledgerTotals span:nth-child(2) b").textContent');
 assert.equal(await total(),'₹2,000');
 assert(await js('document.querySelector("#exercise").innerText.includes("Skipped")&&document.querySelectorAll(".miniOrders button").length===6'));
 await enter();await wait('document.querySelector(".moved")!==null',2500);
 assert.equal(await total(),'₹4,000');
 await shot('site-moved');
 const moved=await js('exercise.order');
 await click('protect');assert.equal(await total(),'₹2,000');
 assert.deepEqual(await js('exercise.order'),moved);
 assert(await js('document.querySelector("#exercise").innerText.includes("Blocked")'));
 await shot('site-blocked');await shot('site-blocked-mobile',360,780);
 assert(await js('document.getElementById("collisionGuide").scrollWidth<=document.getElementById("collisionGuide").clientWidth'));
 await click('protect');assert.equal(await total(),'₹4,000');
 await js('document.getElementById("trialAmount").value="1500"');await click('setAmount');
 assert.equal(await total(),'₹3,000');
 await click('protect');assert.equal(await total(),'₹1,500');
 await js('document.getElementById("trialAmount").value="0"');await click('setAmount');
 assert.equal(await total(),'₹1,500');
 await click('resetExercise');assert.equal(await total(),'₹2,000');
 assert(await js('!exercise.protected&&exercise.scenario.claims[0].valueInr===2000&&exercise.order[0]===exercise.order[1]'));
 for(const protect of [false,true]){
  if(protect)await click('protect');
  let duplicates=0;
  for(let i=0;i<6;i++){
   await click('guideOrder:'+i);
   if(await total()==='₹4,000')duplicates++;
   assert(await js('document.querySelectorAll(".miniOrders button")['+i+'].ariaPressed==="true"'));
  }
  assert.equal(duplicates,protect?0:4);
 }
 await click('guidePlay');await b.key('Escape');
 await wait('!guideTimer&&!exercise&&document.activeElement.dataset.do==="guide"');
 assert(await js('untouched===JSON.stringify([scenario,orderIndex,guard,simCursor,step,current,query,filter,draft])'));
 await size(1366,768);
 await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const start=Date.now();
 await click('guide');await click('moveCheck');await click('protect');await click('testedFix');
 await wait('frameIndex===1&&!!document.getElementById("pairSides")');
 console.log('Automated four-click demo path',Date.now()-start,'ms');
 assert(await js('source==="example"&&activeCase().id==="mixed"&&frames[1].now.result==="conflict"&&frames[1].old.issuedInr===2000'));
 await shot('site-first-change');
 await click('pairSeek:2');
 assert(await js(`frames[frameIndex].now.issuedInr===800&&frames[frameIndex].old.issuedInr===800&&
  document.querySelector(".frameSide:last-child").innerText.includes("1 of 1 issued so far")&&
  document.querySelector(".frameSide:last-child").innerText.includes("Case still running")`));
 await shot('site-second-claim');await shot('site-compare-mobile',390,844);
 await click('pairNext');assert(await js('frames[frameIndex].now.result==="observed"&&!frames[frameIndex].old'));
 await click('pairNext');assert(await js('frameIndex===4&&document.querySelector("#pairContext").innerText.includes("₹4,800 → ₹2,800")&&!document.querySelector("#pairSides").innerText.includes("Case still running")'));
 await shot('site-conclusion',1440,900);
 await click('dismiss');
 await click('examplePair');await wait('current.summary.fail===11');
 await click('workspaceMenu');await click('teamPreset');
 await wait('source==="example"&&current.summary.pass===5');await click('examplePair');await wait('assessment.fixed===9');
 await click('examplePair');await wait('current.summary.pass===5');
 await click('workspaceMenu');await click('defaultPreset');await wait('current.summary.pass===3');
 await b.send('Emulation.setEmulatedMedia',{features:[]});
 await size(1366,768);
 await click('examplePair');await wait('assessment.link==="linked"&&assessment.fixed===11');
 await click('tile:4');await click('compareReplay');
 assert(await js('activeCase().claims[1].issuedInr===800&&frames[frameIndex].now.result==="conflict"'));
 await click('dismiss');await click('examplePair');await wait('current.summary.fail===11');
 if(tutorial){
  await click('tutorial');
  await js('var film=document.querySelector("video");film.muted=true;film.play()');
  await wait('film.currentTime>0.3&&film.videoWidth===1920');
  assert(await js('Math.abs(film.duration-120)<0.1&&film.videoHeight===1080'));
  assert(await js('document.getElementById("modal").innerText.includes("3/14 to 14/14")'));
  assert(await js('document.querySelector("#modal a[download]").href===film.src'));
  await shot('site-tutorial');
  await click('dismiss');await wait('!document.querySelector("video")&&film.paused');
  await size(390,844);await load(base+'#tutorial');
  await wait('document.querySelector("#modal video")?.duration===120');
  assert(await js('document.querySelector("#modal video").getBoundingClientRect().right<=innerWidth'));
  await shot('site-tutorial-mobile');
  await click('defaultPreset');
  await wait('location.hash==="#dashboard"&&!document.querySelector("video")&&current.summary.pass===3&&activeCase().id==="collision"');
  await size(1366,768);
 }
 await click('go:agents');
 assert.equal(await js('document.querySelector(".webLink").href'),base+'Splitsecond-Local.zip');
 await shot('site-setup',1366,860);
 await click('go:history');await wait('document.getElementById("historyList").innerText.includes("No saved runs")');
 assert(await js('document.getElementById("compareHistory").disabled&&document.getElementById("clearHistory").disabled'));
 await click('go:suite');await click('duplicateSuite');
 await js('document.getElementById("name").value="Mobile test";document.getElementById("name").dispatchEvent(new Event("input",{bubbles:true}))');
 await click('go:tests');await click('go:suite');assert(await js('document.getElementById("name").value==="Mobile test"&&!draft.reviewed&&def.name==="Reference"'));
 await click('duplicateSuite');assert(await js('document.getElementById("modal").open'));await click('dismiss');
 await click('go:tests');
 for(const w of [870,390,360]){
  await size(w,820);
  await shot('site-'+w);
  if(tutorial)assert(await js('document.querySelector(".watch").getClientRects().length>0'));
 }
 await load(base+'?unused=ignored#collision');await wait('document.getElementById("collisionGuide").open');
 await click('exitGuide');await click('workspaceMenu');await click('go:sim');await click('guard');
 assert(await js('guard&&runs.length===6&&outcome().issuedInr===2000'));
 assert(b.network.every(url=>!url.startsWith('http')||url.startsWith(base)));
 assert(!requests.some(url=>url.startsWith('/api')));
 assert.deepEqual(b.errors,[]);
 console.log('Web viewer, comparison, local package, responsive layout and simulation passed. Tutorial:',tutorial,'Requests:',requests);
}finally{
 if(b)await b.close();
 server.close();server.closeAllConnections();
}
