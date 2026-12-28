import test from 'node:test';
import assert from 'node:assert/strict';
import {standDown,followUp} from '../src/conversation.js';
test('only explicit stop commands stand down',()=>{
 for(const text of ['Stand down, LEGION!','Legion, stand down.','Stop listening','End conversation'])assert.ok(standDown(text));
 assert.equal(standDown('Should I stand down tomorrow?'),false);
});
test('quest follow-ups carry context and never repeat an action',()=>{
 const quests=[{key:'a',title:'First',xp:10},{key:'b',title:'Second',xp:20}];
 const first=followUp('What’s my next quest?',null,quests);
 assert.equal(first.quest,'a');
 const xp=followUp('How much XP is that?',first,quests);
 assert.match(xp.message,/10 XP/);
 assert.equal(followUp('And after that?',xp,quests).quest,'b');
 assert.equal(followUp('Repeat that',{message:'Confirm?',hours:2},quests).hours,undefined);
 assert.equal(followUp('My schedule',first,quests),null);
});
