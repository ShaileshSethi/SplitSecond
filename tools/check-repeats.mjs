// Offline experiment using only the two pinned test adapters. No operator data.
import assert from 'node:assert/strict';
import {execute} from '../runner/cli.mjs';
import {resolveSelection} from '../runner/registry.mjs';
import {reference} from '../runner/suites.mjs';
import {validateEvidence} from '../runner/evidence.mjs';
import {consistency} from '../runner/analysis.mjs';
import {renderReport} from '../runner/report.mjs';

const definition={...reference,name:'Repeat evaluation',vary:true,repeats:3};
let baseline;
for(const id of ['example','corrected']){
 const run=await execute({...resolveSelection([id]),definition},baseline);
 await validateEvidence(run);
 const stats=consistency(run);
 console.log(id,run.summary,run.suiteHash.slice(0,12),stats);
 assert.equal(stats.tasks,26);
 assert.equal(stats.n,3);
 assert.equal(stats.mixed,0);
 assert.match(renderReport(run),/Pass<sup>3/);
 assert.equal(run.summary.incomplete,0);
 if(!baseline){
  assert.ok(run.summary.fail>0);
  baseline=run;
 }else{
  assert.notEqual(run.runId,baseline.runId);
  assert.equal(run.comparison.baselineDigest,baseline.digest);
  assert.equal(run.summary.pass,78);
  assert.equal(run.comparison.changes.filter(c=>c.change==='fixed on retest').length,baseline.summary.fail);
  assert.ok(stats.curve.every(r=>r.value===1));
 }
}
