import {describe,it,expect} from 'vitest';
import {projectChronology,relativeGroups} from './chronology';
import {indexCatalogue} from './catalogue';
import {projectWorldlines} from './worldlines';
import {projectSpatialLocations} from './spatial';
import type {RecordData} from './catalogue';
const e=(id:string,time:string,extra:Record<string,unknown>={}):RecordData=>({id,time,_kind:'event',type:'occurrence',universe:'u',participants:['a'],...extra});
const entity=(id:string):RecordData=>({id,_kind:'entity'});
describe('Infinity ordering boundaries',()=>{
 it('separates boundaries from dates and unknowns',()=>{
  const p=projectChronology([e('a','-infinity'),e('b','+infinity'),e('c','1995'),e('d','unknown')]);
  expect([p.past.length,p.future.length,p.datedCount,p.unplaced.length]).toEqual([1,1,1,1]);
 });
 it('ignores internal follows order and sorts worldline groups in both directions',()=>{
  const events=[e('a','-infinity'),e('b','-infinity',{follows:['a']}),e('c','1995'),e('d','+infinity')];
  expect(relativeGroups(events.slice(0,2),x=>x)[0].linked).toBe(false);
  const c=indexCatalogue([entity('a'),...events.map(x=>({...x,id:'event-'+x.id}))]);
  expect(projectWorldlines(c,['a'],false).dated.map(g=>g.label)).toEqual(['Before recorded history','1995','After recorded history']);
  expect(projectWorldlines(c,['a'],true).dated.map(g=>g.label)).toEqual(['After recorded history','1995','Before recorded history']);
 });
 it('resolves nested initial state and preserves conflicting tied effects',()=>{
  const edge=(id:string,parent:string,child:string,type='combination')=>e(id,'-infinity',{type,version:1,parent,child,participants:[parent,child]});
  const records=[entity('stone'),entity('cube'),entity('goose'),entity('room'),edge('one','cube','stone'),edge('two','goose','cube'),e('visit','1995',{participants:['goose'],location:'room'})];
  expect(projectSpatialLocations(indexCatalogue(records),['stone']).locations).toHaveLength(1);
  expect(projectSpatialLocations(indexCatalogue([...records,edge('three','cube','stone','decoupling')]),['stone']).locations).toHaveLength(0);
 });
});
