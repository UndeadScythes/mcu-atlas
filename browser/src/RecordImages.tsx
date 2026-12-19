import React,{useState} from 'react';
import {title} from './catalogue';
import type {RecordData} from './catalogue';

const repository='https://github.com/UndeadScythes/mcu-atlas';
function httpsUrl(value:unknown):string|undefined{
 if(typeof value!=='string'||!value.startsWith('https://')||/\s/.test(value))return;
 try{const url=new URL(value);if(url.protocol==='https:'&&url.hostname&&!url.username&&!url.password)return url.href}catch{}
}
function text(value:unknown):string|undefined{
 return typeof value==='string'&&value.trim()?value.trim():undefined;
}
function catalogueUrl(record:RecordData):string|undefined{
 const path=text(record._path);
 if(!path||path.includes('\\'))return;
 const segments=path.split('/');
 if(segments.some(s=>!s||s==='.'||s==='..'))return;
 return repository+'/blob/main/catalogue/'+segments.map(encodeURIComponent).join('/')+'?plain=1';
}
function issueUrl(record:RecordData,image:Record<string,unknown>,index:number){
 const reference=catalogueUrl(record);
 const body=['Please describe why this image should be reviewed or removed.','','Record ID: '+record.id,'Image entry: '+(index+1),'Image URL: '+(text(image.url)??'Not recorded'),'Source page: '+(text(image.sourceUrl)??'Not recorded'),reference?'Catalogue file: '+reference:'Catalogue file: not recorded'].join('\n');
 const params=new URLSearchParams({title:'Image report: '+record.id+' (image '+(index+1)+')',body});
 return repository+'/issues/new?'+params.toString();
}
function ImageEntry({record,image,index}:{record:RecordData;image:Record<string,unknown>;index:number}){
 const [failed,setFailed]=useState(false);
 const url=httpsUrl(image.url),source=httpsUrl(image.sourceUrl),licenseUrl=httpsUrl(image.licenseUrl);
 const caption=text(image.caption),credit=text(image.credit),license=text(image.license);
 const canEmbed=image.embed===true&&!!url&&!!credit&&!!license&&license.toLowerCase()!=='unknown'&&!!licenseUrl;
 const catalogue=catalogueUrl(record);
 return <figure className="record-image">
 {canEmbed&&!failed?<img src={url} alt={text(image.alt)??caption??title(record)} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<p className="empty-note">{failed?'Image unavailable.':'Image linked, not embedded.'}</p>}
 <figcaption>{caption&&<p>{caption}</p>}{credit&&<small>Credit: {credit}</small>}<small>Licence: {licenseUrl&&license?<a href={licenseUrl} target="_blank" rel="noopener noreferrer">{license}</a>:license??'Not recorded'}</small>
 <div className="record-image-links">{source&&<a href={source} target="_blank" rel="noopener noreferrer">View source</a>}{catalogue&&<a href={catalogue} target="_blank" rel="noopener noreferrer">Catalogue reference</a>}<a href={issueUrl(record,image,index)} target="_blank" rel="noopener noreferrer" aria-label={'Report image '+(index+1)}>Report image</a></div></figcaption>
 </figure>;
}
export function RecordImages({record}:{record:RecordData}){
 if(!Array.isArray(record.images))return null;
 const entries=record.images.map((image,index)=>({image,index})).filter(({image})=>image&&typeof image==='object'&&!Array.isArray(image));
 if(!entries.length)return null;
 return <section className="record-images" aria-label="Images"><h3>Images</h3><div className="record-image-grid">{entries.map(({image,index})=><ImageEntry key={record.id+':'+index+':'+String(image.url)} record={record} image={image as Record<string,unknown>} index={index}/>)}</div></section>;
}
