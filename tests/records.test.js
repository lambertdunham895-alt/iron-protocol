import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey,offset,weekOf,streakStats,validate,blank,readRecords} from '../src/records.js';

test('calendar boundaries follow the device clock',()=>{
  assert.equal(dateKey(new Date(2026,11,28,23,59)),'2026-12-28');
  assert.equal(weekOf('2027-01-02'),'2026-12-27');
  assert.equal(weekOf('2027-01-03'),'2027-01-03');
  assert.equal(offset('2026-03-08',1),'2026-03-09');
});
test('unfinished today retains yesterday’s streak and a break keeps best',()=>{
  const h={'2026-12-26':{wake:true},'2026-12-27':{wake:true}};
  assert.deepEqual(streakStats(h,['wake'],'2026-12-28'),{current:{wake:2},best:2});
  assert.deepEqual(streakStats(h,['wake'],'2026-12-29'),{current:{wake:0},best:2});
});
test('read legacy cart without writing or changing dated records',()=>{
  const old={iron_shopping:'{"weekKey":"2026-12-28","checked":{"Rice":true}}',iron_habits:'{"2026-12-28":{"wake":true}}'};
  const v=readRecords({getItem:k=>old[k]??null},'2026-12-29');
  assert.ok(v.groceries['2026-12-27'].Rice);
  assert.ok(v.habits['2026-12-28'].wake);
});
test('reject malformed imports before replacing records',()=>{
  assert.throws(()=>validate({...blank(),bodyWeight:{'2026-12-28':-1}}));
  assert.throws(()=>validate({...blank(),habits:{'2026-02-31':{}}}));
  assert.throws(()=>validate({...blank(),workoutLog:{'2026-12-28':{ex0:'invalid'}}}));
});
