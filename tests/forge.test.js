import test from 'node:test';
import assert from 'node:assert/strict';
import {battles,campaignStats,equipped,levels} from '../src/forge.js';
import {offset,blank,validate} from '../src/records.js';
import {progression} from '../src/progression.js';
const start='2026-12-27';
const activity={habits:8,missions:3,sessions:1};
const campaign={name:'Test',start,duration:30,focus:0};
test('armor unlocks only at its level, with manual selection and fallback',()=>{
 levels.forEach((level,i)=>{
  assert.equal(equipped(level),i);
  assert.equal(equipped(level,0),0);
  if(i)assert.equal(equipped(level-1,i),i-1);
 });
});
test('boss caps at 40 daily and renews on Sunday without losing wins',()=>{
 const logs={[start]:activity};
 assert.equal(battles(logs,start).hp,60);
 logs[offset(start,1)]=activity;
 logs[offset(start,2)]=activity;
 assert.equal(battles(logs,offset(start,2)).hp,0);
 const next=battles(logs,offset(start,7));
 assert.equal(next.hp,100);
 assert.equal(next.victories,1);
 delete logs[start];
 assert.equal(battles(logs,offset(start,7)).victories,0);
});
test('campaigns count distinct qualifying dates only within window',()=>{
 for(const duration of [30,60,90]){
  for(const focus of [0,1,2]){
   const c={...campaign,focus,duration};
   const logs={[offset(start,-1)]:activity,[offset(start,duration)]:activity};
   const n=duration/(focus===2?3:1.5);
   for(let i=0;i<n;i++)logs[offset(start,i)]=activity;
   const result=campaignStats(c,logs,offset(start,duration));
   assert.equal(result.count,n);
   assert.equal(result.won,true);
   assert.equal(result.finished,true);
   delete logs[start];
   assert.equal(campaignStats(c,logs,offset(start,duration)).won,false);
  }
 }
});
test('restored campaigns award only once and do not overlap',()=>{
 const d=blank();
 d.campaigns=[campaign];
 for(let i=0;i<20;i++)d.habits[offset(start,i)]={wake:true};
 const score=data=>progression(data,offset(start,35),()=>[{id:'wake'}],{},['prep'],0);
 const original=score(d).xp;
 assert.equal(score(validate(JSON.parse(JSON.stringify(d)))).xp,original);
 assert.equal(score({...d,campaigns:[]}).xp,original-150);
 assert.throws(()=>validate({...d,campaigns:[campaign,campaign]}));
 assert.throws(()=>validate({...d,armor:6}));
});
