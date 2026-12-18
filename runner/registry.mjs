import {mkdirSync,readFileSync,writeFileSync,statSync,realpathSync,readdirSync,unlinkSync,renameSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {fingerprint} from './transport.mjs';
import {requireImage} from './isolation.mjs';
import {hash} from './engine.mjs';
import {channels} from './suites.mjs';
export const root=fileURLToPath(new URL('../',import.meta.url));
export const data=resolve(process.env.SPLITSECOND_DATA||join(root,'private'));
const valid=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9-]{0,63}$/.test(id);
function file(group,id){
 if(!valid(id))throw Error('Unknown record.');
 return join(data,group,id+'.json');
}
export function put(group,id,value,replace=false){
 const target=file(group,id),temp=target+'.'+randomUUID()+'.tmp';
 mkdirSync(join(data,group),{recursive:true,mode:0o700});
 writeFileSync(temp,JSON.stringify(value),{mode:0o600,flag:'wx'});
 const lock=target+'.lock';
 writeFileSync(lock,'',{flag:'wx'});
 try{
  if(!replace&&existsSync(target))throw Error('Record already exists.');
  renameSync(temp,target);
 }finally{unlinkSync(lock);if(existsSync(temp))unlinkSync(temp)}
}
export function get(group,id){
 const path=file(group,id);
 if(statSync(path).size>12*1024*1024)throw Error('Data too large.');
 return JSON.parse(readFileSync(path,'utf8'));
}
export function drop(group,id){unlinkSync(file(group,id))}
export function list(group){
 const dir=join(data,group);
 mkdirSync(dir,{recursive:true,mode:0o700});
 return readdirSync(dir).filter(f=>f.endsWith('.json')&&valid(f.slice(0,-5))).map(f=>f.slice(0,-5));
}
const bundled=[
 ['example','Example · flawed','js','baseline.mjs','45008f53d3af3bf959425b32fa90fde261642358affd34b7307599d5d2add448'],
 ['corrected','Example · corrected','js','candidate.mjs','066630fd584bfe813a8ec4482dafed7d42ccc950b1478e7ac6e0d0b7742da126'],
 ['pydemo','Example · corrected Python','python','candidate.py','c5b07159e91fdf993c8a6fa5856dd9570d443377916799d1130343aa5641e59b'],
 ['mcpdemo','Example · MCP driver','mcp-js','candidate.mjs','066630fd584bfe813a8ec4482dafed7d42ccc950b1478e7ac6e0d0b7742da126']
].map(([id,name,kind,file,digest])=>({id,name,kind,target:join(root,'examples','agents',file),digest,bundled:true}));
export function register(name,kind,path,python,image){
 if(!/^[A-Za-z0-9][\w -]{0,31}$/.test(name)||!name)throw Error('Use a short name without punctuation.');
 const target=kind==='http'?path:realpathSync(path);
 const item={name,kind,target,image,id:randomUUID()};
 if(python){
  if(!kind.endsWith('python')||image)throw Error('Select Python stdio to set a local interpreter.');
  item.python=realpathSync(python);item.interpreter=hash(readFileSync(item.python).toString('base64'));
 }
 item.digest=fingerprint(item).sha256;
 if(image)requireImage(image);
 put('registry',item.id,item);
 return item;
}
export function lookup(id){
 const r=bundled.find(x=>x.id===id)??get('registry',id);
 const approved=fingerprint(r);
 if(r.digest!==approved.sha256||r.interpreter&&hash(readFileSync(r.python).toString('base64'))!==r.interpreter)throw Error('Revision changed. Review and approve a new entry.');
 if(r.bundled){
  const pins={'sdk/javascript.mjs':'75b5bca527e73349956f41ddb96e5b24519941dfd298abb6cca8850bb14f6f09','sdk/splitsecond.py':'71dac48597a927abdf57642259de1694778fbff9c38a20159a92b00624facdab','examples/agents/policy.mjs':'5548a735f63bcec28dc2aa4949c5805a3930eeeb7a1eff49aabb01be042bfa87'};
  for(const [path,pin] of Object.entries(pins))if(hash(readFileSync(join(root,path),'utf8'))!==pin)throw Error('Example dependencies changed. Restore the release.');
 }
 return {...r,approved};
}
export function registry(){
 return [...bundled.map(x=>x.id),...list('registry')].map(id=>{
  try{
   const {name,kind,target,digest,bundled,image}=lookup(id);
   return {id,name,kind,target,digest,bundled,image};
  }catch{return {id,name:'Unavailable · '+id.slice(0,8),disabled:true}}
 });
}
export function resolveSelection(ids){
 if(!Array.isArray(ids)||![1,3].includes(ids.length)||!ids.every(valid))throw Error('Select a registered adapter or team.');
 if(ids.length===1)return lookup(ids[0]);
 return {channels:Object.fromEntries(channels.map((c,i)=>[c,lookup(ids[i])]))};
}
