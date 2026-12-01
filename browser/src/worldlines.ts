import {timelineEvents} from './catalogue';
import type {Catalogue,RecordData} from './catalogue';
import {parsePeriod} from './chronology';
export type Association={event:RecordData;ids:string[]};
export type WorldlineGroup={label:string;universe:string;first:number;last:number;rows:Association[]};
export function projectWorldlines(c:Catalogue,selected:string[],newest=true){
 const associations=new Map<string,Association>();
 for(const id of new Set(selected)){
  const entity=c.byId.get(id);
  if(entity?._kind!=='entity')continue;
  for(const event of timelineEvents(entity,c.records)){
   const row=associations.get(event.id)??{event,ids:[]};
   row.ids.push(id);associations.set(event.id,row);
  }
 }
 const groups=new Map<string,WorldlineGroup>(),unplaced:Association[]=[];
 for(const row of associations.values()){
  const e=row.event,p=e.calendar===undefined||e.calendar==='gregorian'?parsePeriod(e.time):null;
  if(!p){unplaced.push(row);continue;}
  const universe=typeof e.universe==='string'?e.universe:'unknown';
  const key=JSON.stringify([universe,p.label]);
  const group=groups.get(key)??{label:p.label,universe,first:p.first,last:p.last,rows:[]};
  group.rows.push(row);groups.set(key,group);
 }
 const dated=[...groups.values()].sort((a,b)=>a.universe.localeCompare(b.universe)||(newest?b.last-a.last||b.first-a.first:a.first-b.first||a.last-b.last));
 return {dated,unplaced,total:associations.size,shared:[...associations.values()].filter(r=>r.ids.length>1).length};
}
