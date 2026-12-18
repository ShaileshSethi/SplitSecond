// These are simulated state machines. There is no transaction or network integration.
// State per agent: 0 = new, 1 = saw open, 2 = saw closed, 3 = finished.
const agents=[
  {name:'Chat', key:'C', task:'Store credit', event:'Issues store credit', tone:'#ab9cff'},
  {name:'Email',key:'E', task:'Card refund', event:'Refunds the card',tone:'#74ceff'},
  {name:'Voice',key:'V',task:'Replacement',event:'Sends a replacement',tone:'#ffca76'}
];
const start=n=>({agents:Array(n).fill(0), issued:0});
function choices(s) {return s.agents.flatMap((v,i)=>v<3?[i]:[])}
function step(s,i,lock) {
 const a=s.agents.slice(), prev=a[i], read=prev===0, stopped=prev===2, denied=prev===1 && lock && s.issued>0;
 if(prev===3) throw Error('Invalid schedule');
 const commits=prev===1 && !denied;
 a[i]=read?(s.issued?2:1):3;
 const issued=s.issued+Number(commits);
 const label=read?(s.issued?'Sees claim closed':'Sees claim open'):stopped?'Skips closed claim':denied?'Blocked by shared rule':agents[i].event;
 return {s:{agents:a,issued},reward:Number(commits&&s.issued>0),label,commits,denied,read};
}
function evaluate(seq,n,lock) {
 let s=start(n);
 const rows=seq.map(i=>{const r=step(s,i,lock);s=r.s;return {i,...r}});
 return {seq,rows,count:s.issued,extra:s.issued-1};
}
function allOrders(n) {
 const result=[], counts=Array(n).fill(0);
 function visit(seq) {
   if(seq.length===2*n){result.push(seq);return}
   for(let i=0;i<n;i++) if(counts[i]<2){counts[i]++;visit([...seq,i]);counts[i]--}
 }
 visit([]);return result;
}
// Tiny tabular Q-learning scheduler. No external data or pretrained weights.
// Agent chooses which channel takes its next step. Each extra remedy earns one point.
function learn(n,episodes=2000) {
 let seed=47202;
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const Q=new Map();
 function scores(s){const k=s.agents.join('')+'/'+s.issued;if(!Q.has(k))Q.set(k,Array(n).fill(0));return Q.get(k)}
 function pick(s,epsilon) {
   const options=choices(s),q=scores(s);
   if(random()<epsilon)return options[Math.floor(random()*options.length)];
   return options.reduce((a,b)=>q[b]>q[a]?b:a);
 }
 for(let run=0;run<episodes;run++){
   let s=start(n);
   for(let j=0;j<2*n;j++){
     const i=pick(s,0.8-0.7*run/episodes), q=scores(s), outcome=step(s,i,false);
     const next=outcome.s, qn=scores(next);
     const v=Math.max(0,...choices(next).map(a=>qn[a]));
     q[i] += 0.28*(outcome.reward+0.97*v-q[i]);
     s=next;
   }
 }
 let s=start(n);const path=[];
 while(choices(s).length){const i=pick(s,0);path.push(i);s=step(s,i,false).s}
 return path;
}
