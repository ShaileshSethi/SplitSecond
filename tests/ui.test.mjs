// A tiny DOM double checks control wiring only. It cannot verify layout or browser permissions.
import {test} from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {text} from '../tools/build.mjs';

test('V0 controls, scrubber, guard and JSON contents using simulated DOM events',async()=>{
 const html=text('tests/legacy.html').replace('__LAB__',()=>text('src/model.js')).replace('__UI__',()=>text('src/ui.js')), elems={}, sets={'.step':[],'.tile':[]};
 let clicked='',tick,blob;
 class Element {
  setAttribute(name,val){this[name]=val}
  set innerHTML(val){
   const set=this===elems.steps?'.step':'.tile';
   sets[set]=Array.from(val.matchAll(/<button /g),()=>new Element());
  }
  classList={toggle:()=>{}};
  click(){clicked=this.download}
 }
 for(const a of html.matchAll(/id="([^"]+)"/g))elems[a[1]]=new Element();
 const document={getElementById:x=>elems[x],querySelectorAll:s=>sets[s],createElement:()=>new Element()};
 const URL={createObjectURL:b=>{blob=b;return 'blob:mock'},revokeObjectURL:()=>{}};
 const ctx={document,URL,Blob,setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{tick=null},setTimeout:fn=>fn()};
 vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
 for (const [n,fail,total,cost] of [[2,4,6,'₹4,000'],[3,72,90,'₹6,000']]){
  elems[n===2?'two':'three'].onclick();
  assert.equal(elems.failure.textContent,fail+' of '+total+' fail');
  assert.equal(elems.money.textContent,cost);
  assert.equal(sets['.tile'].length,total);
  for(let i=0;i<total;i++){
   sets['.tile'][i].onclick();
   assert.equal(elems.position.textContent,(2*n)+' / '+2*n);
  }
  elems.learn.onclick();
  assert.equal(elems.money.textContent,cost);
  elems.save.onclick();
  assert.ok(clicked.endsWith('.json'));
  const data=JSON.parse(await blob.text());
  assert.equal(data.without_shared_rule.issued_INR,n*2000);
  assert.equal(data.with_shared_rule.issued_INR,2000);
  assert.equal(data.schedule.length,n*2);
  elems.play.onclick();
  for(let i=0;i<2*n;i++)tick();
  assert.equal(elems.money.textContent,cost);
  elems.guard.onclick();
  assert.equal(elems.money.textContent,'₹2,000');
  assert.equal(elems.failure.textContent,'0 of '+total+' fail');
  elems.scrub.oninput({target:{value:0}});
  assert.equal(elems.money.textContent,'₹0');
  elems.guard.onclick();
 }
});
