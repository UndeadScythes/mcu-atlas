export type RecordData = {id:string; _kind:string; type?:string; [key:string]:unknown};
export const title = (r:RecordData):string => [r.name,r.label,r.description,r.id].find(x=>typeof x==='string'&&x.trim().length) as string;
export const detailDescription = (r:RecordData):string|undefined => typeof r.description==='string'&&r.description.trim()&&r.description.trim()!==title(r).trim()?r.description:undefined;
export const summary = (r:RecordData,showEvidence=true) => [r._kind,r.type,r.time,showEvidence?r.evidence:undefined].filter(x=>typeof x==='string').join(' · ');
export const referenceFields = (r:RecordData) => r._kind==='event'?['source','depictedIn','universe','location','participants','partOf','follows','causedBy','enabledBy',...(r.version===1&&(r.type==='combination'||r.type==='decoupling')?['parent','child']:[])]:['source','depictedIn','universe','location','within','birth','creation','death','formation','destruction','variantOf','nexusEvent'];
export const asArray = (v:unknown):unknown[] => Array.isArray(v)?v:[v];
// Search normalisation is deliberately presentation-only; IDs remain unchanged.
export const normaliseSearch=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const strings=(v:unknown):string[]=>asArray(v).filter((x):x is string=>typeof x==='string'&&!!x.trim());
const names=(r:RecordData)=>[...strings(r.name),...strings(r.label),...strings(r.aliases)];
type SearchDocument={id:string;names:string[];description:string;references:string[];body:string};
export function indexCatalogue(records:RecordData[]){
 const byId=new Map(records.map(r=>[r.id,r])), reverse=new Map<string,RecordData[]>(), search=new Map<string,SearchDocument>();
 for(const r of records){
  const ids=new Set(referenceFields(r).flatMap(k=>asArray(r[k])).filter((x):x is string=>typeof x==='string'&&byId.has(x)&&x!==r.id));
  for(const id of ids) reverse.set(id,[...(reverse.get(id)||[]),r]);
  const refs=[...ids].flatMap(id=>{const target=byId.get(id)!;return [id,...names(target)];});
  search.set(r.id,{id:normaliseSearch(r.id),names:names(r).map(normaliseSearch),description:normaliseSearch(strings(r.description).join(' ')),references:refs.map(normaliseSearch),body:normaliseSearch(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!k.startsWith('_')||k==='_kind'))))});
 }
 const familyRoot=new Map<string,string>(),families=new Map<string,RecordData[]>();
 for(const r of records){
  if(r._kind!=='entity')continue;
  let root=r;const seen=new Set<string>();
  while(typeof root.variantOf==='string'&&!seen.has(root.id)){
   seen.add(root.id);const next=byId.get(root.variantOf);
   if(!next||next._kind!=='entity'||seen.has(next.id))break;
   root=next;
  }
  familyRoot.set(r.id,root.id);
  families.set(root.id,[...(families.get(root.id)||[]),r]);
 }
 for(const [root,members] of families)members.sort((a,b)=>Number(b.id===root)-Number(a.id===root)||a.id.localeCompare(b.id));
 return {records,byId,reverse,search,familyRoot,families};
}
export type Catalogue=ReturnType<typeof indexCatalogue>;
export type Filters={query:string;kind:string;type:string;evidence:string};
export type MatchKind='Exact ID'|'Exact name or alias'|'Name or alias'|'Description'|'Referenced record'|'Other recorded fields'|'Variant match'|'';
export function searchMatch(c:Catalogue,r:RecordData,query:string):{rank:number;kind:MatchKind}|null{
 const q=normaliseSearch(query);
 if(!query.trim())return {rank:0,kind:''};
 const doc=c.search.get(r.id);
 if(!doc)return null;
 // Retain literal matching for punctuation-only queries rather than treating them as empty.
 if(!q){
  const raw=JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!k.startsWith('_')||k==='_kind'))).toLowerCase();
  return raw.includes(query.trim().toLowerCase())?{rank:5,kind:'Other recorded fields'}:null;
 }
 const words=q.split(' '),all=(text:string)=>words.every(w=>text.includes(w));
 if(r.id.toLowerCase()===query.trim().toLowerCase())return {rank:0,kind:'Exact ID'};
 if(doc.names.includes(q))return {rank:1,kind:'Exact name or alias'};
 if(doc.id===q)return {rank:2,kind:'Name or alias'};
 if(doc.names.some(all)||all(doc.id))return {rank:2,kind:'Name or alias'};
 if(doc.description&&all(doc.description))return {rank:3,kind:'Description'};
 if(doc.references.some(all))return {rank:4,kind:'Referenced record'};
 if(all([doc.body,...doc.references].join(' ')))return {rank:5,kind:'Other recorded fields'};
 return null;
}
export function variantFamily(c:Catalogue,r:RecordData){
 return c.families.get(c.familyRoot.get(r.id)??r.id)??[r];
}
export function universeLabel(c:Catalogue,r:RecordData):string{
 const u=r.universe;
 return typeof u==='string'?(c.byId.has(u)?title(c.byId.get(u)!):u):'Universe not recorded';
}
export function variantLabel(c:Catalogue,r:RecordData):string{
 const base=title(r)+' · '+universeLabel(c,r);
 return variantFamily(c,r).filter(m=>title(m)+' · '+universeLabel(c,m)===base).length>1?base+' · '+r.id:base;
}
export function familySearchMatch(c:Catalogue,r:RecordData,query:string){
 const direct=searchMatch(c,r,query);
 const best=variantFamily(c,r).reduce<ReturnType<typeof searchMatch>>((best,m)=>{
  const match=searchMatch(c,m,query);
  return match&&(!best||match.rank<best.rank)?{rank:match.rank,kind:m.id===r.id?match.kind:'Variant match'}:best;
 },direct);
 return best;
}
const category=(r:RecordData)=>r._kind==='event'?2:r.type==='character'?0:1;
export function findRecords(c:Catalogue,f:Filters,options:{includeVariants?:boolean}={}){
 const matches=new Map<string,{r:RecordData;i:number;rank:number;exact:boolean}>();
 c.records.forEach((r,i)=>{
  if((f.kind&&r._kind!==f.kind)||(f.type&&r.type!==f.type)||(f.evidence&&r.evidence!==f.evidence))return;
  const match=searchMatch(c,r,f.query);
  if(!match)return;
  const root=options.includeVariants?r:c.byId.get(c.familyRoot.get(r.id)??r.id)??r;
  const exact=match.kind==='Exact ID';
  const existing=matches.get(root.id);
  const item={r:root,i,rank:match.rank,exact};
  if(!existing||match.rank<existing.rank)matches.set(root.id,item);
 });
 return [...matches.values()].sort((a,b)=>Number(b.exact)-Number(a.exact)||category(a.r)-category(b.r)||a.rank-b.rank||a.i-b.i).map(x=>x.r);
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
