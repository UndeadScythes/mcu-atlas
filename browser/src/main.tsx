import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {asArray,indexCatalogue,findRecords,referenceFields,selectedId,summary,timelineEvents,timelineGroups,title} from './catalogue';
import type {Catalogue,Filters,RecordData} from './catalogue';
import '../style.css';
import './modern.css';
const base=import.meta.env.BASE_URL;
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
 return <div className="timeline-event" key={e.id}><RecordLink record={e}/><small>{[e.type,e.evidence,e.calendar].filter(Boolean).join(' · ')}</small>{g.key===null&&e.time!==undefined&&<p>Recorded time: <Value value={e.time} c={c}/></p>}{fields.filter(([,v])=>v!==undefined&&(!Array.isArray(v)||v.length)).map(([label,v])=><div key={label}><small>{label}</small>{asArray(v).map((x,i)=><React.Fragment key={i}>{i>0?' · ':null}<Value value={x} c={c} reference/></React.Fragment>)}</div>)}</div>
 })}</section>)}{!events.length&&<p>No explicitly associated events.</p>}</section>;
}
function Detail({record,c,id}:{record?:RecordData;c:Catalogue;id:string}){
 if(!id)return <><h2>Welcome to MCU Atlas</h2><p>Explore events and entities, follow their references and inspect the normalised catalogue. Select a record to begin.</p><p>Dates and evidence are shown as recorded, not inferred.</p></>;
 if(!record)return <><h2>Record not found</h2><p>{id}</p><a href="#">Return to the explorer</a></>;
 const incoming=c.reverse.get(id)||[];
 return <><small>{summary(record)}</small><h2>{title(record)}</h2><p className="record-id">{id}</p><dl>{Object.entries(record).filter(([k])=>k!=='id'&&!k.startsWith('_')).map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd><Value value={v} c={c} reference={referenceFields(record).includes(k)}/></dd></React.Fragment>)}</dl>{record._kind==='entity'&&<Timeline entity={record} c={c}/>}<h3>Referenced by ({incoming.length})</h3>{incoming.map(r=><div className="ref" key={r.id}><RecordLink record={r}/><small>{summary(r)}</small></div>)}<details><summary>Normalised JSON</summary><pre>{JSON.stringify(record,null,2)}</pre></details></>;
}
function Freshness(){
 const [date,setDate]=useState<Date>(),[now,setNow]=useState(Date.now());
 useEffect(()=>{let active=true;fetch(base+'catalogue-updated.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(t=>{const d=new Date(t.trim());if(active&&Number.isFinite(d.getTime()))setDate(d)}).catch(()=>{});const timer=setInterval(()=>setNow(Date.now()),30000);return()=>{active=false;clearInterval(timer)}},[]);
 if(!date)return null;
 const s=Math.max(0,Math.floor((now-date.getTime())/1000)),[unit,size]:[Intl.RelativeTimeFormatUnit,number]=s>=86400?['day',86400]:s>=3600?['hour',3600]:['minute',60];
 return <small><time dateTime={date.toISOString()} title={date.toLocaleString()}>Catalogue updated {s<60?'just now':new Intl.RelativeTimeFormat('en',{numeric:'always'}).format(-Math.floor(s/size),unit)}</time></small>;
}
const empty:Filters={query:'',kind:'',type:'',evidence:''};
function Explorer({c}:{c:Catalogue}){
 const [id,setId]=useState(selectedId),[draft,setDraft]=useState(''),[filters,setFilters]=useState(empty),[limit,setLimit]=useState(100);
 const detail=useRef<HTMLElement>(null);
 const showDetail=()=>{requestAnimationFrame(()=>{detail.current?.scrollIntoView({block:'start'});detail.current?.focus({preventScroll:true})})};
 useEffect(()=>{const change=()=>setId(selectedId());window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)},[]);
 useEffect(()=>{if(id)showDetail()},[id]);
 const filtered=useMemo(()=>findRecords(c,filters),[c,filters]);
 const options=(k:string)=>[...new Set(c.records.map(r=>r[k]).filter((v):v is string=>typeof v==='string'))].sort();
 const change=(key:keyof Filters,value:string)=>{setFilters(f=>({...f,[key]:value}));setLimit(100)};
 return <main><aside><h1>Explore the catalogue</h1><Freshness/><p role="status">{c.records.length} records · {c.records.filter(r=>r._kind==='event').length} events</p>
 <form onSubmit={e=>{e.preventDefault();change('query',draft)}}><label htmlFor="search">Search records</label><div className="search-row"><input id="search" type="search" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Tony, Tesseract, 1946…"/><button type="submit">Search</button></div></form>
 {(['kind','type','evidence'] as const).map(k=><React.Fragment key={k}><label htmlFor={k}>{k==='kind'?'Record kind':k==='type'?'Type':'Evidence'}</label><select id={k} value={filters[k]} onChange={e=>change(k,e.target.value)}><option value="">All {k==='kind'?'records':k==='type'?'types':'evidence'}</option>{(k==='kind'?['entity','event']:options(k)).map(v=><option key={v} value={v}>{v}</option>)}</select></React.Fragment>)}
 <div className="result-heading"><p aria-live="polite">{filtered.length} results</p><button type="button" onClick={()=>{setDraft('');setFilters(empty);setLimit(100)}}>Clear</button></div>
 <nav aria-label="Search results" className="results">{filtered.slice(0,limit).map(r=><a key={r.id} href={href(r.id)} aria-current={id===r.id?'page':undefined} onClick={()=>{if(id===r.id)showDetail()}}>{title(r)}<small>{summary(r)}</small></a>)}{filtered.length===0&&<p>No matching records. Try another search or clear filters.</p>}{filtered.length>limit&&<button onClick={()=>setLimit(n=>n+100)}>Show more</button>}</nav></aside>
 <article ref={detail} tabIndex={-1} aria-label="Record details"><Detail key={id} record={c.byId.get(id)} c={c} id={id}/></article></main>;
}
function App(){
 const [c,setC]=useState<Catalogue>(),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const controller=new AbortController();fetch(base+'catalogue.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(r=>{if(!Array.isArray(r))throw Error('Invalid catalogue');setC(indexCatalogue(r))}).catch(e=>{if(!controller.signal.aborted)setError(String(e.message??e))});return()=>controller.abort()},[attempt]);
 return <><header><a href={base} className="brand">MCU <span>ATLAS</span></a><span>Catalogue explorer</span><a href="https://github.com/UndeadScythes/mcu-atlas">GitHub ↗</a></header>{c?<Explorer c={c}/>:<main className="loading"><section role="status">{error?<><h1>Unable to load catalogue</h1><p>{error}</p><button onClick={()=>{setError('');setAttempt(x=>x+1)}}>Retry</button></>:<p>Loading catalogue…</p>}</section></main>}<footer>Unofficial fan project · <a href={base+'catalogue.json'}>Normalised JSON</a></footer></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
