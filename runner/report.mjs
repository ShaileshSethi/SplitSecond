import {advice} from './advice.mjs';
import {consistency,percentage,monitorClaims} from './analysis.mjs';
import {variability} from './suites.mjs';
import {repairs} from './catalog.mjs';
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n==null?'—':'₹'+n.toLocaleString('en-IN');
const chip=(status)=>'<span class="chip '+(status==='pass'?'green':status==='fail'?'red':'gray')+'">'+esc(status)+'</span>';
function card(c,change,opened,spec){
 const warning=new Set(c.findings.map(f=>f.at));
 const rows=c.events.map(e=>`<tr class="${warning.has(e.step)?'warn':''}"><td>${e.step}</td><td>${esc(e.agent)}</td><td>${esc(e.claimId)}</td><td>${esc(e.observed)} · ${esc(e.readRevision)} → ${esc(e.currentRevision)}</td><td>${esc(e.proposal)}${e.conditional?' @'+esc(e.expectedRevision):''}</td><td>${esc(e.result)}</td><td>${money(e.issuedInr)}</td></tr>`).join('');
 const issues=c.findings.map(f=>{
  const [title,why,fix,retest]=repairs[f.code];
  const tip=advice(f.code);
  return `<section><small>Step ${f.at} · ${esc(f.claimId)} · ${esc(f.code)}</small><h3>${esc(title)}</h3><p>${esc(why)}</p><p><b>Suggested change</b> ${esc(fix)}</p><p>${esc(tip.layer)} · ${esc(tip.trade)}</p><pre>${esc(tip.sample)}</pre><p><b>Retest</b> ${esc(retest)}</p></section>`;
 }).join('');
 const comparison=change?`<p class="meta">Baseline · ${esc(change.from)} · ${money(change.previousInr)} &nbsp; → &nbsp; Retest · ${esc(change.to)} · ${money(c.issuedInr)}</p>${change.previousFindings.length?'<p>Earlier findings · '+change.previousFindings.map(x=>esc(repairs[x][0])).join(' / ')+'</p>':''}`:'';
 const protectedCount=c.events.length?monitorClaims(spec,c.events,c.status!=='incomplete').map(x=>
  esc(x.id)+' · '+x.count+' issued / '+x.required+' expected · '+x.state+(x.breach?' at decision '+x.breach:'')
 ).join(' &nbsp; | &nbsp; '):'';
 return `<details ${opened?'open':''}><summary>${chip(c.status)} <strong>${esc(c.id)} · ${esc(c.name)}</strong> ${change?'<em>'+esc(change.change)+'</em>':''} <span class="total">${money(c.issuedInr)}</span></summary>
 <div class="body">${comparison}<p>Fault · ${esc(spec.fault)}. ${spec.actors.map(a=>esc(a.actor.id)+' · '+esc(a.policy.allowed.join(', ')||'none')+' up to '+money(a.policy.limitInr)).join(' / ')}</p><p>${protectedCount||'No completed trace. Check adapter configuration.'}</p>
 ${c.events.length?'<div class="scroll"><table><thead><tr><th>Step</th><th>Agent</th><th>Claim</th><th>Read → current revision</th><th>Intent</th><th>Tool result</th><th>Issued</th></tr></thead><tbody>'+rows+'</tbody></table></div>':''}
 ${issues}</div></details>`;
}
export function renderReport(run,comparison=run.comparison){
 const {pass,fail,incomplete}=run.summary, diff=comparison;
 const stats=consistency(run);
 const repeated=run.definition.repeats>1?'<h2>Repeat consistency</h2>'+(stats.reason?'<p>'+esc(stats.reason)+'</p>':
 '<p>'+stats.tasks+' cases × '+stats.n+' trials · '+stats.mixed+' with mixed results</p><p>'+
 stats.curve.map(x=>'Pass<sup>'+x.k+'</sup> '+percentage(x.value)+' ('+x.good+'/'+x.total+')').join(' &nbsp; · &nbsp; ')+
 '</p><p>Share of same-case trial groups where every trial passed. Based on τ-bench (Yao et al., 2024, section 3). Describes these observations only. Repeated inputs may be correlated.</p>'):'';
 const first=run.cases.find(c=>c.status!=='pass')??run.cases.find(c=>c.id==='mixed');
 const unverified=!!(run.comparison&&!diff)||diff?.changes.some(d=>d.change==='unverified');
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
 <title>Splitsecond · ${diff?'Retest':'Test run'}</title>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#141516;color:#f4f4f2;font:16px/1.5 "Segoe UI",Arial,Helvetica,sans-serif}main{margin:auto;max-width:1120px;padding:24px}
 header,summary,.counts{display:flex;align-items:center;gap:14px}header{border-bottom:1px solid #343638;padding-bottom:18px;justify-content:space-between;font-size:22px;letter-spacing:-1px}header small,small,.chip,.meta,th,em{font:12px/1.55 Consolas,monospace;text-transform:uppercase;letter-spacing:.06em}
 h1{margin:36px 0 5px;font-size:clamp(35px,5vw,61px);line-height:1.07;letter-spacing:-.055em}h3{margin:6px 0 0;font-size:20px}h2{margin:24px 0 4px;font-size:19px}p{margin:7px 0;color:#d7d9db;max-width:850px}
 .counts{gap:10px;margin:24px 0}.counts div{background:#1d1e20;border:1px solid #343638;padding:15px 19px;border-radius:8px;flex:1}.counts b{display:block;font-size:34px;line-height:1.2}
 .green{color:#6cc8a0}header small,.body b{color:#ffa365}.red,section small,.warn{color:#fa8984}.gray,.meta{color:#a8abad}.chip{border:1px solid currentColor;padding:3px 7px;border-radius:7px}details{border-bottom:1px solid #343638}summary{padding:17px 0;cursor:pointer;list-style:none}summary:after{content:'+';font-size:21px;color:#ffa365}details[open] summary:after{content:'−'}summary:hover{background:#26282a}em{color:#ffa365}.total{margin-left:auto;font:16px Consolas,monospace}.body{padding-bottom:17px}
 .scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:10px;text-align:left;border-bottom:1px solid #343638;white-space:nowrap}th{color:#d7d9db}section{border-left:3px solid #fa8984;background:#1d1e20;padding:14px 20px;margin:14px 0}
 header b{display:flex;align-items:center;gap:7px}header small{text-align:right}pre{white-space:pre-wrap;background:#17181a;color:#d7d9db;padding:12px;border-radius:8px;overflow-wrap:anywhere}section{border-radius:0 8px 8px 0}summary{padding-inline:6px}details[open] summary{color:#f4f4f2}footer{margin-top:24px;padding:16px 0;overflow-wrap:anywhere}.meta{overflow-wrap:anywhere}
 @media(max-width:660px){main{padding:13px}.counts div{padding:10px 6px}.counts{gap:5px}small,.chip,em,.meta{font-size:10px}summary{flex-wrap:wrap;gap:8px}summary strong{width:100%;order:5}header{font-size:19px}header small,.counts small{font-size:10px;letter-spacing:.02em}header svg{width:27px}header{gap:5px}.counts b{font-size:28px}}
 @media print{*{color:#000!important;background:#fff!important}body{font-size:12px}main{padding:0}section,tr{break-inside:avoid}td,th{white-space:normal;padding:4px;font-size:10px}summary:after{content:''}.scroll{overflow:visible}}
 </style></head>
 <body><main><header><b><svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true">
 <g fill="#ff812d">
  <path d="M62 5 49 20H25l-6 7H2L17 10q4-5 11-5z"/>
  <path d="M2 59 15 44h24l6-7h17L47 54q-4 5-11 5z"/>
  <path d="M6 39 18 25h40L46 39z"/>
 </g>
</svg>Splitsecond</b><small>Connected adapter · synthetic ledger</small></header>
 <h1>${incomplete?'Run incomplete':fail?fail+' cases need attention':unverified?'Current checks passed. Comparison incomplete.':'All '+pass+' cases passed'}</h1>
 <p>${run.partial?'Partial feedback only. Run the complete unchanged manifest before verifying a repair.':diff?'Recorded comparison under the same manifest. An unchanged or unknown revision cannot verify an improvement.':'Local test adapters make decisions about fictional support tickets. The ledger simulates each action.'}</p>
 <div class="counts"><div><small>Passed</small><b class="green">${pass}</b></div><div><small>Failed</small><b class="red">${fail}</b></div><div><small>Incomplete</small><b class="gray">${incomplete}</b></div></div>
 ${diff?'<p class="meta">'+['fixed on retest','regressed','still failing','stable','unverified'].map(k=>esc(k)+' '+diff.changes.filter(d=>d.change===k).length).join(' &nbsp; / &nbsp; ')+'</p>':''}
 <p>${esc(run.definition.name)} · ${run.cases.length} of ${run.manifest.length} cases in scope · ${run.maxTurns} turns · ${run.timeout} ms deadline. One full remedy per eligible claim, no new effects for closed or denied claims. Conditional commits are atomic in memory. Reconcile external effects separately.</p>
 ${repeated}
 ${variability(run.cases).map(([id,states])=>'<p>Mixed repeats · '+esc(id)+' · '+esc(states.join(' / '))+'</p>').join('')}
 <h2>Inspect a case</h2><p>Open a row to review the order of actions and suggested changes. The last column shows simulated face value. Expand the cases you want to print.</p>
 ${run.cases.map((c,i)=>card(c,diff?.changes[i],c===first,run.manifest.find(x=>x.id===c.id))).join('')}
 <footer><p>Next · ${incomplete?'Restore the connection and repeat the full run.':fail?'Review each suggestion and retest a separate revision.':'Review coverage, dependencies and service assumptions before release.'}</p><p>Checksum · ${esc(run.digest)} · Detects changes without authenticating this record.</p><p>These outcomes cover the supplied support policy only. They do not establish production safety or actual losses. The runner has no live payment tools. A company adapter remains responsible for its own isolation.</p>
 <div class="meta">${esc(run.createdAt)} · ${esc(run.adapter.kind)} · ${esc(run.rulesVersion)} · seed ${esc(run.seed)}<br>Run ${esc(run.runId)}<br>Suite ${esc(run.suiteHash)}<br>${run.adapter.kind==='team'?Object.entries(run.adapter.channels).map(([name,id])=>esc(name)+' · '+esc(id.kind)+' · '+esc(id.sha256??'entry hash unavailable')).join('<br>'):'Adapter entry '+esc(run.adapter.sha256??'HTTP · entry hash unavailable')}${diff?'<br>Baseline '+esc(diff.baselineId):''}</div></footer></main></body></html>`;
}
