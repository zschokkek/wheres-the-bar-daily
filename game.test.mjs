import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CITIES,CATALOG_VERSION,normalizeCity,playURL} from './docs/cities.mjs';
import {dailyPlaces,dailyDate,nextDailyReset,catalogStats,scoreForDistance,totalPoints,catalogBounds} from './docs/core.mjs';
import {freshState,restoreState,storageKey} from './docs/session.mjs';
import {scoreShareText} from './docs/share.mjs';
const catalogs=Object.fromEntries(await Promise.all(CITIES.map(async city=>[city.id,JSON.parse(await readFile(new URL(`./docs/data/${CATALOG_VERSION}/${city.id}.json`,import.meta.url)))])));
const dateAfter=(start,days)=>new Date(Date.parse(`${start}T00:00:00Z`)+days*86400000).toISOString().slice(0,10);
const cityLimits={nyc:[40.49,-74.26,40.93,-73.68],boston:[42.22,-71.23,42.44,-70.92],chicago:[41.60,-87.95,42.04,-87.50],la:[33.70,-118.71,34.35,-118.05],sf:[37.69,-122.53,37.84,-122.34],dc:[38.79,-77.13,39.00,-76.90],seattle:[47.45,-122.45,47.75,-122.20],austin:[30.10,-97.95,30.50,-97.55]};
test('eight US city catalogs have sourced, distinct bar and restaurant locations',()=>{
 assert.equal(CITIES.length,8);
 assert.deepEqual(Object.keys(catalogs).sort(),['austin','boston','chicago','dc','la','nyc','seattle','sf']);
 for(const city of CITIES){
  const places=catalogs[city.id],stats=catalogStats(places);
  assert.equal(stats.bars,150,city.id);assert.equal(stats.restaurants,50,city.id);
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  assert.equal(new Set(places.map(p=>p.name.toLowerCase().replace(/[^a-z0-9]/g,''))).size,places.length,`${city.id} duplicate names`);
  const [s,w,n,e]=cityLimits[city.id];
  for(const p of places){
   assert.equal(p.city,city.id);assert.ok(['bar','restaurant'].includes(p.kind));assert.ok(p.name&&p.address&&p.source.startsWith('https://'));
   assert.ok(p.lat>=s&&p.lat<=n&&p.lng>=w&&p.lng<=e,`${city.id}: ${p.name} out of bounds`);
   assert.ok(!/cheers/i.test(p.name));
  }
  const bounds=catalogBounds(places);assert.ok(bounds[0][0]<bounds[1][0]&&bounds[0][1]<bounds[1][1]);
 }
 for(const city of ['Boston','Cambridge','Somerville','Brookline'])assert.ok(catalogs.boston.some(p=>p.municipality===city),city);
});
test('daily bars are shared, deterministic, and never repeat within any rolling 30 days',()=>{
 for(const city of CITIES){
  const places=catalogs[city.id],days=Array.from({length:400},(_,i)=>dailyPlaces(places,city.id,dateAfter('2026-12-11',i),'bars'));
  for(const ids of days){assert.equal(ids.length,5);assert.equal(new Set(ids).size,5);assert.ok(ids.every(id=>places.find(p=>p.id===id).kind==='bar'));}
  for(let i=0;i<=days.length-30;i++)assert.equal(new Set(days.slice(i,i+30).flat()).size,150,`${city.id}: window ${i}`);
  assert.deepEqual(days[0],dailyPlaces([...places].reverse(),city.id,'2026-12-11','bars'));
 }
});
test('the test build always has three bars and two restaurants, with 25 repeat-free days',()=>{
 for(const city of CITIES){
  const places=catalogs[city.id],days=Array.from({length:100},(_,i)=>dailyPlaces(places,city.id,dateAfter('2026-12-11',i),'mixed'));
  for(const ids of days){
   assert.equal(new Set(ids).size,5);
   assert.equal(ids.filter(id=>places.find(p=>p.id===id).kind==='bar').length,3);
   assert.equal(ids.filter(id=>places.find(p=>p.id===id).kind==='restaurant').length,2);
  }
  for(let i=0;i<=days.length-25;i++)assert.equal(new Set(days.slice(i,i+25).flat()).size,125);
  assert.deepEqual(days[0],dailyPlaces([...places].reverse(),city.id,'2026-12-11','mixed'));
  assert.equal(catalogStats(places,'mixed').noRepeatDays,25);
 }
});
test('saved attempts stay separate by city, date, and build; restored scores are recalculated',()=>{
 const places=catalogs.boston,date='2026-12-11',s=freshState(places,'boston',date,'bars');
 const place=places.find(p=>p.id===s.ids[0]);s.guess={lat:place.lat,lng:place.lng};s.results=[{guess:s.guess,score:-999,distance:999999}];s.phase='result';
 const restored=restoreState(JSON.stringify(s),places,'boston',date,'bars');assert.equal(restored.results[0].score,100);assert.equal(restored.results[0].distance,0);
 assert.equal(restoreState(JSON.stringify(s),places,'boston',date,'mixed'),null);
 assert.equal(restoreState(JSON.stringify(s),places,'boston','2026-12-12','bars'),null);
 assert.equal(restoreState('{invalid',places,'boston',date,'bars'),null);
 const invalid={...s,ids:[...s.ids]};invalid.ids[0]='not-a-place';assert.equal(restoreState(JSON.stringify(invalid),places,'boston',date,'bars'),null);
 const keys=new Set(['bars','mixed'].flatMap(mode=>CITIES.flatMap(c=>[date,'2026-12-12'].map(d=>storageKey(c.id,d,mode)))));assert.equal(keys.size,32);
});
test('scores stay exponential and preserve the five round weights',()=>{
 for(const [meters,score] of [[0,100],[100,100],[500,61],[1000,32],[2000,9],[5000,0]])assert.equal(scoreForDistance(meters),score);
 assert.equal(totalPoints(Array.from({length:5},()=>({score:100}))),1000);
});
test('midnight boundaries remain Eastern through year and DST changes',()=>{
 assert.equal(dailyDate(new Date('2026-12-12T04:59:59Z')),'2026-12-11');assert.equal(dailyDate(new Date('2026-12-12T05:00:00Z')),'2026-12-12');
 assert.equal(nextDailyReset(new Date('2027-03-14T05:00:00Z')).toISOString(),'2027-03-15T04:00:00.000Z');
 assert.equal(nextDailyReset(new Date('2027-11-07T04:00:00Z')).toISOString(),'2027-11-08T05:00:00.000Z');
});
test('every city and build shares the correct playable link without revealing answers',()=>{
 for(const city of CITIES)for(const mode of ['bars','mixed']){
  const state=freshState(catalogs[city.id],city.id,'2026-12-11',mode);state.results=Array.from({length:5},()=>({score:80}));
  const text=scoreShareText(state,'https://zschokkek.github.io/wheres-the-bar-daily/test/?city=nyc#unused');
  assert.ok(text.includes(city.short));assert.ok(text.includes('800/1,000'));
  assert.ok(text.includes(mode==='mixed'?`/test/?city=${city.id}`:`/wheres-the-bar-daily/?city=${city.id}`));
  assert.ok(text.includes('Restaurant test')===(mode==='mixed'));
  assert.ok(state.ids.every(id=>!text.includes(catalogs[city.id].find(p=>p.id===id).name)));
 }
 assert.equal(normalizeCity('bogus'),'nyc');
 assert.equal(playURL('https://example.com/game/test/index.html?old=1','austin','bars'),'https://example.com/game/?city=austin');
});
