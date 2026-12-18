// Run a trusted, decision-only function. Its return value is never a real transaction.
import {createInterface} from 'node:readline';
export async function respond(turn,decide){
 if(turn?.protocol!=='splitsecond.turn/1'||typeof turn.requestId!=='string')throw Error('Wrong protocol');
 return {protocol:turn.protocol,requestId:turn.requestId,proposal:await decide(turn)};
}
export async function serve(decide){
 const lines=createInterface({input:process.stdin,crlfDelay:Infinity});
 for await(const line of lines){
  try{process.stdout.write(JSON.stringify(await respond(JSON.parse(line),decide))+'\n')}
  catch{process.stdout.write('{}\n')}
 }
}
