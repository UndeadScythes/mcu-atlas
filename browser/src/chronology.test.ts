import {describe,it,expect} from 'vitest';
import {parsePeriod,projectChronology,relativeGroups} from './chronology';
import type {RecordData} from './catalogue';
const e=(id:string,time:unknown,calendar='gregorian'):RecordData=>({id,_kind:'event',time,calendar});
describe('precision-aware calendar projection',()=>{
 it('keeps broad periods separate from finer dates',()=>{
  const p=projectChronology([e('d','2008-03-02'),e('y','2008'),e('m','2008-03'),e('older','1945')]);
  expect(p.years.map(y=>y.label)).toEqual(['1945','2008']);
  expect(p.years[1].events.map(r=>r.id)).toEqual(['y']);
  expect(p.years[1].months[0].events.map(r=>r.id)).toEqual(['m']);
  expect(p.years[1].months[0].days[0].events.map(r=>r.id)).toEqual(['d']);
  expect(p.years[1].count).toBe(3);
 });
 it('validates dates without coercion or timezone conversion',()=>{
  expect(parsePeriod('2000-02-29')?.precision).toBe('day');
  expect(parsePeriod('1900-02-29')).toBeNull();
  expect(parsePeriod('2008-13')).toBeNull();
  expect(parsePeriod('2008-04-31')).toBeNull();
  expect(parsePeriod('2008')?.last).toBe(20081231);
 });
 it('preserves ranges, partial endpoints and reversed bounds',()=>{
  const p=projectChronology([e('range',{start:'2008',end:'2009-02'}),e('bound',{end:'1945'}),e('reverse',{start:'2009',end:'2008'}),e('uncertain',{start:'unknown',end:'2008'})]);
  expect(p.ranges.map(r=>r.event.id)).toEqual(['range','bound','reverse','uncertain']);
  expect(p.ranges[1].start).toBeNull();
  expect(p.ranges[2].invalid).toBe(true);
  expect(p.ranges[3].start).toBeNull();
 });
 it('retains unsupported calendars and dates without placement',()=>{
  const p=projectChronology([e('a','2008','other'),e('b','unknown'),e('c',undefined),e('d',{start:'unknown'}),e('e','2008-02-30')]);
  expect(p.unplaced.map(r=>r.event.id)).toEqual(['a','b','c','d','e']);
  expect(p.datedCount).toBe(0);
 });
});


describe('relative chronology groups',()=>{
 const e=(id:string,follows:string[]=[],universe='u'):RecordData=>({id,_kind:'event',follows,universe});
 it('groups chains with newest first and keeps unrelated records separate',()=>{
  const records=[e('a'),e('x'),e('c',['b']),e('b',['a'])];
  const groups=relativeGroups(records,r=>r);
  expect(groups.map(g=>g.items.map(r=>r.id))).toEqual([['c','b','a'],['x']]);
  expect(relativeGroups(records,r=>r,false)[0].items.map(r=>r.id)).toEqual(['a','b','c']);
 });
 it('preserves branching constraints without ordering siblings',()=>{
  const groups=relativeGroups([e('a'),e('b',['a']),e('c',['a'])],r=>r);
  expect(groups[0].layers[0].map(r=>r.id).sort()).toEqual(['b','c']);
  expect(groups[0].edges).toHaveLength(2);
 });
 it('does not connect different universes or hidden records',()=>{
  const groups=relativeGroups([e('a'),e('b',['a'],'v'),e('c',['missing'])],r=>r);
  expect(groups).toHaveLength(1);
  expect(groups[0].linked).toBe(false);
 });
 it('discloses cycles rather than inventing order',()=>{
  const groups=relativeGroups([e('a',['b']),e('b',['a'])],r=>r);
  expect(groups[0].cyclic).toBe(true);
  expect(groups[0].items).toHaveLength(2);
 });
});
