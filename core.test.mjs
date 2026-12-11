import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {distanceMeters,scoreForDistance,dailyBars,dailyDate,nextDailyReset,ROUNDS,ROUND_WEIGHTS,totalPoints,weightedPoints,ROTATION_START_DATE} from './docs/classic/core.mjs';
const bars=JSON.parse(await readFile(new URL('./docs/classic/bars.json',import.meta.url)));
test('great-circle distance agrees with independent city distance and is symmetric',()=>{
 const ny={lat:40.7128,lng:-74.006},bos={lat:42.3601,lng:-71.0589};
 const d=distanceMeters(ny,bos);assert.ok(d>305000&&d<307000);assert.equal(d,distanceMeters(bos,ny));assert.equal(distanceMeters(ny,ny),0);
});
test('scoring tolerates address-point differences and falls with distance',()=>{
 assert.equal(scoreForDistance(0),100);assert.equal(scoreForDistance(100),100);
 assert.ok(scoreForDistance(500)<scoreForDistance(101));assert.ok(scoreForDistance(5000)<scoreForDistance(1000));assert.equal(scoreForDistance(50000),0);
});
test('MapTap round weights give 100, 100, 200, 300, 300 and a 1,000 maximum',()=>{
 assert.deepEqual(ROUND_WEIGHTS.map((_,i)=>weightedPoints(100,i)),[100,100,200,300,300]);
 assert.equal(totalPoints(Array.from({length:5},()=>({score:100}))),1000);
 assert.equal(totalPoints([{score:10},{score:20},{score:30},{score:40},{score:50}]),360);
 assert.equal(totalPoints([]),0);
});
test('every daily game has exactly five distinct bars from the selected city',()=>{
 for(const city of ['nyc','boston'])for(let i=0;i<365;i++){
 const date=new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10);
 const ids=dailyBars(bars,city,date);assert.equal(ids.length,ROUNDS);assert.equal(new Set(ids).size,ROUNDS);
 assert.ok(ids.every(id=>bars.find(b=>b.id===id).city===city));
 }
});
test('everyone gets the same order regardless of catalog order or repeated loads',()=>{
 for(const city of ['nyc','boston']){
 const expected=dailyBars(bars,city,'2026-11-28');
 assert.deepEqual(dailyBars([...bars].reverse(),city,'2026-11-28'),expected);
 assert.deepEqual(dailyBars(bars,city,'2026-11-28'),expected);
 assert.notDeepEqual(dailyBars(bars,city,'2026-11-29'),expected);
 }
});
test('daily boundaries use New York midnight in winter and summer',()=>{
 assert.equal(dailyDate(new Date('2026-11-29T04:59:59.999Z')),'2026-11-28');
 assert.equal(dailyDate(new Date('2026-11-29T05:00:00.000Z')),'2026-11-29');
 assert.equal(dailyDate(new Date('2026-07-02T03:59:59.999Z')),'2026-07-01');
 assert.equal(dailyDate(new Date('2026-07-02T04:00:00.000Z')),'2026-07-02');
 assert.equal(dailyDate(new Date('2026-11-28T23:30:00-05:00')),dailyDate(new Date('2026-11-29T13:30:00+09:00')));
});
test('midnight scheduling accounts for 23-hour and 25-hour DST days',()=>{
 for(const [now,expected] of [
 ['2026-11-28T20:00:00Z','2026-11-29T05:00:00.000Z'],
 ['2026-07-01T20:00:00Z','2026-07-02T04:00:00.000Z'],
 ['2026-03-08T05:00:00Z','2026-03-09T04:00:00.000Z'],
 ['2026-11-01T04:00:00Z','2026-11-02T05:00:00.000Z'],
 ['2026-12-31T20:00:00Z','2027-01-01T05:00:00.000Z']
 ])assert.equal(nextDailyReset(new Date(now)).toISOString(),expected);
});
test('all bars have unique IDs, sourced addresses, and coordinates in their city',()=>{
 assert.equal(new Set(bars.map(b=>b.id)).size,bars.length);
 for(const b of bars){assert.ok(b.address&&b.source.startsWith('https://'));assert.ok(Number.isFinite(b.lat)&&Number.isFinite(b.lng));
 if(b.city==='nyc'){assert.ok(b.lat>40.5&&b.lat<40.92&&b.lng>-74.25&&b.lng<-73.7);}else{assert.ok(b.lat>42.25&&b.lat<42.41&&b.lng>-71.2&&b.lng<-70.98);}}
});

test('new curve rewards precise guesses and drops twice as quickly after the rollout',()=>{
 const date='2026-12-01';
 for(const [distance,expected] of [[0,100],[100,100],[500,61],[1000,32],[2000,9],[5000,0]])assert.equal(scoreForDistance(distance,date),expected);
 let previous=100;
 for(let distance=0;distance<=10000;distance+=10){
  const score=scoreForDistance(distance,date);
  assert.ok(Number.isInteger(score)&&score>=0&&score<=100&&score<=previous);
  previous=score;
 }
 assert.equal(scoreForDistance(500,'2026-11-30'),78);
 assert.equal(scoreForDistance(1000,'2026-11-30'),57);
});
test('Boston expansion preserves earlier challenges and includes both new municipalities',()=>{
 const previousCatalog=bars.filter(b=>!b.availableFrom);
 for(const city of ['nyc','boston'])assert.deepEqual(dailyBars(bars,city,'2026-11-30'),dailyBars(previousCatalog,city,'2026-11-30'));
 const additions=bars.filter(b=>b.availableFrom==='2026-12-01');
 assert.equal(additions.filter(b=>b.municipality==='Cambridge').length,4);
 assert.equal(additions.filter(b=>b.municipality==='Somerville').length,4);
 assert.ok(additions.every(b=>b.city==='boston'&&b.geocodeSource.startsWith('https://geocoding.geo.census.gov/')));
 const selected=new Set();
 for(let i=0;i<365;i++){
  const date=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10);
  const ids=dailyBars(bars,'boston',date);assert.equal(ids.length,5);assert.equal(new Set(ids).size,5);
  ids.forEach(id=>selected.add(id));
 }
 assert.ok(additions.every(b=>selected.has(b.id)));
});

const dateAfter=(start,days)=>new Date(Date.parse(`${start}T00:00:00Z`)+days*86400000).toISOString().slice(0,10);
test('each expanded city has 100 unique sourced bars and restaurants',()=>{
 for(const city of ['nyc','boston']){
  const places=bars.filter(b=>b.city===city);
  assert.equal(places.length,100);
  assert.equal(new Set(places.map(b=>b.name.toLowerCase())).size,100);
  assert.equal(new Set(places.map(b=>`${b.lat},${b.lng}`)).size,100);
  for(const kind of ['bar','restaurant'])assert.ok(places.filter(b=>b.kind===kind).length>=30);
  assert.ok(places.every(b=>b.kind==='bar'||b.kind==='restaurant'));
 }
 const counts=Object.fromEntries(['Boston','Cambridge','Somerville','Brookline'].map(city=>[city,bars.filter(b=>b.municipality===city).length]));
 assert.deepEqual(counts,{Boston:40,Cambridge:25,Somerville:20,Brookline:15});
 assert.ok(!bars.some(b=>/cheers/i.test(b.name)));
});
test('the expanded deck preserves every challenge before its launch',()=>{
 const beforeExpansion=bars.filter(b=>b.availableFrom!==ROTATION_START_DATE);
 for(const city of ['nyc','boston'])for(let day=0;day<5;day++){
  const date=dateAfter('2026-11-28',day);
  assert.deepEqual(dailyBars(bars,city,date),dailyBars(beforeExpansion,city,date));
 }
});
test('every rolling 20-day window contains all 100 places without a repeat',()=>{
 for(const city of ['nyc','boston']){
  const days=Array.from({length:400},(_,day)=>dailyBars(bars,city,dateAfter(ROTATION_START_DATE,day)));
  for(let start=0;start<=days.length-20;start++){
   const ids=days.slice(start,start+20).flat();
   assert.equal(ids.length,100);
   assert.equal(new Set(ids).size,100,`${city}, window ${start}`);
  }
  assert.deepEqual(days[0],days[20]);
 }
});
test('the shared deck stays deterministic across loads, input ordering, years, and DST',()=>{
 for(const city of ['nyc','boston'])for(const date of ['2026-12-03','2026-12-31','2027-01-01','2027-03-14','2027-11-07']){
  assert.deepEqual(dailyBars(bars,city,date),dailyBars([...bars].reverse(),city,date));
  assert.notDeepEqual(dailyBars(bars,city,date),dailyBars(bars,city,dateAfter(date,1)));
 }
});
