// @vitest-environment jsdom
import React from 'react';
import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {Detail} from './Detail';
import {indexCatalogue} from './catalogue';
const entity={id:'e',_kind:'entity',type:'unfamiliar',name:'Example entity',_production:{name:'opaque source'}};
const event={id:'a',_kind:'event',type:'new-type',description:'Associated event',participants:['e'],location:'e',time:'unknown',evidence:'depicted'};
const c=indexCatalogue([entity,event]);
afterEach(cleanup);
describe('record exploration',()=>{
 it('starts on entity history, preserves uncertainty and links',()=>{
  render(<Detail record={entity} c={c} id="e"/>);
  expect(screen.getByRole('button',{name:'History (1)'}).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByText('Unplaced dates')).toBeTruthy();
  expect(screen.getByRole('link',{name:'Associated event'}).getAttribute('href')).toBe('#a');
  expect(screen.getByText('depicted')).toBeTruthy();
 });
 it('groups explicit incoming references and preserves raw provenance',()=>{
  render(<Detail record={entity} c={c} id="e"/>);
  fireEvent.click(screen.getByRole('button',{name:'References (1)'}));
  expect(screen.getByRole('heading',{name:'Participants (1)'})).toBeTruthy();
  expect(screen.getByRole('heading',{name:'Location (1)'})).toBeTruthy();
  expect(screen.queryByText(/opaque source/)).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Data'}));
  expect(screen.getByText(/opaque source/)).toBeTruthy();
 });
 it('starts events on overview with no invented history',()=>{
  render(<Detail record={event} c={c} id="a"/>);
  expect(screen.getByRole('button',{name:'Overview'}).getAttribute('aria-pressed')).toBe('true');
  expect(screen.queryByRole('button',{name:/History/})).toBeNull();
 });
});

describe('constituent event exploration',()=>{
 const parent={id:'p',_kind:'event',description:'Parent occurrence'};
 const child={id:'c',_kind:'event',description:'Child occurrence',partOf:['p','q']};
 const grandchild={id:'g',_kind:'event',description:'Grandchild occurrence',partOf:['c']};
 const otherParent={id:'q',_kind:'event',description:'Other parent'};
 const graph=indexCatalogue([parent,child,grandchild,otherParent]);
 it('expands nested occurrences without losing their record links',()=>{
  render(<Detail record={parent} c={graph} id="p"/>);
  fireEvent.click(screen.getByRole('button',{name:/Explore constituent events/}));
  expect(screen.getByRole('link',{name:'Child occurrence'}).getAttribute('href')).toBe('#c');
  expect(screen.queryByRole('link',{name:'Grandchild occurrence'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Expand Child occurrence'}));
  expect(screen.getByRole('link',{name:'Grandchild occurrence'}).getAttribute('href')).toBe('#g');
  fireEvent.click(screen.getByRole('button',{name:'Collapse Child occurrence'}));
  expect(screen.queryByRole('link',{name:'Grandchild occurrence'})).toBeNull();
 });
 it('shows shared constituents under a second parent',()=>{
  render(<Detail record={otherParent} c={graph} id="q"/>);
  fireEvent.click(screen.getByRole('button',{name:'Constituents (1)'}));
  expect(screen.getByRole('link',{name:'Child occurrence'})).toBeTruthy();
 });
});
