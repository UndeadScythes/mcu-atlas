import type {RecordData} from './catalogue';

export const infinityRank=(value:unknown):number|null=>value==='-infinity'?-1:value==='+infinity'?1:null;
export const infinityLabel=(value:unknown)=>value==='-infinity'?'Before recorded history':'After recorded history';
export type Precision='year'|'month'|'day';
export type DatePeriod={year:string;month?:string;day?:string;precision:Precision;label:string;first:number;last:number};
export function parsePeriod(value:unknown):DatePeriod|null{
 if(typeof value!=='string')return null;
 const m=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
 if(!m)return null;
 const [,year,month,day]=m,y=Number(year),n=Number(month),d=Number(day);
 const leap=y%4===0&&(y%100!==0||y%400===0);
 const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(month&&(n<1||n>12))return null;
 if(day&&(d<1||d>days[n-1]))return null;
 const key=(month:number,day:number)=>y*10000+month*100+day;
 return {year,month,day,precision:day?'day':month?'month':'year',label:value,first:key(month?n:1,day?d:1),last:key(month?n:12,day?d:month?days[n-1]:31)};
}
export type MonthGroup={label:string;events:RecordData[];days:{label:string;events:RecordData[]}[];count:number};
export type YearGroup={label:string;events:RecordData[];months:MonthGroup[];count:number};
export type Range={event:RecordData;start:DatePeriod|null;end:DatePeriod|null;invalid:boolean};
export function projectChronology(events:RecordData[]){
 const past:RecordData[]=[],future:RecordData[]=[];
 const years=new Map<string,YearGroup>(),ranges:Range[]=[],unplaced:{event:RecordData;reason:string}[]=[];
 for(const event of events){
  if(event.time==='-infinity'){past.push(event);continue}
  if(event.time==='+infinity'){future.push(event);continue}
  if(event.calendar!==undefined&&event.calendar!=='gregorian'){
   unplaced.push({event,reason:'Calendar not supported by this view'});continue;
  }
  const t=event.time;
  if(t&&typeof t==='object'&&!Array.isArray(t)){
   const v=t as Record<string,unknown>,start=parsePeriod(v.start),end=parsePeriod(v.end);
   if(start||end){
    ranges.push({event,start,end,invalid:!!(start&&end&&start.first>end.last)});continue;
   }
   unplaced.push({event,reason:'No comparable range endpoint'});continue;
  }
  const period=parsePeriod(t);
  if(!period){unplaced.push({event,reason:t===undefined?'Time not recorded':t==='unknown'?'Time recorded as unknown':'Unsupported recorded date'});continue;}
  if(!years.has(period.year))years.set(period.year,{label:period.year,events:[],months:[],count:0});
  const year=years.get(period.year)!;year.count++;
  if(!period.month){year.events.push(event);continue;}
  const label=period.year+'-'+period.month;
  let month=year.months.find(m=>m.label===label);
  if(!month){month={label,events:[],days:[],count:0};year.months.push(month);}
  month.count++;
  if(!period.day){month.events.push(event);continue;}
  let day=month.days.find(d=>d.label===period.label);
  if(!day){day={label:period.label,events:[]};month.days.push(day);}
  day.events.push(event);
 }
 const ordered=[...years.values()].sort((a,b)=>a.label.localeCompare(b.label));
 for(const y of ordered){y.months.sort((a,b)=>a.label.localeCompare(b.label));for(const m of y.months)m.days.sort((a,b)=>a.label.localeCompare(b.label));}
 return {years:ordered,ranges,unplaced,past,future,datedCount:events.length-ranges.length-unplaced.length-past.length-future.length};
}


// Relative ordering is an independent projection within a displayed calendar bucket.
// Only explicit follows edges within a comparable recorded context are considered.
export type RelativeGroup<T>={items:T[];layers:T[][];linked:boolean;cyclic:boolean;edges:{before:string;after:string}[]};
export function relativeGroups<T>(items:readonly T[],event:(item:T)=>RecordData,newest=false):RelativeGroup<T>[]{
 const byId=new Map(items.map(item=>[event(item).id,item]));
 const neighbors=new Map<string,Set<string>>(),out=new Map<string,Set<string>>(),incoming=new Map<string,Set<string>>();
 for(const id of byId.keys()){neighbors.set(id,new Set());out.set(id,new Set());incoming.set(id,new Set())}
 for(const item of items){
  const e=event(item);
  for(const before of Array.isArray(e.follows)?e.follows:[]){
   if(typeof before!=='string'||!byId.has(before))continue;
   const prior=event(byId.get(before)!);
   if(infinityRank(e.time)!==null&&e.time===prior.time)continue;
   if((prior.universe??'unknown')!==(e.universe??'unknown')||(prior.calendar??'gregorian')!==(e.calendar??'gregorian'))continue;
   out.get(before)!.add(e.id);incoming.get(e.id)!.add(before);
   neighbors.get(before)!.add(e.id);neighbors.get(e.id)!.add(before);
  }
 }
 const visited=new Set<string>(),groups:RelativeGroup<T>[]=[],unlinked:T[]=[];
 for(const id of byId.keys()){
  if(visited.has(id))continue;
  if(!neighbors.get(id)!.size){visited.add(id);unlinked.push(byId.get(id)!);continue}
  const component:string[]=[],stack=[id];visited.add(id);
  while(stack.length){const n=stack.pop()!;component.push(n);for(const next of neighbors.get(n)!)if(!visited.has(next)){visited.add(next);stack.push(next)}}
  const members=new Set(component),edges=component.flatMap(before=>[...out.get(before)!].filter(after=>members.has(after)).map(after=>({before,after})));
  const degrees=new Map(component.map(n=>[n,incoming.get(n)!.size]));
  let ready=component.filter(n=>degrees.get(n)===0),layers:T[][]=[],count=0;
  while(ready.length){
   layers.push(ready.map(n=>byId.get(n)!));count+=ready.length;
   const next:string[]=[];
   for(const n of ready)for(const after of out.get(n)!){const degree=degrees.get(after)!-1;degrees.set(after,degree);if(degree===0)next.push(after)}
   ready=next;
  }
  const cyclic=count!==component.length;
  if(cyclic)layers=[component.map(n=>byId.get(n)!)];
  else if(newest)layers.reverse();
  groups.push({items:layers.flat(),layers,linked:true,cyclic,edges});
 }
 if(unlinked.length)groups.push({items:unlinked,layers:[unlinked],linked:false,cyclic:false,edges:[]});
 return groups;
}
