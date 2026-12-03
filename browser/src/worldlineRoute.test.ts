import {describe,it,expect} from 'vitest';
import {parseWorldlineHash,worldlineHash,defaultWorldlineOptions} from './worldlineRoute';
describe('Multiverse URL fragments',()=>{
 it('round trips ordered IDs and display options',()=>{
  const options={ids:['steve-rogers','tesseract','goose','a & b/#?'],newest:false,sharedOnly:true};
  expect(parseWorldlineHash(worldlineHash(options))).toEqual(options);
 });
 it('preserves ordinary record fragments',()=>{
  for(const hash of ['','#steve-rogers','#multiverse','#multiverse%3Ffoo'])expect(parseWorldlineHash(hash)).toBeNull();
 });
 it('defaults safely for empty or unsupported options',()=>{
  expect(defaultWorldlineOptions().newest).toBe(false);
  expect(parseWorldlineHash('#multiverse?direction=invalid&shared=yes')).toEqual(defaultWorldlineOptions());
  expect(parseWorldlineHash('#multiverse?entity=a')?.newest).toBe(false);
  expect(parseWorldlineHash('#multiverse?direction=newest')?.newest).toBe(true);
 });
 it('deduplicates and limits selections while retaining their order',()=>{
  expect(parseWorldlineHash('#multiverse?entity=a&entity=a&entity=&entity=b&entity=c&entity=d&entity=e&entity=f&entity=g&entity=h&entity=i')?.ids).toEqual(['a','b','c','d','e','f','g','h']);
 });
});
