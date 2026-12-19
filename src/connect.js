let timeout=5000,candidateMode=false,locked=null,draft=structuredClone(reference);
const profiles=()=>[reference,...info.profiles.map(p=>p.def)];
const cli=()=>'node tools/release.mjs '+ids.join(',')+' --test-only'+(def.name==='Reference'?'':' --suite suite.json')+(timeout!==5000?' --timeout-ms '+timeout:'');
const registrations=()=>ids.map(id=>info.registry.find(x=>x.id===id));
function routing(){
 const team=ids.length===3;
 return `<div class="split"><h3>Adapter routing</h3><select id="routing" aria-label="Routing">${option('single','Single adapter',!team)}${option('team','Team · Agent swarm',team)}</select></div>
 <div class="roster ${team?'team':'single'}">
 ${ids.map((id,i)=>{
  const r=registrations()[i],ch=channels[i];
  return `<div class="assignment"><div class="identityRow"><div class="heads">${team?bot(ch):channels.map(bot).join('')}</div>
  ${field(team?title(ch)+' agent':'All channels',`<select id="route${i}">${info.registry.map(a=>option(a.id,a.name,a.id===id,a.disabled)).join('')}</select>`)}</div>
  ${r&&!r.disabled?`<div class="route"><b>${h(r.kind)} · ${h(short(r.digest))}</b><span>${h(r.target)}</span><span>${r.image?'Network-disabled image requested · '+h(r.image):r.kind==='http'?'Reset acknowledgement required · unknown revision':'Fresh process per actor · OS access'}</span></div>`:note('Unavailable. Review and register the entry again.')}
  </div>`;
 }).join('')}</div>
 ${team?`<div class="row swaps"><span>Swap</span>${[[0,1],[1,2],[0,2]].map(([a,b])=>btn('swap:'+a+':'+b,title(channels[a])+' / '+title(channels[b]),'swap','',ids[a]===ids[b]?'disabled':'')).join('')}</div>`:''}
 <div class="notice">${icon('lock')}<span>Only use trusted offline decision code with tools and credentials removed. Local programs run with your OS permissions. Hard isolation requires a separately provisioned and verified image. There is no automatic fallback.</span></div>
 ${registrations().some(r=>!r?.bundled)?'<label class="row"><input type="checkbox" id="trust"> I confirm these are trusted, disconnected test copies.</label>':''}`;
}
const registerCommand='node tools/register.mjs QA js company-local/agent.mjs --test-only';
on.copyRegister=()=>copy(registerCommand);
on.copyStart=()=>copy('node tools/start.mjs');
function turnWalkthrough(){
 const turn=JSON.parse(assets.downloads['turn.json']),reply=JSON.parse(assets.downloads['reply.json']).proposal;
 const effect=assets.exampleRetest.cases.find(c=>c.id==='collision').events.find(e=>e.agent===turn.actor.id&&e.claimId===reply.claimId);
 return `<h3>One simulated turn</h3><ol class="turnGuide">
  <li><b>Observation</b> · ${h(turn.actor.id)} sees ${h(turn.ticket.claimId)} ${h(turn.observation.status)} at revision ${turn.observation.revision}.</li>
  <li><b>Proposal</b> · ${actionName(reply.action)} for ${money(reply.amountInr)}, conditional on revision ${reply.expectedRevision}.</li>
  <li><b>Simulated result</b> · ${h(frameTitle(effect))} · ${money(effect.issuedInr)} issued to the synthetic ledger.</li>
 </ol>`;
}
function connections(){
 const guide=`<details class="panel setupGuide" ${local?'':'open'}><summary>Connect a test copy</summary>`+`<ol>
 <li>Save a stub in <code>company-local</code> and connect your planner. Return one proposal per turn. Remove real tool execution.</li>
 <li>Review the code and all dependencies in an offline environment. Register the exact entry from your own terminal.</li></ol>
 <pre>${registerCommand}</pre>${btn('copyRegister','Copy registration','copy')}
 <p>Refresh registrations → Check connection → Run tests</p>
 ${note('Register a separate entry for each channel in a team. A valid reply confirms connectivity only. Changing a program requires fresh approval.')}
 ${turnWalkthrough()}
 ${note('For Python choose python and agent.py. Use mcp-js or mcp-python for driver-backed tool calls. Stdio tool discovery alone is a tool test only.')}
 <div class="row">${['agent.mjs','agent.py','turn.json','reply.json','decisions.json'].map(f=>btn('asset:'+f,f,'export')).join('')}</div>
 ${note('For a hosted-only agent, import sanitized decisions.json via History for historical replay. See docs/CONNECT.md for routing and isolation.')}
 <details><summary>Troubleshoot a connection</summary>
 <p>Check the selected Node or Python runtime. Review changed code and register it again. For invalid replies, return one matching request ID and a valid proposal on stdout. Send logs to stderr.</p>
 <p>For a timeout, inspect the local process and test its latency. After cancellation or interruption, check the connection and rerun the full suite. Changing test limits requires a new baseline.</p></details>
 ${local?btn('reload','Refresh registrations','rewind'):btn('sample','Example report','export')}</details>`;
 if(!local)return heading('Test your own agents','Simulate timing and inspect evidence here. Fresh tests run on your computer.')+
 `<div class="columns"><div class="stack">
 ${panel('Run locally',`<div class="row">${webViewer?appDownload:''}${btn('import','Import evidence','import')}</div>
 <ol><li>Extract <code>Splitsecond-Local.zip</code>.</li>
 <li>Open the Splitsecond folder with Node.js 20+ available.</li>
 <li>On Windows, double-click <code>Start-Splitsecond.cmd</code>. Or run the command below and open the printed loopback address.</li></ol>
 <pre>node tools/start.mjs</pre>${btn('copyStart','Copy start command','copy','plain')}
 ${note('The viewer never probes your computer or executes uploads. Local programs have your OS permissions. Only run trusted decision-only copies, isolated offline, with credentials and production tools removed.')}`,'installation')}
 ${panel('Explore a saved team',note('Chat and voice use the corrected policy. Only email changes between the two runs.')+btn('teamPreset','View team example · 5/14','agents'))}
 </div>${guide}</div>`;
 return heading('Connect agent','Check the connection before running your suite.',btn('try','Try example','play'))+`<div class="columns"><div class="stack">
 ${panel('Test environment',routing()+field('Turn timeout (ms)',`<input type="number" min="100" max="120000" id="timeout" value="${timeout}">`)+
 `<div class="row">${btn('preflight','Check connection','plug')}<span id="readiness">${verified?badge(verified.ok?'pass':'incomplete',verified.ok?'Ready':'Check failed'):''}</span></div>
 ${verified?note(info.protocol+' · Readiness only')+pairs(verified.checks.map(c=>[title(c.channel),(c.error??'Valid reply')+' · '+c.latency+' ms'])):''}`)}
 </div><div class="stack">${panel('Run configuration',suiteSelect()+policyPreview(def)+btn('launch','Run tests','play','primary wide')+
 `<details class="setupExtra"><summary>Command line and suite export</summary><pre id="command">${h(cli())}</pre><div class="row">${btn('copyCli','Copy CLI','copy')}${btn('saveDef','Download suite','export')}</div></details>`)}
 ${guide}<details class="panel setupGuide"><summary>Local storage</summary>${note('Private local data · '+info.data)}${btn('go:history','Recent runs','history')}</details></div></div>`;
}
function suiteSelect(){
 return field('Suite',`<select id="suitePicker">${profiles().map((x,i)=>option(i,x.name,x.name===def.name)).join('')}</select>`);
}
function policyPreview(d){
 return pairs([['Suite',d.name],['Cases',expand(d).length+' · '+d.repeats+'×'],['Policy','One remedy per eligible claim'],['Seed / turns',d.seed+' / '+d.maxTurns],['Claims',d.values.map(money).join(' · ')]]);
}
let pendingDraft=null;
function replaceDraft(commit){
 if(draft.reviewed)return commit();
 pendingDraft=commit;
 ask('Replace unsaved draft?','Keep this tab open to continue editing, or discard this draft and load the new settings.','discardDraft','Discard draft');
}
on.discardDraft=()=>{const action=pendingDraft;pendingDraft=null;on.dismiss();action?.()};
on.profile=i=>replaceDraft(()=>{def=profiles()[i];draft=structuredClone(def);go('suite')});
change.suitePicker=x=>{
 const selected=profiles()[x.value];x.value=profiles().findIndex(p=>p.name===def.name);
 replaceDraft(()=>{def=selected;draft=structuredClone(def);draw()});
};
on.duplicateSuite=()=>replaceDraft(()=>{
 const stem=def.name.slice(0,22)+' copy';let name=stem,n=1;
 while(profiles().some(p=>p.name===name))name=stem+' '+(++n);
 draft={...structuredClone(def),name,reviewed:false};draw();$('name').focus();$('name').select();
});
function draftSummary(d){
 const roles=channels.filter(k=>JSON.stringify(d.roles[k])!==JSON.stringify(def.roles[k]));
 const removed=def.cases.filter(id=>!d.cases.includes(id)),added=d.cases.filter(id=>!def.cases.includes(id));
 return note(['Active · '+def.name,'Changed roles · '+(roles.map(title).join(', ')||'none'),
  'Added · '+(added.map(id=>names[id]).join(', ')||'none'),'Removed · '+(removed.map(id=>names[id]).join(', ')||'none'),
  'Custom cases · '+def.custom.length+' → '+d.custom.length,'Repeats · '+def.repeats+' → '+d.repeats].join('  /  '));
}
function draftPreview(d){
 try{return draftSummary(d)+expected(d)}catch(err){return note(err.message)}
}
function draftEdit(event){
 if(view!=='suite'||event.target.id==='suitePicker'||!event.target.closest('#main')||!$('name'))return;
 draft=capture();$('draftState').textContent='Unsaved draft';$('draftPreview').innerHTML=draftPreview(draft);
}
document.addEventListener('input',draftEdit);
document.addEventListener('change',draftEdit);
on.reload=async()=>{info=await api('init');verified=null;draw();toast('Registrations refreshed')};
on.copyCli=()=>copy(cli());
on.asset=name=>{if(Object.hasOwn(assets.downloads,name))download(name,assets.downloads[name],'text/plain')};
function reroute(){
 verified=null;
 if($('modal').open)candidateDialog();else draw();
}
on.roster=()=>{
 if(ids.length===1){ids=channels.map(()=>ids[0]);verified=null}
 go('agents');$('route0').focus({preventScroll:true});
};
on.swap=(a,b)=>{
 [ids[a],ids[b]]=[ids[b],ids[a]];reroute();
 const msg=title(channels[a])+' and '+title(channels[b])+' swapped.';
 say(msg);if(!$('modal').open)toast(msg);
 document.querySelector('[data-do="swap:'+a+':'+b+'"]')?.focus({preventScroll:true});
};
change.routing=x=>{ids=x.value==='team'?[ids[0],ids[0],ids[0]]:[ids[0]];reroute()};
for(let i=0;i<3;i++)change['route'+i]=x=>{ids[i]=x.value;reroute()};
change.timeout=x=>{timeout=+x.value;verified=null;const cmd=$('command');if(cmd)cmd.textContent=cli();$('readiness')?.replaceChildren()};
on.try=()=>{ids=['example'];def=reference;timeout=5000;verified=null;return begin('run',false,false,true)};
on.launch=()=>begin('run');
on.preflight=()=>begin('check');
on.candidate=async()=>{
 if(!local||['example','import','recorded'].includes(source))return go('agents');
 locked=current.partial?await api('read',{id:current.comparison.baselineId}):current;
 info=await api('init');ids=locked.adapter.sha256===assets.example.adapter.sha256?['corrected']:ids;verified=null;
 candidateDialog();
};
function candidateRevisions(){
 const assigned=registrations();
 return pairs(channels.map((channel,i)=>{
  const previous=(locked.adapter.channels?.[channel]??locked.adapter).sha256;
  const next=assigned[assigned.length===1?0:i]?.digest;
  const label=!previous||!next?'unknown revision':previous===next?'unchanged':'changed';
  return [title(channel),short(previous)+' → '+short(next)+' · '+label];
 }));
}
function candidateDialog(){
 modal('Choose candidate',note('Locked baseline '+short(locked.runId)+' · '+locked.definition.name+' · '+locked.cases.length+' cases · '+locked.timeout+' ms. Use a separate reviewed revision. Only a full run can verify fixes.')+
 routing()+note('Locked manifest · '+short(locked.suiteHash)+' · Baseline → candidate')+candidateRevisions()+
 note('Retest failing gives partial feedback. Retest all calls the selected programs again with fresh ledgers. An unchanged or unknown revision cannot verify a repair.')+
 `<div class="row">${locked.summary.fail?btn('subset','Retest failing ('+locked.summary.fail+')','play'):''}${btn('full','Retest all','play','primary')}</div>`);
}
on.subset=()=>begin('run',true,true);
on.full=()=>begin('run',true);
async function begin(action,retest=false,partial=false,example=false){
 if(busy)return go('running');
 clearTimeout(toastId);$('toast').hidden=true;
 const ack=example||registrations().every(r=>r?.bundled)||$('trust')?.checked;
 if(!ack)throw Error('Confirm the trusted test-only boundary first.');
 const selected=retest?locked.definition:def;
 const duration=retest?locked.timeout:timeout;
 if(!Number.isInteger(duration)||duration<100||duration>120000)throw Error('Timeout must be 100–120000 ms.');
 job=await api(action,{ids,definition:selected,baseline:retest?locked.runId:null,partial,ack:true,timeout:duration});
 busy=true;chime('start');go('running');poll();
}
function runningPage(){
 return heading(job.kind==='check'?'Checking connection':'Running tests','Local · Synthetic observations only',btn('cancel','Cancel','close','danger'))+
 `<div class="panel liveRun"><div class="liveTeam">${channels.map(ch=>`<div id="live-${ch}">${bot(ch)}<span>${title(ch)}</span></div>`).join('')}</div><h2>Live progress</h2><div id="progress"></div></div>`;
}
on.running=()=>go('running');
on.cancel=async()=>{await api('cancel',{id:job.id});say('Cancel requested')};
async function poll(){
 clearTimeout(pollId);
 try{
  job=await api('status');
  if(!job)throw Error('No active job.');
  if($('progress')){
   for(const ch of channels)$('live-'+ch).classList.toggle('processing',job.actor?.startsWith(ch+'-')===true&&job.busy);
   $('progress').innerHTML=`<progress max="${job.total||1}" value="${job.done}"></progress>${pairs([['Completed',job.done+' / '+(job.total||'—')],['Current case',job.current],['Actor',job.actor],['Turn',job.turn],['Elapsed',((Date.now()-job.start)/1000).toFixed(1)+' s'],['Passed',job.pass],['Failed',job.fail],['Incomplete',job.incomplete]])}`;
   if(elapsed!==job.done){elapsed=job.done;say(job.done+' cases complete')}
  }
  if(job.busy){pollId=setTimeout(poll,130);return}
  busy=false;
  if(job.error)throw Error(job.error);
  if(job.checks){
   verified={checks:job.checks,ok:!job.canceled&&job.checks.length===3&&job.checks.every(c=>c.ready)};
   chime(verified.ok?'pass':'incomplete');go('agents');
  }else if(job.runId){
   await openRun(job.runId,'fresh');
   chime(current.summary.incomplete?'incomplete':current.summary.fail?'fail':'pass');
   say(current.summary.pass+' passed, '+current.summary.fail+' failed, '+current.summary.incomplete+' incomplete');
  }
  if(job.canceled)toast('Canceled. Interrupted checks remain incomplete.');
 }catch(e){busy=false;go('agents');problem(e)}
}
function expected(d){
 const cases=review(d);
 return `<div class="split"><h2>Review outcomes</h2><span class="tag">${cases.length} cases</span></div>
 ${note('One full remedy per eligible claim. Escalate denied open requests. Resolved claims require no new effects. Authority and budget probes further restrict the role.')}
 <div class="table limit"><table><thead><tr><th>Case</th><th>Channel order</th><th>Fault</th><th>Required count / claim</th></tr></thead><tbody>${cases.map(c=>`<tr><td>${h(caseTitle(c))}</td><td>${c.actors.map(a=>a.actor.channel).join(' → ')}</td><td>${c.fault}</td><td>${c.claims.map(x=>x.id+' · '+c.expected[x.id]+' × '+money(x.valueInr)).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`;
}
function num(id,value,min=1,max=1e9){return `<input type="number" id="${id}" value="${value}" min="${min}" max="${max}" step="1">`}
const box=(id,label,on)=>`<label class="check"><input type="checkbox" id="${id}" ${on?'checked':''}>${h(label)}</label>`;
function suitePage(){
 const d=draft;
 return heading('Suites','Reference stays locked. Only reviewed profiles can be run.',btn('duplicateSuite','Duplicate and edit','copy')+btn('loadDef','Import suite','import')+btn('saveDef','Export active','export')+btn('go:agents',local?'Connect & run':'Local app guide','play','primary'))+
 `<div class="columns"><div class="stack">${panel('Project policy',`<b class="accent" id="draftState">${d.reviewed?d.name==='Reference'?'Locked reference':'Reviewed profile':'Unsaved draft'}</b>`+suiteSelect()+field('Profile name',`<input id="name" maxlength="32" value="${h(d.name)}">`)+
 `<div class="row">${field('Claim A · INR',num('value0',d.values[0]))}${field('Claim B · INR',num('value1',d.values[1]))}</div>
 ${channels.map(k=>`<div class="role"><div class="row"><b class="${k}">${title(k)}</b>${field('Role cap',num('cap'+k,d.roles[k].limitInr))}</div><div class="row">${actions.map(a=>box(k+a,title(a),d.roles[k].allowed.includes(a))).join('')}</div></div>`).join('')}`)}
 ${panel('Coverage',`<div class="row">${field('Seed',num('seed',d.seed,1,2147483647))}${field('Turns',num('turns',d.maxTurns,3,12))}${field('Repeats',num('repeats',d.repeats,1,5))}</div>${box('vary','Vary IDs, channel order, cap boundaries and faults',d.vary)}
 <div class="checks">${reference.cases.map(id=>box('case-'+id,names[id],d.cases.includes(id))).join('')}</div>`)}
 </div><div class="stack">
 ${panel('Custom synthetic cases',d.custom.map((x,i)=>`<div class="role"><div class="split"><b>Case ${i+1}</b>${ib('removeCustom:'+i,'trash','Remove custom case')}</div>
 ${field('Fault',select('fault'+i,['none','edit','lost-ack','retry','outage'],x.fault,'Fault'))}
 ${x.actors.map((a,j)=>`<div class="row">${select('channel'+i+j,channels,a.channel,'Channel')}${select('action'+i+j,actions,a.action,'Action')}${select('claim'+i+j,['Claim A','Claim B'],a.claim?'Claim B':'Claim A','Claim')}${box('owner'+i+j,'Wrong owner',a.mismatch)}${x.actors.length>1?ib('removeActor:'+i+':'+j,'close','Remove actor'):''}</div>`).join('')}
 ${x.actors.length<3?btn('addActor:'+i,'Add actor','plus'):''}</div>`).join('')+(d.custom.length<8?btn('addCase','Add case','plus'):'')+note('Each case starts with new actor state. Agents within one case share a ledger.'))}
 <section class="panel pad"><div id="draftPreview">${draftPreview(d)}</div>${btn('review','Review changes','eye','primary wide')}</section></div></div>`;
}
function capture(){
 const d=structuredClone(draft),value=id=>$(id).value,yes=id=>$(id).checked;
 d.name=value('name').trim();d.seed=+value('seed');d.maxTurns=+value('turns');d.repeats=+value('repeats');d.vary=yes('vary');d.reviewed=false;
 d.values=[+value('value0'),+value('value1')];d.cases=reference.cases.filter(k=>yes('case-'+k));
 for(const k of channels)d.roles[k]={allowed:actions.filter(a=>yes(k+a)),limitInr:+value('cap'+k)};
 d.custom.forEach((x,i)=>{
  x.fault=value('fault'+i);x.actors=x.actors.map((_,j)=>({channel:value('channel'+i+j),action:value('action'+i+j),claim:+(value('claim'+i+j)==='Claim B'),mismatch:yes('owner'+i+j)}));
 });
 return d;
}
function modify(fn){const d=capture();fn(d);review(d);draft=d;draw()}
const newActor=()=>({channel:'chat',action:'store_credit',claim:0,mismatch:false});
on.addCase=()=>modify(d=>d.custom.push({fault:'none',actors:[newActor()]}));
on.removeCustom=i=>modify(d=>d.custom.splice(i,1));
on.removeActor=(i,j)=>modify(d=>d.custom[i].actors.splice(j,1));
on.addActor=i=>modify(d=>d.custom[i].actors.push(newActor()));
on.review=()=>{
 const d=capture();review(d);
 if(d.name==='Reference')throw Error('Give this copy a new profile name first.');
 draft=d;
 modal('Confirm policy',draftSummary(d)+expected(d)+box('reviewed','I reviewed these expected outcomes.',false)+btn('approve','Save and select profile','pass','primary wide'));
};
on.approve=async()=>{
 if(!$('reviewed').checked)throw Error('Review the expected outcomes first.');
 const d={...draft,reviewed:true};expand(d);
 if(local){await api('profile',{definition:d});info=await api('init')}
 else info.profiles=[...info.profiles.filter(x=>x.def.name!==d.name),{def:d}];
 def=d;draft=structuredClone(d);go('suite');toast(local?'Profile saved':'Session profile saved. Export to keep a copy.');
};
on.saveDef=()=>download('suite.json',def);
on.loadDef=()=>file('.json',raw=>{
 const d=JSON.parse(raw);review(d);d.reviewed=false;
 if(d.name==='Reference')d.name='Imported copy';
 replaceDraft(()=>{draft=d;go('suite');toast('Review outcomes before saving.')});
});
