import {validBoard} from './pillars.js';
import {validOverride} from './adapt.js';
import {validPlan,validList} from './plans.js';
export function dateKey(d = new Date()) {
  const pad = n => String(n).padStart(2, "0");
  return [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join("-");
}
export function offset(key, days) {
  const d = new Date(key+"T12:00:00");
  d.setDate(d.getDate()+days);
  return dateKey(d);
}
export function weekOf(key) {
  return offset(key, -new Date(key+"T12:00:00").getDay());
}

export function streakStats(habits, ids, today) {
  const current = {};
  let best = 0;
  const days = Object.keys(habits).filter(k=>k<=today).sort();
  for (const id of ids) {
    let run = 0, prev;
    for (const day of days) {
      if (!habits[day][id]) continue;
      run = prev && offset(prev,1)===day ? run+1 : 1;
      best = Math.max(best,run);
      prev = day;
    }
    current[id] = prev===today || prev===offset(today,-1) ? run : 0;
  }
  return {current,best};
}

const map = v => v && typeof v==='object' && !Array.isArray(v);
const every = (v,test) => map(v) && Object.entries(v).every(([k,x])=>
  !['__proto__','constructor','prototype'].includes(k) && test(x,k));
const bools = v => every(v,x=>typeof x==='boolean');
const date = k => typeof k==='string' && /^\d{4}-\d\d-\d\d$/.test(k) && offset(k,0)===k;
const dates = (v,test) => every(v,(x,k)=>date(k)&&test(x));
const money=x=>Number.isInteger(x)&&x>=0&&x<=9999900;
const set=v=>v===null||(Array.isArray(v)&&v.length===2&&Number.isInteger(v[0])&&v[0]>0&&v[0]<=9999&&Number.isFinite(v[1])&&v[1]>=0&&v[1]<=9999);
function validCampaigns(rows){
  return Array.isArray(rows)&&rows.length<=500&&rows.every((c,i)=>map(c)&&date(c.start)&&
    typeof c.name==='string'&&c.name.trim()&&c.name.length<=42&&[0,1,2].includes(c.focus)&&
    [30,60,90].includes(c.duration)&&(!i||offset(rows[i-1].start,rows[i-1].duration)<=c.start));
}
export function validate(v) {
  if (!map(v) || v.version!==2 ||
      (v.honor!=null&&(!Number.isInteger(v.honor)||v.honor<0||v.honor>4)) ||
      (v.boards!==undefined&&!every(v.boards,(row,k)=>date(k)&&validBoard(row,!!v.missions?.[k]))) ||
      (v.journal!==undefined&&!dates(v.journal,s=>typeof s==="string"&&s.length<=600)) ||
      (v.receipts!==undefined&&!dates(v.receipts,money)) ||
      (v.overrides!==undefined&&!dates(v.overrides,validOverride)) ||
      (v.reports!==undefined&&!dates(v.reports,r=>map(r)&&['win','lesson','priority'].every(k=>typeof r[k]==='string'&&r[k].length<=160))) ||
      (v.armor!=null&&(!Number.isInteger(v.armor)||v.armor<0||v.armor>5)) ||
      (v.campaigns!==undefined&&!validCampaigns(v.campaigns)) ||
      (v.callsign!==undefined&&(typeof v.callsign!=='string'||!v.callsign.trim()||v.callsign.length>22)) ||
      (v.missions!==undefined&&!dates(v.missions,row=>every(row,(done,id)=>['3','5','6'].includes(id)&&typeof done==='boolean'))) ||
      (v.plans!==undefined&&(!Array.isArray(v.plans)||v.plans.length!==7||!v.plans.every(validPlan))) ||
      (v.lists!==undefined&&!dates(v.lists,validList)) ||
      (v.sessions!==undefined&&!dates(v.sessions,log=>every(log,rows=>Array.isArray(rows)&&rows.every(set)))) ||
      (v.budgets!==undefined&&!dates(v.budgets,b=>map(b)&&money(b.limit)&&every(b.prices,money))) || !dates(v.habits,bools) ||
      !dates(v.workoutLog,log=>every(log,sets=>Array.isArray(sets)&&sets.every(x=>x===null||typeof x==='boolean'))) ||
      !dates(v.bodyWeight,w=>Number.isFinite(w)&&w>0) ||
      !dates(v.overtime,h=>Number.isInteger(h*2)&&h>=0&&h<=4) ||
      !dates(v.resets,bools) || !dates(v.groceries,bools) ||
      !Array.isArray(v.custom)||!v.custom.every(s=>typeof s==='string') ||
      !['standard','groceries'].includes(v.mealMode)) {
    throw new Error("Invalid Iron Protocol backup. No changes made.");
  }
  return v;
}
export const key = 'iron_v2';
export const previous = 'iron_before_restore';
export function blank() {
  return {version:2, habits:{},workoutLog:{},bodyWeight:{},overtime:{},resets:{},groceries:{},custom:[],mealMode:'standard'};
}
export function readRecords(storage,today) {
  const raw = storage.getItem(key);
  if(raw!==null) return validate(JSON.parse(raw));
  // Preserve original records. Dates from v1 contain no timestamp, so never guess a correction.
  const read = (name,fallback) => JSON.parse(storage.getItem('iron_'+name) ?? JSON.stringify(fallback));
  const data = blank();
  for(const name of ['habits','workoutLog','bodyWeight','mealMode']) data[name]=read(name,data[name]);
  const cart = read('shopping',{});
  data.custom=cart.custom||[];
  const week=weekOf(today);
  data.resets[week]=read('sundayChecklist',{});
  const bucket=cart.weekKey ? weekOf(cart.weekKey) : week;
  data.groceries[bucket]=cart.checked||{};
  return validate(data);
}
