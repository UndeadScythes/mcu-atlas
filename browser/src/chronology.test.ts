import {describe,it,expect} from 'vitest';
import {parsePeriod,projectChronology} from './chronology';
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
