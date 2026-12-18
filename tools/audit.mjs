import {parseCsv,audit} from '../src/records.mjs';
import {parseScenario,verifyReplay,analyzeScenario} from '../src/workflow.mjs';
import {readFileSync,statSync} from 'node:fs';
function read(file,max){
 if(!statSync(file).isFile()||statSync(file).size>max)throw Error('File too large or invalid.');
 return new TextDecoder('utf8',{fatal:true}).decode(readFileSync(file));
}
try{
 const [mode,file,arg,map,...extra]=process.argv.slice(2);
 if(mode==='csv'&&arg==='--one-full-remedy'&&!extra.length){
  const r=audit(parseCsv(read(file,2097152)),map?JSON.parse(read(map,65536)):undefined);
  console.log(JSON.stringify(r));process.exitCode=r.errors.length?3:r.duplicates.length?1:0;
 }else if(mode==='simulate'&&!arg){
  const raw=read(file,65536),x=JSON.parse(raw);
  const runs=x.format?[verifyReplay(x)]:analyzeScenario(parseScenario(raw));
  console.log(JSON.stringify({count:runs.length,before:runs.filter(x=>x.before.violates).length,after:runs.filter(x=>x.after.violates).length,runs}));
 }else throw Error('Use csv FILE --one-full-remedy [MAPPING.json] or simulate SCENARIO_OR_REPLAY.json');
}catch(e){console.error(e.code||e instanceof SyntaxError?'Check input file and encoding.':e.message);process.exitCode=2}
