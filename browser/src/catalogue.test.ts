import {describe,it,expect} from 'vitest';
import {indexCatalogue,findRecords,timelineEvents,timelineGroups} from './catalogue';
const entity={id:'tony',_kind:'entity',type:'character',name:'Tony Stark'};
const event={id:'e',_kind:'event',type:'unknown-new-type',participants:['tony'],time:'2008',_production:{name:'opaque'}};
const other={id:'f',_kind:'event',time:'unknown',participants:['tony']};
describe('generic projections',()=>{
 const c=indexCatalogue([entity,event,other]);
 it('finds records without interpreting provenance',()=>{expect(findRecords(c,{query:'tony',kind:'entity',type:'',evidence:''})).toEqual([entity]);expect(findRecords(c,{query:'opaque',kind:'',type:'',evidence:''})).toEqual([])});
 it('indexes references once',()=>expect(c.reverse.get('tony')).toEqual([event,other]));
 it('retains unknown event types and unplaced dates',()=>expect(timelineGroups(timelineEvents(entity,c.records)).map(g=>g.label)).toEqual(['2008','Unplaced dates']));
});
