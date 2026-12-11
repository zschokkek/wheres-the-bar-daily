import {ROUNDS,MAX_SCORE,totalPoints} from './core.mjs?v=20261211b';
import {cityById,playURL} from './cities.mjs?v=20261211b';
export function scoreShareText({city,date,mode='bars',results},href){
  if(results.length!==ROUNDS||!cityById(city))return '';
  const label=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(new Date(`${date}T12:00:00Z`));
  const squares=results.map(({score})=>score>=80?'🟩':score>=60?'🟨':score>=40?'🟧':score>=20?'🟥':'⬛').join('');
  const title=mode==='mixed'?'Where’s the spot? · Restaurant test':'Where’s the bar?';
  return `${title} — ${cityById(city).short}\n${label} · ${totalPoints(results).toLocaleString('en-US')}/${MAX_SCORE.toLocaleString('en-US')}\n${squares}\n${playURL(href,city,mode)}`;
}
