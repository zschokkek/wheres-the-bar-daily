import { ROUNDS,MAX_SCORE,totalPoints } from './core.mjs';

export function scoreShareText({city,date,results},href){
  if(results.length!==ROUNDS)return '';
  const url=new URL(href);url.search='';url.hash='';url.searchParams.set('city',city);
  const label=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(new Date(`${date}T12:00:00Z`));
  const squares=results.map(({score})=>score>=80?'🟩':score>=60?'🟨':score>=40?'🟧':score>=20?'🟥':'⬛').join('');
  return `Where’s the bar? — ${city==='boston'?'Boston':'NYC'}\n${label} · ${totalPoints(results).toLocaleString('en-US')}/${MAX_SCORE.toLocaleString('en-US')}\n${squares}\n${url.href}`;
}
