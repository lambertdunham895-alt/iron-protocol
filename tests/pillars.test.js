import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,validate,offset} from '../src/records.js';
import {progression} from '../src/progression.js';
import {toggleTask,lookup,choose} from '../src/pillars.js';
const day='2026-12-28',rows=()=>[{id:'walk'},{id:'water'}];
const score=(data,today=day)=>progression(validate(JSON.parse(JSON.stringify(data))),today,rows,{},['reset'],0);
const toggle=(data,key)=>toggleTask(data,day,score(data),key);
test('old scores, endurance, active missions and resets survive a round trip',()=>{
 const d=blank();
 d.habits[day]={walk:true,water:true};
 d.resets['2026-12-27']={reset:true};
 d.missions={[day]:{3:true,5:true,6:true}};
 const p=score(d);
 assert.equal(p.xp,90);
 assert.equal(p.six.reduce((a,b)=>a+b.xp,0),p.xp);
 assert.equal(p.main.filter(x=>x.done).length,3);
 assert.equal(score(toggle(d,3)).xp,70);
 assert.equal(score(toggle(d,'time')).xp,110);
});
test('three unique primary pillars, guided by recent activity and shorter during overtime',()=>{
 const d=blank();d.overtime[day]=2;
 const p=score(d);
 assert.equal(new Set(p.main.map(x=>x.main)).size,3);
 assert.ok(p.main.every(t=>t.minutes<=5));
 const next=toggle(d,p.primary[0]);
 next.overtime[day]=0;
 assert.deepEqual(score(next).primary,p.primary);
 assert.deepEqual(choose(day,[80,0,25,0,30,0,0],false).map(k=>lookup[k].main).sort(),[3,5,6]);
});
test('cross-pillar checks never duplicate XP or weekly damage',()=>{
 const d=toggle(blank(),'game'),p=score(d);
 assert.equal(p.xp,105);
 assert.equal(p.totals[6],50);
 assert.equal(p.totals[4],25);
 assert.equal(p.totals[3],30);
 assert.equal(p.boss.hits,10);
 assert.equal(score(toggle(d,'game')).xp,0);
 assert.equal(score(d,offset(day,1)).six[0].recent,30);
});
test('reject damaged boards, negative receipts and invalid journal entries',()=>{
 const d=toggle(blank(),'lesson');
 d.boards[day].primary=['lesson','read','test'];
 assert.throws(()=>validate(d));
 assert.throws(()=>validate({...blank(),journal:{[day]:{}}}));
 assert.throws(()=>validate({...blank(),receipts:{[day]:-1}}));
});
test('revenue milestones use cents, exclude future income, reset monthly and grant no XP',()=>{
 const d=blank();
 d.receipts={'2026-11-20':900000,[day]:100000,'2027-01-01':300000};
 assert.equal(score(d).month,100000);
 assert.equal(score(d).titles[3][1],10000);
 assert.equal(score(d).xp,0);
 assert.equal(score(d,'2027-01-01').month,300000);
});
test('branch milestones unlock one boss reward, equipping a title respects reversals',()=>{
 let d=blank();
 for(let i=1;i<=3;i++){
  const date=offset(day,-i);
  d=toggleTask(d,date,score(d,date),'lesson');
  d=toggleTask(d,date,score(d,date),'test');
 }
 const win=toggle(d,'boss3');
 assert.equal(score(win).defeated.boss3,day);
 assert.equal(score(win).totals[3]-score(d).totals[3],100);
 assert.equal(score(toggle(win,'boss3')).defeated.boss3,undefined);
 assert.equal(score(toggle(blank(),'boss3')).xp,0);
 d.honor=3;d.receipts={[day]:1000000};
 assert.equal(score(d).honor.name,'The Self-Made');
 d.receipts[day]=0;
 assert.equal(score(d).honor,null);
});
