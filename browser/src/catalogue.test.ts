import {describe,it,expect} from 'vitest';
import {indexCatalogue,findRecords,timelineEvents,timelineGroups,availableTypes,updateFilter,constituentEvents} from './catalogue';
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
