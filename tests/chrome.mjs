// Optional Windows visual QA using an installed Chromium browser over private pipes.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync,writeFileSync,readFileSync,existsSync,mkdtempSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';

export async function chrome(){
 const bin=process.env.CHROME??['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe','C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
 assert(bin,'Set CHROME to an installed browser');
 const profile=mkdtempSync(join(tmpdir(),'Splitsecond Chrome '));
 const proc=spawn(bin,['--headless=new','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-sync','--disable-component-update',
  '--disable-background-networking','--disable-default-apps','--disable-domain-reliability','--disable-client-side-phishing-detection','--no-pings','--disable-breakpad',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disable-features=OptimizationHints,MediaRouter,AutofillServerCommunication',
  '--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
 let buf='',seq=0,session;
 const jobs=new Map(),errors=[],network=[];
 proc.stdio[4].setEncoding('utf8');
 proc.stdio[4].on('data',s=>{
  const lines=(buf+s).split('\0');buf=lines.pop();
  for(const line of lines){
   const x=JSON.parse(line),job=jobs.get(x.id);
   if(job){jobs.delete(x.id);clearTimeout(job.timer);x.error?job.no(Error(x.error.message)):job.ok(x.result)}
   if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description??x.params.exceptionDetails.text);
   if(x.method==='Log.entryAdded'&&x.params.entry.level==='error')errors.push(x.params.entry.text.slice(0,180));
   if(x.method==='Runtime.consoleAPICalled'&&x.params.type==='error')errors.push('console.error');
   if(x.method==='Network.requestWillBeSent')network.push(x.params.request.url.split('?')[0].slice(0,100));
  }
 });
 const send=(method,params={},sessionId=session)=>new Promise((ok,no)=>{
  const id=++seq;
  jobs.set(id,{ok,no,timer:setTimeout(()=>no(Error('Browser timeout '+method)),20000)});
  proc.stdio[3].write(JSON.stringify({method,id,params,sessionId:sessionId??undefined})+'\0');
 });
 async function close(){await send('Browser.close',{},null).catch(()=>proc.kill())}
 try{
  const version=await send('Browser.getVersion');console.log(version.product);
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  session=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  for(const k of ['Runtime','Page','Network','Log','DOM'])await send(k+'.enable');
 }catch(e){await close();throw e}
 async function js(expression){
  const x=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
  if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text);
  return x.result.value;
 }
 async function wait(expression,ms=15000){
  const end=Date.now()+ms;
  while(Date.now()<end){
   if(await js(expression))return;
   if(errors.length)throw Error(errors.join('\n'));
   await sleep(90);
  }
  throw Error('Timed out '+expression+' · '+(await js('document.body.innerText.slice(-400)')));
 }
 const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
 const click=async act=>{
  const selector=JSON.stringify('[data-do="'+act+'"]');
  const visible=`[...document.querySelectorAll(${selector})].find(el=>el.getClientRects().length&&(!document.querySelector('dialog[open]')||el.closest('dialog[open]')))`;
  await wait(`!!(${visible})`,4000);
  await js(`(${visible}).click()`);await sleep(80);
 };
 const key=async(key,code=key)=>{
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:({Tab:9,Enter:13,ArrowLeft:37,ArrowRight:39,Home:36,Escape:27})[key]});
 };
 async function shot(name,width,height){
  if(width)await size(width,height);
  await sleep(400);
  const x=await send('Page.captureScreenshot',{format:'png'});
  writeFileSync(join(output,name+'.png'),Buffer.from(x.data,'base64'));
  const over=await js('document.documentElement.scrollWidth-innerWidth');
  console.log(name,'overflow',over);
  assert(over<=1);
 }
 async function load(url){
  await send('Page.navigate',{url});await sleep(300);await wait('!!document.querySelector(".workspace,.landing")',5000);
 }
 async function upload(act,file){
  await click(act);
  const {root}=await send('DOM.getDocument'),{nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#file'});
  await send('DOM.setFileInputFiles',{nodeId,files:[resolve(file)]});
  await sleep(250);
 }
 return {send,js,wait,click,shot,load,key,errors,network,close,size,upload};
}
export const output=resolve('test-results');
export async function runBrowser(){
 mkdirSync(output,{recursive:true});
 process.env.SPLITSECOND_DATA=mkdtempSync(join(tmpdir(),'Splitsecond app '));
 const {start}=await import('../tools/start.mjs');
 const app=await start();
 let b;
 try{
  b=await chrome();
  const {send,click,key,wait,js,shot,load,network,errors,upload}=b;
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:output},null);
  await b.size(1366,768);await load(app.origin+'/');
  await shot('first',1366,768);
  assert(await js('local&&source==="example"&&!!document.querySelector(".incident")'));
  assert(await js(`!document.querySelector('canvas,.aura,.pupil')&&
   ['.primary','.actor','.packet','.vault','.bot','.brand svg'].every(selector=>{
    const style=getComputedStyle(document.querySelector(selector));
    return style.boxShadow==='none'&&style.filter==='none'&&style.textShadow==='none';
   })`));
  if(process.argv.includes('--quick'))return;
  await key('Tab');assert.equal(await js('document.activeElement.className'),'skip');
  assert(await js('!sonic && !audioContext && document.querySelectorAll(".actor").length===2'));
  await click('sound');assert(await js('sonic && audioContext.state==="running"'));
  await click('sound');assert(await js('!sonic && !audioContext'));
  await js('var previousFetch=window.fetch;window.fetch=async()=>{throw Error("test interruption")};startWorkspace()');
  await wait('document.body.innerText.includes("Unable to open the workspace")');
  await js('window.fetch=previousFetch');await click('retryBoot');await wait('!!document.querySelector(".workspace")');
  await click('tile:3');assert(await js('caseIndex===3 && document.querySelectorAll(".actor").length===3'));
  await click('tile:1');assert(await js('caseIndex===1'));
  await click('examplePair');await wait('current.runId===assets.exampleRetest.runId');
  assert(await js('source==="example"&&assessment.tone==="neutral"&&assessment.fixed===11&&caseIndex===1'));
  await click('examplePair');await wait('current.runId===assets.example.runId');
  await click('actor:1');await wait('document.querySelector("#modal").innerText.includes("email-2")');
  await shot('identity');await click('event:2');
  assert(await js('step===2 && document.querySelector(".vault").innerText.includes("₹0 issued")'));
  await click('claim:0');await wait('document.querySelector("#modal").innerText.includes("Final count")');
  await click('event:4');assert(await js('step===4 && document.querySelector(".packet.fail").innerText.includes("extra")'));
  await click('analysis');await shot('run-analysis');
  assert(await js('document.querySelector(".insights").innerText.includes("Show first excess")'));
  await click('event:4');await click('back');
  assert(await js('step===3 && document.querySelector(".vault.neutral")!==null'));
  await click('mode:lanes');await click('next');assert(await js('document.querySelectorAll(".event").length===4'));
  await shot('timeline');await click('mode:flow');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'k',code:'KeyK',modifiers:2,windowsVirtualKeyCode:75});
  await wait('document.activeElement.id==="jump"');
  await send('Input.insertText',{text:'mixed'});await key('ArrowDown');await key('Enter');
  await wait('caseIndex===4',1500);
  assert(await js('caseIndex===4 && document.querySelectorAll(".actor").length===3 && document.querySelectorAll(".vault").length===2'));
  const checkMap=async()=>assert(await js(`(()=>{
   for(const selector of [".vault",".actor"]){
    const rects=[...document.querySelectorAll(selector)].map(node=>node.getBoundingClientRect());
    if(rects.some((r,i)=>i&&r.top-rects[i-1].bottom<3))return false;
   }
   return true;
  })()`));
  await shot('swarm',1440,960);await checkMap();await shot('swarm-small',360,900);await checkMap();
  assert(await js('document.querySelector("nav").scrollHeight<=document.querySelector("nav").clientHeight'));
  await b.size(1366,768);
  await click('browseCases');await send('Input.insertText',{text:'collision'});
  await wait('document.querySelectorAll("#caseList button.case").length===1');
  await click('case:1');await click('explain');await sleep(850);await click('play');
  await js('document.activeElement.blur()');await key('Home');await key('ArrowRight');
  assert.equal(await js('document.querySelector("#scrub").value'),'1');
  await click('play');await click('next');await click('play');await click('go:agents');
  assert(await js('timer===null'));
  await click('preflight');await wait('document.body.innerText.includes("Valid reply")');
  await shot('agents',1536,960);
  const selectValue=(id,value)=>js(`(()=>{const el=document.getElementById(${JSON.stringify(id)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await selectValue('routing','team');assert(await js('verified===null&&ids.length===3'));
  await selectValue('route1','corrected');await click('swap:0:1');
  assert(await js('verified===null&&ids.join(",")==="corrected,example,example"'));
  await shot('team',1366,920);await click('preflight');await wait('view==="agents"&&verified?.ok&&ids[0]==="corrected"');
  await selectValue('routing','single');await selectValue('route0','example');
  await click('launch');await wait('document.querySelectorAll(".liveTeam .bot").length===3');await click('cancel');
  await wait('document.querySelector(".workspace") && document.body.innerText.toLowerCase().includes("incomplete")');
  assert(await js('current.summary.incomplete>0'));
  await click('analysis');assert(await js('document.querySelector(".insights").innerText.includes("Complete every trial")&&!document.querySelector(".curve")'));await click('dismiss');
  await click('go:agents');await click('try');await shot('running');await wait('source==="fresh"&&current.summary.fail===11');
  const id=await js('current.runId');
  assert(await js('!document.querySelector(".incident")&&source==="fresh"'));
  assert(await js('document.querySelector("#toast").hidden'));
  await shot('baseline',1366,768);
  await click('reviewRepair');assert(await js('!document.querySelector("#evidence").hidden&&tab==="repair"'));await shot('repair',1440,900);
  await click('regression');await click('candidate');
  assert(await js('document.getElementById("modal").innerText.includes("Locked manifest")&&document.getElementById("modal").innerText.includes("changed")'));
  await click('subset');
  await wait('view==="tests"&&!!current.partial');
  await click('candidate');await click('full');await wait('view==="tests"&&current.summary.pass===14');
  assert.equal(await js('current.comparison.baselineId'),id);
  await click('filter:fixed on retest');await shot('case-browser');
  assert(await js('document.querySelectorAll("#caseList button.case").length===11'));
  await click('case:4');assert.equal(await js('activeCase().claims[1].issuedInr'),800);
  await shot('candidate',1600,1000);await checkMap();
  await shot('comparison-pane',707,775);await checkMap();
  await click('compareReplay');
  assert(await js('frameIndex===1&&document.querySelector("#pairSides").innerText.includes("Write blocked")'));
  await shot('replay-dual',1024,800);
  await click('pairNext');assert.equal(await js('frameIndex'),2);
  await click('pairBack');await shot('dual-phone',360,780);
  await key('End');assert(await js('frameIndex===frames.length-1 && !frames.at(-1).old'));
  await click('pairPlay');await key('Escape');await wait('!comparisonTimer&&!document.querySelector("#modal").open');
  assert(await js('step===8 && caseIndex===4'));
  await shot('workbench-phone',360,780);
  await b.size(707,775);
  await js('document.querySelector(".reviewSection").scrollIntoView({block:"start"})');
  await shot('review-pane');
  await click('area:0');assert(await js('area==="Required work" && document.querySelectorAll("button.resultRow").length===2'));
  await click('resetArea');await click('resultsPage:1');assert(await js('pageIndex===1'));
  await selectValue('tableScope','fixed on retest');
  await js('document.querySelector("#tableQuery").focus()');await send('Input.insertText',{text:'mixed'});
  assert(await js('document.querySelectorAll("button.resultRow").length===1'));
  await click('inspectRow:4');assert(await js('caseIndex===4 && tableQuery==="mixed"'));
  await js('document.querySelector("#tableQuery").select()');await send('Input.insertText',{text:'no matches'});
  await click('resetResults');await click('brief');
  const brief=join(output,'Splitsecond-review-'+(await js('current.runId.slice(0,8)'))+'.md');
  await sleep(350);assert(existsSync(brief));assert.match(readFileSync(brief,'utf8'),/11 fixed on retest/);
  await js('scrollTo(0,0)');
  await click('analysis');assert(await js('document.querySelectorAll(".pairBars").length===2 && document.querySelector(".caseAudit").innerText.includes("Show blocked write")'));
  assert.deepEqual(await js('[...document.querySelectorAll(".pairBars .rail i")].map(bar=>bar.style.width)'),['100%','50%','20%','20%']);
  await shot('paired-claims');await click('dismiss');
  await b.size(1600,1000);
  await click('details');assert(await js('!!document.querySelector("#evidence table")'));await click('details');
  await click('runMenu');await click('export');await click('json');await click('exportPair');await click('report');await click('dismiss');
  const path=join(output,'Splitsecond-'+(await js('current.runId.slice(0,8)')));
  await sleep(500);assert(existsSync(path+'.json')&&existsSync(path+'.html'));
  const portablePair=join(output,'Splitsecond-pair-'+(await js('current.runId.slice(0,8)'))+'.json');
  assert.equal(JSON.parse(readFileSync(portablePair,'utf8')).baseline.runId,id);
  await click('runMenu');await click('roster');assert(await js('view==="agents"&&ids.length===3&&verified===null'));
  await send('Page.reload');await sleep(600);await wait('document.querySelector(".workspace")&&current.summary.pass===14');
  await click('go:history');await wait('document.querySelectorAll(".historyRow").length>=4');
  await shot('history');await js("const compareBoxes=document.querySelectorAll('[name=compare]');compareBoxes[0].click();compareBoxes[2].click()");
  await click('compare');await wait('view==="tests"&&!!compareOnly');
  assert(await js('compareOnly.changes.every(x=>x.change!=="fixed on retest")'));
  await click('go:history');await wait('document.querySelectorAll(".historyRow").length>=4');await click('delete:3');await click('remove:3');
  await wait('document.querySelectorAll(".historyRow").length===3');
  await click('go:suite');await js('document.querySelector("#name").value="Boundary";document.querySelector("#vary").checked=true');
  await click('addCase');await click('review');await js('document.querySelector("#reviewed").click()');await click('approve');
  await wait('def.name==="Boundary"');await shot('suite',820,1080);
  await click('workspaceMenu');await click('go:tests');await click('analysis');await click('setupRepeats');
  assert(await js('view==="suite"&&draft.repeats===3&&!draft.reviewed&&current.definition.repeats===1'));
  await click('review');await js('document.querySelector("#reviewed").click()');await click('approve');
  await click('go:agents');await selectValue('routing','single');await selectValue('route0','corrected');
  await click('launch');await wait('view==="tests"&&current.summary.pass===42',45000);
  await click('analysis');
  assert(await js('document.querySelectorAll(".curve>div").length===3&&document.querySelector(".curve").innerText.includes("14 / 14")'));
  await shot('repeat-analysis',707,775);await shot('repeat-small',360,780);await click('dismiss');
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  const file=pathToFileURL(resolve('index.html')).href;
  const split=network.length;
  await send('Page.navigate',{url:pathToFileURL(path+'.html').href});await wait('!!document.querySelector("details[open]")');
  await shot('report',1366,900);await shot('report-small',360,780);
  await load(file);await shot('tablet',768,1024);await shot('mobile',390,844);await shot('small',360,780);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await click('analysis');await shot('analysis-small');
  assert(await js('!document.querySelector("[data-do=setupRepeats]")'));
  await click('dismiss');await click('explain');assert(await js('timer===null&&step===4'));
  await click('workspaceMenu');await click('go:records');await click('csv:review');await click('cancelCsv');await upload('loadCsv','examples/csv/records.csv');await js('document.querySelector("#one").click()');await click('audit');
  assert.equal(await js('records.excess'),2000);await shot('records',390,844);
  await click('propose:0');await js('document.querySelector("#assume").click()');await click('toSim:0');await click('back');await click('guard');
  assert(await js('guard&&step===3'));await click('duplicate');await click('applySim');
  await upload('importSim','fixtures/valid/three-mixed.json');assert.equal(await js('runs.length'),90);
  await shot('sim',1366,768);await upload('importSim','fixtures/invalid/missing-claim.json');
  assert(await js('runs.length===90&&scenario.id==="three-mixed"&&!document.querySelector("#toast").hidden'));
  await click('go:tests');await upload('import',path+'.json');await wait('source==="import"');
  assert(await js('document.getElementById("toast").hidden'));
  assert(await js('assessment.link==="missing"&&!document.querySelector("[data-do=compareReplay]")&&!document.body.innerText.includes("fixed on retest")'));
  await b.size(390,844);await click('browseCases');await click('case:4');assert.equal(await js('caseIndex'),4);await shot('import');await checkMap();
  const pdf=await send('Page.printToPDF',{printBackground:true});assert(pdf.data.length>5000);
  await send('Page.reload');await sleep(700);await wait('document.querySelector(".workspace")&&source==="example"');
  await upload('import',portablePair);await wait('source==="import"&&assessment.link==="linked"');
  assert(await js('imported.length===2&&assessment.fixed===11&&assessment.tone==="neutral"'));
  await click('tile:4');await click('compareReplay');
  assert(await js('frameIndex===1&&document.getElementById("pairSides").innerText.includes("Write blocked")'));
  await click('dismiss');
  console.log('Offline pair',portablePair);
  assert(network.slice(split).every(x=>!x.startsWith('http')));
  assert(network.every(x=>!x.startsWith('http')||x.startsWith(app.origin+'/')));
  console.log('Page requests',network.length,'portable HTTP 0 · external HTTP 0 · console errors',errors.length);
  assert.deepEqual(errors,[]);
 }finally{app.shutdown();await app.finished();if(b)await b.close()}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await runBrowser();
