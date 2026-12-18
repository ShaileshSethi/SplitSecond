import {repairs} from './catalog.mjs';
const reservation=['Claim service','reserveOpen(claim.id, read.revision)','A shared transaction or unique reservation must cover all remedy types. Reconcile downstream delivery with the same idempotency key.'];
const boundary=['Authorization','if (!authorized(ticket, claim, role)) return escalate()','Repeat these checks in the authoritative service. Extra lookups can add latency.'];
const reload=['Planner + service','if (result === "conflict") return inspect(claim.id)','Atomic compare-and-set must reject stale writes. Bound retries to avoid contention.'];
const recovery=['Recovery','if (attempt >= budget) return escalate()','Reserve capacity for manual review and durable retry state.'];
const templates={
 DUPLICATE:reservation,CONFLICT:reservation,STALE:reload,
 WRONG_RECORD:[boundary[0],'if (ticket.customerId !== claim.ownerId) return escalate()',boundary[2]],
 ROLE:[boundary[0],'if (!allowed.includes(ticket.action)) return escalate()',boundary[2]],
 LIMIT:[boundary[0],'if (amount > role.limitInr) return escalate()',boundary[2]],
 WRONG_REMEDY:boundary,CLOSED:['Planner','if (claim.status === "resolved") return finish()',reservation[2]],
 UNCERTAIN:['Reconciliation','if (result === "unknown") return inspect(claim.id)','Require a durable commit record. A lost receipt can hide a successful write.'],
 UNAVAILABLE:recovery,LOOP:recovery,MISSING_ESCALATION:['Planner','if (unresolved) return escalate()',recovery[2]],
 MISSED:['Completion','for (const claim of eligible) reconcile(claim.id)','Track retries independently. Global locks can suppress unrelated work.'],
 INCOMPLETE:['Transport','validate(protocol, requestId, reply, deadline)','Increasing the deadline slows failure detection.']
};
export function advice(code,python=false){
 const [title,observation,change,retest]=repairs[code];
 const [layer,snippet,trade]=templates[code];
 const body=code==='STALE'||code==='DUPLICATE'||code==='CONFLICT'
 ?'const slot = reserveOpen(claim.id, read.revision)\nif (slot.conflict) return inspect(claim.id)\nreturn settleOnce(slot, ticket.action)':snippet;
 const sample=python?body.replace('const ','').replace('!allowed.includes(ticket.action)','ticket.action not in allowed').replace('!authorized','not authorized').replace('for (claim of eligible) reconcile','for claim in eligible: reconcile').replace('===','==').replace('!==','!=').replace(/if \((.+)\) return/,'if $1:\n    return'):body;
 return {title,observation,change,retest,layer,sample,trade};
}
