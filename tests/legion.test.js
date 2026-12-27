import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatch,overtimeRequest} from '../src/legion.js';
import {defaults} from '../src/plans.js';
const c={todayKey:'2026-12-28',now:220,plan:defaults[1],dayPlan:defaults[1],overtime:0,
 p:{boss:{name:'Warden',hits:35,hp:60,weak:'missions'},campaigns:[],activity:10},
 data:{habits:{},callsign:'Ace',reports:{'2026-12-27':{priority:'Pack lunch'}}},
 quests:[{title:'Walk',xp:20,group:'missions'}],rows:[],schedule:[]};
test('dictated durations',()=>{
 for(const [s,h] of [['half an hour overtime',.5],['two and a half hours OT',2.5],['90 minutes overtime',1.5],['remove overtime',0],['2 hours sleep',null]])assert.equal(overtimeRequest(s),h);
});
test('overtime proposals leave the plan untouched',()=>{
 const before=structuredClone(c);
 assert.match(dispatch('two hours overtime',c).summary,/5:00 PM/);
 for(const q of ['5 hours overtime','2 hours overtime tomorrow','15 minutes overtime'])assert.equal(dispatch(q,c).hours,undefined);
 assert.equal(dispatch('1 hour overtime',{...c,plan:defaults[0]}).hours,undefined);
 assert.deepEqual(before,c);
});
test('boss recommendation respects the daily damage cap',()=>{
 assert.match(dispatch('Boss tactics',c).message,/deal 5 damage/);
});
test('briefing carries over callsign and priority',()=>{
 assert.match(dispatch('Brief me',c).message,/Good morning, Ace.*Pack lunch/);
 assert.match(dispatch('Next quest',c).message,/Walk · 20 XP/);
 assert.equal(dispatch('tell me a joke',c),null);
});
