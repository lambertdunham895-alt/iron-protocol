// Existing score slots stay stable. Endurance (2) is displayed under Strength.
export const pillars=[
 [3,'Intelligence','Scholar','bolt','#66bcff','The Architect','Ship an AI agent that solves a real problem'],
 [5,'Wealth','Entrepreneur','chart','#ffcb58','The First Contract','Deliver paid work to a new client'],
 [6,'Legacy','Guardian','home','#5ce1ae','The Timekeeper','Finish a project together and let Nolan lead the last step'],
 [4,'Leadership','Commander','target','#bd9aff','The Mirror','Review 30 days of one behavior and describe what changed'],
 [1,'Strength','Vanguard','dumbbell','#ff4935','The Plateau','Finish a week of planned training and review your log'],
 [0,'Discipline','Sentinel','shield','#d3dce9','The Watch','Follow your evening routine for seven days']
].map(([id,name,role,icon,color,boss,trial])=>({id,name,role,icon,color,boss,trial}));
const catalog=[
 ['lesson',3,'Study','Complete a 15-minute AI lesson',15,25],
 ['read',3,'Study','Read five pages and explain the main idea',10,10],
 ['test',3,'Build','Test a prompt with two different examples',5,15],
 ['project',3,'Build','Finish and test a new AI project',0,250],
 ['automation',3,'Build','Build a working automation for a business',0,100,{5:25}],
 ['prospect',5,'Sales','Find one business that needs your service',10,15],
 ['pitch',5,'Sales','Draft a tailored Fiverr proposal',10,20,{4:5}],
 ['review',5,'Finance','Review today’s spending',5,10],
 ['site',5,'Sales','Deliver a finished client website',0,100,{3:40,4:20}],
 ['budget',5,'Finance','Check a recurring cost against your budget',5,10],
 ['talk',6,'Connection','Ask Nolan about his day and listen without distractions',5,15],
 ['time',6,'Connection','Spend 20 minutes together without phones',20,20],
 ['teach',6,'Mentoring','Teach Nolan a practical skill',10,30,{4:10}],
 ['game',6,'Mentoring','Build a small AI game with Nolan',0,50,{3:30,4:25}],
 ['practice',6,'Connection','Practice a sport together',15,25,{1:10}],
 ['plan',4,'Judgment','Choose tomorrow’s most important commitment',5,10],
 ['feedback',4,'Communication','Give someone specific, useful feedback',5,20],
 ['own',4,'Judgment','Own a mistake and take a step to fix it',10,30],
 ['speak',4,'Communication','Start a conversation you’ve been putting off',10,30],
 ['form',1,'Technique','Review your form on one exercise',5,15],
 ['route',1,'Preparation','Plan a walking route for your next free window',5,10],
 ['gear',1,'Preparation','Set out your gear for the next session',5,10],
 ['progress',1,'Technique','Compare two training logs and choose one adjustment',10,20,{3:5}],
 ['focus',0,'Focus','Finish one task with distractions silenced',10,15],
 ['clear',0,'Routine','Reset your workspace for tomorrow',5,10],
 ['block',0,'Focus','Block out time for tomorrow’s priority',5,10],
 ['routine',0,'Routine','Remove one obstacle to your morning routine',5,15]
];
export const tasks=catalog.map(([id,main,skill,label,minutes,value,extra])=>makeTask(id,main,skill,label,minutes,{[main]:value,...extra}));
export function makeTask(id,main,skill,label,minutes,awards){
 const type=pillars.filter(x=>awards[x.id]).map(x=>x.name+' +'+awards[x.id]).join(' · ');
 return {id,main,skill,label,minutes,awards,type,xp:Object.values(awards).reduce((a,b)=>a+b,0)};
}
export const trials=pillars.map(x=>makeTask('boss'+x.id,x.id,'Boss',x.trial,0,{[x.id]:100}));
export const lookup=Object.fromEntries([...tasks,...trials].map(t=>[t.id,t]));
export function validBoard(row,legacy){
 if(!row||typeof row!=='object'||!Array.isArray(row.primary)||!row.done||typeof row.done!=='object'||Array.isArray(row.done))return false;
 const {primary,done}=row;
 return primary.length===(legacy?0:3)&&primary.every(id=>typeof id==='string'&&Object.hasOwn(lookup,id)&&lookup[id].minutes>0)&&
  new Set(primary.map(id=>lookup[id].main)).size===primary.length&&
  Object.entries(done).every(([key,value])=>Object.hasOwn(lookup,key)&&typeof value==='boolean');
}
export const amount=(values,id)=>values[id]+(id===1?values[2]:0);
export function choose(day,recent,short){
 const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
 const order=pillars.slice(n%6).concat(pillars.slice(0,n%6));
 return order.sort((a,b)=>amount(recent,a.id)-amount(recent,b.id)).slice(0,3).map(x=>{
  const options=tasks.filter(t=>t.main===x.id&&t.minutes&&t.minutes<=(short?5:15));
  return options[(n+x.id)%options.length].id;
 });
}
export function toggleTask(data,today,p,id){
 if(typeof id==='number'){
  const checks=data.missions?.[today]||{};
  return {...data,missions:{...data.missions,[today]:{...checks,[id]:!checks[id]}}};
 }
 const row=data.boards?.[today]||{primary:p.primary,done:{}};
 return {...data,boards:{...data.boards,[today]:{...row,done:{...row.done,[id]:!row.done[id]}}}};
}
export function branchesFor(id,counts){
 const options=tasks.filter(t=>t.main===id);
 return [...new Set(options.map(t=>t.skill))].map(skill=>({
  skill,count:options.filter(t=>t.skill===skill).reduce((a,t)=>a+(counts[t.id]||0),0)
 }));
}
export const heraldry=[
 ['home','#5ce1ae','Time together builds your legacy.'],
 ['shield','#dde6ff','Your consistency is showing.'],
 ['hammer','#66bcff','Put your skills to work today.'],
 ['chart','#ffcb58','Keep building on what you earned.'],
 ['flame','#bd9aff','All six pillars stand strong.']
];
