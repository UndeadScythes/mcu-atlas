import {describe,it,expect} from 'vitest';
import {indexCatalogue} from './catalogue';
import {projectWorldlines,layoutWorldlines,lanePath,commonSelectionUniverse} from './worldlines';
import type {RecordData} from './catalogue';
const e=(id:string,time:unknown,participants:string[],universe='sacred'):RecordData=>({id,_kind:'event',time,participants,universe});
const c=indexCatalogue([{id:'a',_kind:'entity',creation:'old'},{id:'b',_kind:'entity'},e('old','1945',[]),e('shared','1995',['a','b']),e('unknown',undefined,['a','b']),e('range',{start:'1945',end:'1995'},['b']),e('other','1995',['a'],'branch'),{...e('alien','2000',['a']),calendar:'other'}]);
describe('worldline associations',()=>{
 it('deduplicates shared events and includes lifecycle references',()=>{const p=projectWorldlines(c,['a','b','a']);expect(p.total).toBe(6);expect(p.shared).toBe(2);expect(p.dated.find(g=>g.rows.some(r=>r.event.id==='old'))?.rows[0].ids).toEqual(['a']);expect(p.dated.find(g=>g.rows.some(r=>r.event.id==='shared'))?.rows[0].ids).toEqual(['a','b']);});
 it('reverses dates within each universe without mixing universes',()=>{expect(projectWorldlines(c,['a','b']).dated.filter(g=>g.universe==='sacred').map(g=>g.label)).toEqual(['1995','1945']);expect(projectWorldlines(c,['a','b'],false).dated.filter(g=>g.universe==='sacred').map(g=>g.label)).toEqual(['1945','1995']);});
 it('does not position unknown dates, ranges or unsupported calendars',()=>{expect(projectWorldlines(c,['a','b']).unplaced.map(r=>r.event.id).sort()).toEqual(['alien','range','unknown']);});
 it('ignores invalid entity selections',()=>{expect(projectWorldlines(c,['missing','shared']).total).toBe(0);});
});

describe('continuous schematic lanes',()=>{
 const fixture=indexCatalogue([{id:'a',_kind:'entity',creation:'start',death:'end'},{id:'b',_kind:'entity'},e('start','1940',['a']),e('together1','1945',['a','b']),e('together2','1945',['a','b']),e('gap','1950',['b']),e('end','1960',['a']),e('later','1970',['b']),e('reference','1980',['a','b'])]);
 const layout=(newest:boolean,shared=false)=>layoutWorldlines(fixture,projectWorldlines(fixture,['a','b'],newest).dated,['a','b'],newest,shared);
 it('keeps a repeated grouping straight at the shared boundary',()=>{
  const l=layout(false),a=l.get('together1')!.find(x=>x.id==='a')!,b=l.get('together2')!.find(x=>x.id==='a')!;
  expect(a.bottomX).toBe(a.x);expect(b.topX).toBe(b.x);expect(lanePath(a)).toContain('L '+a.x+' 56');
 });
 it('continues through unrelated rows and stops at known death',()=>{
  const l=layout(false);expect(l.get('gap')!.find(x=>x.id==='a')).toMatchObject({active:false,top:true,bottom:true});
  expect(l.get('later')!.some(x=>x.id==='a')).toBe(false);
  expect(l.get('reference')!.find(x=>x.id==='a')).toMatchObject({active:true,top:false,bottom:false});
 });
 it('preserves lifecycle bounds when reversed or filtered',()=>{
  expect(layout(true).get('gap')!.find(x=>x.id==='a')).toMatchObject({active:false,top:true,bottom:true});
  expect(layout(false,true).get('reference')!.find(x=>x.id==='a')).toMatchObject({top:false,bottom:false});
 });
});

 describe('common selection universe',()=>{
 const fixture=indexCatalogue([{id:'a',_kind:'entity',universe:'sacred'},{id:'b',_kind:'entity',universe:'sacred'},{id:'c',_kind:'entity',universe:'branch'},{id:'d',_kind:'entity',universe:'universal'},{id:'e',_kind:'entity',universe:'unknown'},{id:'f',_kind:'entity'}]);
 it('uses a common known universe for one or multiple selections',()=>{expect(commonSelectionUniverse(fixture,['a'])).toBe('sacred');expect(commonSelectionUniverse(fixture,['a','b'])).toBe('sacred')});
 it('preserves mixed, universal, missing and unknown context',()=>{for(const ids of [[],['a','c'],['a','d'],['d'],['e'],['f'],['missing']])expect(commonSelectionUniverse(fixture,ids)).toBeNull()});
 });
