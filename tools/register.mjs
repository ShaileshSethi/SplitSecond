import {register,registry,drop} from '../runner/registry.mjs';
try{
 const [name,kind,target,...flags]=process.argv.slice(2);
 if(name==='--list')console.table(registry());
 else if(name==='--remove'&&kind)drop('registry',kind);
 else{
  if(flags[0]!=='--test-only'||![1,3].includes(flags.length)||flags.length===3&&!['--python-bin','--image'].includes(flags[1]))throw Error('Usage: node tools/register.mjs NAME js|python|mcp-js|mcp-python|http LOCATION --test-only [--python-bin PATH | --image sha256:ID]\nTrusted offline decision-only code only. Local programs have OS privileges. Disconnect live tools and credentials.');
  const item=register(name,kind,target,flags[1]==='--python-bin'?flags[2]:undefined,flags[1]==='--image'?flags[2]:undefined);
  console.log('Registered for test use only',item.name,item.kind,item.target,item.digest??'unknown revision','\nID',item.id);
 }
}catch(e){console.error(e.code?'Check the local file or record.':e.message);process.exitCode=2}
