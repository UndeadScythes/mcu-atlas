import {describe,it,expect} from 'vitest';
import {indexCatalogue} from './catalogue';
import type {RecordData} from './catalogue';
import {projectSpatialLocations} from './spatial';
const entity=(id:string):RecordData=>({id,_kind:'entity',type:'artefact'});
const event=(id:string,extra:Record<string,unknown>):RecordData=>({id,_kind:'event',type:'occurrence',version:0,universe:'u',...extra});
const edge=(id:string,type:string,parent:string,child:string,extra:Record<string,unknown>={})=>event(id,{type,version:1,parent,child,participants:[parent,child],...extra});
const setup=(events:RecordData[])=>indexCatalogue([...['stone','cube','goose','room','other'].map(entity),...events]);
describe('Spatial context projection',()=>{
 it('inherits nested contextual location without copying participation',()=>{
  const e=event('breakfast',{participants:['goose'],location:'room',time:'1996'});
  const c=setup([edge('in','combination','cube','stone',{time:'1994'}),edge('swallow','combination','goose','cube',{time:'1995'}),e]);
  const r=projectSpatialLocations(c,['stone','cube']);
  expect(r.locations.map(x=>[x.id,x.location,x.ancestors])).toEqual([['stone','room',['cube','goose']],['cube','room',['goose']]]);
  expect(e.participants).toEqual(['goose']);
 });
 it('ends the specified dependency but not the nested one',()=>{
  const c=setup([edge('in','combination','cube','stone',{time:'1994'}),edge('swallow','combination','goose','cube',{time:'1995'}),edge('out','decoupling','goose','cube',{time:'1996'}),event('after',{participants:['goose'],location:'room',time:'1997'}),event('cube-after',{participants:['cube'],location:'room',time:'1997'})]);
  expect(projectSpatialLocations(c,['stone']).locations.map(x=>x.event.id)).toEqual(['cube-after']);
 });
 it('does not use overlapping dates as order, but uses explicit follows',()=>{
  const start=edge('in','combination','cube','stone',{time:'1995'});
  const target=event('e',{participants:['cube'],location:'room',time:'1995'});
  expect(projectSpatialLocations(setup([start,target]),['stone']).locations).toEqual([]);
  target.follows=['in'];
  expect(projectSpatialLocations(setup([start,target]),['stone']).locations).toHaveLength(1);
 });
 it('rejects ambiguous parents and cycles',()=>{
  const a=edge('a','combination','cube','stone',{time:'1994'});
  const target=event('e',{participants:['cube'],location:'room',time:'1996'});
  expect(projectSpatialLocations(setup([a,edge('b','combination','goose','stone',{time:'1995'}),target]),['stone']).locations).toEqual([]);
  expect(projectSpatialLocations(setup([a,edge('b','combination','stone','cube',{time:'1995'}),target]),['stone']).locations).toEqual([]);
 });
 it('does not terminate a different parent or inherit cross-universe locations',()=>{
  const a=edge('a','combination','cube','stone',{time:'1994'});
  const b=edge('b','decoupling','other','stone',{time:'1995'});
  const target=event('e',{participants:['cube'],location:'room',time:'1996'});
  expect(projectSpatialLocations(setup([a,b,target]),['stone']).locations).toHaveLength(1);
  target.universe='branch';
  expect(projectSpatialLocations(setup([a,b,target]),['stone']).locations).toEqual([]);
 });
});
