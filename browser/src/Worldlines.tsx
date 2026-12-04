import React,{useMemo,useState} from 'react';
import {findRecords,title,variantLabel,universeLabel,variantFamily} from './catalogue';
import type {Catalogue} from './catalogue';
import {projectWorldlines,layoutWorldlines,lanePath,commonSelectionUniverse} from './worldlines';
import type {Association} from './worldlines';
import {relativeGroups} from './chronology';
import {RelativeGroups} from './RelativeGroups';
import type {WorldlineOptions} from './worldlineRoute';
import {projectSpatialLocations} from './spatial';
import {worldlinePresets,resolveWorldlinePreset} from './worldlinePresets';
const palette=['#69b4ff','#bda1ff','#ffc36c','#6ee2b1','#ff8c9d','#76dce5','#e5d875','#b6c4d4'];
const href=(id:string)=>'#'+encodeURIComponent(id);
export function Worldlines({c,onOpen,options,onOptions}:{c:Catalogue;onOpen:(id:string)=>void;options:WorldlineOptions;onOptions:(options:WorldlineOptions)=>void}){
 const [query,setQuery]=useState('');
 const {newest,sharedOnly}=options;
 const ids=useMemo(()=>options.ids.filter(id=>c.byId.get(id)?._kind==='entity'),[c,options.ids]);
 const missing=options.ids.filter(id=>!ids.includes(id));
 const commonUniverse=commonSelectionUniverse(c,ids);
 const universeName=(u:string)=>c.byId.has(u)?title(c.byId.get(u)!):u;
 const selectionLabel=(id:string)=>{const r=c.byId.get(id)!;if(!commonUniverse)return variantLabel(c,r);return ids.some(other=>other!==id&&title(c.byId.get(other)!)===title(r))?title(r)+' · '+id:title(r)};
 const eventUniverse=(e:Association['event'])=>typeof e.universe==='string'?e.universe:'unknown';
 const setIds=(update:string[]|((old:string[])=>string[]))=>onOptions({...options,ids:typeof update==='function'?update(ids):update});
 const setNewest=(value:boolean)=>onOptions({...options,newest:value});
 const setSharedOnly=(value:boolean)=>onOptions({...options,sharedOnly:value});
 const results=useMemo(()=>findRecords(c,{query,kind:'entity',type:'',evidence:''},{includeVariants:true}).filter(r=>!ids.includes(r.id)).slice(0,40),[c,query,ids]);
 const p=useMemo(()=>projectWorldlines(c,ids,newest),[c,ids,newest]);
 const spatial=useMemo(()=>projectSpatialLocations(c,ids),[c,ids]);
 const orderedDated=useMemo(()=>p.dated.map(g=>({...g,rows:relativeGroups(g.rows.filter(r=>!sharedOnly||r.ids.length>1),r=>r.event,newest).flatMap(group=>group.items)})),[p.dated,newest,sharedOnly]);
 const lanes=useMemo(()=>layoutWorldlines(c,orderedDated,ids,newest,sharedOnly),[c,orderedDated,ids,newest,sharedOnly]);
 const rowLabel=(id:string)=>{if(commonUniverse)return selectionLabel(id);const r=c.byId.get(id)!;return ids.filter(other=>variantFamily(c,r).some(v=>v.id===other)||title(c.byId.get(other)!)===title(r)).length>1?variantLabel(c,r):title(r)};
 const visible=(rows:Association[])=>rows.filter(r=>!sharedOnly||r.ids.length>1);
 const width=Math.max(160,ids.length*72);
 const x=(i:number)=>36+i*72;
 const link=(id:string,label:string)=><a href={href(id)} onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onOpen(id)}}}>{label}</a>;
 const renderRow=(r:Association,graph:boolean)=>{
  const indices=r.ids.map(id=>ids.indexOf(id)).filter(i=>i>=0);
  const center=indices.reduce((a,i)=>a+x(i),0)/indices.length;
  return <div className="worldline-row" key={r.event.id}>
   {graph?<svg width={width} height="56" viewBox={'0 0 '+width+' 56'} aria-label={r.ids.map(rowLabel).join(', ')+' associated with this event'} role="img">
    {(lanes.get(r.event.id)||[]).map(l=><path key={l.id} d={lanePath(l)} stroke={palette[ids.indexOf(l.id)%palette.length]} strokeWidth={l.active?2.5:1.8} strokeOpacity={l.active?1:.45} strokeDasharray={l.active?undefined:'4 4'} fill="none"/>)}
    <circle cx={center} cy="28" r="5" fill="#192738" stroke="#e5eaf1" strokeWidth="1.5"/>
   </svg>:<div className="worldline-chips">{r.ids.map(id=><span key={id} style={{borderColor:palette[ids.indexOf(id)%palette.length]}}>{rowLabel(id)}</span>)}</div>}
   <div className="worldline-event">{link(r.event.id,title(r.event))}<small>{[r.event.type,r.event.evidence,r.event.location&&c.byId.get(String(r.event.location))?title(c.byId.get(String(r.event.location))!):r.event.location].filter(Boolean).join(' · ')}{r.ids.length>1?' · Shared association':''}{!graph&&(!commonUniverse||eventUniverse(r.event)!==commonUniverse)?' · '+universeName(eventUniverse(r.event)):''}</small>{!graph&&r.event.time!==undefined&&<small>Recorded time: {typeof r.event.time==='object'?JSON.stringify(r.event.time):String(r.event.time)}</small>}</div>
  </div>
 };
 return <main className="worldline-main"><aside><h1>Multiverse Explorer</h1><p className="empty-note">Compare up to eight catalogue entities.</p><div className="worldline-presets"><h3>Suggested explorations</h3>{worldlinePresets.map(preset=>{const {available,missing}=resolveWorldlinePreset(c,preset);return <button type="button" key={preset.id} disabled={!available.length} title={missing.length?'Not yet catalogued: '+missing.join(', '):undefined} onClick={()=>onOptions({...options,ids:available})}><strong>{preset.label}</strong><small>{preset.description} · {available.length}/{preset.ids.length} catalogued{missing.length?' · Incomplete':''}</small></button>})}</div><label htmlFor="worldline-search">Find entities</label><input id="worldline-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or alias…"/><div className="worldline-picker">{results.map(r=><button key={r.id} disabled={ids.length>=8} onClick={()=>setIds(old=>[...old,r.id])}>{title(r)}<small>{r.type} · {universeLabel(c,r)}{variantLabel(c,r).endsWith(' · '+r.id)?' · '+r.id:''}</small></button>)}{!results.length&&<p>No matching entities.</p>}</div><h3>Selected ({ids.length})</h3>{ids.map((id,i)=><div className="worldline-selection" key={id}><span style={{color:palette[i%palette.length]}}>●</span>{link(id,selectionLabel(id))}<button aria-label={'Remove '+selectionLabel(id)} onClick={()=>setIds(old=>old.filter(v=>v!==id))}>×</button></div>)}{missing.length>0&&<p role="status" className="empty-note">Unavailable entity IDs in link: {missing.join(', ')}</p>}{options.ids.length>0&&<button onClick={()=>setIds([])}>Clear selection</button>}</aside>
 <article><div className="record-heading"><h2>Entity worldlines</h2>{commonUniverse&&<h3 className="worldline-universe-heading">{universeName(commonUniverse)}</h3>}<p>Compare recorded event associations across time. Convergence denotes a shared event reference, not confirmed physical proximity. Faint dashed lines are schematic identity guides, not evidence of existence, activity, participation or journeys.</p><div className="worldline-controls"><label htmlFor="worldline-direction">Time direction</label><select id="worldline-direction" value={newest?'newest':'oldest'} onChange={e=>setNewest(e.target.value==='newest')}><option value="oldest">Oldest at top ↓</option><option value="newest">Newest at top ↓</option></select><label><input type="checkbox" checked={sharedOnly} onChange={e=>setSharedOnly(e.target.checked)}/> Shared events only</label></div></div>
 {!ids.length?<p>Select entities to begin comparing their histories.</p>:<><div className="chronology-counts"><span>{p.total} associated events</span><span>{p.shared} shared events</span><span>{p.unplaced.length} unplaced</span></div><p className="empty-note">Calendar groups are schematic, not proportional to elapsed time. Infinity groups have equal internal ordering rank; no within-group sequence is implied. Explicit follows links group related rows; other row order is not chronology. Coarse dates may overlap finer dates. Universes are grouped separately. Guides begin at the first comparable dated association and extend towards the newest visible edge. Lifecycle references are ordinary event associations, not interpreted lifetime boundaries. No active or inactive intervals are asserted. Shared-event filtering retains the underlying associations.</p>
 <div className="worldline-scroll"><div className="worldline-legend">{ids.map((id,i)=><span key={id} style={{color:palette[i%palette.length]}}>{selectionLabel(id)}</span>)}</div>{orderedDated.filter(g=>visible(g.rows).length).map(g=><section key={JSON.stringify([g.universe,g.calendar,g.label])} className="worldline-period"><h3>{g.label} <small>{g.calendar&&g.calendar!=='gregorian'?g.calendar+' · ':''}{g.universe!==commonUniverse?universeName(g.universe)+' · ':''}{visible(g.rows).length} events</small></h3><RelativeGroups items={visible(g.rows)} event={r=>r.event} newest={newest} render={r=>renderRow(r,true)}/></section>)}</div>
 {visible(p.unplaced).length>0&&<section><h3>Unplaced events ({visible(p.unplaced).length})</h3><p className="empty-note">Missing dates, ranges, or unsupported calendars remain outside the dated graph. Related sequences show explicit follows links only.</p><RelativeGroups items={visible(p.unplaced)} event={r=>r.event} newest={newest} render={r=>renderRow(r,false)}/></section>}
 {!(p.dated.some(g=>visible(g.rows).length)||visible(p.unplaced).length)&&<p>No matching associated events.</p>}
 <section><h3>Inherited spatial context ({spatial.locations.length})</h3><p className="empty-note">Supports combination v1 and decoupling v1 only. Locations are inferred from an ancestor's recorded event location; generic associations do not establish physical presence. No actions or participation are inherited. Open dependencies assume persistence; ambiguous ordering, conflicting parents and cycles are omitted. Journey semantics and v0 boundaries are not interpreted.</p>{spatial.unresolved>0&&<p className="empty-note">{spatial.unresolved} event/entity checks had unresolved spatial relationships.</p>}{spatial.locations.length===0?<p>No resolvable inherited locations in the current catalogue.</p>:<div className="worldline-spatial">{spatial.locations.map(r=><div className="timeline-event" key={r.id+'|'+r.event.id}><strong>{link(r.id,title(c.byId.get(r.id)!))}</strong> · {link(r.location,title(c.byId.get(r.location)!))}<small>Via {r.ancestors.map(id=>c.byId.has(id)?title(c.byId.get(id)!):id).join(' → ')} · {typeof r.event.time==='string'?r.event.time:'Time not comparable'}</small><small>Source: {link(r.event.id,title(r.event))}</small></div>)}</div>}</section></>}</article></main>
}
