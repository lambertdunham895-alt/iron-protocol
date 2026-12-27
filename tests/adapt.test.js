import test from 'node:test';
import assert from 'node:assert/strict';
import {adapt} from '../src/adapt.js';
import {defaults} from '../src/plans.js';
import {validate,blank} from '../src/records.js';
const day=defaults[1],anchor=true,block={name:'Baseball practice',from:1020,to:1080};
test('overtime and practice move reminders but preserve locked bed and template',()=>{
 const before=structuredClone(day);
 const p=adapt(day,1,{anchor,block});
 assert.deepEqual(p.times,[135,180,960,1080,1110,1125,1140,660,1095]);
 assert.equal(p.gap,15);
 assert.deepEqual(day,before);
 assert.deepEqual(adapt(day,0,null).times,before.times);
});
test('reject work, bedtime and invalid ranges',()=>{
 for(const [from,to] of [[900,930],[1130,1160],[1100,1000],[990,1139]]){
  assert.ok(adapt(day,1,{anchor,block:{...block,from,to}}).error);
 }
});
test('a missed session can be moved around a meal without shifting it',()=>{
 const p=adapt(day,0,{block:null,anchor:false,retry:1015});
 assert.equal(p.times[3],1035);
 assert.equal(p.times[8],1020);
 assert.ok(adapt(day,0,{block:null,anchor:false,retry:1110}).error);
});
test('weekend blocks work without a shift and cannot modify next day',()=>{
 const p=adapt(defaults[0],0,{block:{...block,from:950,to:1020},anchor:false});
 assert.equal(p.times[3],1020);
 assert.equal(adapt(defaults[1],0,null).times[3],990);
});
test('new records round trip, old data still loads, malformed edits rejected',()=>{
 validate(blank());
 const d={...blank(),overrides:{'2026-12-28':{anchor,block}},reports:{'2026-12-28':{win:'Saved',lesson:'',priority:'Practice'}}};
 assert.deepEqual(validate(JSON.parse(JSON.stringify(d))),d);
 d.overrides['2026-12-28'].retry=-2;
 assert.throws(()=>validate(d));
});
