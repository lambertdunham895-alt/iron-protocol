import {ForgeLink} from './Forge';
import {useState} from 'react';
import {traits,ranks,missions} from './progression';
import './profile.css';

export function Insignia({index}){
 return <svg aria-hidden="true" width="39" height="44" viewBox="0 0 42 48" fill="none">
  <path d="M21 2 40 9 37 32 21 46 5 32 2 9Z" stroke="#a8b1c1" strokeWidth="1.5" fill="#0d1016"/>
  <path d="M21 6 36 12 33 30 21 40 9 30 6 12Z" fill="#2e333b"/>
  {Array.from({length:1+index%3},(_,i)=><path key={i} d={'M10 '+(27-i*6)+'l11 6 11-6'} stroke={index>=6?'#ffce71':index>=3?'#ff2111':'#e6ebf4'} strokeWidth="3"/>)}
  {index>=3&&<path d="M21 7l4 5-4 4-4-4Z" fill={index>=6?'#ffce71':'#ff2111'}/>}
 </svg>
}
const fmt=n=>n.toLocaleString('en-US');
function Meter({value,total}){
 return <div className="track"><div style={{width:Math.min(100,value/total*100)+'%'}}/></div>
}
export function Strip({p,open}){
 return <button className="strip" onClick={open} aria-label="Open character profile">
  <Insignia index={p.index}/>
  <div><div className="line"><strong>{p.rank}</strong><small>Level {p.level}</small></div>
   <Meter value={p.xp%200} total={200}/>
   <div className="line"><span>{fmt(p.xp)} XP</span><span>{200-p.xp%200} to level up</span></div>
  </div><b>›</b>
 </button>
}

export function Profile({p,data,commit,today,Icon,go}){
 const [editing,setEditing]=useState(false);
 const name=data.callsign||'Lambert';
 const checks=data.missions?.[today]||{};
 const tasks=missions(today);
 const count=tasks.filter(t=>checks[t.id]).length;
 function toggle(id){
  commit({...data,missions:{...data.missions,[today]:{...checks,[id]:!checks[id]}}});
 }
 return <div className="profile">
  <div className="line"><button onClick={()=>go('home')}>‹ Home</button><small>Character profile</small><button onClick={()=>setEditing(!editing)}>{editing?'Cancel':'Edit name'}</button></div>
  {editing&&<form onSubmit={e=>{e.preventDefault();const callsign=new FormData(e.target).get('name').trim();if(callsign&&commit({...data,callsign}))setEditing(false)}}>
   <input required aria-label="Display name" name="name" defaultValue={name} maxLength={22}/><button>Save</button>
  </form>}
  <section className="hero">
    <small>Level {p.level} · {fmt(p.xp)} XP</small>
    <h1>{name}</h1>
    <div className="rankname"><Insignia index={p.index}/>{p.rank}</div>
    <Meter value={p.xp%200} total={200}/>
    <span>{200-p.xp%200} XP to level {p.level+1}</span>
  </section>
  <ForgeLink p={p} go={go}/>
  <section className="slab">
   <div className="line"><h2>Daily missions</h2><strong>{count} / 3</strong></div>
   {tasks.map(t=><button key={t.id} className="mission" aria-pressed={!!checks[t.id]} onClick={()=>toggle(t.id)}>
    <span>{checks[t.id]&&<Icon name="check" size={16}/>}</span>
    <div><small>{traits[t.id]}</small>{t.label}</div><b>20 XP</b>
   </button>)}
   <p>{p.activity} XP today from habits, sessions and missions.</p>
  </section>
  <section className="slab">
   <div className="line"><h2>Weekly challenge</h2><b>100 XP</b></div>
   <strong>{p.days>=5?'Challenge complete':'Show up on five days'}</strong>
   <div className="steps">{[1,2,3,4,5].map(n=><div key={n} className={p.days>=n?'lit':''}>{n}</div>)}</div>
   <p>Log a habit, finish a workout or check a mission on five different days. A new week starts Sunday.</p>
  </section>
  <section className="slab">
   <h2>Attributes</h2>
   {traits.map((t,i)=><div className="attribute" key={t}>
    <div className="line"><strong>{t}</strong><span>Lv {1+Math.floor(p.totals[i]/100)} · {fmt(p.totals[i])} XP</span></div>
    <Meter value={p.totals[i]%100} total={100}/>
   </div>)}
   <p>Each attribute levels up every 100 XP.</p>
  </section>
  <section className="slab"><div className="line"><h2>Achievements</h2><strong>{p.badges.filter(b=>b[2]>=b[3]).length} / {p.badges.length}</strong></div>
   <div className="badges">{p.badges.map(([title,desc,n,goal,icon])=><div className={n>=goal?'earned':''} key={title}>
     <Icon name={icon} size={24}/><strong>{title}</strong><span>{desc}</span><small>{n>=goal?'Unlocked':n+' / '+goal}</small>
   </div>)}</div>
  </section>
  <details className="control"><summary>{p.next?fmt(p.next[1]-p.xp)+' XP to '+p.next[0]:'Legendary rank reached'}</summary>
   {ranks.map(([rank,x],i)=><div className="tier" key={rank}><Insignia index={i}/><strong>{rank}{p.index===i?' •':''}</strong><span>{fmt(x)} XP</span></div>)}
  </details>
  <details className="control"><summary>How XP works</summary>
   <p>Each habit earns 10 XP. Workout and walk habits build Strength and Endurance. Other habits build Discipline.</p>
   <p>Finish every scheduled set for 40 more XP in Strength or Endurance. Each weekly reset task earns 10 Leadership XP. A five-day week adds 100 Discipline XP.</p>
   <p>Each daily mission adds 20 XP to the attribute shown. Every 200 total XP gains a level. Ranks use lifetime XP.</p>
   <p>Scores and badges reflect saved checks. Undoing a check reverses its rewards. Weight changes and meal choices never affect XP.</p>
  </details>
 </div>
}
