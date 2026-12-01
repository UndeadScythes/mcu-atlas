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
 it('persists changes across remounts',()=>{
  const first=renderHook(()=>useStoredPreferences());
  act(()=>first.result.current.setPrefs({...defaults,density:'compact'}));
  expect(JSON.parse(localStorage.getItem(storageKey)!).density).toBe('compact');
  first.unmount();
  expect(renderHook(()=>useStoredPreferences()).result.current.prefs.density).toBe('compact');
 });
 it('uses initial expansion preferences',()=>{
  render(<PreferencesContext.Provider value={{...defaults,timeline:'years'}}><DateGroup level={0} className="year" label="2008" count={1}><DateGroup level={1} className="month" label="2008-01" count={1}>Event</DateGroup></DateGroup></PreferencesContext.Provider>);
  expect(screen.getByText('2008').closest('details')?.open).toBe(true);
  expect(screen.getByText('2008-01').closest('details')?.open).toBe(false);
 });
 it('changes default views and retains underlying evidence',()=>{
  const entity={id:'e',_kind:'entity',name:'Example'};
  const event={id:'v',_kind:'event',description:'Event',evidence:'theorised'};
  const c=indexCatalogue([entity,event]);
  const {rerender}=render(<PreferencesContext.Provider value={{...defaults,entityView:'overview',evidence:false}}><Detail record={entity} c={c} id="e"/></PreferencesContext.Provider>);
  expect(screen.getByRole('button',{name:'Overview'}).getAttribute('aria-pressed')).toBe('true');
  rerender(<PreferencesContext.Provider value={{...defaults,evidence:false}}><Detail record={event} c={c} id="v"/></PreferencesContext.Provider>);
  expect(screen.queryByTitle('Recorded evidence classification')).toBeNull();
  expect(screen.getByText('theorised')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Data'}));
  expect(screen.getByText(/"evidence": "theorised"/)).toBeTruthy();
 });
});
