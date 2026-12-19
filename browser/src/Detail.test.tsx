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
 it('starts on entity overview, preserves uncertainty and history links',()=>{
  render(<Detail record={entity} c={c} id="e"/>);
  expect(screen.getByRole('button',{name:'Overview'}).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button',{name:'History (1)'}));
  expect(screen.getByRole('button',{name:'History (1)'}).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByText('Unplaced dates')).toBeTruthy();
  const toggle=screen.getByRole('button',{name:/Associated event/});
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByText('Recorded time')).toBeNull();
  expect(screen.getByText('depicted')).toBeTruthy();
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByRole('link',{name:'Open event'}).getAttribute('href')).toBe('#a');
  expect(screen.getByText('Recorded time')).toBeTruthy();
  fireEvent.click(toggle);
  expect(screen.queryByRole('link',{name:'Open event'})).toBeNull();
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

it('expands timeline entries independently',()=>{
 const second={...event,id:'b',name:'Second event',description:'Second event details'};
 const graph=indexCatalogue([entity,event,second]);
 render(<Detail record={entity} c={graph} id="e"/>);
 fireEvent.click(screen.getByRole('button',{name:'History (2)'}));
 const first=screen.getByRole('button',{name:/Associated event/});
 const next=screen.getByRole('button',{name:/Second event/});
 fireEvent.click(first);
 expect(next.getAttribute('aria-expanded')).toBe('false');
 expect(screen.queryByText('Second event details')).toBeNull();
 fireEvent.click(next);
 expect(screen.getByText('Second event details')).toBeTruthy();
 expect(first.getAttribute('aria-expanded')).toBe('true');
 fireEvent.click(first);
 expect(next.getAttribute('aria-expanded')).toBe('true');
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

describe('precision-aware history',()=>{
 it('shows explicit ordering and expandable containment without adding children to the history count',()=>{
  const parent={id:'p',_kind:'event',description:'Parent occurrence',participants:['e'],time:'2008',follows:['prior']};
  const prior={id:'prior',_kind:'event',description:'Earlier linked occurrence',time:'unknown'};
  const child={id:'child',_kind:'event',description:'Nested occurrence',partOf:['p'],time:'2008-03'};
  const graph=indexCatalogue([entity,parent,prior,child]);
  render(<Detail record={entity} c={graph} id="e"/>);
  fireEvent.click(screen.getByRole('button',{name:'History (1)'}));
  expect(screen.getByText('Year precision · no month recorded')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:/Parent occurrence/}));
  expect(screen.getByRole('link',{name:'Earlier linked occurrence'}).getAttribute('href')).toBe('#prior');
  expect(screen.queryByRole('link',{name:'Nested occurrence'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Show constituent events (1)'}));
  expect(screen.getByRole('link',{name:'Nested occurrence'}).getAttribute('href')).toBe('#child');
 });
});


it('shows variant navigation with independent identity links',()=>{
 const root={...entity,id:'hero',type:'character',universe:'u'};
 const branch={...root,id:'hero-b',variantOf:'hero',universe:'b'};
 const graph=indexCatalogue([root,branch,{id:'u',_kind:'entity',name:'Sacred Timeline'},{id:'b',_kind:'entity',name:'Branch'}]);
 render(<Detail record={root} c={graph} id="hero"/>);
 const select=screen.getByLabelText('Universe / variant') as HTMLSelectElement;
 expect(select.value).toBe('hero');
 expect(screen.getByRole('option',{name:'Example entity · Branch'})).toBeTruthy();
 fireEvent.change(select,{target:{value:'hero-b'}});
 expect(window.location.hash).toBe('#hero-b');
 window.location.hash='';
});

 it('renders linked history events earlier to later by default',()=>{
  const occurrence=(id:string,time:string,follows:string[]=[])=>({id,_kind:'event',description:id,participants:['e'],time,follows});
  const graph=indexCatalogue([entity,occurrence('later','2008',['earlier']),occurrence('earliest','1945'),occurrence('earlier','2008'),occurrence('latest','2010')]);
  const {container}=render(<Detail record={entity} c={graph} id="e"/>);
  fireEvent.click(screen.getByRole('button',{name:/History/}));
  expect(Array.from(container.querySelectorAll('.timeline-event .timeline-title')).map(a=>a.textContent)).toEqual(['earliest','earlier','later','latest']);
 });


it('shows a named record with separate explanatory prose',()=>{
 const named={...event,name:'Short occurrence name',description:'Explanatory details of the occurrence.'};
 const graph=indexCatalogue([entity,named]);
 render(<Detail record={named} c={graph} id={named.id}/>);
 expect(screen.getByRole('heading',{name:named.name})).toBeTruthy();
 expect(screen.getByText(named.description)).toBeTruthy();
});


it('links production sources and depictions separately without inferring history',()=>{
 const film={id:'film',_kind:'entity',type:'production',name:'Example film'};
 const depicted={...entity,source:['film'],depictedIn:['film']};
 const reported={...event,source:['film']};
 const graph=indexCatalogue([film,depicted,reported]);
 const {rerender}=render(<Detail record={depicted} c={graph} id="e"/>);
 expect(screen.getAllByRole('link',{name:'Example film'}).map(a=>a.getAttribute('href'))).toEqual(['#film','#film']);
 rerender(<Detail record={film} c={graph} id="film"/>);
 expect(screen.getByRole('button',{name:'History (0)'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'References (2)'}));
 expect(screen.getByRole('heading',{name:'Source (2)'})).toBeTruthy();
 expect(screen.getByRole('heading',{name:/Depicted in \(1\)/i})).toBeTruthy();
});


it('renders image links with a prefilled removal report but does not embed unverified images',()=>{
 const picture={url:'https://example.org/image.png',sourceUrl:'https://example.org/page',caption:'Example image',license:'unknown'};
 const withImage={...entity,_path:'events/Example film/01 - Scene.yaml',images:[picture]};
 const graph=indexCatalogue([withImage]);
 render(<Detail record={withImage} c={graph} id="e"/>);
 expect(screen.queryByRole('img')).toBeNull();
 expect(screen.getByRole('link',{name:'View source'}).getAttribute('href')).toBe(picture.sourceUrl);
 const catalogue=screen.getByRole('link',{name:'Catalogue reference'}).getAttribute('href')!;
 expect(catalogue).toContain('/blob/main/catalogue/events/Example%20film/01%20-%20Scene.yaml');
 const issue=new URL(screen.getByRole('link',{name:'Report image 1'}).getAttribute('href')!);
 expect(issue.pathname).toBe('/UndeadScythes/mcu-atlas/issues/new');
 expect(issue.searchParams.get('body')).toContain(catalogue);
 expect(issue.searchParams.get('body')).toContain(picture.url);
 expect(issue.searchParams.get('body')).toContain('Record ID: e');
});

it('embeds only explicitly permitted images and preserves reporting when loading fails',()=>{
 const valid={url:'https://example.org/image.png',sourceUrl:'https://example.org/page',caption:'Example image',alt:'An illustrative example',license:'CC BY 4.0',licenseUrl:'https://example.org/license',credit:'Example photographer',embed:true};
 const invalid={...valid,url:'javascript:alert(1)'};
 const withImage={...event,images:[valid,invalid]};
 const graph=indexCatalogue([withImage]);
 render(<Detail record={withImage} c={graph} id="a"/>);
 const img=screen.getByRole('img',{name:'An illustrative example'});
 expect(img.getAttribute('src')).toBe(valid.url);
 expect(screen.getAllByRole('img')).toHaveLength(1);
 fireEvent.error(img);
 expect(screen.queryByRole('img')).toBeNull();
 expect(screen.getByText('Image unavailable.')).toBeTruthy();
 expect(screen.getByRole('link',{name:'Report image 1'})).toBeTruthy();
 expect(screen.getByRole('link',{name:'Report image 2'})).toBeTruthy();
});
