import type {Catalogue,RecordData} from './catalogue';
import {parsePeriod,infinityRank} from './chronology';
type Boundary=RecordData & {parent:string;child:string};
const boundary=(e:RecordData):e is Boundary=>e._kind==='event'&&e.version===1&&(e.type==='combination'||e.type==='decoupling')&&typeof e.parent==='string'&&typeof e.child==='string';
const scope=(a:RecordData,b:RecordData)=>typeof a.universe==='string'&&a.universe!=='unknown'&&a.universe===b.universe&&(a.calendar??'gregorian')===(b.calendar??'gregorian');
export type SpatialLocation={id:string;event:RecordData;location:string;ancestors:string[]};
export function projectSpatialLocations(c:Catalogue,ids:readonly string[]){
 const byChild=new Map<string,Boundary[]>();
 for(const e of c.records.filter(boundary)){
  byChild.set(e.child,[...(byChild.get(e.child)??[]),e]);
 }
 const ancestors=new Map<string,Set<string>>();
 function beforeIds(e:RecordData){
  const cached=ancestors.get(e.id);if(cached)return cached;
  const seen=new Set<string>(),stack=[e];
  while(stack.length){
   const node=stack.pop()!;
   for(const id of Array.isArray(node.follows)?node.follows:[]){
    const prior=c.byId.get(id);
    if(prior?._kind!=='event'||!scope(node,prior)||seen.has(id))continue;
    seen.add(id);stack.push(prior);
   }
  }
  ancestors.set(e.id,seen);return seen;
 }
 function before(a:RecordData,b:RecordData){
  if(a.id===b.id||!scope(a,b))return false;
  const ar=infinityRank(a.time),br=infinityRank(b.time);
  if(ar!==null&&ar===br)return false;
  const ab=beforeIds(b).has(a.id),ba=beforeIds(a).has(b.id);
  const ap=(a.calendar??'gregorian')==='gregorian'?parsePeriod(a.time):null;
  const bp=(b.calendar??'gregorian')==='gregorian'?parsePeriod(b.time):null;
  const rankedA=ar??(ap?0:null),rankedB=br??(bp?0:null);
  const datesAB=!!(ap&&bp&&ap.last<bp.first)||(rankedA!==null&&rankedB!==null&&rankedA<rankedB);
  const datesBA=!!(ap&&bp&&bp.last<ap.first)||(rankedA!==null&&rankedB!==null&&rankedB<rankedA);
  return (ab||datesAB)&&!(ba||datesBA);
 }
 // Resolve only an unambiguous relationship immediately before the target event.
 // Independent parent pairs prevent decoupling from an unrelated parent erasing a known attachment.
 function parentAt(child:string,event:RecordData):{parent?:string;uncertain:boolean}{
  const changes=(byChild.get(child)??[]).filter(e=>e.universe===event.universe||!e.universe||e.universe==='unknown');
  const active:string[]=[];
  let uncertain=false;
  for(const parent of new Set(changes.map(e=>e.parent))){
   const pair=changes.filter(e=>e.parent===parent);
   const possible=pair.filter(e=>e.id!==event.id&&!before(event,e));
   if(!possible.some(e=>e.type==='combination'))continue;
   const tied=(a:RecordData,b:RecordData)=>scope(a,b)&&infinityRank(a.time)!==null&&a.time===b.time;
   const latest=possible.filter(e=>before(e,event)&&possible.every(other=>other.id===e.id||before(other,e)||tied(other,e)));
   if(!latest.length||new Set(latest.map(e=>e.type)).size!==1){uncertain=true;continue}
   if(latest[0].type==='combination')active.push(parent);
  }
  return {parent:!uncertain&&active.length===1?active[0]:undefined,uncertain:uncertain||active.length>1};
 }
 const locations:SpatialLocation[]=[];
 let unresolved=0;
 for(const event of c.records){
  if(event._kind!=='event'||typeof event.location!=='string'||event.location==='unknown'||!c.byId.has(event.location))continue;
  // Boundaries directly describe their roles. Avoid pre/post-state ambiguity on the boundary itself.
  if(boundary(event))continue;
  const participants=new Set(Array.isArray(event.participants)?event.participants:[]);
  if(!participants.size)continue;
  for(const id of new Set(ids)){
   if(participants.has(id)||!byChild.has(id))continue;
   const chain:string[]=[],seen=new Set([id]);
   let node=id,ambiguous=false;
   while(true){
    const state=parentAt(node,event);
    if(state.uncertain){ambiguous=true;break}
    if(!state.parent)break;
    if(seen.has(state.parent)){ambiguous=true;break}
    chain.push(state.parent);seen.add(state.parent);node=state.parent;
   }
   if(ambiguous){unresolved++;continue}
   if(chain.some(parent=>participants.has(parent))&&!seen.has(event.location)){
    locations.push({id,event,location:event.location,ancestors:chain});
   }
  }
 }
 return {locations,unresolved};
}
