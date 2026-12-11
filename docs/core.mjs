export const ROUNDS=5;
export const ROUND_WEIGHTS=Object.freeze([1,1,2,3,3]);
export const MAX_SCORE=1000;
export const ROTATION_START_DATE='2026-12-11';
export const weightedPoints=(score,round)=>score*ROUND_WEIGHTS[round];
export const totalPoints=results=>results.reduce((total,result,round)=>total+weightedPoints(result.score,round),0);
const easternDate=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
export function dailyDate(now=new Date()){
  const parts=Object.fromEntries(easternDate.formatToParts(now).map(p=>[p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function nextDailyReset(now=new Date()){
  const [year,month,day]=dailyDate(now).split('-').map(Number);
  const candidate=Date.UTC(year,month-1,day+1,5);
  const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'}).format(new Date(candidate)));
  return new Date(candidate-hour*3600000);
}
export function dailyDateLabel(date){return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(`${date}T12:00:00Z`));}
export function distanceMeters(a,b){
  const r=Math.PI/180,dlat=(b.lat-a.lat)*r,dlng=(b.lng-a.lng)*r;
  const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlng/2)**2;
  return 6371000*2*Math.atan2(Math.sqrt(Math.min(1,h)),Math.sqrt(Math.max(0,1-h)));
}
export const scoreForDistance=distance=>Math.round(100*Math.exp(-Math.max(0,distance-100)/800));
export function distanceLabel(meters){return meters<1000?`${Math.round(meters)} m`:`${(meters/1000).toFixed(1)} km`;}
const mod=(value,length)=>((value%length)+length)%length;
function shuffled(places,seedText){
  const pool=[...places].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  let seed=2166136261;
  for(const char of seedText)seed=Math.imul(seed^char.charCodeAt(0),16777619);
  const random=()=>{let v=seed+=0x6D2B79F5;v=Math.imul(v^v>>>15,v|1);v^=v+Math.imul(v^v>>>7,v|61);return ((v^v>>>14)>>>0)/4294967296;};
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool;
}
function takeDeck(places,count,day,seed){
  if(places.length<count)throw new Error('This city needs more places before it can be played.');
  const deck=shuffled(places,seed),start=mod(day*count,deck.length);
  return Array.from({length:count},(_,i)=>deck[(start+i)%deck.length].id);
}
export function dailyPlaces(places,city,date=dailyDate(),mode='bars',version='2026-12-11'){
  const day=Math.floor((Date.parse(`${date}T00:00:00Z`)-Date.parse(`${ROTATION_START_DATE}T00:00:00Z`))/86400000);
  if(!Number.isFinite(day))throw new Error('Invalid challenge date');
  const local=places.filter(p=>p.city===city),bars=local.filter(p=>p.kind==='bar');
  const seed=`places-v3|${version}|${city}|${mode}`;
  if(mode!=='mixed')return takeDeck(bars,ROUNDS,day,seed);
  // The experiment always includes restaurants, with independent non-repeating decks.
  const b=takeDeck(bars,3,day,`${seed}|bars`);
  const r=takeDeck(local.filter(p=>p.kind==='restaurant'),2,day,`${seed}|restaurants`);
  const ids=[b[0],r[0],b[1],r[1],b[2]],offset=mod(day,ROUNDS);
  return ids.slice(offset).concat(ids.slice(0,offset));
}
export function catalogStats(places,mode='bars'){
  const bars=places.filter(p=>p.kind==='bar').length,restaurants=places.filter(p=>p.kind==='restaurant').length;
  return {bars,restaurants,total:mode==='mixed'?bars+restaurants:bars,noRepeatDays:mode==='mixed'?Math.min(Math.floor(bars/3),Math.floor(restaurants/2)):Math.floor(bars/ROUNDS)};
}
export function catalogBounds(places){
  if(!places.length)throw new Error('Empty city catalog');
  const lat=places.map(p=>p.lat),lng=places.map(p=>p.lng);
  return [[Math.min(...lat),Math.min(...lng)],[Math.max(...lat),Math.max(...lng)]];
}
