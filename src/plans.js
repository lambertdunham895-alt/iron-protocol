export const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export const defaults=days.map((_,i)=>({
  work:i>0&&i<6,
  times:[135,180,900,990,1095,1125,1140,660,1020],
  meals:i>=1&&i<=4?[i-1,i-1]:[]
}));
export const pad=n=>String(n).padStart(2,'0');
export const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60);
export const display=n=>(Math.floor(n/60)%12||12)+':'+pad(n%60)+(n<720?' AM':' PM');
export const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
export const fits=(plan,h)=>!plan.work || Math.max(...plan.times.slice(2,7),...(plan.meals.length?plan.times.slice(7):[]))+60*h<1440;
export function validPlan(p){
  if(!p || typeof p.work!=='boolean'||!Array.isArray(p.times)||p.times.length!==9||
    !p.times.every(n=>Number.isInteger(n)&&n>=0&&n<1440)||
    !Array.isArray(p.meals)||![0,2].includes(p.meals.length)||
    !p.meals.every(n=>Number.isInteger(n)&&n>=0&&n<4))return false;
  const t=p.times;
  const order=p.work?t.slice(0,7):[t[0],...t.slice(3,7)];
  return order.every((n,i)=>!i||n>order[i-1])&&(!p.meals.length||(t[0]<=t[7]&&t[7]<t[8]&&t[8]<t[6]));
}
export function adjusted(p,h){
  return p.times.map(n=>p.work&&n>=p.times[2]?n+60*h:n);
}
export function listAt(history,day,base){
  const last=Object.keys(history).filter(k=>k<=day).sort().pop();
  return last?history[last]:base;
}
export function validList(rows){
  return Array.isArray(rows)&&rows.length>0&&rows.length<=30&&new Set(rows.map(h=>h?.id)).size===rows.length&&
    rows.every(h=>h&&typeof h.id==='string'&&/^[a-z0-9-]+$/.test(h.id)&&h.id!=='constructor'&&
      typeof h.label==='string'&&h.label.trim()&&h.label.length<=55&&typeof h.icon==='string');
}
