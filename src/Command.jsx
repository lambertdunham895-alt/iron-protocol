import {useState} from 'react';
import {adapt} from './adapt';
import {clock,minutes,display,fits} from './plans';
import {missions,traits,completed} from './progression';
import {offset} from './records';
import './command.css';

function greeting(now){
 return now<720?'Good morning':now<1020?'Good afternoon':'Good evening';
}
export function Brief({go,quests,p,now,data,todayKey,dayPlan}){
 const next=quests.find(q=>!q.done);
 const prior=data.reports?.[offset(todayKey,-1)]?.priority;
 return <button className="brief" onClick={()=>go('command')}>
   <div className="line"><small>Command Center</small><b>Open ›</b></div>
   <strong>{greeting(now)}, {data.callsign||'Lambert'}.</strong>
   {prior&&<p>Priority · {prior}</p>}
   <div className="objective"><span>{next?.title||'Daily missions complete'}</span>{next&&<b>+{next.xp} XP</b>}</div>
   <div className="brief-foot">{p.activity} activity XP today · {dayPlan.block?dayPlan.block.name:'Adjust today’s plan'}</div>
 </button>
}
function Tactics({todayKey,data,commit,plan,overtime,dayPlan,quests,now}){
 const active=data.overrides?.[todayKey];
 const [retry,reschedule]=useState(active?.retry??null);
 const missed=now>=dayPlan.times[3]&&quests.some(q=>q.group==='sessions'&&!q.done);
 const [hours,setHours]=useState(overtime);
 const [anchor,lock]=useState(active?.anchor??false);
 const [enabled,enable]=useState(!!active?.block);
 const [name,setName]=useState(active?.block?.name||'');
 const [from,setFrom]=useState(clock(active?.block?.from??plan.times[3]));
 const [to,setTo]=useState(clock(active?.block?.to??Math.min(plan.times[6],plan.times[3]+60)));
 const [message,say]=useState('');
 const change={anchor,retry,block:enabled?{name:name.trim()||'Personal event',from:minutes(from),to:minutes(to)}:null};
 const preview=adapt(plan,hours,change);
 const error=preview.error||(!fits(plan,hours)?'Reduce overtime to keep all reminders on this day.':'');
 function apply(reset){
   const overrides={...data.overrides};
   if(reset||!anchor&&!enabled&&retry==null)delete overrides[todayKey];else overrides[todayKey]=change;
   if(commit({...data,overrides,overtime:{...data.overtime,[todayKey]:reset?0:hours}})){
     if(reset){reschedule(null);enable(false);lock(false);setHours(0);setName('')}
     say(reset?'Regular schedule restored.':'Today’s changes saved.');
   }
 }
 return <section className="slab tactics" onChange={()=>say('')}>
   <div className="line"><h2>Adjust today</h2><small>Today only</small></div>
   {plan.work&&<label className="pair">Overtime<select value={hours} onChange={e=>setHours(Number(e.target.value))}>
     {Array.from({length:9},(_,i)=><option key={i} value={i/2}>{i?'+'+i/2+' h':'None'}</option>)}
   </select></label>}
   {plan.work&&<label className="tick"><input type="checkbox" checked={anchor} onChange={e=>lock(e.target.checked)}/>Keep bedtime at {display(plan.times[6])}</label>}
   <label className="tick"><input type="checkbox" checked={enabled} onChange={e=>enable(e.target.checked)}/>Reserve time for an event</label>
   {enabled&&<>
    <input type="text" aria-label="Event name" maxLength={45} placeholder="Baseball practice" value={name} onChange={e=>setName(e.target.value)}/>
    <div className="range"><label>Starts<input type="time" value={from} onChange={e=>setFrom(e.target.value)}/></label>
     <label>Ends<input type="time" value={to} onChange={e=>setTo(e.target.value)}/></label></div>
    <p>Reminders inside this block move to the next open time. Times mark starts, not activity lengths.</p>
   </>}
   {(missed||retry!=null)&&<button className="retry" onClick={()=>{
     reschedule(retry==null?Math.min(1439,Math.ceil((now+1)/5)*5):null);say('');
   }}>{retry==null?'Workout still open · Find a later time':'Clear workout retry'}</button>}
   <div className="forecast"  aria-live="polite">
    <small>Plan preview</small>
    {error?<p role="alert">{error}</p>:<>
      {preview.block&&<div><strong>{preview.block.name}</strong><span>{display(preview.block.from)} – {display(preview.block.to)}</span></div>}
      {preview.changes.map(c=><div key={c.label}><strong>{c.label}</strong><span>{c.old} → {c.time}</span></div>)}
      {!preview.changes.length&&<p>Routine times unchanged.</p>}
            {!preview.changes.some(c=>c.label==='Bedtime')&&<div><strong>Bedtime</strong><span>{display(preview.times[6])}</span></div>}
      {preview.gap<30&&<p className="tight">Only {preview.gap} minutes between the workout reminder and your next item.</p>}
    </>}
   </div>
   <button className="forge-action" disabled={!!error} onClick={()=>apply(false)}>Apply to today</button>
   {(active||overtime>0)&&<button className="undo-plan" onClick={()=>apply(true)}>Restore regular schedule</button>}
   {message&&<p role="status">{message}</p>}
 </section>
}
function Debrief({todayKey,data,commit}){
 const last=data.reports?.[todayKey]||{};
 const [saved,setSaved]=useState(false);
 const history=Object.entries(data.reports||{}).filter(([day])=>day<todayKey).sort(([a],[b])=>b.localeCompare(a));
 return <section className="slab report">
  <h2>After action report</h2>
  <form onChange={()=>setSaved(false)} onSubmit={e=>{
   e.preventDefault();
   const report=Object.fromEntries(new FormData(e.currentTarget));
   setSaved(commit({...data,reports:{...data.reports,[todayKey]:report}}));
  }}>
   {Object.entries({win:'What went well?',lesson:'What will you change?',priority:'Tomorrow’s top priority'}).map(([k,label])=>
    <label key={k}>{label}<input type="text" name={k} maxLength={160} defaultValue={last[k]||''}/></label>)}
   <button className="forge-action">Save report</button>
   {saved&&<p role="status">Report saved on this device.</p>}
  </form>
  {!!history.length&&<details><summary>Earlier reports ({history.length})</summary>
   {history.map(([day,r])=><article key={day}><small>{day}</small>
   {r.win&&<p>Win · {r.win}</p>}{r.lesson&&<p>Change · {r.lesson}</p>}{r.priority&&<p>Next priority · {r.priority}</p>}</article>)}
  </details>}
 </section>
}
export function Command(props){
 const {go,quests,p,data,todayKey,commit,now,dayPlan}=props;
 const active=p.campaigns.find(c=>!c.finished);
 const yesterday=data.reports?.[offset(todayKey,-1)]?.priority;
 return <div className="command">
  <div className="line"><button onClick={()=>go('home')}>‹ Home</button><small>Level {p.level} · {p.rank}</small></div>
  <h1>Command Center<i/></h1>
  <section className="slab">
   <h2>{greeting(now)}, {data.callsign||'Lambert'}</h2>
   {yesterday&&<p>Today’s priority · {yesterday}</p>}
   <div className="intel"><div><b>{p.activity}</b>Activity XP</div><div><b>{Math.min(p.days,5)}/5</b>Active days</div><div><b>{p.boss.hp}</b>Boss HP</div></div>
   {active&&<p>{active.name} · {active.count}/{active.target} days · {active.won?'Won':active.days.includes('today')?'Today still open':'Today counted'}</p>}
   <p>{p.boss.hp===0?'Boss defeated this week.':p.boss.hits>=40?'Daily damage cap reached. XP still counts.':p.boss.name+' takes double damage from '+(p.boss.weak==='sessions'?'workouts':p.boss.weak)+'.'}</p>
  </section>
  <section className="slab">
   <div className="line"><h2>Quest log</h2><small>{quests.filter(q=>q.done).length}/{quests.length}</small></div>
   {quests.map(q=><button key={q.key} className="mission" aria-pressed={q.action?undefined:q.done} onClick={()=>{
    if(q.action)return go(q.action);
    const group=data[q.group]||{};
    commit({...data,[q.group]:{...group,[todayKey]:{...group[todayKey],[q.id]:!q.done}}});
   }}>
    <span>{q.done?'✓':q.action?'›':''}</span><div><small>{q.type}</small>{q.title}</div>
    <b>{q.done?'Done':'+'+q.xp+' XP'}</b>
   </button>)}
   <p>Tap a mission to check it off. Habit and workout links open their logs. Each check counts once.</p>
  </section>
  <Tactics {...props}/>
  <Debrief {...props}/>
 </div>
}

export function questList(data,today,rows,p,now,plan,workouts){
 const campaign=p.campaigns.find(c=>!c.finished&&!c.won);
 const featured=campaign?.focus===1?'missions':campaign?.focus===2?'sessions':p.boss.hp&&p.boss.hits<40?p.boss.weak:'missions';
 const all=missions(today).map(({id,label})=>({id,title:label,group:'missions',key:'m'+id,
   type:traits[id],xp:20,done:!!data.missions?.[today]?.[id]}));
 const session=workouts[[null,'A','walk','B','walk','C',null][new Date(today+'T12:00:00').getDay()]];
 if(session)all.push({group:'sessions',key:'session',title:session.name,type:'Fitness',action:'fitness',xp:40,
   done:completed(today,data.workoutLog[today],workouts)});
 const favorites=now>=plan.times[4]?['prep','bed','water']:['water','walk','prep'];
 const habits=[...rows].sort((a,b)=>(favorites.includes(a.id)?favorites.indexOf(a.id):3)-(favorites.includes(b.id)?favorites.indexOf(b.id):3));
 const habit=habits.find(h=>!data.habits[today]?.[h.id]&&!(h.id==='wake'&&now>plan.times[0]+60))||habits.find(h=>!data.habits[today]?.[h.id])||habits[0];
 if(habit)all.push({title:habit.label,id:habit.id,group:'habits',key:'h'+habit.id,type:'Habit · open Habits for all',action:'habits',xp:10,done:!!data.habits[today]?.[habit.id]});
 return all.sort((a,b)=>Number(b.group===featured)-Number(a.group===featured));
}
