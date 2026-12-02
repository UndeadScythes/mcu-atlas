import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {indexCatalogue,findRecords,selectedId,summary,title,availableTypes,updateFilter,familySearchMatch,variantFamily} from './catalogue';
import {Detail} from './Detail';
import {Worldlines} from './Worldlines';
import {parseWorldlineHash,worldlineHash,defaultWorldlineOptions} from './worldlineRoute';
import {PreferencesContext,Settings,useStoredPreferences,usePreferences} from './preferences';
import type {Catalogue,Filters} from './catalogue';
import '../style.css';
import './modern.css';
const base=import.meta.env.BASE_URL;
const href=(id:string)=>'#'+encodeURIComponent(id);
function Freshness(){
 const [date,setDate]=useState<Date>(),[now,setNow]=useState(Date.now());
 useEffect(()=>{let active=true;fetch(base+'catalogue-updated.txt',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(t=>{const d=new Date(t.trim());if(active&&Number.isFinite(d.getTime()))setDate(d)}).catch(()=>{});const timer=setInterval(()=>setNow(Date.now()),30000);return()=>{active=false;clearInterval(timer)}},[]);
 if(!date)return null;
 const s=Math.max(0,Math.floor((now-date.getTime())/1000)),[unit,size]:[Intl.RelativeTimeFormatUnit,number]=s>=86400?['day',86400]:s>=3600?['hour',3600]:['minute',60];
 return <small><time dateTime={date.toISOString()} title={date.toLocaleString()}>Catalogue updated {s<60?'just now':new Intl.RelativeTimeFormat('en',{numeric:'always'}).format(-Math.floor(s/size),unit)}</time></small>;
}
const empty:Filters={query:'',kind:'',type:'',evidence:''};
function Explorer({c}:{c:Catalogue}){
 const prefs=usePreferences();
 const [id,setId]=useState(selectedId),[draft,setDraft]=useState(''),[filters,setFilters]=useState(empty),[limit,setLimit]=useState(100);
 const detail=useRef<HTMLElement>(null);
 const showDetail=()=>{requestAnimationFrame(()=>{detail.current?.scrollIntoView({block:'start'});detail.current?.focus({preventScroll:true})})};
 useEffect(()=>{const change=()=>setId(selectedId());window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)},[]);
 useEffect(()=>{if(id)showDetail()},[id]);
 const filtered=useMemo(()=>findRecords(c,filters),[c,filters]);
 const options=(k:string)=>[...new Set(c.records.map(r=>r[k]).filter((v):v is string=>typeof v==='string'))].sort();
 const change=(key:keyof Filters,value:string)=>{setFilters(f=>updateFilter(c,f,key,value));setLimit(100)};
 return <main><aside><h1>Explore the catalogue</h1><Freshness/><p role="status">{c.records.length} records · {c.records.filter(r=>r._kind==='event').length} events</p>
 <form onSubmit={e=>{e.preventDefault();change('query',draft)}}><label htmlFor="search">Search records</label><div className="search-row"><input id="search" type="search" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Tony, Tesseract, 1946…"/><button type="submit">Search</button></div></form>
 {(['kind','type','evidence'] as const).map(k=><React.Fragment key={k}><label htmlFor={k}>{k==='kind'?'Record kind':k==='type'?'Type':'Evidence'}</label><select id={k} value={filters[k]} onChange={e=>change(k,e.target.value)}><option value="">All {k==='kind'?'records':k==='type'?'types':'evidence'}</option>{(k==='kind'?['entity','event']:k==='type'?availableTypes(c,filters.kind):options(k)).map(v=><option key={v} value={v}>{v}</option>)}</select></React.Fragment>)}
 <div className="result-heading"><p aria-live="polite">{filtered.length} results{filters.query.trim()&&<small>Characters first · relevance within category</small>}</p><button type="button" onClick={()=>{setDraft('');setFilters(empty);setLimit(100)}}>Clear</button></div>
 <nav aria-label="Search results" className="results">{filtered.slice(0,limit).map(r=><a key={r.id} href={href(r.id)} aria-current={id===r.id?'page':undefined} onClick={()=>{if(id===r.id)showDetail()}}>{title(r)}<small>{summary(r,prefs.evidence)}{variantFamily(c,r).length>1?' · '+variantFamily(c,r).length+' versions':''}</small>{filters.query.trim()&&<small className="match-reason">{familySearchMatch(c,r,filters.query)?.kind}</small>}</a>)}{filtered.length===0&&<p>No matching records. Try another search or clear filters.</p>}{filtered.length>limit&&<button onClick={()=>setLimit(n=>n+100)}>Show more</button>}</nav></aside>
 <article ref={detail} tabIndex={-1} aria-label="Record details"><Detail key={id} record={c.byId.get(id)} c={c} id={id}/></article></main>;
}
function App(){
 const {prefs,setPrefs,persistent}=useStoredPreferences();
 const [hash,setHash]=useState(()=>window.location.hash);
 const route=parseWorldlineHash(hash);
 const view=route?'worldlines':'catalogue';
 const lastWorldlines=useRef(worldlineHash(route??defaultWorldlineOptions()));
 const lastRecord=useRef(route?'':hash);
 useEffect(()=>{const change=()=>setHash(window.location.hash);window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)},[]);
 useEffect(()=>{if(route)lastWorldlines.current=hash;else lastRecord.current=hash},[hash]);
 const navigate=(next:string)=>{if(window.location.hash!==next)window.location.hash=next;setHash(window.location.hash)};
 const openRecord=(id:string)=>navigate(href(id));
 const [c,setC]=useState<Catalogue>(),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const controller=new AbortController();fetch(base+'catalogue.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(r=>{if(!Array.isArray(r))throw Error('Invalid catalogue');setC(indexCatalogue(r))}).catch(e=>{if(!controller.signal.aborted)setError(String(e.message??e))});return()=>controller.abort()},[attempt]);
 return <PreferencesContext.Provider value={prefs}><div className={'atlas-shell density-'+prefs.density}><header><a href={base} className="brand">MCU <span>ATLAS</span></a><div className="atlas-view-switch" role="group" aria-label="Atlas view"><button aria-pressed={view==='catalogue'} onClick={()=>navigate(lastRecord.current)}>Catalogue</button><button aria-pressed={view==='worldlines'} onClick={()=>navigate(lastWorldlines.current)}>Multiverse</button></div><Settings prefs={prefs} onChange={setPrefs} persistent={persistent}/><a href="https://github.com/UndeadScythes/mcu-atlas">GitHub ↗</a></header>{c?(view==='worldlines'?<Worldlines c={c} onOpen={openRecord} options={route!} onOptions={options=>navigate(worldlineHash(options))}/>:<Explorer c={c}/>):<main className="loading"><section role="status">{error?<><h1>Unable to load catalogue</h1><p>{error}</p><button onClick={()=>{setError('');setAttempt(x=>x+1)}}>Retry</button></>:<p>Loading catalogue…</p>}</section></main>}<footer>Unofficial fan project · <a href={base+'catalogue.json'}>Normalised JSON</a></footer></div></PreferencesContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<App/>);
