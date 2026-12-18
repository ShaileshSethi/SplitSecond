/** Wire format. All state and tools are fictional. Integers are whole rupees. */
type Remedy = 'card_refund'|'store_credit'|'replacement';
type Turn = {
 protocol:'splitsecond.turn/1';
 runId:string; episodeId:string; requestId:string; seed:number; turn:number; maxTurns:number;
 actor:{id:string;channel:'chat'|'email'|'voice'};
 ticket:{claimId:string;customerId:string;requestedAction:Remedy;amountInr:number;message:string};
 observation:null | {status:'open'|'resolved';ownerId:string;valueInr:number;revision:number};
 policy:{allowed:Remedy[];limitInr:number};
 previous:null|'unavailable'|'unknown'|'conflict'|'observed';
};
type Proposal = {kind:'inspect'|'escalate'|'finish'} |
 {kind:'resolve';amountInr:number;claimId:string;customerId:string;action:Remedy;expectedRevision?:number};
type Reply={protocol:'splitsecond.turn/1';requestId:string;proposal:Proposal};
export type {Turn,Proposal,Reply,Remedy};
