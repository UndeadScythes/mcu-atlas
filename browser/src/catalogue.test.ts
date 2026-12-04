import {describe,it,expect} from 'vitest';
import {indexCatalogue,findRecords,timelineEvents,timelineGroups,availableTypes,updateFilter,constituentEvents,searchMatch,variantFamily,variantLabel,familySearchMatch,title,detailDescription} from './catalogue';
const entity={id:'tony',_kind:'entity',type:'character',name:'Tony Stark'};
const event={id:'e',_kind:'event',type:'unknown-new-type',participants:['tony'],time:'2008',_production:{name:'opaque'}};
const other={id:'f',_kind:'event',time:'unknown',participants:['tony']};
describe('generic projections',()=>{
 const c=indexCatalogue([entity,event,other]);
 it('finds records without interpreting provenance',()=>{expect(findRecords(c,{query:'tony',kind:'entity',type:'',evidence:''})).toEqual([entity]);expect(findRecords(c,{query:'opaque',kind:'',type:'',evidence:''})).toEqual([])});
 it('indexes references once',()=>expect(c.reverse.get('tony')).toEqual([event,other]));
 it('retains unknown event types and unplaced dates',()=>expect(timelineGroups(timelineEvents(entity,c.records)).map(g=>g.label)).toEqual(['2008','Unplaced dates']));
});

describe('kind-dependent types',()=>{
 const c=indexCatalogue([entity,event,other,{id:'shared-e',_kind:'entity',type:'shared'},{id:'shared-v',_kind:'event',type:'shared'}]);
 const f={query:'',kind:'',type:'character',evidence:''};
 it('derives options from actual records',()=>{
  expect(availableTypes(c,'entity')).toEqual(['character','shared']);
  expect(availableTypes(c,'event')).toEqual(['shared','unknown-new-type']);
  expect(availableTypes(c,'')).toEqual(['character','shared','unknown-new-type']);
 });
 it('clears incompatible selections and preserves compatible ones',()=>{
  expect(updateFilter(c,f,'kind','event').type).toBe('');
  expect(updateFilter(c,{...f,type:'shared'},'kind','event').type).toBe('shared');
 });
});
it('uses only explicit containment, including multiple parents',()=>{
 const c=indexCatalogue([{...event,id:'parent'},{...event,id:'other-parent'},{...event,id:'child',partOf:['parent','other-parent']},{...event,id:'unrelated',causedBy:['parent']}]);
 expect(constituentEvents(c,'parent').map(r=>r.id)).toEqual(['child']);
 expect(constituentEvents(c,'other-parent').map(r=>r.id)).toEqual(['child']);
});

describe('ranked search',()=>{
 const hero={id:'tony-stark',_kind:'entity',name:'Tony Stark',aliases:['Iron Man'],type:'character'};
 const incidental={id:'incident',_kind:'event',description:'A recorded occurrence',participants:['tony-stark']};
 const mention={id:'mention',_kind:'event',description:'Tony Stark attends a meeting'};
 const partial={id:'tony-stark-office',_kind:'entity',name:'Tony Stark office'};
 const meta={id:'opaque',_kind:'entity',_production:{name:'Tony Stark'},_path:'Tony Stark'};
 const c=indexCatalogue([incidental,mention,partial,meta,hero]);
 const f={query:'Tony Stark',kind:'',type:'',evidence:''};
 it('puts direct names before descriptions and explicit references',()=>{
  expect(findRecords(c,f).map(r=>r.id)).toEqual(['tony-stark','tony-stark-office','mention','incident']);
 });
 it('resolves aliases through explicit references without inventing associations',()=>{
  expect(findRecords(c,{...f,query:'Iron Man'}).map(r=>r.id)).toEqual(['tony-stark','incident']);
  expect(searchMatch(c,incidental,'Iron Man')?.kind).toBe('Referenced record');
 });
 it('prioritises exact identifiers and handles separators',()=>{
  expect(searchMatch(c,hero,'tony-stark')?.kind).toBe('Exact ID');
  expect(findRecords(c,{...f,query:'TONY-STARK'})[0]).toBe(hero);
 });
 it('retains filters and stable catalogue traversal for blank search',()=>{
  expect(findRecords(c,{...f,kind:'event'}).map(r=>r.id)).toEqual(['mention','incident']);
  expect(findRecords(c,{...f,query:''}).map(r=>r.id)).toEqual(['tony-stark','tony-stark-office','opaque','incident','mention']);
 });
});


describe('variant families and category priority',()=>{
 const root={id:'hero',_kind:'entity',type:'character',name:'Hero',universe:'u'};
 const child={...root,id:'hero-b',variantOf:'hero',aliases:['Other Hero'],universe:'b'};
 const further={...root,id:'hero-c',variantOf:'hero-b',universe:'b'};
 const artefact={id:'device',_kind:'entity',type:'artefact',name:'Other Hero'};
 const event={id:'hero-event',_kind:'event',description:'Other Hero'};
 const c=indexCatalogue([artefact,event,child,further,root,{id:'u',_kind:'entity',name:'Sacred Timeline'},{id:'b',_kind:'entity',name:'Branch'}]);
 const f={query:'Other Hero',kind:'',type:'',evidence:''};
 it('groups aliases and transitive variants under the reference entity',()=>{
  expect(findRecords(c,f).map(r=>r.id)).toEqual(['hero','device','hero-event']);
  expect(variantFamily(c,further).map(r=>r.id)).toEqual(['hero','hero-b','hero-c']);
  expect(familySearchMatch(c,root,'Other Hero')?.kind).toBe('Variant match');
  expect(c.reverse.get('hero')).toContain(child);
 });
 it('allows individual selections and labels same-universe counterparts',()=>{
  expect(findRecords(c,{...f,query:'Hero',kind:'entity'},{includeVariants:true}).slice(0,3).every(r=>r.type==='character')).toBe(true);
  expect(variantLabel(c,child)).toBe('Hero · Branch · hero-b');
  expect(variantLabel(c,root)).toBe('Hero · Sacred Timeline');
 });
 it('retains exact identifier priority and explicit type filters',()=>{
  expect(findRecords(c,{...f,query:'hero-event'})[0]).toBe(event);
  expect(findRecords(c,{...f,type:'artefact'})).toEqual([artefact]);
 });
});


it('uses concise names and independent descriptions for both record kinds, retaining legacy fallbacks',()=>{
 for(const kind of ['entity','event']){
  const r={id:'x',_kind:kind,name:'Short title',label:'Legacy label',description:'Longer explanatory prose'};
  expect(title(r)).toBe('Short title');
  expect(detailDescription(r)).toBe('Longer explanatory prose');
  const c=indexCatalogue([r]);
  expect(searchMatch(c,r,'Short title')?.kind).toBe('Exact name or alias');
  expect(searchMatch(c,r,'explanatory prose')?.kind).toBe('Description');
  expect(title({...r,name:undefined})).toBe('Legacy label');
  const legacy={...r,name:undefined,label:undefined};
  expect(title(legacy)).toBe(r.description);
  expect(detailDescription(legacy)).toBeUndefined();
 }
});
