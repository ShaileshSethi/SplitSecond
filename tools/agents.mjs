import {main} from '../runner/cli.mjs';
import {root} from './build.mjs';
try{process.exitCode=await main(process.argv.slice(2),root)}
catch(e){
 const message=e.code?'Check the selected local files and output directory.':e.message;
 if(process.argv.includes('--json'))console.log(JSON.stringify({error:message}));
 else console.error(message);
 process.exitCode=2;
}
