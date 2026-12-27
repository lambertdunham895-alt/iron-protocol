import {adjusted,display,fits} from './plans.js';

export function validOverride(value){
  if(!value || typeof value.anchor!=='boolean')return false;
  if(value.retry!=null&&(!Number.isInteger(value.retry)||value.retry<0||value.retry>=1440))return false;
  const b=value.block;
  return b===null || !!(b && typeof b.name==='string' && b.name.trim() && b.name.length<=45 &&
    Number.isInteger(b.from)&&Number.isInteger(b.to)&&b.from>=0&&b.from<b.to&&b.to<1440);
}

const labels=['Wake up','Work starts','Work ends','Workout / walk','Prepare','Wind down','Bedtime','Meal 1','Meal 2'];
// A one-day overlay. Fixed commitments never move. An invalid arrangement cannot replace the saved plan.
export function adapt(plan,hours,override){
  const base=adjusted(plan,hours);
  const normal={times:base,block:null,changes:[],anchor:false};
  if(!override)return normal;
  const fail=error=>({...normal,error});
  if(!validOverride(override))return fail('Enter a name and a later end time on the same day.');
  const {block,anchor}=override;
  if(!anchor&&!fits(plan,hours))return fail('This shift would cross midnight.');
  const times=base.slice();
  if(anchor){
    // Keep the evening routine as close as possible to its normal time.
    for(const i of [4,5,6])times[i]=plan.times[i];
  }
  const [wake,start,end,,,,bed]=times;
  if(plan.work&&end>=bed)return fail('Work ends at or after bedtime. Adjust overtime or release the bedtime lock.');
  if(block){
    if(block.from<wake||block.to>bed)return fail('Keep the event between waking and bedtime.');
    if(plan.work&&block.from<end&&block.to>start)return fail('This overlaps work. Choose a time outside the shift.');
  }
  const ids=[3,4,5,...(plan.meals.length?[7,8]:[])].sort((a,b)=>base[a]-base[b]);
  let available=wake;
  for(const i of ids){
    let t=Math.max(available,times[i]);
    if(block&&t>=block.from&&t<block.to)t=block.to;
    if(t>=bed)return fail(labels[i]+' would run into bedtime. Shorten the event or release the bedtime lock.');
    times[i]=t;
    // Leave up to 15 minutes between moved reminders, respecting tighter custom spacing.
    const next=ids[ids.indexOf(i)+1];
    available=t+Math.min(15,Math.max(1,(base[next]??bed)-base[i]));
  }
  if(override.retry!=null){
    const earliest=Math.max(times[3],override.retry);
    const reserved=[4,5,6,...(plan.meals.length?[7,8]:[])].map(i=>times[i]);
    let slot=earliest;
    while(slot+15<=times[4]){
      if(block&&slot<block.to&&slot+15>block.from){slot=block.to;continue}
      const clash=reserved.find(n=>Math.abs(n-slot)<15);
      if(clash===undefined)break;
      slot=clash+15;
    }
    if(slot+15>times[4])return fail('No 15-minute opening before evening prep. Clear the retry or change the event.');
    times[3]=slot;
  }
  const next=Math.min(...[times[4],times[5],bed,...(plan.meals.length?times.slice(7):[]),block?.from].filter(n=>n>times[3]));
  const gap=next-times[3];
  const changes=times.flatMap((t,i)=>t===plan.times[i]||(!plan.meals.length&&i>6)?[]:
    [{label:labels[i],old:display(plan.times[i]),time:display(t)}]);
  changes.sort((a,b)=>times[labels.indexOf(a.label)]-times[labels.indexOf(b.label)]);
  return {times,block,anchor,changes,gap};
}
