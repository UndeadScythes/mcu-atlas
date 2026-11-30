"use strict";
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const title=r=>r.label||r.name||r.description||r.id;
const summary=r=>[r._kind,r.type,r.time,r.evidence].filter(v=>typeof v==="string").join(" · ");
let records=[],byId=new Map(),reverse=new Map();
function link(r){const a=el("a",title(r));a.href="#"+encodeURIComponent(r.id);return a}
const referenceFields=r=>r._kind==="event"?["universe","location","participants","partOf","follows","causedBy","enabledBy"]:["universe","location","within","birth","creation","death","formation","destruction"];
function refs(v,out){for(const x of Array.isArray(v)?v:[v])if(typeof x==="string"&&byId.has(x))out.add(x)}
function value(v,isReference=false){if(isReference&&typeof v==="string"&&byId.has(v))return link(byId.get(v));if(Array.isArray(v)){const ul=el("ul");v.forEach(x=>{const li=el("li");li.append(value(x,isReference));ul.append(li)});return ul}if(v&&typeof v==="object"){const dl=el("dl");Object.entries(v).forEach(([k,x])=>{const dd=el("dd");dd.append(value(x));dl.append(el("dt",k),dd)});return dl}return el("span",v===null?"null":String(v))}
function options(id,values){const s=$(id);[...new Set(values.filter(v=>typeof v==="string"))].sort().forEach(v=>{const o=el("option",v);o.value=v;s.append(o)})}
let limit=100;
function results(){const q=$("search").value.toLowerCase().trim().split(/\s+/);const filtered=records.filter(r=>(!$("kind").value||r._kind===$("kind").value)&&(!$("type").value||r.type===$("type").value)&&(!$("evidence").value||r.evidence===$("evidence").value)&&q.every(w=>r.search.includes(w)));$("count").textContent=filtered.length+" results";const nav=$("results");nav.replaceChildren();filtered.slice(0,limit).forEach(r=>{const a=link(r);a.append(el("small",summary(r)));nav.append(a)});if(filtered.length>limit){const b=el("button","Show more");b.onclick=()=>{limit+=100;results()};nav.append(b)}}
function timeline(entity){
 const section=el("section");section.className="timeline";
 const events=timelineEvents(entity,records);
 section.append(el("h3","Timeline ("+events.length+")"),el("p","Comparable recorded dates in order; events within a date are not necessarily sequential. Unknown, range and other-calendar dates remain unplaced."));
 for(const group of timelineGroups(events)){
  section.append(el("h4",group.label));
  for(const e of group.events){
   const item=el("div");item.className="timeline-event";
   item.append(link(e),el("small",[e.type,e.evidence,e.calendar].filter(Boolean).join(" · ")));
   if(group.key===null&&e.time!==undefined){const p=el("p","Recorded time: ");p.append(value(e.time));item.append(p)}
   const others=(Array.isArray(e.participants)?e.participants:[]).filter(id=>id!==entity.id);
   const fields=entity.type==="location"?[["Participants",others]]:entity.type==="artefact"?[["Associated participants",others],["Location",e.location]]:[[entity.type==="character"?"With":"Other participants",others],["Location",e.location]];
   for(const [label,v] of fields){if(v===undefined||(Array.isArray(v)&&!v.length))continue;const p=el("div");p.append(el("small",label));const vals=Array.isArray(v)?v:[v];vals.forEach((x,i)=>{if(i)p.append(document.createTextNode(" · "));p.append(value(x,true))});item.append(p)}
   section.append(item)
  }
 }
 if(!events.length)section.append(el("p","No explicitly associated events."));
 return section;
}
function detail(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}if(!id)return;const r=byId.get(id),d=$("detail");d.replaceChildren();if(!r){d.append(el("h2","Record not found"));return}d.append(el("small",summary(r)),el("h2",title(r)),el("p",r.id));const dl=el("dl");Object.entries(r).filter(([k])=>!["search","id","_production"].includes(k)).forEach(([k,v])=>{const dd=el("dd");dd.append(value(v,referenceFields(r).includes(k)));dl.append(el("dt",k),dd)});d.append(dl);if(r._kind==='entity')d.append(timeline(r));const incoming=reverse.get(id)||[];d.append(el("h3","Referenced by ("+incoming.length+")"));incoming.forEach(x=>{const a=link(x);a.className="ref";a.append(el("small",summary(x)));d.append(a)});const raw=el("details");raw.append(el("summary","Normalised JSON"),el("pre",JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>k!=="search")),null,2)));d.append(raw);if(innerWidth<=700)d.scrollIntoView({block:"start"})}
async function init(){try{const response=await fetch("catalogue.json");if(!response.ok)throw Error("HTTP "+response.status);records=await response.json();byId=new Map(records.map(r=>[r.id,r]));for(const r of records){const ids=new Set();for(const k of referenceFields(r))refs(r[k],ids);for(const id of ids)if(id!==r.id){if(!reverse.has(id))reverse.set(id,[]);reverse.get(id).push(r)}r.search=JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>k!=="_production"))).toLowerCase()}$("stats").textContent=records.length+" records · "+records.filter(r=>r._kind==="event").length+" events";options("type",records.map(r=>r.type));options("evidence",records.map(r=>r.evidence));for(const id of ["search","kind","type","evidence"])$(id).addEventListener("input",()=>{limit=100;results()});window.addEventListener("hashchange",detail);results();detail()}catch(e){$("stats").textContent="Unable to load catalogue: "+e.message}}
init();

async function catalogueUpdated(){
 const node=$("catalogue-updated");
 try{
  const response=await fetch("catalogue-updated.txt",{cache:"no-cache"});
  if(!response.ok)return;
  const date=new Date((await response.text()).trim());
  if(!Number.isFinite(date.getTime()))return;
  node.dateTime=date.toISOString();node.title=date.toLocaleString();
  const refresh=()=>{
   const seconds=Math.max(0,Math.floor((Date.now()-date.getTime())/1000));
   const [unit,size]=seconds>=86400?["day",86400]:seconds>=3600?["hour",3600]:["minute",60];
   node.textContent="Catalogue updated "+(seconds<60?"just now":new Intl.RelativeTimeFormat("en",{numeric:"always"}).format(-Math.floor(seconds/size),unit));
   node.hidden=false;
  };
  refresh();setInterval(refresh,30000);
 }catch{/* Metadata is optional for local builds. */}
}
catalogueUpdated();
