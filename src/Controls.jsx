import {useState,useEffect} from "react";
import {days,clock,minutes,validPlan,display} from './plans';

export function EditRoutine({plans,save}){
 const [day,select]=useState(new Date().getDay());
 const [draft,set]=useState(plans[day]);
 const [message,say]=useState('');
 const dirty=JSON.stringify(draft)!==JSON.stringify(plans[day]);
 const fields=['Wake up','Start work','Finish work','Workout / walk','Prepare','Wind down','Bedtime'];
 return <details className="control">
  <summary>Edit weekly routine</summary>
  <p>Set a repeating schedule for each day. Overtime only changes today.</p>
  <div className="days">{days.map((name,i)=><button key={name} aria-pressed={day===i} onClick={()=>{
   if(i===day||dirty&&!confirm('Discard unsaved times?'))return;
   select(i);set(plans[i]);say('');
  }}>{name}</button>)}</div>
  <label className="inline"><input type="checkbox" checked={draft.work} onChange={e=>{set({...draft,work:e.target.checked});say('')}}/> Work on {days[day]}</label>
  {fields.map((name,i)=>!draft.work&&[1,2].includes(i)?null:
    <label className="pair" key={name}>{name}<input type="time" value={clock(draft.times[i])} onChange={e=>{
      if(e.target.value)set({...draft,times:draft.times.map((n,j)=>i===j?minutes(e.target.value):n)});
      say('');
    }}/></label>)}
  <p>{draft.meals.length?'Meals at '+draft.times.slice(7).map(display).join(' and ')+'. Edit times in Meals.':'No meals scheduled.'}</p>
  <button className="primary" onClick={()=>{
    if(!validPlan(draft))return say('Keep events in order within one day, with meals between waking and bedtime.');
    say(save(day,draft)?days[day]+' saved.':'Could not save. Check today’s overtime.');
  }}>Save {days[day]}</button>
  <div role="status">{message}</div>
 </details>
}

export function EditHabits({rows,save}){
 const [name,set]=useState(''),[edit,choose]=useState(null),[message,say]=useState('');
 function clear(){set('');choose(null)}
 function submit(e){
  e.preventDefault();
  const label=name.trim();
  if(!label||rows.some(h=>h.id!==edit&&h.label.toLowerCase()===label.toLowerCase()))return say('Enter a unique name.');
  const next=edit?rows.map(h=>h.id===edit?{...h,label}:h):[...rows,{label,id:'custom-'+Date.now(),icon:'target'}];
  if(save(next)){clear();say('Saved for today and future days.')}
 }
 return <details className="control">
  <summary>Manage daily habits</summary>
  <p>Changes start today. Previous days keep their scores.</p>
  <form onSubmit={submit}>
   <input aria-label="Habit name" value={name} onChange={e=>{set(e.target.value);say('')}} maxLength={55} placeholder="Read for 15 minutes" required/>
   <button className="primary" disabled={!edit&&rows.length>=30}>{edit?'Save name':'Add habit'}</button>
   {edit&&<button onClick={clear} type="button">Cancel</button>}
  </form>
  <div role="status">{message}</div>
  {rows.map(h=><div className="manage" key={h.id}><button onClick={e=>{choose(h.id);set(h.label);say('');e.target.closest('details').querySelector('input').focus()}}>{h.label} <small>Rename</small></button>
   <button disabled={rows.length===1} onClick={()=>{if(confirm('Remove '+h.label+' starting today?')&&save(rows.filter(r=>r.id!==h.id))){clear();say('Removed from your routine.')}}}>Remove</button></div>)}
 </details>
}

export function MealPlan({plans,save,meals,ot}){
 const [day,select]=useState(new Date().getDay());
 const [draft,set]=useState(plans[day]);
 const [message,say]=useState('');
 const dirty=JSON.stringify(draft)!==JSON.stringify(plans[day]);
 function update(patch){set({...draft,...patch});say('')}
 return <details className="control">
  <summary>Plan weekly meals</summary>
  <p>Choose dishes for each day. Saving updates the shopping list and timeline.</p>
  <div className="days">{days.map((name,i)=><button key={name} aria-pressed={day===i} onClick={()=>{
    if(day===i||dirty&&!confirm('Discard unsaved meals?'))return;
    select(i);set(plans[i]);say('');
  }}>{name}</button>)}</div>
  <label className="inline"><input type="checkbox" checked={!!draft.meals.length} onChange={e=>update({meals:e.target.checked?[0,0]:[]})}/> Plan meals on {days[day]}</label>
  {draft.meals.map((choice,i)=><div className="dish" key={i}>
    <label className="pair">{meals[i].label}<input type="time" value={clock(draft.times[7+i])} onChange={e=>{if(e.target.value)update({times:draft.times.map((n,j)=>j===i+7?minutes(e.target.value):n)})}}/></label>
    <select aria-label={'Dish '+(i+1)} value={choice} onChange={e=>update({meals:draft.meals.map((v,j)=>i===j?Number(e.target.value):v)})}>
     {meals[i].suggestions.map((s,j)=><option key={j} value={j}>{s.dish}</option>)}
    </select>
    <p>{meals[i].suggestions[choice].needs.join(' · ')}</p>
    <DishGuide meal={meals[i]} choice={choice}/>
  </div>)}
  <button className="primary" onClick={()=>{
    if(!validPlan(draft))return say('Schedule both meals in order between '+display(draft.times[0])+' and '+display(draft.times[6])+'.');
    say(save(day,draft)?'Meal plan saved.':'Could not save. Check today’s overtime.');
  }}>Save meals</button>
  <div role="status">{message}</div>
 </details>
}

export function Timer({end,start}){
 const [now,tick]=useState(Date.now());
 useEffect(()=>{
  if(!end)return;
  const id=setInterval(()=>tick(Date.now()),250);
  return ()=>clearInterval(id);
 },[end]);
 const left=Math.max(0,Math.ceil((end-now)/1000));
 return <div className={end?"control timer running":"control timer"}>
  <div className="line"><h2>Rest timer</h2><strong>{!end?'Ready':left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Rest complete'}</strong></div>
  <div className="choices">{[30,60,90,120].map(s=><button key={s} onClick={()=>{tick(Date.now());start(Date.now()+s*1000)}}>{s}s</button>)}<button disabled={!end} onClick={()=>start(0)}>Clear</button></div>
 </div>
}

export function SetLog({ex,index,entry,save,last}){
 const seconds=ex.reps.includes('sec'),walk=ex.reps.includes(' min');
 const unit=seconds?'Sec':walk?'Min':'Reps';
 const [status,say]=useState('');
 const rows=Array.from({length:ex.sets},(_,i)=>i);
 const values=[...(entry||[]),...(last?.history||[])].filter(Boolean);
 const best=values.sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0];
 return <details className="control log">
  <summary>Log {unit.toLowerCase()} & load</summary>
  {best&&<p className="best">Best set · {best[1]?best[1]+" lb × ":""}{best[0]} {unit.toLowerCase()}</p>}
  {last&&<p>Last · {last.date} · {last.values.map(v=>v?v[0]+' '+unit.toLowerCase()+(v[1]?' × '+v[1]+' lb':''):'–').join(' / ')}</p>}
  <form onChange={()=>say('')} onSubmit={e=>{
   e.preventDefault();
   const data=new FormData(e.currentTarget);
   const values=rows.map(i=>data.get('r'+i)?[Number(data.get('r'+i)),Number(data.get('w'+i))]:null);
   if(rows.some(i=>!values[i]&&data.get('w'+i)))return say('Enter '+unit.toLowerCase()+' for each load.');
   if(save(index,values))say('Set details saved.');
  }}>
   <div className="setrow"><small>Set</small><small>{unit}</small><small>Load (lb)</small></div>
   {rows.map(i=><div className="setrow" key={i}>{i+1}
    <input aria-label={unit+' '+(i+1)} name={'r'+i} type="number" inputMode="numeric" min="1" max="9999" defaultValue={entry?.[i]?.[0]??''}/>
    <input aria-label={'Load '+(i+1)} name={'w'+i} type="number" inputMode="decimal" min="0" max="9999" step="0.01" placeholder="0" defaultValue={entry?.[i]?.[1]??''}/>
   </div>)}
   <button className="primary">Save sets</button>
   <div role="status">{status}</div>
  </form>
 </details>
}

export function Budget({budget,save,items,checked}){
 const [message,say]=useState('');
 const prices=budget.prices||{};
 const sum=names=>names.reduce((v,n)=>v+(prices[n]||0),0);
 const money=n=>'$'+(n/100).toFixed(2);
 const diff=budget.limit-sum(items);
 return <details className="control">
  <summary>Grocery budget · {money(sum(items))}</summary>
  <p>{items.filter(n=>prices[n]!=null).length} of {items.length} priced · {money(sum(items.filter(n=>checked[n])))} checked</p>
  {budget.limit>0&&<strong>{money(Math.abs(diff))} {diff<0?'over budget':'remaining'} based on entered prices</strong>}
  <form onChange={()=>say('')} onSubmit={e=>{
   e.preventDefault();
   const fields=new FormData(e.currentTarget);
   const cost=v=>Math.round(Number(v)*100);
   const next={...prices};
   items.forEach((name,i)=>{const value=fields.get('item'+i);if(value)next[name]=cost(value);else delete next[name]});
   if(save({limit:cost(fields.get('limit')),prices:next}))say('Budget saved.');
  }}>
   <p>Enter the total price for each item this week.</p>
   {['Weekly budget',...items].map((n,i)=><label className="pair" key={i===0?'limit':'item-'+n}>{n}<input type="number" inputMode="decimal" min="0" max="99999" step="0.01" placeholder="0.00" name={i?'item'+(i-1):'limit'} defaultValue={i?prices[n]!=null?prices[n]/100:'':budget.limit?budget.limit/100:''}/></label>)}
   <button className="primary">Save budget</button><div role="status">{message}</div>
  </form>
 </details>
}

const ideas=[
 ['Layer warm brown rice and broccoli in a bowl. Slice grilled chicken across the grain and lay it on top. Finish with lemon and black pepper.',
  'Spoon warm quinoa into a bowl. Fold chopped roasted peppers into cooked ground turkey. Scatter the mixture over the quinoa and season with smoked paprika.',
  'Split a baked sweet potato and fluff the inside. Top with cooked steak tips. Toss steamed green beans with garlic and serve alongside.',
  'Flake cooked salmon into large pieces. Add to a bowl of rice with steamed broccoli. Finish with a squeeze of lemon.'],
 ['Halve roasted potatoes and Brussels sprouts. Toss them with a little mustard and olive oil, then serve with sliced grilled chicken thighs.',
  'Toss cooked beef strips with sautéed mixed vegetables in a hot skillet. Add a splash of soy sauce and serve over brown rice.',
  'Fold chopped roasted asparagus into warm quinoa. Top with baked salmon and finish with lemon zest and dill.',
  'Mash a baked sweet potato with black pepper. Slice a cooked pork chop over the mash and serve with steamed green beans.']
];
export function DishGuide({meal,choice}){
 return <details className="guide">
  <summary>Quick assembly</summary>
  <p>{ideas[meal.label==='Meal 1'?0:1][choice]}</p>
  <small>Use cooked ingredients. Seasonings optional.</small>
 </details>
}
