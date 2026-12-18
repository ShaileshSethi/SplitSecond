// Optional local, captioned recording of the running app. Requires an installed Chromium browser.
import {chrome} from '../tests/chrome.mjs';
import {mkdirSync,mkdtempSync,writeFileSync,appendFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';
process.env.SPLITSECOND_DATA=mkdtempSync(join(tmpdir(),'Splitsecond take '));
const {start}=await import('./start.mjs');
const app=await start();
const path='recordings/Splitsecond-showcase.webm';
let browser,recorder,ended=false,recording;
try{
 browser=await chrome();recorder=await chrome();
 const {click,js,wait}=browser;
 await browser.size(1440,928);await browser.load(app.origin+'/');
 await js("document.head.appendChild(document.createElement('style')).textContent='.route span:nth-child(2),.columns .stack:last-child details:nth-child(3){display:none}'");
 await recorder.js(`
  document.body.innerHTML='<canvas width="1440" height="1010"></canvas>';
  var canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d'), chunks=[];
  var video=new MediaRecorder(canvas.captureStream(12),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3500000});
  video.ondataavailable=e=>chunks.push(e.data);
  var frame=async (url,caption)=>{
   const img=new Image();img.src=url;await img.decode();
   ctx.drawImage(img,0,0);
   ctx.fillStyle='#141516';ctx.fillRect(0,928,1440,82);
   ctx.fillStyle='#ff812d';ctx.fillRect(0,928,1440,2);
   ctx.font='bold 24px Arial';ctx.textAlign='center';ctx.fillStyle='#f4f4f2';ctx.fillText(caption,720,979,1380);
  };
  video.start(1000);true`);
 let caption='Splitsecond   /   Two support channels. One claim. How did it receive two remedies?';
 const startTime=Date.now();
 async function film(){
  while(!ended){
   const data=await browser.send('Page.captureScreenshot',{format:'jpeg',quality:87});
   await recorder.js('frame("data:image/jpeg;base64,'+data.data+'",'+JSON.stringify(caption)+')');
   await sleep(95);
  }
 }
 recording=film();
 async function at(sec,text){
  await sleep(Math.max(0,startTime+sec*1000-Date.now()));
  caption=text;console.log('Shot',sec);
 }
 await at(6,'This saved example shows a duplicate. Now we’ll run the decision code again.');
 await click('go:agents');
 await js("document.querySelector('.route span').textContent='examples/agents/baseline.mjs'");
 await at(11,'The example is a local decision function. Its tools are disconnected. The runner owns the ledger.');
 await click('preflight');await wait('view==="agents"&&verified?.ok');
 await js("document.querySelector('.route span').textContent='examples/agents/baseline.mjs'");
 await at(17,'A valid reply shows readiness. The suite checks both safety and required work.');
 await at(22,'Run 14 synthetic cases against the flawed JavaScript adapter.');
 await click('launch');await wait('source==="fresh"&&current.summary.fail===11');
 const id=await js('current.runId');
 await at(30,'Three passed. Eleven failed. Let’s rewind to the channel collision.');
 await click('explain');
 await at(35,'Both agents saw revision one. Chat issued store credit, advancing the claim to revision two.');
 await click('analysis');
 await at(39,'The monitor marks the first excess as soon as the second remedy commits.');
 await click('event:4');
 await at(42,'Email used the old observation. The unconditional refund added another ₹2,000 in simulated value.');
 await click('mode:lanes');await click('details');await click('tab:trace');
 await at(49,'A single remedy per claim means credits and refunds need the same reservation.');
 await click('mode:flow');await click('reviewRepair');
 await at(55,'This reviewable suggestion requires an atomic service operation. A prompt alone cannot enforce it.');
 await at(62,'The separate candidate sends the observed revision and reloads after a conflict.');
 await click('candidate');
 await js("document.querySelector('dialog .route span').textContent='examples/agents/candidate.mjs'");
 await at(68,'The baseline stays locked. Run the failing cases first for faster feedback.');
 await click('subset');await wait('view==="tests"&&!!current.partial');
 await at(76,'A partial pass leaves verification open. Run the entire unchanged manifest.');
 await click('candidate');await js("document.querySelector('dialog .route span').textContent='examples/agents/candidate.mjs'");
 await at(82,'Retest all starts new processes, with fresh observations and ledgers.');
 await click('full');await wait('view==="tests"&&current.summary.pass===14');
 assert.equal(await js('current.comparison.baselineId'),id);
 assert.notEqual(await js('current.runId'),id);
 await at(90,'All 14 passed in this run. Eleven fixed on retest, three stable.');
 await click('play');
 await at(97,'The stale write now conflicts. Email reads again and stops. Only one remedy committed.');
 await at(104,'The mixed case catches an overbroad lock. The independent ₹800 claim still completes.');
 await click('browseCases');await click('case:4');
 assert.equal(await js('activeCase().claims[1].issuedInr'),800);
 await at(111,'The same refund now conflicts. The final total drops from ₹4,800 to ₹2,800 across both claims.');
 await click('compareReplay');
 await at(118,'Review coverage by policy area, inspect individual cases or download a brief for the team.');
 await click('dismiss');await js('document.querySelector(".reviewSection").scrollIntoView({block:"start"})');
 await at(125,'Save both runs for offline review. These results cover the example policies and simulated service.');
 await js('scrollTo(0,0)');
 await click('runMenu');await click('export');
 await at(133,'Splitsecond   /   Connect. Investigate. Retest.');
 await sleep(2500);ended=true;await recording;
 assert.deepEqual(browser.errors,[]);
 const details=await recorder.js(`new Promise(resolve=>{
  video.onstop=async()=>{
   window.recorded=new Blob(chunks,{type:'video/webm'});
   const v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(recorded);
   v.onloadeddata=()=>resolve([recorded.size,v.videoWidth,v.videoHeight]);v.onerror=()=>resolve([]);
  };video.stop();
 })`);
 console.log('Recording bytes, width and height',details);
 assert.equal(details[1],1440);
 mkdirSync('recordings',{recursive:true});writeFileSync(path,'');
 for(let i=0;i<details[0];i+=524288){
  const part=await recorder.js(`new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(recorded.slice(${i},${i+524288}))})`);
  appendFileSync(path,Buffer.from(part,'base64'));
 }
 console.log('Saved',path,'seconds',(Date.now()-startTime)/1000);
}finally{
 ended=true;await recording?.catch(()=>{});await browser?.close();await recorder?.close();app.shutdown();
}
