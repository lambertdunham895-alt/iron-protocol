import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,adjusted,validPlan,display,fits,listAt} from '../src/plans.js';
import {validate,blank} from '../src/records.js';

test('shifts affect only work end and later events',()=>{
 assert.ok(defaults.every(validPlan));
 assert.deepEqual(adjusted(defaults[0],2),defaults[0].times);
 assert.deepEqual(adjusted(defaults[1],1).map(display),['2:15 AM','3:00 AM','4:00 PM','5:30 PM','7:15 PM','7:45 PM','8:00 PM','11:00 AM','6:00 PM']);
});
test('invalid schedules and overtime crossing midnight',()=>{
 const p=structuredClone(defaults[1]);
 p.times[6]=1380;
 assert.equal(fits(p,1),false);
 p.times[2]=120;
 assert.equal(validPlan(p),false);
});
test('habit changes are effective from the edit date',()=>{
 const versions={'2026-12-28':['new']};
 assert.deepEqual(listAt(versions,'2026-12-27',['old']),['old']);
 assert.deepEqual(listAt(versions,'2026-12-29',['old']),['new']);
});
test('existing backups still load and bad extensions fail',()=>{
 validate(blank());
 validate({...blank(),plans:defaults});
 assert.throws(()=>validate({...blank(),plans:[]}));
 assert.throws(()=>validate({...blank(),sessions:{'2026-12-28':{A1:[[10,-1]]}}}));
 assert.throws(()=>validate({...blank(),budgets:{'2026-12-28':{limit:-1,prices:{}}}}));
});
