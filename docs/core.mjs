export const ROUNDS=5;
export const ROUND_WEIGHTS=Object.freeze([1,1,2,3,3]);
export const MAX_SCORE=1000;
export const weightedPoints=(score,round)=>score*ROUND_WEIGHTS[round];
export const totalPoints=results=>results.reduce((total,result,round)=>total+weightedPoints(result.score,round),0);
const easternDate=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
export function dailyDate(now=new Date()){
  const parts=Object.fromEntries(easternDate.formatToParts(now).map(p=>[p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function nextDailyReset(now=new Date()){
  const [year,month,day]=dailyDate(now).split('-').map(Number);
  // 05:00 UTC is either midnight EST or 01:00 EDT, including DST change dates.
  const candidate=Date.UTC(year,month-1,day+1,5);
  const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'}).format(new Date(candidate)));
  return new Date(candidate-hour*3600000);
}
export function dailyDateLabel(date){
  return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(`${date}T12:00:00Z`));
}
export function distanceMeters(a,b){
  const r=Math.PI/180, dlat=(b.lat-a.lat)*r, dlng=(b.lng-a.lng)*r;
  const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlng/2)**2;
  return 6371000*2*Math.atan2(Math.sqrt(Math.min(1,h)),Math.sqrt(Math.max(0,1-h)));
}
export const SCORING_UPDATE_DATE='2026-12-01';
export function scoreForDistance(distance,date=dailyDate()){
  // Keep the rules fixed for a daily challenge, including saved attempts.
  const decayMeters=date>=SCORING_UPDATE_DATE?800:1600;
  return Math.round(100*Math.exp(-Math.max(0,distance-100)/decayMeters));
}
export const ROTATION_START_DATE='2026-12-03';
export function dailyBars(bars,city,date=dailyDate()){
  // A shared shuffled deck gives everyone five new places each day.
  const pool=bars.filter(b=>b.city===city&&(!b.availableFrom||b.availableFrom<=date)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const rotating=date>=ROTATION_START_DATE;
  const seedText=rotating?`rotation-v1|${city}|${ROTATION_START_DATE}`:`daily-v1|${city}|${date}`;
  let seed=2166136261;
  for(const char of seedText)seed=Math.imul(seed^char.charCodeAt(0),16777619);
  const random=()=>{
    let value=seed+=0x6D2B79F5;
    value=Math.imul(value^value>>>15,value|1);
    value^=value+Math.imul(value^value>>>7,value|61);
    return ((value^value>>>14)>>>0)/4294967296;
  };
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  if(!rotating)return pool.slice(0,ROUNDS).map(b=>b.id);
  if(pool.length<ROUNDS)throw new Error('Not enough places for a daily game');
  const day=Math.floor((Date.parse(`${date}T00:00:00Z`)-Date.parse(`${ROTATION_START_DATE}T00:00:00Z`))/86400000);
  const start=(day*ROUNDS)%pool.length;
  return Array.from({length:ROUNDS},(_,i)=>pool[(start+i)%pool.length].id);
}
export function distanceLabel(meters){return meters<1000?`${Math.round(meters)} m`:`${(meters/1000).toFixed(1)} km`;}
