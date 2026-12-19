import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
export type Preferences={density:'comfortable'|'compact';entityView:'history'|'overview';eventView:'overview'|'constituents';timeline:'expanded'|'years'|'collapsed';evidence:boolean};
export const defaults:Preferences={density:'comfortable',entityView:'overview',eventView:'overview',timeline:'expanded',evidence:true};
export const storageKey='mcu-atlas.preferences.v2';
const legacyStorageKey='mcu-atlas.preferences.v1';
export function readPreferences(raw:string|null):Preferences{
 try{
  const p=JSON.parse(raw??'null');
  if(!p||typeof p!=='object')return {...defaults};
  return {density:p.density==='compact'?'compact':'comfortable',entityView:p.entityView==='history'?'history':'overview',eventView:p.eventView==='constituents'?'constituents':'overview',timeline:p.timeline==='years'||p.timeline==='collapsed'?p.timeline:'expanded',evidence:typeof p.evidence==='boolean'?p.evidence:true};
 }catch{return {...defaults}}
}
export const PreferencesContext=createContext<Preferences>(defaults);
export const usePreferences=()=>useContext(PreferencesContext);
export function useStoredPreferences(){
 const [prefs,setPrefs]=useState<Preferences>(()=>{try{const saved=window.localStorage.getItem(storageKey);return saved===null?{...readPreferences(window.localStorage.getItem(legacyStorageKey)),entityView:defaults.entityView}:readPreferences(saved)}catch{return {...defaults}}});
 const [persistent,setPersistent]=useState(true);
 useEffect(()=>{try{window.localStorage.setItem(storageKey,JSON.stringify(prefs));setPersistent(true)}catch{setPersistent(false)}},[prefs]);
 return {prefs,setPrefs,persistent};
}
export function Settings({prefs,onChange,persistent}:{prefs:Preferences;onChange:(p:Preferences)=>void;persistent:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false);
 function close(){dialog.current?.close();setOpen(false);trigger.current?.focus()}
 const update=<K extends keyof Preferences>(key:K,value:Preferences[K])=>onChange({...prefs,[key]:value});
 return <><button ref={trigger} type="button" className="settings-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={()=>{dialog.current?.showModal();setOpen(true)}}>⚙ Settings</button>
 <dialog ref={dialog} className="settings-dialog" aria-labelledby="settings-title" onClose={()=>{setOpen(false);trigger.current?.focus()}} onClick={e=>{if(e.target===dialog.current)close()}}>
 <div className="settings-content"><div className="settings-heading"><h2 id="settings-title">Display preferences</h2><button type="button" onClick={close} aria-label="Close settings">×</button></div>
 <p className="empty-note">Changes apply immediately. Defaults affect newly opened records and histories.</p>
 <label htmlFor="pref-density">Display density</label><select id="pref-density" value={prefs.density} onChange={e=>update('density',e.target.value as Preferences['density'])}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select>
 <label htmlFor="pref-entity">Default entity view</label><select id="pref-entity" value={prefs.entityView} onChange={e=>update('entityView',e.target.value as Preferences['entityView'])}><option value="overview">Overview</option><option value="history">History</option></select>
 <label htmlFor="pref-event">Default event view</label><select id="pref-event" value={prefs.eventView} onChange={e=>update('eventView',e.target.value as Preferences['eventView'])}><option value="overview">Overview</option><option value="constituents">Constituents when available</option></select>
 <label htmlFor="pref-timeline">Initial timeline expansion</label><select id="pref-timeline" value={prefs.timeline} onChange={e=>update('timeline',e.target.value as Preferences['timeline'])}><option value="expanded">All groups expanded</option><option value="years">Top-level groups expanded</option><option value="collapsed">All groups collapsed</option></select>
 <label className="settings-check"><input type="checkbox" checked={prefs.evidence} onChange={e=>update('evidence',e.target.checked)}/> Show evidence labels in summaries</label>
 <p className="empty-note">Evidence remains available in record properties and JSON. Uncertainty and unsupported dates are always shown.</p>
 <p role="status" className="empty-note">{persistent?'Saved in this browser.':'Storage unavailable; preferences apply for this session only.'}</p>
 <div className="settings-actions"><button type="button" onClick={()=>onChange({...defaults})}>Reset defaults</button><button type="button" onClick={close}>Done</button></div></div></dialog></>;
}
export function DateGroup({level,className,label,count,children}:{level:number;className:string;label:string;count:number;children:React.ReactNode}){
 const {timeline}=usePreferences();
 const [open,setOpen]=useState(()=>timeline==='expanded'||(timeline==='years'&&level===0));
 return <details className={className} open={open} onToggle={e=>setOpen(e.currentTarget.open)}><summary><strong>{label}</strong><span>{count} events</span></summary>{children}</details>;
}
