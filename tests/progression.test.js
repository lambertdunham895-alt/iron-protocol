import {test} from 'node:test';
import assert from 'node:assert/strict';
import {progression,missions,ranks} from '../src/progression.js';
import {blank,validate,offset} from '../src/records.js';
const today='2026-12-31';
const rows=Array.from({length:10},(_,i)=>({id:'h'+i}));
const score=(data,day=today)=>progression(data,day,()=>rows,{B:{exercises:[{sets:2}]}},['laundry'],0);
test('five distinct days give a single reversible weekly bonus',()=>{
 const data=blank();
 for(let i=0;i<5;i++)data.habits[offset(today,-i)]={h0:true};
 assert.equal(score(data).xp,150);
 data.habits[today].h0=false;
 assert.equal(score(data).xp,40);
 data.habits[today].h0=true;
 assert.equal(score(data).xp,150);
 assert.equal(score(data,'2027-01-03').days,0);
 assert.equal(score(data,'2027-01-03').xp,150);
});
test('no points for partial or undone sessions and no points for weight',()=>{
 const d=blank();
 d.bodyWeight[today]=180;
 const sets=[true,false];
 d.workoutLog['2026-12-30']={ex0:sets};
 assert.equal(score(d).xp,0);
 sets[1]=true;
 assert.equal(score(d).xp,40);
 sets[1]=false;
 assert.equal(score(d).xp,0);
});
test('missions survive backup and repeated checks do not stack',()=>{
 const d=blank();
 const {id}=missions(today)[0];
 d.missions={[today]:{[id]:true}};
 assert.equal(score(validate(JSON.parse(JSON.stringify(d)))).xp,20);
 d.missions[today][id]=false;
 assert.equal(score(d).xp,0);
 d.missions[today][id]=true;
 assert.equal(score(d).xp,20);
 assert.throws(()=>validate({...d,missions:{[today]:{invalid:true}}}));
 assert.equal(score(blank()).xp,0);
});
test('all rank and level boundaries',()=>{
 const data=blank();
 // One reset entry per Sunday gives 10 XP with no weekly activity bonus.
 let day='2026-12-27';
 for(let i=0;i<=10000;i++){
   if(i===19||i===20||ranks.some(([,n])=>Math.abs(n-i*10)<=10)){
     const result=score(data);
     assert.equal(result.rank,ranks.filter(([,n])=>n<=i*10).at(-1)[0]);
     assert.equal(result.level,1+Math.floor(i/20));
   }
   data.resets[day]={laundry:true};
   day=offset(day,-7);
 }
});
