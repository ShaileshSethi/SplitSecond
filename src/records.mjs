import {keys,actions,channels} from '../runner/suites.mjs';
export const columns=['claim_id','remedy_id','channel','action','status','amount_inr','claim_value_inr','currency','occurred_at'];
export function parseCsv(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>2097152)throw Error('CSV limit is 2 MiB.');
 const s=raw.replace(/^\ufeff/,'');
 const rows=[];let row=[],field='',quoted=false,closed=false;
 function push(){
  if(row.length>=64||field.length>2048)throw Error('Limit of 64 columns and 2,048 characters per field.');
  row.push(field);field='';closed=false;
 }
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(quoted){
   if(ch!=='"')field+=ch;
   else if(s[i+1]==='"'){field+='"';i++}
   else{quoted=false;closed=true}
  }else if(ch===',')push();
  else if(ch==='\r'||ch==='\n'){
   if(ch==='\r'&&s[i+1]==='\n')i++;
   push();rows.push(row);row=[];
   if(rows.length>10001)throw Error('Limit of 10,000 data rows.');
  }else if(closed||(ch==='"'&&field.length))throw Error('Malformed quotes in record '+(rows.length+1));
  else if(ch==='"')quoted=true;
  else field+=ch;
 }
 if(quoted)throw Error('Unclosed quote in record '+(rows.length+1));
 if(row.length||field||closed){push();rows.push(row)}
 if(rows.length<2||rows.length>10001)throw Error('Include a header and 1–10,000 rows.');
 return rows;
}
export const standard={columns:Object.fromEntries(columns.map(k=>[k,k])),confirmed:'confirmed',reversed:'reversed'};
function time(s){
 if(!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(s))return false;
 const t=Date.parse(s),date=Date.parse(s.slice(0,10));
 return Number.isFinite(t)&&Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===s.slice(0,10);
}
export function audit([head,...rows],mapping=standard){
 keys(mapping,['columns','confirmed','reversed']);keys(mapping.columns,columns);
 const index=columns.map(k=>head.indexOf(mapping.columns[k]));
 if(head.some(k=>!k.trim())||new Set(head).size!==head.length||index.includes(-1)||new Set(index).size!==columns.length)throw Error('Use unique header names and map every column once.');
 if(![mapping.confirmed,mapping.reversed].every(v=>typeof v==='string'&&v.trim()&&v.length<=64)||mapping.confirmed===mapping.reversed)throw Error('Provide two different status codes.');
 const errors=[],confirmed=[],duplicates=[],ids=new Map(),values=new Map(),groups=new Map();
 const stable=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(s);
 const inr=s=>/^[1-9]\d{0,9}$/.test(s)&&+s<=1e9;
 const all=rows.map((raw,i)=>{
  const [claim,id,channel,action,status,amount,value,currency,at]=index.map(n=>raw[n]??'');
  const reasons=[];
  if(raw.length!==head.length)reasons.push('Column count');
  if(!stable(claim)||!stable(id))reasons.push('Missing or invalid claim / remedy ID');
  if(!channels.includes(channel)||!actions.includes(action))reasons.push('Channel or action');
  if(status!==mapping.confirmed)reasons.push(status===mapping.reversed?'Reversal':'Unconfirmed status');
  if(currency!=='INR')reasons.push('Non-INR');
  if(!inr(amount)||!inr(value))reasons.push('Invalid whole INR');
  else if(amount!==value)reasons.push('Partial or mismatched value');
  if(!time(at))reasons.push('Invalid ISO date or timezone');
  const key=JSON.stringify(index.map(n=>raw[n]));
  if(!ids.has(id))ids.set(id,new Set());
  ids.get(id).add(key);
  if(!values.has(claim))values.set(claim,new Set());
  values.get(claim).add(value);
  return {row:i+2,id,claim,at,channel,action,amount:+amount||0,reasons};
 });
 let ignored=0;
 const seen=new Map();
 for(const r of all){
  if(r.id&&ids.get(r.id).size>1)r.reasons.push('Conflicting remedy ID');
  if(values.get(r.claim).size>1)r.reasons.push('Conflicting claim value');
  if(r.reasons.length){errors.push(r);continue}
  if(seen.has(r.id)){seen.get(r.id).rows.push(r.row);ignored++;continue}
  r.rows=[r.row];seen.set(r.id,r);confirmed.push(r);
 }
 confirmed.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.row-b.row);
 for(const r of confirmed){
  if(!groups.has(r.claim))groups.set(r.claim,[]);
  groups.get(r.claim).push(r);
 }
 let excess=0;
 for(const [claim,events] of groups)if(events.length>1){
  const extra=events[0].amount*(events.length-1);
  duplicates.push({claim,events,extra});excess+=extra;
 }
 return {confirmed,errors,duplicates,ignored,total:confirmed.reduce((n,x)=>n+x.amount,0),excess};
}
export function csvCell(value){
 const s=String(value);
 return '"'+(/^[\s\x00-\x1f]*[=+@\-]|^[\r\n\t]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
}
export function reviewCsv(result){
 return [['source_rows','claim_id','remedy_id','channel','action','time','amount_inr','review'],
 ...[...result.confirmed,...result.errors].map(r=>[r.rows?.join(' ')??r.row,r.claim,r.id,r.channel,r.action,r.at,r.amount,r.reasons.join(' / ')||'confirmed'])].map(row=>row.map(csvCell).join(',')).join('\r\n');
}
