import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {render, text} from '../tools/build.mjs';

const {allOrders,evaluate,learn}=vm.runInNewContext(text('src/model.js')+'\n;({allOrders,evaluate,learn})',{});
test('The offline file matches its editable source, fonts and licenses',()=>{
 const app=render();
 assert.ok(app===text('index.html'),'Run node tools/build.mjs before testing.');
 assert.equal(app.match(/data:font\/ttf;base64,/g)?.length,2);
 assert.ok(app.includes("connect-src 'none'"));
 assert.doesNotMatch(app,/<(?:script|img|iframe|link)\s[^>]*(?:src|href)\s*=/i);
 assert.doesNotMatch(app,/url\(\s*["']?https?:/i);
});
for(const [n,total,counts] of [[2,6,[2,4]],[3,90,[18,36,36]]]) {
 test(n+' channels · cover every legal sequence exactly once',()=>{
  const all=allOrders(n);
  assert.equal(new Set(all.map(a=>a.join(','))).size,total);
  assert.equal(all.length,total);
  const histogram=Array(n).fill(0);
  for (const seq of all){
   assert.equal(seq.length,2*n);
   for(let j=0;j<n;j++)assert.equal(seq.filter(x=>x===j).length,2);
   const unguarded=evaluate(seq,n,false),guarded=evaluate(seq,n,true);
   // Every channel that checks before the first action issues a resolution.
   const firstAction=seq.findIndex((x,i)=>seq.indexOf(x)<i);
   assert.equal(unguarded.count,firstAction);
   assert.equal(unguarded.rows.reduce((a,r)=>a+r.reward,0),unguarded.count-1);
   assert.equal(guarded.count,1);
   assert.equal(guarded.rows.filter(x=>x.commits).length,1);
   histogram[unguarded.count-1]++;
  }
  assert.deepEqual(histogram,counts);
 });
 test(n+' channels · the seeded learner finds a maximum-value replay',()=>{
  const seq=learn(n);
  assert.deepEqual(seq,learn(n));
  assert.ok(allOrders(n).some(a=>a.join()===seq.join()));
  assert.equal(evaluate(seq,n,false).count,n);
  assert.equal(evaluate(seq,n,true).count,1);
 });
}
test('Closed checks skip and stale checks are blocked only at commit time',()=>{
 assert.equal(evaluate([0,0,1,1],2,false).rows[3].commits,false);
 const seq=[0,1,0,1];
 assert.equal(evaluate(seq,2,false).rows[3].commits,true);
 assert.equal(evaluate(seq,2,true).rows[3].denied,true);
});
