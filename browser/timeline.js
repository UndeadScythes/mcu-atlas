// Generic chronological projection: only comparable Gregorian dates are sorted.
function dateKey(e){
  if(e.calendar&&e.calendar!=="gregorian")return null;
  const t=e.time;
  if(typeof t!=="string"&&typeof t!=="number")return null;
  const m=String(t).match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  return m?Number(m[1])*10000+Number(m[2]||0)*100+Number(m[3]||0):null;
}
function timelineEvents(entity,all){
  const lifecycle=new Set(["birth","creation","death","formation","destruction"].map(k=>entity[k]).filter(Boolean));
  return all.filter(e=>e._kind==="event"&&(lifecycle.has(e.id)||(Array.isArray(e.participants)&&e.participants.includes(entity.id))||(entity.type==="location"&&e.location===entity.id)));
}
function timelineGroups(events){
  const groups=new Map();
  for(const e of events){const key=dateKey(e);const group=key===null?"Unplaced dates":String(e.time);if(!groups.has(group))groups.set(group,{label:group,key,events:[]});groups.get(group).events.push(e)}
  return [...groups.values()].sort((a,b)=>(a.key??Infinity)-(b.key??Infinity));
}
if(typeof module!=="undefined")module.exports={dateKey,timelineEvents,timelineGroups};
