import {offset} from './records.js';
import {display,fits} from './plans.js';
import {adapt} from './adapt.js';
import {strike} from './forge.js';

export function overtimeRequest(input){
 const words={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,half:.5,an:1,a:1};
 const text=input.toLowerCase().replace(/half an hour/g,'0.5 hours').replace(/(one|two|three|four|\d+) and a half/g,(_,n)=>(words[n]??Number(n))+.5+'');
 if(!/\b(overtime|over time|ot|extra hours?|hours? extra|hours? late)\b/.test(text))return null;
 if(/\b(clear|reset|remove|no|cancel)\b/.test(text))return 0;
 const matches=[...text.matchAll(/(?:^|\s)(-?\d+(?:\.\d+)?|\.5|zero|one|two|three|four|five|six|half|an|a)\s*(hours?|hrs?|h|minutes?|mins?)\b/g)];
 if(matches.length)return matches.reduce((t,[,n,u])=>t+(words[n]??Number(n))/(u.startsWith('m')?60:1),0);
 return null;
}
export function dispatch(input,c){
 const {todayKey:day,now,p,plan,dayPlan,data,rows,quests,schedule}=c;
 const name=data.callsign||'Lambert';
 const text=input.toLowerCase();
 const count=rows.filter(h=>data.habits[day]?.[h.id]).length;
 const active=p.campaigns.find(x=>!x.finished);
 const undone=quests.filter(q=>!q.done);
 const next=undone[0];
 const session=quests.find(q=>q.group==='sessions');
 const tasks=undone.filter(q=>q.group==='missions');
 const done=3-tasks.length;
 const priority=data.reports?.[offset(day,-1)]?.priority;
 const nextEvent=schedule.find(s=>s.minute>now);
 const reply=(message,tab,label)=>({message,tab,label});
 const event=nextEvent?'Next up, '+nextEvent.label+' at '+nextEvent.time+'.':'Your scheduled day is complete.';
 const recommendation=next?next.title+' · '+next.xp+' XP.':'All listed quests complete.';
 const review='You logged '+count+' of '+rows.length+' habits and '+done+' of 3 missions. That’s '+p.activity+' activity XP today.'+
  (session?(session.done?' Workout complete.':' Your workout is still open.'):' Today is a rest day.')+
  (p.boss.hp===0?' Weekly boss defeated.':'')+
  (data.reports?.[day]?.priority?' Tomorrow’s priority is '+data.reports[day].priority+'.':' Pick one priority for tomorrow.');
 const h=overtimeRequest(input);
 if(h!==null){
  if(/\b(tomorrow|yesterday|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(text))return reply('I can only adjust today here. Open Schedule for your weekly routine.','schedule','Open schedule');
  if(!plan.work)return reply('No shift is scheduled today. Your plan is unchanged.','schedule','Open schedule');
  if(h<0||h>4||!Number.isInteger(h*2)||!fits(plan,h))return reply('Choose 0 to 4 total overtime hours in 30-minute steps that fit before midnight.','command','Adjust today');
  const revised=adapt(plan,h,data.overrides?.[day]);
  if(revised.error)return reply(revised.error+' No changes made.','command','Resolve conflict');
  const t=revised.times;
  const items=['Work ends '+display(t[2]),'Workout / walk '+display(t[3]),...(plan.meals.length?['Meal 2 '+display(t[8])]:[]),'Bedtime '+display(t[6])];
  const summary='Today with '+h+' total overtime hours.\n'+items.join('\n')+(revised.gap<30?'\nOnly '+revised.gap+' minutes before the next reminder.':'');
  return {day,message:summary+(c.overtime===h?'\nAlready scheduled.':'\nApply this change for today?'),summary,hours:c.overtime===h?undefined:h};
 }
 if(/overtime|over time|\bot\b/.test(text))return reply('You have '+c.overtime+' hours of overtime today. Tell me the total, for example “two hours overtime.”','command','Adjust today');
 if(p.six){
  const trait=p.six.find(x=>text.includes(x.name.toLowerCase()));
  if(trait&& !/review|brief/.test(text)){
   const task=p.main.find(t=>!t.done&&t.main===trait.id);
   return reply(trait.name+' is level '+trait.level+' with '+trait.xp+' XP. '+(task?task.label+' for '+task.xp+' total XP.':'Open Six Pillars to choose a side quest.'),'pillars','Six Pillars');
  }
  if(/pillars|weakest|needs attention/.test(text)){
   const least=Math.min(...p.six.map(x=>x.recent));
   return reply(p.six.map(x=>x.name+' · Level '+x.level).join('\n')+'\nLeast activity in the previous seven days · '+p.six.filter(x=>x.recent===least).map(x=>x.name).join(', ')+'.','pillars','Six Pillars');
  }
  if(/legendary title|my titles/.test(text)){
   return reply(p.titles.map(([name,n,goal])=>name+' · '+(n>=goal?'Unlocked':n+' of '+goal)).join('\n'),'pillars','View titles');
  }
  if(/daily missions|primary missions/.test(text))return reply(tasks.map(q=>q.title+' · '+q.xp+' XP').join('\n')||'All three daily missions complete.','pillars','Six Pillars');
 }
 if(/review|evening|debrief|how did i|end my day|wrap up|report/.test(text))return reply(review,'command','Write report');
 if(/brief|good morning|start my day|^hello|^hey|^hi\b/.test(text)){
  if(now>=dayPlan.times[5]&&!/morning/.test(text))return reply('Good evening, '+name+'. '+review,'command','Write report');
  return reply((now<720?'Good morning, ':'Good afternoon, ')+name+'. '+(p.honor?p.honor.line+' ':'')+(priority?'Your priority is '+priority+'. ':'')+event+'\n\n'+(next?'Suggested quest · ':'')+recommendation+' '+(p.boss.hp?p.boss.name+' has '+p.boss.hp+' HP left.':'This week’s boss is down.'),'command','Open command center');
 }
 if(/boss|damage|warden|usurper|tyrant|battle|\bhp\b/.test(text)){
  const boss=p.boss;
  if(!boss.hp)return reply(boss.name+' is defeated. You earned 50 Strength XP. The next battle starts Sunday.','forge','The Forge');
  const budget=Math.min(40-boss.hits,boss.hp);
  if(!budget)return reply('Daily damage cap reached. '+boss.hp+' HP left. Your next checks still earn XP.','forge','The Forge');
  const options=undone.map(q=>({...q,dmg:Math.min(budget,strike({habits:0,missions:0,sessions:0,[q.group]:1},boss.weak))})).sort((a,b)=>b.dmg-a.dmg);
  const hit=options[0];
  return reply(boss.name+' has '+boss.hp+' HP left. '+(hit?hit.title+' can deal '+hit.dmg+' damage and earn '+hit.xp+' XP.':'All listed quests complete.')+' Up to '+budget+' more damage today.',hit?.action||'command','View objectives');
 }
 if(/tired|exhausted|overwhelmed|rough day|motivat|behind/.test(text))return reply('Keep it small, '+name+'. '+(tasks.length?'Try just one mission. '+tasks[0].title+'. ':'You’ve already finished your missions. ')+'Leave the rest open if needed.','command','Review today');
 if(/workout|training|lift|fitness/.test(text))return reply(session?session.title+' · '+(session.done?'Complete.':'Scheduled for '+display(dayPlan.times[3])+'. '+(now>=dayPlan.times[3]?'Check Command Center for a later opening.':'Finish all sets for 40 XP.')):'Rest day. There’s no scheduled workout.','fitness','Open fitness');
 if(/schedule|next up|shift|late|bed|sleep|meal|dinner|lunch|practice|plan today/.test(text)){
  const future=schedule.filter(s=>s.minute>now);
  return reply(future.length?future.map(s=>s.time+' · '+s.label).join('\n'):event,'schedule','Full schedule');
 }
 if(/\bxp\b|level|rank|progress|stats|how am i/.test(text))return reply(p.rank+' · Level '+p.level+'. '+p.xp+' lifetime XP, '+(200-p.xp%200)+' to level up. '+(p.next?(p.next[1]-p.xp)+' XP to '+p.next[0]+'.':'You hold the highest rank.'),'profile','View profile');
 if(/campaign/.test(text))return reply(active?active.name+' · '+active.count+' of '+active.target+' qualifying days. '+(active.won?'Goal reached.':'Ends '+active.end+'.'):'You have no active campaign.','forge','The Forge');
 if(/habit|streak/.test(text))return reply(count+' of '+rows.length+' checked. '+(count<rows.length?'Remaining · '+rows.filter(h=>!data.habits[day]?.[h.id]).map(h=>h.label).join(', '):'All habits complete.'),'habits','Habit log');
 if(/next quest|next mission/.test(text))return reply(recommendation,next?.action||'command','View objectives');
 if(/mission|quest|what.*next|what should|priorit/.test(text))return reply(undone.map(q=>q.title+' · '+q.xp+' XP').join('\n')||recommendation,'command','Quest log');
 return null;
}
