import React,{useState} from 'react';
import {asArray,referenceFields,summary,timelineEvents,timelineGroups,title,constituentEvents} from './catalogue';
import type {Catalogue,RecordData} from './catalogue';
const href=(id:string)=>'#'+encodeURIComponent(id);
function RecordLink({record,children,onSelect}:{record:RecordData;children?:React.ReactNode;onSelect?:()=>void}){
 return <a href={href(record.id)} onClick={()=>onSelect?.()}>{children??title(record)}</a>;
}
function Value({value,c,reference=false}:{value:unknown;c:Catalogue;reference?:boolean}):React.ReactElement{
 if(reference&&typeof value==='string'&&c.byId.has(value))return <RecordLink record={c.byId.get(value)!}/>;
 if(Array.isArray(value))return <ul>{value.map((v,i)=><li key={i}><Value value={v} c={c} reference={reference}/></li>)}</ul>;
 if(value!==null&&typeof value==='object')return <dl>{Object.entries(value).map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd><Value value={v} c={c}/></dd></React.Fragment>)}</dl>;
 return <span>{String(value)}</span>;
}
function Timeline({entity,c}:{entity:RecordData;c:Catalogue}){
 const events=timelineEvents(entity,c.records);
 return <section className="timeline"><h3>Timeline ({events.length})</h3><p>Comparable recorded dates in order; events within a date are not necessarily sequential. Unknown, range and other-calendar dates remain unplaced.</p>
 {timelineGroups(events).map(g=><section key={g.label}><h4>{g.label}</h4>{g.events.map(e=>{
 const others=(Array.isArray(e.participants)?e.participants:[]).filter(id=>id!==entity.id);
 const fields:[string,unknown][]=entity.type==='location'?[['Participants',others]]:entity.type==='artefact'?[['Associated participants',others],['Location',e.location]]:[[entity.type==='character'?'With':'Other participants',others],['Location',e.location]];
 return <div className="timeline-event" key={e.id}><RecordLink record={e}/><div className="record-meta"><small>{[e.type,e.calendar].filter(Boolean).join(' · ')}</small><Evidence value={e.evidence}/></div>{g.key===null&&e.time!==undefined&&<p>Recorded time: <Value value={e.time} c={c}/></p>}{fields.filter(([,v])=>v!==undefined&&(!Array.isArray(v)||v.length)).map(([label,v])=><div key={label}><small>{label}</small>{asArray(v).map((x,i)=><React.Fragment key={i}>{i>0?' · ':null}<Value value={x} c={c} reference/></React.Fragment>)}</div>)}</div>
 })}</section>)}{!events.length&&<p>No explicitly associated events.</p>}</section>;
}
function ConstituentBranch({record,c,ancestors}:{record:RecordData;c:Catalogue;ancestors:readonly string[]}){
 const [expanded,setExpanded]=useState(false);
 const cyclic=ancestors.includes(record.id);
 const children=cyclic?[]:constituentEvents(c,record.id);
 return <li className="constituent-node"><div className="constituent-row">
 {children.length>0&&<button type="button" className="expand-branch" aria-expanded={expanded} aria-label={(expanded?'Collapse ':'Expand ')+title(record)} onClick={()=>setExpanded(v=>!v)}>{expanded?'−':'+'}</button>}
 <div className="constituent-description"><RecordLink record={record}/><div className="record-meta"><small>{record.type??'Event'}{record.time!==undefined&&typeof record.time!=='object'?' · '+String(record.time):''}</small><Evidence value={record.evidence}/></div></div>
 {children.length>0&&<small>{children.length} constituent{children.length===1?'':'s'}</small>}
 </div>{cyclic&&<p className="empty-note">Containment cycle: expansion stopped.</p>}{expanded&&children.length>0&&<ul className="constituent-tree">{children.map(child=><ConstituentBranch key={child.id} record={child} c={c} ancestors={[...ancestors,record.id]}/>)}</ul>}</li>;
}
function Constituents({record,c}:{record:RecordData;c:Catalogue}){
 const children=constituentEvents(c,record.id);
 return <section><h3>Constituent events ({children.length})</h3><p className="empty-note">Explicit containment only. Display order is not a chronology; an event may belong to more than one parent.</p>{children.length?<ul className="constituent-tree">{children.map(child=><ConstituentBranch key={child.id} record={child} c={c} ancestors={[record.id]}/>)}</ul>:<p>No constituent events recorded.</p>}</section>;
}
function Evidence({value}:{value:unknown}){
 if(typeof value!=='string'||!value.trim())return <span className="evidence missing">Evidence not recorded</span>;
 return <span className="evidence" title="Recorded evidence classification">{value}</span>;
}
type Tab='overview'|'history'|'constituents'|'references'|'data';
const human=(key:string)=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase());
function Properties({record,c,entries}:{record:RecordData;c:Catalogue;entries:[string,unknown][]}){
 if(!entries.length)return <p className="empty-note">No additional properties recorded.</p>;
 return <dl className="properties">{entries.map(([k,v])=><React.Fragment key={k}><dt>{human(k)}</dt><dd><Value value={v} c={c} reference={referenceFields(record).includes(k)}/></dd></React.Fragment>)}</dl>;
}
function RecordView({record,c}:{record:RecordData;c:Catalogue}){
 const id=record.id,incoming=c.reverse.get(id)||[],isEntity=record._kind==='entity';
 const [tab,setTab]=useState<Tab>(isEntity?'history':'overview');
 const [copy,setCopy]=useState('');
 const tabs:{id:Tab;label:string}[]=[{id:'overview',label:'Overview'},...(isEntity?[{id:'history' as const,label:'History ('+timelineEvents(record,c.records).length+')'}]:[]),...(!isEntity&&constituentEvents(c,id).length?[{id:'constituents' as const,label:'Constituents ('+constituentEvents(c,id).length+')'}]:[]),{id:'references',label:'References ('+incoming.length+')'},{id:'data',label:'Data'}];
 const entries=Object.entries(record).filter(([k])=>k!=='id'&&!k.startsWith('_'));
 const refs=referenceFields(record);
 const copyText=async(text:string)=>{try{await navigator.clipboard.writeText(text);setCopy('Copied')}catch{setCopy('Unable to copy; use the browser address bar or select the JSON.')}};
 const incomingGroups=refsForIncoming(record,c);
 return <>
 <div className="record-heading">
 <div className="record-meta"><span className="record-kind">{record._kind}</span>{record.type&&<span className="record-type">{record.type}</span>}{!isEntity&&<Evidence value={record.evidence}/>}</div>
 <h2>{title(record)}</h2>
 <div className="record-context">{record.universe!==undefined&&<span><Value value={record.universe} c={c} reference/></span>}{record.time!==undefined&&<span>Recorded time: <Value value={record.time} c={c}/></span>}</div>
 <div className="record-actions"><span className="record-id">{id}</span><button type="button" onClick={()=>void copyText(window.location.href)}>Copy record link</button><span role="status">{copy}</span></div>
 </div>
 <div className="record-tabs" role="group" aria-label="Record views">{tabs.map(t=><button key={t.id} type="button" aria-pressed={tab===t.id} onClick={()=>{setTab(t.id);setCopy('')}}>{t.label}</button>)}</div>
 <section className="record-panel" aria-label={tabs.find(t=>t.id===tab)?.label}>
 {tab==='overview'&&<>{!isEntity&&constituentEvents(c,id).length>0&&<div className="constituent-callout"><button type="button" onClick={()=>setTab('constituents')}>Explore constituent events ({constituentEvents(c,id).length}) →</button></div>}<h3>Recorded properties</h3><Properties record={record} c={c} entries={entries.filter(([k])=>!refs.includes(k))}/><h3>Outgoing references</h3><Properties record={record} c={c} entries={entries.filter(([k])=>refs.includes(k))}/></>}
 {tab==='history'&&<Timeline entity={record} c={c}/>}
 {tab==='constituents'&&<Constituents record={record} c={c}/>}
 {tab==='references'&&<><h3>Outgoing references</h3><Properties record={record} c={c} entries={entries.filter(([k])=>refs.includes(k))}/><h3>Referenced by ({incoming.length} unique records)</h3><p className="empty-note">Grouped by explicitly recorded reference field. Records can appear in multiple groups.</p>{!incoming.length&&<p>No incoming references recorded.</p>}{incomingGroups.map(group=><section key={group.field} className="reference-group"><h4>{human(group.field)} ({group.records.length})</h4>{group.records.map(r=><div key={r.id} className="ref"><RecordLink record={r}/><small>{summary(r)}</small></div>)}</section>)}</>}
 {tab==='data'&&<><div className="data-heading"><h3>Normalised JSON</h3><button onClick={()=>void copyText(JSON.stringify(record,null,2))}>Copy JSON</button></div><p className="empty-note">Complete record, including opaque editorial provenance.</p><pre>{JSON.stringify(record,null,2)}</pre></>}
 </section></>;
}
function refsForIncoming(record:RecordData,c:Catalogue){
 const groups=new Map<string,RecordData[]>();
 for(const r of c.reverse.get(record.id)||[])for(const field of referenceFields(r))if(asArray(r[field]).includes(record.id))groups.set(field,[...(groups.get(field)||[]),r]);
 return [...groups].map(([field,records])=>({field,records}));
}
export function Detail({record,c,id}:{record?:RecordData;c:Catalogue;id:string}){
 if(!id)return <><h2>Welcome to MCU Atlas</h2><p>Explore events and entities, follow their references and inspect the normalised catalogue. Select a record to begin.</p><p>Dates and evidence are shown as recorded, not inferred.</p></>;
 if(!record)return <><h2>Record not found</h2><p>{id}</p><a href="#">Return to the explorer</a></>;
 return <RecordView key={id} record={record} c={c}/>;
}
