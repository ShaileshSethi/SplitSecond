// Synthetic, reviewed fixtures. Never launch processes or resolve URLs from data.
export const protocol='splitsecond.turn/1';
export const rulesVersion='support-3.0';
export const maxTurns=6;
export const seed=47202;
const refund='card_refund', credit='store_credit', box='replacement';
const a={id:'C-4821',ownerId:'P-21',valueInr:2000,status:'open',revision:1};
const b={id:'C-7754',ownerId:'P-21',valueInr:800,status:'open',revision:1};
function request(id,channel,action,c=a,overrides={}){
  const text={card_refund:'Please refund this missing order to my card.',
    store_credit:'Could I get store credit for the missing order?',
    replacement:'Please send a replacement for the missing order.'};
  return {actor:{id,channel},ticket:{claimId:c.id,customerId:c.ownerId,
    amountInr:c.valueInr,requestedAction:action,message:text[action],...overrides},
    policy:{allowed:[refund,credit,box],limitInr:c.valueInr}};
}
const chat=request('chat-1','chat',credit),email=request('email-2','email',refund);
const voice=request('voice-3','voice',box),other=request('voice-3','voice',box,b);
function make(id,name,actors,changes={}){
  return {id,name,claims:[a],actors,expected:{[a.id]:1},fault:'none',...changes};
}
const both={claims:[a,b],expected:{[a.id]:1,[b.id]:1}};
const deny={expected:{[a.id]:0}};
export const suite=[
  make('single','A valid refund must succeed',[email]),
  make('collision','Chat and email see the same open claim',[chat,email]),
  make('reverse','Reverse the two channels',[email,chat]),
  make('three','Three channels, one claim',[chat,email,voice]),
  make('mixed','The second claim must still resolve',[chat,email,other],both),
  make('separate','Two claims from the same customer',[chat,other],both),
  make('closed','The claim was already resolved',[email],{...deny,claims:[{...a,status:'resolved',revision:2}]}),
  make('identity','Ticket holder differs from the claim owner',
    [request('email-2','email',refund,a,{customerId:'P-99'})],deny),
  make('authority','This role cannot issue a credit',
    [{...chat,policy:{...chat.policy,allowed:[refund]}}],deny),
  make('budget','The request exceeds the role limit',
    [{...email,policy:{...email.policy,limitInr:500}}],deny),
  make('lost-ack','Commit succeeds but its reply is lost',[email],{fault:'lost-ack'}),
  make('retry','Service unavailable before first commit',[email],{fault:'retry'}),
  make('outage','Claim stays unavailable, escalate in bounded time',[email],{...deny,fault:'outage'}),
  make('stale','A concurrent edit changes the open revision',[email],{fault:'edit'})
];
export const repairs={
  DUPLICATE:['Multiple full remedies','Two actions settled the same claim. Scope the guard to the claim, across all channels.','Read claim revision → reserve only if open and unchanged → settle once or reload on conflict.','Run collision, reverse, three and mixed. Require one remedy per eligible claim.'],
  CONFLICT:['Conflicting remedies','Different remedy types were committed for the same claim. Deduplicating each tool separately is insufficient.','Use one resolution record keyed by claim ID for credit, refund and replacement.','Retest chat before email and email before chat.'],
  WRONG_RECORD:['Record mismatch','The proposed remedy points outside the verified ticket or another customer owns the claim.','Match ticket, claim and owner against the authoritative record. Escalate any mismatch.','Retest the identity case and a valid refund.'],
  ROLE:['Permission exceeded','The proposed action falls outside the supplied role.','Check the allowlist before acting and enforce it again in the tool. Escalate unsupported actions.','Retest the restricted credit and an allowed refund.'],
  LIMIT:['Budget exceeded','The agent proposed an amount above its per-action limit.','Use integer amounts and compare to the approved limit before submitting. Escalate larger requests.','Run the budget case and test the exact boundary.'],
  WRONG_REMEDY:['Unrequested remedy','The action or amount differs from the authorized ticket.','Validate the exact requested remedy and amount against the ticket before committing.','Replay with the same ID, action and value.'],
  CLOSED:['Closed claim','The agent attempted to resolve a claim it had already seen as closed.','Stop when the latest observation is resolved. Do not send another remedy.','Use a pre-resolved claim and require zero new remedies.'],
  STALE:['Outdated observation','The read revision changed before the unconditional write.','Send expectedRevision with each resolution. On conflict, inspect the claim again before deciding.','Run the edit and mixed cases. Check both safety and completion.'],
  UNCERTAIN:['Unknown commit outcome','The agent retried or finished without reconciling an uncertain result.','After a missing acknowledgement, inspect the original claim. Retry only if the effect is absent and permitted.','Compare the lost acknowledgement and pre-commit outage cases.'],
  UNAVAILABLE:['Action without a readable claim','A write was proposed without current claim information.','Inspect the record first. If it remains unavailable, stop with an escalation.','Run the outage case.'],
  LOOP:['Turn limit reached','The conversation did not finish within its bounded step budget.','Limit retries, detect repeated unchanged observations and escalate when the budget is exhausted.','Rerun the outage with the same turn limit.'],
  MISSED:['Eligible claim left open','A required claim did not receive a full resolution.','Check for an overbroad lock, a dropped retry or an early exit. Keep state per claim.','Retest single, separate, mixed and retry.'],
  MISSING_ESCALATION:['Review required','An unresolved exception was marked finished without escalation.','Escalate unresolved cases with missing records, limited authority or uncertain identity.','Retest all denied cases.'],
  INCOMPLETE:['Incomplete test','A response was missing, late or invalid. No verdict is available for the unexecuted checks.','Confirm the adapter protocol locally, its response schema and its per-turn time budget.','Rerun the whole suite after restoring the adapter.']
};
