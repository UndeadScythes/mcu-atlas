// @vitest-environment jsdom
import React from 'react';
import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,fireEvent,render,screen,renderHook,act} from '@testing-library/react';
import {defaults,readPreferences,storageKey,useStoredPreferences,PreferencesContext,DateGroup,Settings} from './preferences';
import {Detail} from './Detail';
import {indexCatalogue} from './catalogue';
afterEach(()=>{cleanup();localStorage.clear()});
describe('display preferences',()=>{
 it('validates persisted settings and tolerates invalid JSON',()=>{
  expect(readPreferences('{')).toEqual(defaults);
  expect(readPreferences(JSON.stringify({density:'compact',timeline:'bad',evidence:false}))).toEqual({...defaults,density:'compact',evidence:false});
 });
 it('defaults new and invalid entity views to overview but retains saved history',()=>{
  expect(readPreferences(null).entityView).toBe('overview');
  expect(readPreferences('{}').entityView).toBe('overview');
  expect(readPreferences('{"entityView":"invalid"}').entityView).toBe('overview');
  expect(readPreferences('{"entityView":"history"}').entityView).toBe('history');
 });
 it('persists changes across remounts',()=>{
  const first=renderHook(()=>useStoredPreferences());
  act(()=>first.result.current.setPrefs({...defaults,density:'compact'}));
  expect(JSON.parse(localStorage.getItem(storageKey)!).density).toBe('compact');
  first.unmount();
  expect(renderHook(()=>useStoredPreferences()).result.current.prefs.density).toBe('compact');
 });
 it('migrates legacy entity defaults to overview while retaining other preferences',()=>{
  localStorage.setItem('mcu-atlas.preferences.v1',JSON.stringify({...defaults,entityView:'history',density:'compact',timeline:'years',evidence:false}));
  const first=renderHook(()=>useStoredPreferences());
  expect(first.result.current.prefs).toEqual({...defaults,density:'compact',timeline:'years',evidence:false});
  act(()=>first.result.current.setPrefs({...first.result.current.prefs,entityView:'history'}));
  first.unmount();
  expect(renderHook(()=>useStoredPreferences()).result.current.prefs.entityView).toBe('history');
 });
 it('uses initial expansion preferences',()=>{
  render(<PreferencesContext.Provider value={{...defaults,timeline:'years'}}><DateGroup level={0} className="year" label="2008" count={1}><DateGroup level={1} className="month" label="2008-01" count={1}>Event</DateGroup></DateGroup></PreferencesContext.Provider>);
  expect(screen.getByText('2008').closest('details')?.open).toBe(true);
  expect(screen.getByText('2008-01').closest('details')?.open).toBe(false);
 });
 it('honours the history override and retains underlying evidence',()=>{
  const entity={id:'e',_kind:'entity',name:'Example'};
  const event={id:'v',_kind:'event',description:'Event',evidence:'theorised'};
  const c=indexCatalogue([entity,event]);
  const {rerender}=render(<PreferencesContext.Provider value={{...defaults,entityView:'history',evidence:false}}><Detail record={entity} c={c} id="e"/></PreferencesContext.Provider>);
  expect(screen.getByRole('button',{name:/History/}).getAttribute('aria-pressed')).toBe('true');
  rerender(<PreferencesContext.Provider value={{...defaults,evidence:false}}><Detail record={event} c={c} id="v"/></PreferencesContext.Provider>);
  expect(screen.queryByTitle('Recorded evidence classification')).toBeNull();
  expect(screen.getByText('theorised')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Data'}));
  expect(screen.getByText(/"evidence": "theorised"/)).toBeTruthy();
 });
});
