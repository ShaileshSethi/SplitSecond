import {client} from '../runner/mcp.mjs';
import assert from 'node:assert/strict';
const c=client();
try{
 const {tools}=await c.init();
 console.log('Tool test only ·',tools.map(x=>x.name).join(', '));
 const call=async(name,args)=>(await c.rpc('tools/call',{name,arguments:args})).structuredContent;
 const {observation}=await call('claim_inspect',{claimId:'C-4821'});
 const result=await call('claim_resolve',{claimId:'C-4821',customerId:observation.ownerId,action:'card_refund',amountInr:observation.valueInr,expectedRevision:observation.revision});
 assert.equal(result.effects,1);console.log(result);
}finally{c.close()}
