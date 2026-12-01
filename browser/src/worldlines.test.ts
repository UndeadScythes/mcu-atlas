import {describe,it,expect} from 'vitest';
import {indexCatalogue} from './catalogue';
import {projectWorldlines} from './worldlines';
import type {RecordData} from './catalogue';
const e=(id:string,time:unknown,participants:string[],universe='sacred'):RecordData=>({id,_kind:'event',time,participants,universe});
const c=indexCatalogue([{id:'a',_kind:'entity',creation:'old'},{id:'b',_kind:'entity'},e('old','1945',[]),e('shared','1995',['a','b']),e('unknown',undefined,['a','b']),e('range',{start:'1945',end:'1995'},['b']),e('other','1995',['a'],'branch'),{...e('alien','2000',['a']),calendar:'other'}]);
describe('worldline associations',()=>{
 it('deduplicates shared events and includes lifecycle references',()=>{const p=projectWorldlines(c,['a','b','a']);expect(p.total).toBe(6);expect(p.shared).toBe(2);expect(p.dated.find(g=>g.rows.some(r=>r.event.id==='old'))?.rows[0].ids).toEqual(['a']);expect(p.dated.find(g=>g.rows.some(r=>r.event.id==='shared'))?.rows[0].ids).toEqual(['a','b']);});
 it('reverses dates within each universe without mixing universes',()=>{expect(projectWorldlines(c,['a','b']).dated.filter(g=>g.universe==='sacred').map(g=>g.label)).toEqual(['1995','1945']);expect(projectWorldlines(c,['a','b'],false).dated.filter(g=>g.universe==='sacred').map(g=>g.label)).toEqual(['1945','1995']);});
 it('does not position unknown dates, ranges or unsupported calendars',()=>{expect(projectWorldlines(c,['a','b']).unplaced.map(r=>r.event.id).sort()).toEqual(['alien','range','unknown']);});
 it('ignores invalid entity selections',()=>{expect(projectWorldlines(c,['missing','shared']).total).toBe(0);});
});
