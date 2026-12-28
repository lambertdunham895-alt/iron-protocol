import {useState} from 'react';
import {branchesFor,tasks,trials,toggleTask} from './pillars';
import './pillars.css';

const money=cents=>'$'+(cents/100).toLocaleString('en-US',{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2});
export function PillarLink({p,go}){
 return <button className="pillarLink" onClick={()=>go('pillars')}>
  <strong>Six Pillars</strong><span>{p.main.filter(t=>t.done).length}/3 missions ›</span>
  <div>{p.six.map(x=><div key={x.id} style={{background:x.color}}/>)}</div>
 </button>
}
function FieldLog({data,today,commit,journal,p}){
 const field=journal?'journal':'receipts';
 const entries=data[field]||{};
 const [day,select]=useState(today);
 const [saved,save]=useState(false);
 return <details className="control logbook"><summary>{journal?'Legacy journal':'Road to $3,000 / month'}</summary>
  {!journal&&<>
   <p>{money(p.month)} this month · {money(p.revenue)} all time</p>
   <progress value={Math.min(300000,p.month)} max="300000" aria-label="Monthly revenue"/>
   <p>{[500,1000,3000].map(n=><span key={n}>{p.month>=100*n?'✓ ':'○ '}{money(100*n)}　</span>)}</p>
   <p>Record total business revenue received on the selected day. Saving replaces that day’s total.</p>
  </>}
  <form key={day} onChange={()=>save(false)} onSubmit={e=>{
   e.preventDefault();
   const raw=new FormData(e.currentTarget).get('entry').trim();
   const next={...entries};
   if(raw)next[day]=journal?raw:Math.round(Number(raw)*100);else delete next[day];
   save(commit({...data,[field]:next}));
  }}>
   <input type="date" required aria-label="Entry date" value={day} min="1900-01-01" max={today} onChange={e=>select(e.target.value)}/>
   {journal?<textarea name="entry" aria-label="Memory" maxLength={600} defaultValue={entries[day]||''} placeholder="What do you want Nolan to remember?"/>:
    <input type="number" min="0" max="99999" step=".01" inputMode="decimal" aria-label="Daily revenue in dollars" placeholder="Dollars received" name="entry" defaultValue={entries[day]/100||''}/>}
   <button className="primary">{journal?'Save memory':'Save revenue'}</button>
  </form>
  {saved&&<p role="status">Saved on this device.</p>}
  <p>Included in your backup. Clear the entry and save to remove it.</p>
  {Object.keys(entries).sort().reverse().map(k=><button key={k} className="logEntry" onClick={()=>{select(k);save(false)}}>{k} · {journal?entries[k]:money(entries[k])}</button>)}
 </details>
}
export function Missions({p,today,data,commit}){
 return <section className="slab">
  <div className="line"><h2>Daily missions</h2><strong>{p.main.filter(t=>t.done).length} / 3</strong></div>
  {p.main.map(t=><Mission key={t.id} t={t} done={t.done} toggle={()=>commit(toggleTask(data,today,p,t.id))}/>)}
  <p>{p.activity} activity XP today · Tap a check to undo.</p>
 </section>
}
function Mission({t,done,toggle,locked}){
 return <button className="mission" aria-pressed={done} disabled={locked} onClick={toggle}>
  <span>{done?'✓':''}</span><div><small>{t.type}</small>{t.label}</div>
  <b>{t.xp} XP{t.minutes>0&&<small>{t.minutes} min</small>}</b>
 </button>
}
export function Pillars(props){
 const {p,data,today,go,commit,Icon}=props;
 const [selected,pick]=useState(p.main[0].main);
 const x=p.six.find(v=>v.id===selected);
 const options=tasks.filter(t=>t.main===selected);
 const checks=data.boards?.[today]?.done||{};
 const branches=branchesFor(selected,p.counts);
 const trial=trials.find(t=>t.main===selected);
 const won=p.defeated[trial.id];
 const unlocked=branches.every(b=>b.count>=3);
 const toggle=t=>commit(toggleTask(data,today,p,t.id));
 return <div className="profile pillars" style={{'--accent':x.color}}>
  <div className="line"><button onClick={()=>go('home')}>‹ Home</button><button onClick={()=>go('profile')}>Level {p.level} · {p.rank} ›</button></div>
  <div className="line"><h1>Six Pillars<i/></h1><button onClick={()=>document.getElementById('dailyBoard').scrollIntoView()}>Missions ↓</button></div>
  <div className="pillarGrid">{p.six.map(v=><button key={v.id} aria-pressed={selected===v.id} style={{'--accent':v.color}} onClick={()=>pick(v.id)}>
   <Icon name={v.icon} size={22}/><strong>{v.name}</strong><small>LV {v.level}</small>
   <div className="track"><div style={{width:v.xp%100+'%'}}/></div>
   <span>{v.xp} XP · {100-v.xp%100} to level up</span>
  </button>)}</div>
  <section className="slab skill" key={selected}>
   <small>{x.name} · Level {x.level}</small>
   <div className="line"><h2>The {x.role}</h2><Icon name={x.icon} size={26} color={x.color}/></div>
   <p>{x.recent} activity XP in the previous 7 days.{x.id===1?' Includes all Endurance XP.':''}</p>
   {branches.map(b=><div className="branch" key={b.skill}><strong>{b.skill}</strong>
    <div>{[1,2,3].map(n=><span key={n} className={n<=b.count?'lit':''}/>)}</div>{Math.min(3,b.count)}/3</div>)}
   <p>Complete three quests on each branch to unlock the boss. Daily missions count too.</p>
   {branches.map(b=><details className="control" key={b.skill}>
    <summary>{b.skill} quests</summary>
    {options.filter(t=>t.skill===b.skill).map(t=><div key={t.id}>
     {p.primary.includes(t.id)&&<small>Daily mission</small>}
     <Mission t={t} done={!!checks[t.id]} toggle={()=>toggle(t)}/>
    </div>)}
   </details>)}
   <div className="trial"><small>{won?'Defeated · '+won:unlocked?'Boss unlocked':'Boss locked'}</small><h2>{x.boss}</h2>
    <Mission t={trial} done={!!won} locked={won?won!==today:!unlocked} toggle={()=>toggle(trial)}/>
   </div>
   {selected===6&&<FieldLog {...props} journal/>}
   {selected===5&&<FieldLog {...props}/>}
  </section>
  <div id="dailyBoard"><Missions {...props}/></div>
  <p className="boardHint">{data.missions?.[today]?'Your previous missions stay in place through today.':"LEGION picks three pillars using the previous seven days of activity. Overtime shortens unstarted plans."} Other quests are optional. Log each accomplishment once.</p>
  <section className="slab titles"><h2>Legendary titles</h2>
   {p.titles.map(([name,n,goal,unit],i)=><div key={name}>
    <strong>{n>=goal?'◆ ':''}{name}</strong><small>{n>=goal?'Unlocked':n.toLocaleString()+' / '+goal.toLocaleString()+' '+unit}</small>
    {n>=goal&&<button className="forge-action" onClick={()=>commit({...data,honor:data.honor===i?null:i})}>{data.honor===i?'Remove title':'Equip title'}</button>}
    <progress aria-label={name} value={Math.min(n,goal)} max={goal}/>
   </div>)}
  </section>
 </div>
}
