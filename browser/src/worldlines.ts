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

export type Lane={id:string;x:number;active:boolean;top:boolean;bottom:boolean;topX:number;bottomX:number};
const period=(e:RecordData|undefined)=>e&&(e.calendar===undefined||e.calendar==='gregorian')?parsePeriod(e.time):null;
export function layoutWorldlines(c:Catalogue,groups:WorldlineGroup[],ids:string[],newest:boolean,sharedOnly=false){
 const result=new Map<string,Lane[]>();
 for(const universe of new Set(groups.map(g=>g.universe))){
  const all=groups.filter(g=>g.universe===universe);
  const rows=all.flatMap(g=>g.rows.filter(r=>!sharedOnly||r.ids.length>1).map(r=>({r,g})));
  const bounds=ids.map(id=>{
   const entity=c.byId.get(id);
   const associated=all.filter(g=>g.rows.some(r=>r.ids.includes(id)));
   const lifecycle=(keys:string[])=>keys.flatMap(k=>{
    const ref=entity?.[k],e=typeof ref==='string'?c.byId.get(ref):undefined;
    const p=period(e);
    return p&&e?.universe===universe?[p]:[];
   });
   const starts=lifecycle(['birth','creation','formation']),ends=lifecycle(['death','destruction']);
   return {known:associated.length>0,start:starts.length?Math.min(...starts.map(p=>p.first)):Math.min(...associated.map(g=>g.first)),end:ends.length?Math.max(...ends.map(p=>p.last)):Infinity};
  });
  const positions=rows.map(({r,g})=>{
   const center=r.ids.reduce((s,id)=>s+36+ids.indexOf(id)*72,0)/r.ids.length;
   return ids.map((id,i)=>{
    const b=bounds[i],active=r.ids.includes(id);
    const alive=b.known&&g.last>=b.start&&g.first<=b.end;
    return {id,x:active?center:36+i*72,active,alive};
   });
  });
  rows.forEach(({r},j)=>{
   const current=positions[j],prev=positions[j-1],next=positions[j+1];
   result.set(r.event.id,current.flatMap((v,i)=>{
    if(!v.active&&!v.alive)return [];
    const a=prev?.[i],b=next?.[i];
    // A post-lifecycle reference remains a node but cannot extend persistence.
    const top=!!(v.alive&&a?.alive),bottom=!!(v.alive&&b?.alive);
    return [{id:v.id,x:v.x,active:v.active,top,bottom,topX:top?(a.x+v.x)/2:v.x,bottomX:bottom?(b.x+v.x)/2:v.x}];
   }));
  });
 }
 return result;
}
export function lanePath(l:Lane){
 const top=l.top?0:28,bottom=l.bottom?56:28;
 const a=l.topX===l.x?'L '+l.x+' 28':'C '+l.topX+' 14 '+l.x+' 14 '+l.x+' 28';
 const b=l.bottomX===l.x?'L '+l.x+' '+bottom:'C '+l.x+' 42 '+l.bottomX+' 42 '+l.bottomX+' '+bottom;
 return 'M '+l.topX+' '+top+' '+a+' '+b;
}

// A common identity universe is a presentation default, never an event-location assertion.
export function commonSelectionUniverse(c:Catalogue,ids:readonly string[]):string|null{
 if(!ids.length)return null;
 const values=ids.map(id=>c.byId.get(id)?.universe);
 const first=values[0];
 return typeof first==='string'&&first!=='unknown'&&first!=='universal'&&values.every(v=>v===first)?first:null;
}
