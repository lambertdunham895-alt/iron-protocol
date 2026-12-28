const clean=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function standDown(text){
 return /^(?:(?:hey )?legion )?(?:please )?(?:stand down|end conversation|stop listening)(?: legion)?(?: please)?$/.test(clean(text));
}
export function followUp(text,previous,quests){
 const q=clean(text);
 if(/^(repeat|repeat that|say that again|come again)$/.test(q)&&previous?.message)
  return {message:previous.message,quest:previous.quest};
 const open=quests.filter(x=>!x.done);
 let index=0;
 if(previous?.quest){
  index=open.findIndex(x=>x.key===previous.quest);
  if(index<0)return null;
  if(/^(how much (xp|experience)( is that| for that| do i get)?|what is that worth)$/.test(q))
   return {quest:previous.quest,message:open[index].title+' is worth '+open[index].xp+' XP.'};
  if(/^(and |what s |what comes )?(after that|then what|next|another one|what else)$/.test(q))index++;
  else index=-1;
 }else index=-1;
 if(/^(what s |what is |show me )?(my |the )?next quest$/.test(q))index=0;
 if(index<0)return null;
 const task=open[index];
 return task?{quest:task.key,message:task.title+' · '+task.xp+' XP.',tab:task.action||'command',label:'View objectives'}:
  {message:open.length?'That’s the last open quest on your list.':'All listed quests complete.'};
}
