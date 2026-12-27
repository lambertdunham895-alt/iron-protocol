import {offset,weekOf} from './records.js';

export const armor=['Iron','Steel','Crimson','Obsidian','Golden','Ascendant'];
export const levels=[1,10,25,50,75,100];
export function equipped(level,choice){
 const highest=levels.filter(n=>n<=level).length-1;
 return choice==null||choice>highest?highest:choice;
}
export const focuses=['Any activity','Daily missions','Training'];
const bosses=[
 ['The Warden','habits'],
 ['The Usurper','missions'],
 ['The Iron Tyrant','sessions']
];
export function enemy(week){
 const n=Math.floor(Date.parse(week+'T12:00:00Z')/604800000);
 const [name,weak]=bosses[(n%3+3)%3];
 return {name,weak};
}
export function strike(activity,weak){
 const base={habits:5,missions:10,sessions:20};
 return Math.min(40,Object.keys(base).reduce((sum,k)=>sum+base[k]*activity[k]*(weak===k?2:1),0));
}
export function battles(activity,today){
 const totals={};
 const week=weekOf(today);
 for(const [date,log] of Object.entries(activity)){
  if(date>today)continue;
  const key=weekOf(date);
  totals[key]=(totals[key]||0)+strike(log,enemy(key).weak);
 }
 const boss=enemy(week);
 return {...boss,hp:Math.max(0,100-(totals[week]||0)),hits:activity[today]?strike(activity[today],boss.weak):0,
   victories:Object.values(totals).filter(n=>n>=100).length};
}
export function campaignStats(c,activity,today){
 const end=offset(c.start,c.duration-1);
 const target=c.duration/(c.focus===2?3:1.5);
 const days=Array.from({length:c.duration},(_,i)=>{
  const d=offset(c.start,i),log=activity[d];
  if(d>today)return 'future';
  if(log && (c.focus===0?log.habits+log.missions+log.sessions:c.focus===1?log.missions:log.sessions))return 'hit';
  return d===today?'today':'miss';
 });
 const count=days.filter(d=>d==='hit').length;
 return {...c,target,end,days,count,won:count>=target,finished:today>end,
   reward:c.duration*5};
}
