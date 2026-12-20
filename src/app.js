const {reference,channels,actions,expand,review,variability}=modules.suites;
const {repairs}=modules.catalog;
const {consistency,percentage,monitorClaims}=modules.analysis;
const {validateEvidence,diff}=modules.evidence;
const {advice}=modules.advice;
const {renderReport}=modules.report;
const {analyzeScenario,simulate,parseScenario,train,saveReplay,verifyReplay}=modules.workflow;
const {parseCsv,audit,reviewCsv,columns,standard}=modules.records;
const $=id=>document.getElementById(id);
const h=x=>String(x??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>x==null?'—':'₹'+x.toLocaleString('en-IN');
const title=x=>x.replaceAll('_',' ').replace(/^./,a=>a.toUpperCase());
const short=x=>x?.slice(0,8)??'unknown';
const icons={
 dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 tests:'M4 4h16v16H4z M8 9l2 2 5-5M8 16h8',agents:'M9 3v3m6-3v3M5 7h14v10H5zM2 10v4m20-4v4m-13-3v2m6-2v2M8 20h8',
 suite:'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',history:'M4 10a8 8 0 1 1 1 7M4 5v5h5M12 7v6l3 2',
 records:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',sim:'M9 3h6m-5 0v6l-7 11h18L14 9V3M8 13h8',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
 power:'M12 3v9M7 6a9 9 0 1 0 10 0',help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 4 3q-1 .6-1 2m0 3v.1',
 play:'M6 4v16l13-8z',pause:'M8 5v14M16 5v14',next:'M5 5v14l10-7zM19 5v14',prev:'M19 5v14L9 12zM5 5v14',
 rewind:'M3 10a9 9 0 1 1 2 8M3 4v6h6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 pass:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6',fail:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9l6 6m0-6-6 6',
 incomplete:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v6m0 3v.3',plug:'M8 2v5m8-5v5M5 7h14v4a7 7 0 0 1-14 0zM12 18v4',
 export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',import:'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',copy:'M8 8h12v13H8zM4 16V3h12',
 chat:'M3 4h18v13H9l-6 4zM7 9h10M7 12h6',email:'M3 5h18v14H3zM3 6l9 7 9-7',voice:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4',
 eye:'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',fix:'M4 16 12 8a5 5 0 0 1 7-5l-4 4 3 3 4-4a6 6 0 0 1-8 6L6 20q-4 2-2-4z',
 focus:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',folder:'M3 5h7l3 3h8v12H3z',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 plus:'M12 4v16M4 12h16',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2'
};
const icon=(name,n=17)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const btn=(act,label,glyph='',cls='',extra='')=>`<button type="button" class="${cls}" data-do="${h(act)}" ${extra}>${glyph?icon(glyph):''}${h(label)}</button>`;
const ib=(act,name,tip,cls='')=>btn(act,'',name,'square '+cls,`title="${h(tip)}" aria-label="${h(tip)}"`);
const option=(id,label,on=false,off=false)=>`<option value="${h(id)}" ${on?'selected':''} ${off?'disabled':''}>${h(label)}</option>`;
const select=(id,items,value,label)=>`<select id="${id}" aria-label="${h(label)}">${items.map(x=>option(x,title(String(x)),x===value)).join('')}</select>`;
const field=(label,markup)=>`<label class="field">${h(label)}${markup}</label>`;
const badge=(state,label)=>`<span class="badge ${state}">${icon(state,15)}${h(label??({pass:'Passed',fail:'Failed',incomplete:'Incomplete'})[state])}</span>`;
const heading=(heading,desc,controls='')=>`<section class="top banner"><div><h1>${h(heading)}</h1><p>${h(desc)}</p></div><div class="row">${controls}</div></section>`;
const panel=(heading,body,cls='')=>`<section class="panel pad ${cls}"><h2>${h(heading)}</h2>${body}</section>`;
const note=t=>`<p class="note">${h(t)}</p>`;
const pairs=items=>`<dl>${items.map(([k,v])=>`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>`;
const on={},change={};
let view='tests',info={registry:[],profiles:[]},current=assets.example,base=null,source='example',caseIndex=1,def=reference,ids=['example'],recent=[],verified=null,focus=false,historyRows=[],imported=[],toastId,pollId;
let busy=false,job,elapsed=0,partialBase=null;
const pages={tests:'Dashboard',agents:'Agents',suite:'Suites',history:'History',records:'Records',sim:'Simulator'};
const local=!!boot;
const webViewer=!local&&assets.web&&/^https?:$/.test(location.protocol);
const hasTutorial=webViewer&&assets.tutorial;
const appDownload='<a class="webLink" href="./Splitsecond-Local.zip" download>Download local app (.zip)</a>';
on.tutorial=()=>{
 if(!hasTutorial)return;
 modal('Splitsecond tutorial · 2 min',`<p>Follow one duplicate refund from the failed test to the fix. The default example goes from 3/14 to 14/14.</p>
 <video controls playsinline preload="metadata" aria-label="Splitsecond walkthrough with English narration and captions" src="./Splitsecond-Tutorial.mp4?v=29ce0b8d"></video>
 <div class="row">${btn('defaultPreset','Open tutorial example','tests','primary')}
 <a class="webLink" href="./Splitsecond-Tutorial.mp4?v=29ce0b8d" download>Download video</a>
 <a class="webLink" href="./Splitsecond-Tutorial.en.srt?v=29ce0b8d" download>Subtitles</a>
 <a class="webLink" href="./Splitsecond-Transcript.txt?v=29ce0b8d" target="_blank" rel="noopener">Transcript</a>
 ${appDownload}</div>`);
 const video=$('modal').querySelector('video');
 video.addEventListener('error',()=>{
  if(!video.isConnected)return;
  video.replaceWith(Object.assign(document.createElement('p'),{textContent:'Playback unavailable. Download the video or read the transcript below.'}));
 },{once:true});
 video.play().catch(()=>{ /* Direct visits may require a tap on the native play control. */ });
};
if(hasTutorial)window.addEventListener('hashchange',()=>{
 if(location.hash==='#tutorial'&&!$('modal').querySelector('video'))on.tutorial();
 else if(location.hash!=='#tutorial'&&$('modal').querySelector('video'))on.dismiss();
});
function say(msg){$('announce').textContent=msg}
function toast(msg){
 clearTimeout(toastId);$('toast').hidden=false;$('toast').textContent=msg;
 toastId=setTimeout(()=>$('toast').hidden=true,4800);
}
function problem(e){
 const msg=e instanceof SyntaxError?'Invalid JSON. Check the selected file.':e.message||'Unable to complete action.';
 if($('modal').open)$('dialogError').textContent=msg;else toast(msg);
}
function modal(label,body){
 pause();
 stopComparison();
 $('modal').innerHTML=`<div class="split"><h2 id="dialogTitle">${h(label)}</h2>${ib('dismiss','close','Close')}</div>${body}<div class="fail" role="alert" id="dialogError"></div>`;
 if(!$('modal').open)$('modal').showModal();
}
on.dismiss=()=>$('modal').close();
$('modal').addEventListener('close',()=>{
 if($('modal').open)return;
 $('modal').querySelector('video')?.pause();
 $('modal').innerHTML='';
 if(hasTutorial&&location.hash==='#tutorial')history.replaceState(null,'',location.pathname+location.search+(view==='home'?'':'#dashboard'));
});
function ask(label,message,act,button){modal(label,note(message)+btn(act,button,'','danger'))}
async function copy(value){
 try{await navigator.clipboard.writeText(value);say('Copied');if($('modal').open)$('dialogError').textContent='Copied';else toast('Copied')}
 catch{modal('Copy manually',`<textarea readonly>${h(value)}</textarea>`);$('modal').querySelector('textarea').select()}
}
function download(name,data,mime='application/json'){
 const a=document.createElement('a');
 a.download=name;a.href=URL.createObjectURL(new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:mime}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function file(accept,fn,max=65536){
 const input=$('file');input.accept=accept;input.value='';
 input.onchange=async()=>{
  const f=input.files[0];if(!f)return;
  try{
   if(f.size>max)throw Error('File exceeds '+(max/1024)+' KiB.');
   await fn(new TextDecoder('utf8',{fatal:true}).decode(await f.arrayBuffer()));
  }catch(e){problem(e)}
 };
 input.click();
}
async function api(action,args={}){
 if(!local)throw Error('Open Start-Splitsecond.cmd for connected tests.');
 let response;
 try{response=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Session':boot},body:JSON.stringify({action,...args})})}
 catch{throw Error('Local runner disconnected. Reopen the launcher and reload the printed address.')}
 if(response.status===403)throw Error('Session expired. Reload the local app.');
 const x=await response.json();if(!response.ok)throw Error(x.error);return x;
}
const navItems=()=>Object.entries(pages);
const projectName=()=>def.name==='Reference'?'Support QA':def.name;
function header(){
 if(view==='home'){$('header').innerHTML=homeHeader();return}
 const brand=webViewer?`<button class="brand homeBack" data-do="go:home" aria-label="Splitsecond home">${wordmark()}</button>`:
  `<div class="brand">${assets.mark.replace('role="img"','aria-hidden="true"')}Splitsecond</div>`;
 $('header').innerHTML=`${brand}
 <nav aria-label="Workspace">${navItems().slice(0,4).map(([k,v])=>btn('go:'+k,v,k==='tests'?'dashboard':'','',view===k?'aria-current="page"':'')).join('')}</nav>
 <div class="row tools">${busy?btn('running','Running','clock','accent'):local?btn('go:agents',verified?.ok?'Ready':'Local app','','connection plain'):btn('go:agents',webViewer?'Run locally':'Offline viewer',webViewer?'plug':'lock','connection plain')}
 ${hasTutorial?btn('tutorial','Watch tutorial','play','plain watch','title="Watch tutorial (2 min)" aria-label="Watch tutorial"'):''}
 ${audioButton()}${ib('workspaceMenu','menu','Workspace menu','plain')}</div>`;
}
on.workspaceMenu=()=>modal('Workspace',`<div class="appMenu">
 ${btn('projects',projectName(),'folder','jump plain','title="Switch project"')}
 ${navItems().map(([k,v])=>btn('go:'+k,v,k,'jump plain'+(view===k?' selected':''))).join('')}
 <hr>${hasTutorial?btn('tutorial','Watch tutorial','play','jump plain'):''}${btn('palette','Quick actions (Ctrl K)','command','jump plain')}
 ${btn('defaultPreset','All channels flawed · 3/14','tests','jump plain')}
 ${btn('teamPreset','Flawed email only · 5/14','agents','jump plain')}
 ${btn('help','Quick start','help','jump plain')}
 ${local?btn('off','Shut down','power','jump plain'):''}</div>`);
function draw(){
 pause();header();document.body.dataset.view=view;
 if(view==='home'){
  $('main').innerHTML=homepage();
  document.title='Splitsecond · Test AI support agents';
  return;
 }
 $('main').innerHTML=({tests:results,agents:connections,suite:suitePage,history:historyPage,records:recordsPage,sim:simPage,running:runningPage})[view]();
 document.title='Splitsecond · '+(pages[view]??'Running');
 if(view==='tests'){
  refreshList();tableRows();highlightTile();const board=document.querySelector('.board');if(board&&step===trace().length)board.scrollLeft=board.scrollWidth;
 }
}
function go(page,fromHistory=false){
 if(webViewer&&!fromHistory&&((view==='home')!==(page==='home'))){
  history.pushState(null,'',location.pathname+location.search+(page==='home'?'':'#dashboard'));
 }
 clearTimeout(toastId);$('toast').hidden=true;
 if(view!==page){if(view==='sim')simCursor=step;if(view==='tests')resultCursor=step;step=page==='sim'?simCursor:resultCursor}
 if(view==='records'&&page!==view)csvReader?.abort();
 on.dismiss();view=page;focus=false;draw();$('main').focus({preventScroll:true});window.scrollTo(0,0);
 if(page==='history')loadHistory().catch(problem);
}
on.go=go;
on.help=()=>modal('Quick start',`<ol><li>${local?'Try the flawed example or connect a trusted decision-only test copy.':'Launch Start-Splitsecond.cmd from Local for a fresh test. This viewer reads saved evidence only.'}</li><li>Select a case title to browse results. Use Explain failure to see which actor acted on an older revision.</li><li>Click an agent or claim to see its events. Use Review fix to inspect a repair. Choose a separate candidate and retest the locked suite. Verify the independent claim still completes.</li></ol>
 <p>Choose Team in Agents to assign or swap adapters. Use the speaker in the header for optional sound cues.</p>
 <h3>Replay shortcuts</h3>${pairs([['Quick actions','Ctrl / ⌘ + K'],['Play / pause','Space'],['Previous / next','←  →'],['Restart','Home'],['Focus replay','F'],['Exit focus','Esc']])}
 <div class="row">${btn('examplePair',current.runId===assets.exampleRetest.runId?'Example baseline':'Example retest','pair')}${btn('sample','Example report','export')}${btn('go:agents','Connect agent','plug','primary')}</div>`);
on.projects=()=>modal('Switch project',note('Each project uses a reviewed suite. Existing evidence keeps its original policy.')+profiles().map((x,i)=>btn('profile:'+i,x.name==='Reference'?'Support QA · Reference':x.name,'folder','wide')).join('')+btn('go:suite','Edit suites','suite','wide'));
on.sample=()=>download('example.json',assets.example);
on.off=()=>ask('Stop local runner?','This cancels active work and closes the loopback listener. Saved evidence remains on disk.','shutdown','Shut down');
on.shutdown=async()=>{await api('shutdown');clearTimeout(pollId);on.dismiss();pause();$('header').innerHTML='';$('main').innerHTML=panel('Runner stopped',note('Close this tab. Start-Splitsecond.cmd opens a new session.'))};
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const [key,...args]=b.dataset.do.split(':');
 try{await on[key](...args)}catch(err){problem(err)}
});
document.addEventListener('change',async e=>{try{await change[e.target.id]?.(e.target)}catch(err){problem(err)}});
document.addEventListener('input',e=>{
 if(e.target.id==='scrub')seek(+e.target.value);
 if(e.target.id==='search')filterCases(e.target.value);
 if(e.target.id==='tableQuery'){tableQuery=e.target.value;refreshTable()}
 if(e.target.id==='find')historyFilter(e.target.value);
 if(e.target.id==='jump')updateActions(e.target.value);
});
async function init(){
 await validateEvidence(assets.example);selectCase(1);
 if(local){
  info=await api('init');job=info.job;
  if(job?.busy){busy=true;go('running');poll();return}
  recent=await api('history');
  const last=recent.find(r=>!r.invalid);
  if(last){
   try{await openRun(last.runId);return}
   catch{
    show(assets.example,'example');
    toast('The latest record could not be opened. Showing the saved example.');
    return;
   }
  }
 }
 if(webViewer&&!['#collision','#dashboard','#tutorial'].includes(location.hash))view='home';
 draw();
 if(webViewer&&location.hash==='#collision')on.guide();
 if(hasTutorial&&location.hash==='#tutorial')on.tutorial();
}
async function startWorkspace(){
 $('main').innerHTML='<p role="status" class="note">Opening Splitsecond and checking saved evidence…</p>';
 try{await init()}
 catch(e){
  $('main').innerHTML=panel('Unable to open the workspace',note(e.message)+btn('retryBoot','Try again','rewind','primary'));
  $('main').focus();
 }
}
on.retryBoot=startWorkspace;
