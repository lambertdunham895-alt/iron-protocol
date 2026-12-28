import {battles,campaignStats} from './forge.js';
import {branchesFor,heraldry,pillars,lookup,amount,choose,makeTask} from './pillars.js';
import {weekOf,offset} from './records.js';

export const ranks=[
 ['Recruit',0],['Warrior',500],['Spartan',1500],['Centurion',3500],
 ['Gladiator',7500],['Commander',15000],['Warlord',30000],
 ['Iron Lion',50000],['Legendary',100000]
];
export const traits=['Discipline','Strength','Endurance','Intelligence','Leadership','Wealth','Legacy'];
const challenges=[
 ['Explain one new idea in your own words','Practice a skill for 10 minutes','Solve a problem two different ways','Test one thing you learned about AI','Teach someone a shortcut','Read five pages and summarize them','Write down one lesson from this week'],
 ['Plan one step toward a paying client','Improve one portfolio example','Draft a reply to a potential buyer','Review one recurring expense','Improve a service description','Build a small demo for your portfolio','Review the week’s spending'],
 ['Ask about the best part of the week','Share a story from your childhood','Give specific praise for effort','Solve a puzzle together','Give ten minutes of undivided attention','Plan a weekend activity together','Play a game together']
];
export function missions(day){
 const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 return [3,5,6].map((id,i)=>({id,label:challenges[i][n%7]}));
}
export function completed(day,log,workouts){
 const name=[null,'A','walk','B','walk','C',null][new Date(day+'T12:00:00').getDay()];
 const plan=workouts[name];
 return !!(log&&plan&&plan.exercises.every((ex,i)=>Array.from({length:ex.sets},(_,j)=>log['ex'+i]?.[j]).every(Boolean)));
}
export function progression(data,today,list,workouts,resetIds,best){
 const activity={},counts={},defeated={},recent=traits.map(()=>0),since=offset(today,-7);
 let disciplineDays=0;
 const totals=traits.map(()=>0), weeks={}, daily={};
 let habits=0,sessions=0,missionsDone=0,resets=0,family=0;
 const dates=new Set([today,...Object.keys(data.habits),...Object.keys(data.workoutLog),...Object.keys(data.missions||{}),...Object.keys(data.boards||{})]);
 for(const day of [...dates].sort()){
  if(day>today)continue;
  const log=activity[day]={habits:0,missions:0,sessions:0};
  let points=0;
  let discipline=false;
  const award=(id,x)=>{
   totals[id]+=x;points+=x;
   if(day>=since&&day<today)recent[id]+=x;
   if(id===0)discipline=true;
  };
  for(const h of list(day)){
   if(!data.habits[day]?.[h.id])continue;
   award(h.id==='workout'?1:h.id==='walk'?2:0,10);
   habits++;log.habits++;
  }
  if(completed(day,data.workoutLog[day],workouts)){
   award([2,4].includes(new Date(day+'T12:00:00').getDay())?2:1,40);
   sessions++;log.sessions++;
  }
  for(const {id} of missions(day)){
   if(!data.missions?.[day]?.[id])continue;
   award(id,20);missionsDone++;log.missions++;
   if(id===6)family++;
  }
  const checks=data.boards?.[day]?.done||{};
  for(const [key,done] of Object.entries(checks).sort(([a],[b])=>Number(a.startsWith("boss"))-Number(b.startsWith("boss")))){
   if(!done)continue;
   const task=lookup[key];
   if(task.skill==='Boss'){
    if(defeated[key]||branchesFor(task.main,counts).some(b=>b.count<3))continue;
    defeated[key]=day;
   }
   counts[key]=(counts[key]||0)+1;
   for(const [id,value] of Object.entries(task.awards))award(Number(id),value);
   missionsDone++;log.missions++;
   if(task.main===6)family++;
  }
  if(discipline)disciplineDays++;
  daily[day]=points;
  if(points){
   const week=weekOf(day);
   weeks[week]=(weeks[week]||0)+1;
  }
 }
 const wins=Object.values(weeks).filter(n=>n>=5).length;
 totals[0]+=wins*100;
 for(const [week,checks] of Object.entries(data.resets)){
  if(week>today||weekOf(week)!==week)continue;
  const count=resetIds.filter(id=>checks[id]).length;
  totals[4]+=count*10;
  if(count===resetIds.length)resets++;
 }
 const boss=battles(activity,today);
 const campaigns=(data.campaigns||[]).map(c=>campaignStats(c,activity,today));
 totals[1]+=boss.victories*50;
 for(const c of campaigns)if(c.won)totals[0]+=c.reward;
 const xp=totals.reduce((a,b)=>a+b,0);
 const index=ranks.filter(([,threshold])=>xp>=threshold).length-1;
 const badges=[
  ['First spark','Check a habit',habits,1,'bolt'],
  ['Full force','Finish a session',sessions,1,'dumbbell'],
  ['On a roll','Days in one habit streak',best,7,'flame'],
  ['Clean slate','Finish a weekly reset',resets,1,'refresh'],
  ['Field tested','Complete daily missions',missionsDone,10,'target'],
  ['Time together','Legacy missions',family,5,'home'],
  ['Hold the line','Win five-day challenges',wins,4,'shield'],
  ['Iron will','Check off habits',habits,100,'checkCircle']
 ];
 const legacy=!!data.missions?.[today];
 const primary=legacy?[]:data.boards?.[today]?.primary||choose(today,recent,!!data.overtime[today]);
 const board=legacy?missions(today).map(t=>makeTask(t.id,t.id,'Classic',t.label,0,{[t.id]:20})):primary.map(key=>lookup[key]);
 const main=board.map(t=>({...t,done:!!(legacy?data.missions[today][t.id]:data.boards?.[today]?.done[t.id])}));
 const six=pillars.map(x=>({...x,xp:amount(totals,x.id),recent:amount(recent,x.id),level:1+Math.floor(amount(totals,x.id)/100)}));
 const receipts=Object.entries(data.receipts||{}).filter(([day])=>day<=today);
 const revenue=receipts.reduce((sum,[,n])=>sum+n,0);
 const month=receipts.filter(([day])=>day.startsWith(today.slice(0,7))).reduce((sum,[,n])=>sum+n,0);
 const titles=[
  ['The Iron Father',family,100,'Legacy missions'],
  ['The Unbreakable',disciplineDays,100,'days earning Discipline activity XP'],
  ['The Architect',counts.project||0,10,'completed AI projects'],
  ['The Self-Made',revenue/100,10000,'dollars in business revenue'],
  ['The Sovereign',Math.min(...six.map(x=>x.level)),50,'levels in every pillar']
 ];
 const title=titles[data.honor];
 const honor=title&&title[1]>=title[2]?{name:title[0],icon:heraldry[data.honor][0],color:heraldry[data.honor][1],line:heraldry[data.honor][2]}:null;
 return {honor,primary,main,six,counts,defeated,titles,month,revenue,boss,campaigns,xp,level:1+Math.floor(xp/200),index,rank:ranks[index][0],next:ranks[index+1],totals,badges,
  activity:daily[today],days:weeks[weekOf(today)]||0};
}
