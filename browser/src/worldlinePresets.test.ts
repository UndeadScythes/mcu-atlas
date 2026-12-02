import {describe,it,expect} from 'vitest';
import {indexCatalogue} from './catalogue';
import {worldlinePresets,resolveWorldlinePreset} from './worldlinePresets';
describe('Multiverse suggested explorations',()=>{
 it('resolves only actual entities, preserving preset order',()=>{
  const c=indexCatalogue([{id:'steve-rogers',_kind:'entity'},{id:'peggy-carter',_kind:'entity'}]);
  expect(resolveWorldlinePreset(c,worldlinePresets[1]).available).toEqual(['steve-rogers','peggy-carter']);
 });
 it('does not substitute containers for missing stones',()=>{
  const c=indexCatalogue([{id:'tesseract',_kind:'entity'}]);
  const r=resolveWorldlinePreset(c,worldlinePresets[2]);
  expect(r.available).toEqual([]);
  expect(r.missing).toHaveLength(6);
 });
 it('does not select events even if they share an ID',()=>{
  const c=indexCatalogue([{id:'steve-rogers',_kind:'event'}]);
  expect(resolveWorldlinePreset(c,worldlinePresets[1]).available).toEqual([]);
 });
});
