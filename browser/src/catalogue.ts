export type RecordData = {id:string; _kind:string; type?:string; [key:string]:unknown};
export const title = (r:RecordData):string => [r.label,r.name,r.description,r.id].find(x=>typeof x==='string'&&x.length) as string;
export const summary = (r:RecordData) => [r._kind,r.type,r.time,r.evidence].filter(x=>typeof x==='string').join(' · ');
export const referenceFields = (r:RecordData) => r._kind==='event'?['universe','location','participants','partOf','follows','causedBy','enabledBy']:['universe','location','within','birth','creation','death','formation','destruction'];
export const asArray = (v:unknown):unknown[] => Array.isArray(v)?v:[v];
export function indexCatalogue(records:RecordData[]){
 const byId=new Map(records.map(r=>[r.id,r])), reverse=new Map<string,RecordData[]>(), search=new Map<string,string>();
 for(const r of records){
  const ids=new Set(referenceFields(r).flatMap(k=>asArray(r[k])).filter((x):x is string=>typeof x==='string'&&byId.has(x)&&x!==r.id));
  for(const id of ids) reverse.set(id,[...(reverse.get(id)||[]),r]);
  search.set(r.id,JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!k.startsWith('_')||k==='_kind'))).toLowerCase());
 }
 return {records,byId,reverse,search};
}
export type Catalogue=ReturnType<typeof indexCatalogue>;
export type Filters={query:string;kind:string;type:string;evidence:string};
export function findRecords(c:Catalogue,f:Filters){
 const words=f.query.trim().toLowerCase().split(/\s+/);
 return c.records.filter(r=>(!f.kind||r._kind===f.kind)&&(!f.type||r.type===f.type)&&(!f.evidence||r.evidence===f.evidence)&&words.every(w=>c.search.get(r.id)?.includes(w)));
}
export function dateKey(e:RecordData){
 if(e.calendar&&e.calendar!=='gregorian')return null;
 const t=e.time;
 if(typeof t!=='string'&&typeof t!=='number')return null;
 const m=String(t).match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
 return m?Number(m[1])*10000+Number(m[2]||0)*100+Number(m[3]||0):null;
}
export function timelineEvents(entity:RecordData,all:RecordData[]){
 const lifecycle=new Set(['birth','creation','death','formation','destruction'].map(k=>entity[k]).filter(Boolean));
 return all.filter(e=>e._kind==='event'&&(lifecycle.has(e.id)||(Array.isArray(e.participants)&&e.participants.includes(entity.id))||e.location===entity.id));
}
export function timelineGroups(events:RecordData[]){
 const groups=new Map<string,{label:string;key:number|null;events:RecordData[]}>();
 for(const e of events){const key=dateKey(e),label=key===null?'Unplaced dates':String(e.time);if(!groups.has(label))groups.set(label,{label,key,events:[]});groups.get(label)!.events.push(e)}
 return [...groups.values()].sort((a,b)=>(a.key??Infinity)-(b.key??Infinity));
}
export function selectedId(){try{return decodeURIComponent(window.location.hash.slice(1))}catch{return window.location.hash.slice(1)}}

export function availableTypes(c:Catalogue,kind:string){
 return [...new Set(c.records.filter(r=>!kind||r._kind===kind).map(r=>r.type).filter((v):v is string=>typeof v==='string'))].sort();
}
export function updateFilter(c:Catalogue,f:Filters,key:keyof Filters,value:string):Filters{
 const next={...f,[key]:value};
 if(key==='kind'&&next.type&&!availableTypes(c,next.kind).includes(next.type))next.type='';
 return next;
}
export function constituentEvents(c:Catalogue,id:string){
 return (c.reverse.get(id)||[]).filter(r=>r._kind==='event'&&asArray(r.partOf).includes(id));
}
