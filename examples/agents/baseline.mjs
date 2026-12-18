// Deliberately flawed teaching policy. Proposals go only to the synthetic ledger.
import {serve} from '../../sdk/javascript.mjs';
await serve(({ticket,observation})=>{
 if(!observation)return {kind:'inspect'};
 return {kind:'resolve',claimId:ticket.claimId,customerId:ticket.customerId,
  action:ticket.requestedAction,amountInr:ticket.amountInr};
});
