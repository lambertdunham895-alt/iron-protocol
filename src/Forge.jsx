import {useState} from 'react';
import {armor,levels,equipped,focuses} from './forge';
import './forge.css';
export const pictures=['/lion-bright-512.png','/forge/1.webp','/forge/2.webp','/forge/3.webp','/forge/4.webp','/forge/5.webp'];
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
export function ForgeLink({p,go}){
 return <button className="forge-link" onClick={()=>go('forge')}>
  <img width="43" height="43" src="/forge/6.webp" alt=""/>
  <div><strong>The Forge</strong><span>{p.boss.name} · {p.boss.hp?p.boss.hp+' HP':'Defeated'}</span></div>
  <small>Enter ›</small>
 </button>
}
function Armory({p,data,commit}){
 const active=equipped(p.level,data.armor);
 const [id,select]=useState(active);
 const locked=levels[id]>p.level;
 return <section className="armory">
  <div className="showcase">
   <img key={id} src={pictures[id]} alt={armor[id]+' Lion'}/>
   <div><small>Armor {id+1} / 6</small><h2>{armor[id]} Lion</h2>
    <p>{locked?'Level '+levels[id]+' · '+((levels[id]-1)*200-p.xp).toLocaleString()+' XP left':id===active?'Equipped':'Available'}</p>
   </div>
  </div>
  <div className="shelf">{armor.map((name,i)=><button key={name} aria-label={'Preview '+name+' Lion'} aria-pressed={i===id} onClick={()=>select(i)}>
   <img src={pictures[i]} alt=""/><span>{i===active?'On':levels[i]>p.level?'L'+levels[i]:'Ready'}</span>
  </button>)}</div>
  <button className="forge-action" disabled={locked||data.armor===id} onClick={()=>commit({...data,armor:id})}>
   {locked?'Unlocks at level '+levels[id]:data.armor===id?'Equipped':'Equip '+armor[id]+' Lion'}
  </button>
  <label><input type="checkbox" checked={data.armor==null} onChange={e=>commit({...data,armor:e.target.checked?null:active})}/> Auto-equip highest unlocked armor</label>
 </section>
}
function Boss({p,go}){
 const {name,hp,hits,weak,victories}=p.boss;
 return <section className="slab battle">
  <div className="line"><h2>Weekly boss</h2><small>{victories} wins</small></div>
  <div className="enemy">
   <img src="/forge/6.webp" alt="" className={hp?'':'fallen'}/>
   <div><strong>{name}</strong><b>{hp?hp+' / 100 HP':'Defeated · +50 XP'}</b>
    <div className="track"><div style={{width:hp+'%'}}/></div>
   </div>
  </div>
  <p>Double damage from {weak==='sessions'?'completed workouts':weak}. A new battle starts Sunday.</p>
  <div className="attacks">{[['habits','Habits',5,'habits'],['missions','Missions',10,'profile'],['sessions','Workouts',20,'fitness']].map(([id,label,power,tab])=>
   <button key={id} className={weak===id?'weak':''} onClick={()=>go(tab)}><b>{power*(weak===id?2:1)} DMG</b>{label} ›</button>)}</div>
  <p>Today’s damage · {hits} / 40. Each check or full session counts once. Win for 50 Strength XP.</p>
 </section>
}
function Campaigns({data,commit,p,today}){
 const [duration,setLength]=useState(30),[focus,setFocus]=useState(0);
 const current=p.campaigns.find(c=>!c.finished);
 const past=p.campaigns.filter(c=>c.finished);
 const target=duration/(focus===2?3:1.5);
 const task=['Log a habit, mission or full workout','Complete a daily mission','Finish a scheduled workout'][focus];
 return <section className="slab campaigns">
  <div className="line"><h2>Campaigns</h2><small>{p.campaigns.filter(c=>c.won).length} won</small></div>
  {current?<div>
    <strong>{current.name}</strong>
    <p>{dateLabel(current.start)} – {dateLabel(current.end)} · {focuses[current.focus]}</p>
    <div className="calendar">{current.days.map((status,i)=><span key={i} className={status} aria-label={'Day '+(i+1)+' '+status}>{i+1}</span>)}</div>
    <p>{current.count} / {current.target} qualifying days · {current.won?'Won · +'+current.reward+' XP':current.reward+' XP at goal'}</p>
    <p>{['A habit, mission or full workout','A daily mission','A full workout'][current.focus]} earns one day. Missed days never reset your progress.</p>
    {!current.won&&<button className="abandon" onClick={()=>{
      if(confirm('End this campaign? Campaign progress will be removed. Your activity records stay saved.'))
        commit({...data,campaigns:data.campaigns.filter(c=>c.start!==current.start)});
    }}>End campaign</button>}
   </div>:<form onSubmit={e=>{
      e.preventDefault();
      const name=new FormData(e.currentTarget).get('name').trim()||focuses[focus]+' · '+duration+' days';
      commit({...data,campaigns:[...(data.campaigns||[]),{name,duration,focus,start:today}]});
   }}>
    <input aria-label="Campaign name" placeholder="Name your campaign" maxLength={42} name="name"/>
    <div className="attacks">{[30,60,90].map(n=><button type="button" key={n} aria-pressed={duration===n} onClick={()=>setLength(n)}>{n} days</button>)}</div>
    <select aria-label="Campaign focus" value={focus} onChange={e=>setFocus(Number(e.target.value))}>{focuses.map((name,i)=><option value={i} key={i}>{name}</option>)}</select>
    <p>{task} on {target} different days out of {duration} for {duration*5} Discipline XP. Starts today.</p>
    <button className="forge-action">Start campaign</button>
   </form>}
  {!!past.length&&<details><summary>Past campaigns ({past.length})</summary>{past.slice().reverse().map(c=><p key={c.start}>{c.name} · {c.start} · {c.count}/{c.target} days · {c.won?'Won':'Ended'}</p>)}</details>}
 </section>
}
export function Forge(props){
 const {go,p}=props;
 const [tab,choose]=useState(0);
 return <div className="forge">
  <div className="line"><button onClick={()=>go('home')}>‹ Home</button><small>Level {p.level} · {p.xp.toLocaleString()} XP</small></div>
  <h1>The Forge<i/></h1>
  <div className="forge-tabs">{['Armor','Boss battle','Campaigns'].map((label,i)=><button key={label} aria-pressed={tab===i} onClick={()=>choose(i)}>{label}</button>)}</div>
  <div hidden={tab!==0}><Armory {...props}/></div>
  <div hidden={tab!==1}><Boss {...props}/></div>
  <div hidden={tab!==2}><Campaigns {...props}/></div>
 </div>
}
