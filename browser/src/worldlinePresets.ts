import type {Catalogue} from './catalogue';
export type WorldlinePreset={id:string;label:string;description:string;ids:readonly string[]};
export const worldlinePresets:readonly WorldlinePreset[]=[
 {id:'original-avengers',label:'Original six Avengers',description:'The founding team',ids:['tony-stark','steve-rogers','thor-odinson','bruce-banner','natasha-romanoff','clint-barton']},
 {id:'steve-peggy',label:'Steve & Peggy',description:'Two intertwined histories',ids:['steve-rogers','peggy-carter']},
 {id:'infinity-stones',label:'Infinity Stones',description:'Six distinct stones, not their containers',ids:['space-stone','mind-stone','reality-stone','power-stone','time-stone','soul-stone']}
];
export function resolveWorldlinePreset(c:Catalogue,preset:WorldlinePreset){
 const available=preset.ids.filter(id=>c.byId.get(id)?._kind==='entity');
 return {available,missing:preset.ids.filter(id=>!available.includes(id))};
}
