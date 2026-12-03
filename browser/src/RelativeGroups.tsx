import React from 'react';
import {relativeGroups} from './chronology';
import type {RecordData} from './catalogue';
export function RelativeGroups<T>({items,event,render,newest=false}:{items:readonly T[];event:(item:T)=>RecordData;render:(item:T)=>React.ReactNode;newest?:boolean}){
 const groups=relativeGroups(items,event,newest);
 if(!groups.some(g=>g.linked))return <>{items.map(item=><React.Fragment key={event(item).id}>{render(item)}</React.Fragment>)}</>;
 return <>{groups.map(g=><section key={event(g.items[0]).id} className={g.linked?'relative-sequence':'relative-unlinked'}>
  <h4>{g.cyclic?'Conflicting relative ordering':g.linked?'Related sequence':'No links within this group'} · {g.items.length} events</h4>
  {g.cyclic&&<p className="empty-note">Circular follows references; no sequence inferred.</p>}
  {g.linked&&!g.cyclic&&<p className="empty-note">{newest?'Later events above':'Earlier events above'} where explicitly constrained. Rows or levels without a connecting reference are not necessarily ordered.</p>}
  {g.layers.map((layer,i)=><div key={i} className={g.linked&&!g.cyclic?'relative-level':''}>{g.linked&&!g.cyclic&&layer.length>1&&<small className="relative-level-label">Ordering within this level not established</small>}{layer.map(item=><React.Fragment key={event(item).id}>{render(item)}</React.Fragment>)}</div>)}
 </section>)}</>;
}
