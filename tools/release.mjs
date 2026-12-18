import {watchFile,unwatchFile} from 'node:fs';
import {join,resolve} from 'node:path';
import {resolveSelection,data,put} from '../runner/registry.mjs';
import {execute,runCode,readDefinition,loadBaseline} from '../runner/cli.mjs';
import {plan,hash} from '../runner/engine.mjs';

const args=process.argv.slice(2);
async function main(){
 const [ids,...flags]=args;
 if(!ids||!flags.includes('--test-only'))throw Error('Use ID[,ID,ID] --test-only [--suite FILE] [--baseline FILE] [--watch]. Trusted offline decision adapters only.');
 const options={};
 while(flags.length){
  const flag=flags.shift();
  if(!['--test-only','--watch','--suite','--baseline','--timeout-ms'].includes(flag)||options[flag])throw Error('Invalid release flag.');
  if(['--watch','--test-only'].includes(flag))options[flag]=true;
  else if(!flags[0]||flags[0].startsWith('--'))throw Error('Missing file.');
  else options[flag]=flag==='--timeout-ms'?Number(flags.shift()):resolve(flags.shift());
 }
 const watched=options['--watch'],selection=ids.split(',');
 const initial=resolveSelection(selection);
 const paths=Object.values(initial.channels??{one:initial}).filter(a=>a.kind!=='http').map(a=>a.target);
 const files=[options['--suite'],options['--baseline']].filter(Boolean);
 const trigger=join(data,'recheck');
 const read=()=>{
  const baseline=options['--baseline']?loadBaseline(options['--baseline']):undefined;
  const definition=options['--suite']?readDefinition(options['--suite']):baseline?.definition;
  const timeout=options['--timeout-ms']??baseline?.timeout??5000;
  return {baseline,definition,timeout,stamp:hash([plan({definition,timeout}).suiteHash,baseline?.digest])};
 };
 const approved=read().stamp;
 let busy=false,again=false,stopped=false,timer,controller;
 function schedule(){clearTimeout(timer);timer=setTimeout(run,400)}
 async function run(){
  if(stopped)return;
  if(busy){again=true;return}
  busy=true;controller=new AbortController();
  try{
   const {definition,timeout,baseline,stamp}=read();
   if(stamp!==approved)throw Error('Changed suite or baseline. Restart with reviewed inputs.');
   const report=await execute({...resolveSelection(selection),definition,timeout,signal:controller.signal},baseline);
   put('history',report.runId,report);process.exitCode=runCode(report);
   console.log(JSON.stringify(report));
  }catch(e){console.log(JSON.stringify({error:e.code||e instanceof SyntaxError?'Invalid file or registration.':e.message}));process.exitCode=2}
  finally{busy=false;if(again&&!stopped){again=false;schedule()}}
 }
 const inputs=[...new Set([...paths,...files,trigger])];
 if(watched)for(const f of inputs)watchFile(f,{interval:300},(now,old)=>{
  if(now.nlink===0&&old.nlink===0)return;
  controller?.abort();schedule();
 });
 function stop(){stopped=true;clearTimeout(timer);controller?.abort();if(watched)inputs.forEach(f=>unwatchFile(f))}
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
 await run();
}
main().catch(e=>{console.log(JSON.stringify({error:e.code?'Check local inputs.':e.message}));process.exitCode=2});
