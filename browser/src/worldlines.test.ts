import {describe,it,expect} from 'vitest';
import {indexCatalogue} from './catalogue';
import {projectWorldlines,layoutWorldlines,lanePath,commonSelectionUniverse} from './worldlines';
import type {RecordData} from './catalogue';
const e=(id:string,time:unknown,participants:string[],universe='sacred'):RecordData=>({id,_kind:'event',time,participants,universe});
const c=indexCatalogue([{id:'a',_kind:'entity',creation:'old'},{id:'b',_kind:'entity'},e('old','1945',[]),e('shared','1995',['a','b']),e('unknown',undefined,['a','b']),e('range',{start:'1945',end:'1995'},['b']),e('other','1995',['a'],'branch'),{...e('alien','2000',['a']),calendar:'other'}]);
describe('worldline associations',()=>{
 it('deduplicates shared events and includes lifecycle references',()=>{const p=projectWorldlines(c,['a','b','a']);expect(p.total).toBe(6);expect(p.shared).toBe(2);expect(p.dated.find(g=>g.rows.some(r=>r.event.id==='old'))?.rows[0].ids).toEqual(['a']);expect(p.dated.find(g=>g.rows.some(r=>r.event.id==='shared'))?.rows[0].ids).toEqual(['a','b']);});
 it('reverses dates within each universe without mixing universes',()=>{expect(projectWorldlines(c,['a','b']).dated.filter(g=>g.universe==='sacred').map(g=>g.label)).toEqual(['1945','1995']);expect(projectWorldlines(c,['a','b'],true).dated.filter(g=>g.universe==='sacred').map(g=>g.label)).toEqual(['1995','1945']);});
 it('does not position unknown dates, ranges or unsupported calendars',()=>{expect(projectWorldlines(c,['a','b']).unplaced.map(r=>r.event.id).sort()).toEqual(['alien','range','unknown']);});
 it('ignores invalid entity selections',()=>{expect(projectWorldlines(c,['missing','shared']).total).toBe(0);});
});

describe('continuous schematic lanes',()=>{
 const fixture=indexCatalogue([{id:'a',_kind:'entity',creation:'start',death:'end'},{id:'b',_kind:'entity'},{...e('start','1940',['a']),type:'creation',version:0},e('together1','1945',['a','b']),e('together2','1945',['a','b']),e('gap','1950',['b']),{...e('end','1960',['a']),type:'death',version:0},e('later','1970',['b']),e('reference','1980',['a','b'])]);
 const layout=(newest:boolean,shared=false)=>layoutWorldlines(fixture,projectWorldlines(fixture,['a','b'],newest).dated,['a','b'],newest,shared);
 it('keeps a repeated grouping straight at the shared boundary',()=>{
  const l=layout(false),a=l.get('together1')!.find(x=>x.id==='a')!,b=l.get('together2')!.find(x=>x.id==='a')!;
  expect(a.bottomX).toBe(a.x);expect(b.topX).toBe(b.x);expect(lanePath(a)).toContain('L '+a.x+' 56');
 });
 it('does not interpret v0 death as a terminal boundary',()=>{
  const l=layout(false);expect(l.get('gap')!.find(x=>x.id==='a')).toMatchObject({active:false,top:true,bottom:true});
  expect(l.get('later')!.find(x=>x.id==='a')).toMatchObject({active:false,top:true,bottom:true});
  expect(l.get('reference')!.find(x=>x.id==='a')).toMatchObject({active:true,top:true,bottom:false});
 });
 it('preserves schematic guides when reversed or filtered',()=>{
  expect(layout(true).get('gap')!.find(x=>x.id==='a')).toMatchObject({active:false,top:true,bottom:true});
  expect(layout(false,true).get('reference')!.find(x=>x.id==='a')).toMatchObject({top:true,bottom:false});
 });
 it('treats all lifecycle references as associations, never semantic bounds',()=>{
  const records:RecordData[]=[{id:'a',_kind:'entity',birth:'birth',creation:'creation',formation:'formation',death:'death',destruction:'destruction'},{id:'b',_kind:'entity'},e('before','1900',['a']),e('gap-before','1910',['b']),{...e('birth','1920',[]),type:'birth',version:0},{...e('creation','1930',[]),type:'creation',version:0},{...e('formation','1940',[]),type:'formation',version:0},{...e('death','1950',[]),type:'death',version:0},{...e('destruction','1960',[]),type:'destruction',version:0},e('gap-after','1970',['b']),{...e('reactivation','1980',['a']),type:'activation',version:0}];
  const withRefs=indexCatalogue(records);
  const associationsOnly=indexCatalogue(records.map(r=>r.id==='a'?{id:'a',_kind:'entity'}:r._kind==='event'&&['birth','creation','formation','death','destruction'].includes(r.id)?{...r,participants:['a']}:r));
  for(const newest of [false,true])for(const shared of [false,true]){
   const project=(cat:typeof withRefs)=>layoutWorldlines(cat,projectWorldlines(cat,['a','b'],newest).dated,['a','b'],newest,shared);
   expect(project(withRefs)).toEqual(project(associationsOnly));
  }
  const l=layoutWorldlines(withRefs,projectWorldlines(withRefs,['a','b']).dated,['a','b'],false);
  for(const id of ['gap-before','gap-after'])expect(l.get(id)!.find(x=>x.id==='a')).toMatchObject({active:false,top:true,bottom:true});
  expect(l.get('reactivation')!.find(x=>x.id==='a')).toMatchObject({active:true,top:true,bottom:false});
 });
});

 describe('common selection universe',()=>{
 const fixture=indexCatalogue([{id:'a',_kind:'entity',universe:'sacred'},{id:'b',_kind:'entity',universe:'sacred'},{id:'c',_kind:'entity',universe:'branch'},{id:'d',_kind:'entity',universe:'universal'},{id:'e',_kind:'entity',universe:'unknown'},{id:'f',_kind:'entity'}]);
 it('uses a common known universe for one or multiple selections',()=>{expect(commonSelectionUniverse(fixture,['a'])).toBe('sacred');expect(commonSelectionUniverse(fixture,['a','b'])).toBe('sacred')});
 it('preserves mixed, universal, missing and unknown context',()=>{for(const ids of [[],['a','c'],['a','d'],['d'],['e'],['f'],['missing']])expect(commonSelectionUniverse(fixture,ids)).toBeNull()});
 });
