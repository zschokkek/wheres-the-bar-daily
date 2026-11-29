import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {distanceMeters,scoreForDistance,dailyBars,dailyDate,nextDailyReset,ROUNDS,ROUND_WEIGHTS,totalPoints,weightedPoints} from './docs/core.mjs';
const bars=JSON.parse(await readFile(new URL('./docs/bars.json',import.meta.url)));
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
