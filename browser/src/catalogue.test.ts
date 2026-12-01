import {describe,it,expect} from 'vitest';
import {indexCatalogue,findRecords,timelineEvents,timelineGroups,availableTypes,updateFilter,constituentEvents,searchMatch} from './catalogue';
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
  expect(findRecords(c,{...f,query:''})).toEqual(c.records);
 });
});
