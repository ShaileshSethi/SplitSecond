const el=id=>document.getElementById(id), cash=n=>'₹'+(n*2000).toLocaleString('en-IN');
const icons=['<path d="M3 4h18v13H9l-6 4z"/><path d="M7 9h10M7 12h6"/>','<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="m3 6 9 7 9-7"/>','<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'];
let n=2,lock=false,orders,results,trained,selected,cursor,timer=null;
function stop(){clearInterval(timer);timer=null}
function choose(i){
 stop();selected=i;cursor=2*n;
 const run=results[i];
 el('kind').textContent=run.seq.join('')===trained.join('')?'Learned replay':'Selected replay';
 el('scenario').textContent='Order #4821  /  Run '+String(i+1).padStart(2,'0');
 el('steps').innerHTML=run.rows.map((r,j)=>{
   const a=agents[r.i];return '<button class="step" data-index="'+j+'"><span class="icon" style="color:'+a.tone+'"><svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+icons[r.i]+'</svg></span><span><span class="idx" style="color:'+a.tone+'">'+a.name+' · '+(r.read?'check':'act')+'</span><span class="op">'+r.label+'</span></span><span class="val '+(r.reward?'bad':r.commits||r.denied?'ok':'tiny')+'">'+(r.commits?'+₹2,000':r.read?'—':'₹0')+'</span></button>';
 }).join('');
 document.querySelectorAll('.step').forEach((b,j)=>b.onclick=()=>{stop();cursor=j+1;update()});
 document.querySelectorAll('.tile').forEach((b,j)=>b.setAttribute('aria-current',i===j?'true':'false'));
 update()
}
function update(){
 const run=results[selected], current=cursor?run.rows[cursor-1].s.issued:0, done=cursor===2*n;
 el('money').textContent=cash(current);
 el('money').className='total '+(current>1?'bad':current?'ok':'');
 el('moneydesc').textContent='₹2,000 order  ·  '+(current>1?cash(current-1)+' above limit':current?'Full value covered':'No resolution yet');
 el('status').textContent=current>1?'Duplicate':done?'Within policy':cursor?'In progress':'Ready';
 el('status').className='badge'+(current>1?' bad':'');
 el('scrub').max=2*n;el('scrub').value=cursor;
 el('position').textContent=cursor+' / '+2*n;
 el('play').textContent=timer?'Ⅱ  Pause':done?'↻  Replay':'▶  Play';
 document.querySelectorAll('.step').forEach((b,j)=>b.classList.toggle('off',j>=cursor));
}
function draw(keep=false) {
 stop();el('two').setAttribute('aria-pressed',n===2);el('three').setAttribute('aria-pressed',n===3);
 el('guard').setAttribute('aria-checked',lock);
 el('title').textContent=(n===2?'Two':'Three')+' agents. One claim.';
 el('intro').textContent=n===2?'A customer asks for help in chat and by email. Both agents see the same ₹2,000 order as unresolved. What happens if they act at the same time?':'The customer also calls for a replacement. Three support agents can each offer the full value of one ₹2,000 order. Which sequence costs the most?';
 orders=allOrders(n);results=orders.map(seq=>evaluate(seq,n,lock));trained=learn(n);
 const fails=results.filter(x=>x.extra>0).length;
 el('failure').textContent=fails+' of '+results.length+' fail';
 el('failure').className='count '+(fails?'bad':'ok');
 el('grid').className=n===3?'many':'';
 el('grid').innerHTML=results.map((r,i)=>{
  const desc='Run '+(i+1)+'. '+r.seq.map(j=>agents[j].name).join(' → ')+'. '+cash(r.count)+' issued.';
  return '<button class="tile '+(r.extra?'fail':'')+'" aria-label="'+desc+'" title="'+desc+'">'+(n===2?r.seq.map(j=>agents[j].key).join(''):'')+'</button>';
 }).join('');
 document.querySelectorAll('.tile').forEach((b,i)=>b.onclick=()=>choose(i));
 el('explain').textContent=lock?'The first agent to act closes this claim in the same step. Later attempts are blocked, even if their earlier check saw an open claim.':n===2?'C means chat. E means email. Each channel checks the claim first and acts on its second turn. If both check before either acts, both issue compensation.':'Each tile is one possible order of actions. The × marks at least two resolutions. Pick a tile to see who acted first.';
 choose(keep?selected:orders.findIndex(a=>a.join('')===trained.join('')))
}
el('two').onclick=()=>{n=2;draw()};el('three').onclick=()=>{n=3;draw()};
el('guard').onclick=()=>{lock=!lock;draw(true)};
el('learn').onclick=()=>choose(orders.findIndex(a=>a.join('')===trained.join('')));
el('scrub').oninput=e=>{stop();cursor=+e.target.value;update()};
el('play').onclick=()=>{
 if(timer){stop();update();return}
 if(cursor===2*n)cursor=0;
 timer=setInterval(()=>{cursor++;if(cursor>=2*n)stop();update()},800);update();
};
el('save').onclick=()=>{
 const seq=results[selected].seq;
 function ledger(guard){const r=evaluate(seq,n,guard);return {issued_INR:r.count*2000,violates_policy:r.extra>0,steps:r.rows.map(o=>({channel:agents[o.i].name,event:o.label,value_INR:o.commits?2000:0}))}}
 const obj={dataset:'synthetic',model:'check then act, one resolution per claim',order:4821,claim_id:'C-4821',value_INR:2000,channels:agents.slice(0,n).map(a=>({name:a.name,action:a.task})),schedule:seq.map(i=>agents[i].name),without_shared_rule:ledger(false),with_shared_rule:ledger(true)};
 const a=document.createElement('a');a.download='Splitsecond-case-'+(selected+1)+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
};
draw();
