export type WorldlineOptions={ids:string[];newest:boolean;sharedOnly:boolean};
export const defaultWorldlineOptions=():WorldlineOptions=>({ids:[],newest:false,sharedOnly:false});
const prefix='#multiverse?';
export function parseWorldlineHash(hash:string):WorldlineOptions|null{
 if(!hash.startsWith(prefix))return null;
 const p=new URLSearchParams(hash.slice(prefix.length));
 return {ids:[...new Set(p.getAll('entity').filter(id=>id.trim()))].slice(0,8),newest:p.get('direction')==='newest',sharedOnly:p.get('shared')==='1'};
}
export function worldlineHash(options:WorldlineOptions){
 const p=new URLSearchParams();
 for(const id of [...new Set(options.ids.filter(id=>id.trim()))].slice(0,8))p.append('entity',id);
 p.set('direction',options.newest?'newest':'oldest');
 p.set('shared',options.sharedOnly?'1':'0');
 return prefix+p.toString();
}
