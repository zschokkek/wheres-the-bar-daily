import {ROUNDS,dailyPlaces,distanceMeters,scoreForDistance} from './core.mjs?v=20261211b';
import {CATALOG_VERSION} from './cities.mjs?v=20261211b';
export const storageKey=(city,date,mode)=>`wheres-the-bar:daily:v3:${CATALOG_VERSION}:${mode}:${city}:${date}`;
export const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&p.lat>=-90&&p.lat<=90&&p.lng>=-180&&p.lng<=180;
export function freshState(places,city,date,mode){return {city,date,mode,ids:dailyPlaces(places,city,date,mode,CATALOG_VERSION),round:0,phase:'guess',guess:null,results:[]};}
export function restoreState(serialized,places,city,date,mode){
  try{
    const s=JSON.parse(serialized),expected=dailyPlaces(places,city,date,mode,CATALOG_VERSION),byId=new Map(places.map(p=>[p.id,p]));
    if(!s||s.city!==city||s.date!==date||s.mode!==mode||!Array.isArray(s.ids)||s.ids.length!==ROUNDS||s.ids.some((id,i)=>id!==expected[i]))return null;
    if(!Number.isInteger(s.round)||s.round<0||s.round>=ROUNDS||!['guess','result','finished'].includes(s.phase)||!Array.isArray(s.results))return null;
    if(s.results.length!==(s.phase==='guess'?s.round:s.round+1)||s.results.some(r=>!validPoint(r.guess))||(s.guess&&!validPoint(s.guess)))return null;
    if(s.phase==='finished'&&s.results.length!==ROUNDS)return null;
    s.results=s.results.map(r=>({guess:r.guess}));
    s.results.forEach((r,i)=>{r.distance=distanceMeters(r.guess,byId.get(s.ids[i]));r.score=scoreForDistance(r.distance);});
    return s;
  }catch{return null;}
}
