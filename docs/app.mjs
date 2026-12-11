import {ROUNDS,ROUND_WEIGHTS,MAX_SCORE,weightedPoints,totalPoints,distanceMeters,scoreForDistance,dailyDate,dailyDateLabel,nextDailyReset,distanceLabel,catalogStats,catalogBounds} from './core.mjs?v=20261211c';
import {CITIES,CATALOG_VERSION,cityById,normalizeCity,playURL} from './cities.mjs?v=20261211c';
import {freshState,restoreState,storageKey,validPoint} from './session.mjs?v=20261211c';
import {HOLD_MS,createHoldGesture} from './hold.mjs?v=20261211c';
import {scoreShareText} from './share.mjs?v=20261211c';
const $=selector=>document.querySelector(selector);
const mode=document.body.dataset.mode==='mixed'?'mixed':'bars';
const rootURL=new URL('./',import.meta.url);
const title=mode==='mixed'?'Where’s the spot?':'Where’s the bar?';
const cache=new Map(),memorySaves=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let catalogFailed=false;
let places=[],byId=new Map(),state,map,glMap,labelsLayer,guessMarker,answerMarker,answerLine,holdGesture,rolloverTimer,loading=true,loadToken=0,lastRequestedCity='nyc';
const total=()=>totalPoints(state.results);
const announce=text=>{$('#announcement').textContent=text;};
function save(){
 const key=storageKey(state.city,state.date,mode),value=JSON.stringify(state);memorySaves.set(key,value);
 try{localStorage.setItem(key,value);}catch{/* This tab still keeps its progress. */}
}
function readState(city,date){
 const key=storageKey(city,date,mode);let value=memorySaves.get(key);
 try{value=localStorage.getItem(key)||value;}catch{/* Fall back to memory. */}
 return restoreState(value,places,city,date,mode);
}
async function loadCatalog(city){
 if(cache.has(city))return cache.get(city);
 const response=await fetch(new URL(`data/${CATALOG_VERSION}/${city}.json`,rootURL));
 if(!response.ok)throw new Error('Could not load this city');
 const data=await response.json();
 if(!Array.isArray(data)||data.length<5||data.some(p=>p.city!==city||!p.id||!p.name||!validPoint(p)))throw new Error('Invalid city catalog');
 cache.set(city,data);return data;
}
function pinIcon(answer=false){
 const color=answer?'#16804a':'#2563eb';
 return L.divIcon({className:'pin-marker',html:`<div class="pin-body"><svg viewBox="0 0 36 45" aria-hidden="true"><path d="M18 43S2 28 2 18a16 16 0 1 1 32 0c0 10-16 25-16 25Z" fill="${color}" stroke="white" stroke-width="2.5"/><circle cx="18" cy="17" r="5" fill="white"/></svg></div>`,iconSize:[32,40],iconAnchor:[16,38],tooltipAnchor:[0,-38]});
}
function clearPins(){for(const layer of [guessMarker,answerMarker,answerLine])if(layer)map.removeLayer(layer);guessMarker=answerMarker=answerLine=null;}
function cityView(){
 if(!state||!places.length)return;
 map.fitBounds(catalogBounds(places),{padding:[35,42],animate:false,maxZoom:13});
 requestAnimationFrame(()=>glMap?.resize());
}
function setCityMap(){
 clearPins();map.setMinZoom(8);map.setMaxBounds(null);cityView();
 const bounds=L.latLngBounds(catalogBounds(places)).pad(.6);
 map.setMaxBounds(bounds);map.setMinZoom(Math.max(8,map.getZoom()-1));renderLabels();
}
function renderLabels(){
 if(!state||!labelsLayer)return;labelsLayer.clearLayers();
 if(map.getZoom()>=15)return;
 const occupied=[];
 for(const [lat,lng,name] of cityById(state.city).labels){
  const point=map.latLngToContainerPoint([lat,lng]),width=name.length*7+12;
  const box={left:point.x-width/2,right:point.x+width/2,top:point.y-12,bottom:point.y+12};
  if(occupied.some(other=>box.left<other.right&&box.right>other.left&&box.top<other.bottom&&box.bottom>other.top))continue;
  occupied.push(box);
  L.marker([lat,lng],{interactive:false,keyboard:false,icon:L.divIcon({className:'place-label',html:escapeHTML(name),iconSize:[width,22],iconAnchor:[width/2,11]})}).addTo(labelsLayer);
 }
}
function drawGuess(point,draggable){
 if(guessMarker)map.removeLayer(guessMarker);
 guessMarker=L.marker(point,{icon:pinIcon(),draggable,title:'Your guess',alt:'Your guess'}).addTo(map);
 if(draggable)guessMarker.on('dragend',()=>placeGuess(guessMarker.getLatLng()));
}
function placeGuess(point){
 if(loading||catalogFailed||!state||ensureToday()||state.phase!=='guess'||!validPoint(point))return;
 state.guess={lat:point.lat,lng:point.lng};drawGuess(state.guess,true);save();render();announce('Pin placed. Move it or press Guess.');
}
function drawResult(fit=true){
 clearPins();const place=byId.get(state.ids[state.round]),result=state.results[state.round];
 drawGuess(result.guess,false);
 answerLine=L.polyline([result.guess,[place.lat,place.lng]],{color:'#2563eb',weight:2,dashArray:'6 8',opacity:.8,interactive:false}).addTo(map);
 answerMarker=L.marker([place.lat,place.lng],{icon:pinIcon(true),title:place.name,alt:'Actual location'}).addTo(map).bindTooltip('Actually here',{permanent:true,direction:'top',className:'pin-label'});
 if(fit)map.fitBounds(L.latLngBounds([result.guess,[place.lat,place.lng]]),{paddingTopLeft:[55,75],paddingBottomRight:[55,70],maxZoom:16,animate:!reduced,duration:.3});
}
function render(){
 const place=byId.get(state.ids[state.round]),result=state.phase!=='guess',city=cityById(state.city),stats=catalogStats(places,mode);
 document.title=`${title} — ${city.name}`;
 $('#daily-label').textContent=`Daily · ${dailyDateLabel(state.date)}${mode==='mixed'?' · Restaurant test':''}`;
 $('#city-select').value=state.city;$('#city-label').textContent=city.name;
 $('#city-select').title=city.coverage;
 $('#round-label').textContent=`Round ${state.round+1} of ${ROUNDS} · ×${ROUND_WEIGHTS[state.round]}`;
 $('#progress').innerHTML=Array.from({length:ROUNDS},(_,i)=>`<span class="${i<state.results.length?'done':i===state.round?'current':''}" aria-label="Round ${i+1}${i<state.results.length?', complete':i===state.round?', current':''}"></span>`).join('');
 $('#total-score').innerHTML=`${total().toLocaleString()} <span>/ ${MAX_SCORE.toLocaleString()}</span>`;
 $('#place-kind').textContent=result?'The answer':`Find this ${place.kind}`;
 $('#bar-name').textContent=place.name;
 $('#round-instruction').textContent=result?'Blue is your guess. Green is the answer.':'Click to place a pin, or hold to guess.';
 $('#map-legend').hidden=!result;
 $('#catalog-summary').textContent=`${stats.total} ${mode==='mixed'?'places':'bars'} · ${stats.noRepeatDays} days without repeats`;
 $('#main-link').href=playURL(rootURL.href,state.city,'bars');
 $('#experiment-link').href=playURL(rootURL.href,state.city,mode==='mixed'?'bars':'mixed');
 $('#experiment-link').textContent=mode==='mixed'?'Play bars only':'Try restaurants';
 $('#brand-link').href=playURL(rootURL.href,state.city,mode);
 $('#classic-link').href=new URL(`classic/?city=${state.city==='boston'?'boston':'nyc'}`,rootURL).href;
 const button=$('#guess-button');
 if(result){
  const r=state.results[state.round];
  $('#action-copy').innerHTML=`<strong>${distanceLabel(r.distance)} away<span class="points">${r.score}/100 ×${ROUND_WEIGHTS[state.round]} = ${weightedPoints(r.score,state.round)} pts</span></strong><span><a class="address-link" href="${escapeHTML(place.source)}" target="_blank" rel="noopener noreferrer">${escapeHTML(place.address)}</a></span>`;
  button.disabled=false;button.textContent=state.round===ROUNDS-1?'See results':'Next place';
 }else{
  $('#action-copy').innerHTML=state.guess?'<strong>Pin placed.</strong><span>Move it, or lock it in.</span>':'<strong>Where is it?</strong><span>Zoom in and drop your pin.</span>';
  button.disabled=!state.guess;button.textContent='Guess';
 }
}
function commit(){
 if(loading||catalogFailed||!state||ensureToday())return;
 if(state.phase==='finished'){showResults();return;}
 if(state.phase==='result'){
  if(state.round===ROUNDS-1){state.phase='finished';save();showResults();return;}
  state.round++;state.phase='guess';state.guess=null;clearPins();cityView();save();render();announce(`Round ${state.round+1}. Find ${byId.get(state.ids[state.round]).name}.`);return;
 }
 if(!state.guess)return;
 const distance=distanceMeters(state.guess,byId.get(state.ids[state.round]));
 state.results.push({guess:{...state.guess},distance,score:scoreForDistance(distance)});state.phase='result';save();render();drawResult();
 announce(`${distanceLabel(distance)} away. ${state.results[state.round].score} out of 100.`);
}
function showResults(){
 $('#results-date').textContent=`${cityById(state.city).name} · ${dailyDateLabel(state.date)}`;
 $('#final-score').textContent=total().toLocaleString();
 $('#results-mode').textContent=mode==='mixed'?'Restaurant test · 3 bars + 2 restaurants':'Five bars. One city.';
 $('#results-list').innerHTML=state.results.map((r,i)=>`<div class="result-item"><span class="result-number">${i+1}</span><div class="result-info"><strong>${escapeHTML(byId.get(state.ids[i]).name)}</strong><span>${distanceLabel(r.distance)} away · ${r.score}/100 ×${ROUND_WEIGHTS[i]}</span></div><span class="result-points">${weightedPoints(r.score,i)}</span></div>`).join('');
 $('#share-score').hidden=typeof navigator.share!=='function';$('#share-status').textContent='';$('#share-fallback').hidden=true;
 if(!$('#results-dialog').open)$('#results-dialog').showModal();
}
async function copyScore(){
 const text=scoreShareText(state,location.href);if(!text)return;const button=$('#copy-score');button.disabled=true;
 $('#share-status').textContent='';$('#share-fallback').hidden=true;
 try{await navigator.clipboard.writeText(text);$('#share-status').textContent='Copied! Paste it into your group chat.';}
 catch{$('#share-status').textContent='Select and copy your score below.';$('#share-text').value=text;$('#share-fallback').hidden=false;$('#share-text').focus();$('#share-text').select();}
 finally{button.disabled=false;}
}
async function shareScore(){
 const text=scoreShareText(state,location.href);if(!text)return;const button=$('#share-score');button.disabled=true;
 try{await navigator.share({title,text});}catch(error){if(error.name!=='AbortError')$('#share-status').textContent='Sharing is unavailable here. Use Copy score instead.';}finally{button.disabled=false;}
}
async function openCity(city){
 city=normalizeCity(city);const token=++loadToken;lastRequestedCity=city;loading=true;catalogFailed=false;holdGesture?.cancel();
 if($('#results-dialog').open)$('#results-dialog').close();
 $('#loading-message').hidden=false;$('#map-error').hidden=true;$('#guess-button').disabled=true;
 try{
  const data=await loadCatalog(lastRequestedCity);if(token!==loadToken)return;
  places=data;byId=new Map(places.map(p=>[p.id,p]));
  const date=dailyDate();state=readState(city,date)||freshState(places,city,date,mode);
  history.replaceState(null,'',playURL(rootURL.href,city,mode));
  try{localStorage.setItem('wheres-the-bar:city',city);}catch{/* Optional preference. */}
  loading=false;$('#loading-message').hidden=true;save();setCityMap();render();
  if(state.phase==='guess'&&state.guess)drawGuess(state.guess,true);
  if(state.phase!=='guess')drawResult();
  if(state.phase==='finished')showResults();scheduleRollover();
 }catch(error){
  if(token!==loadToken)return;console.error(error);loading=false;catalogFailed=true;$('#loading-message').hidden=true;
  $('#error-copy').textContent='This city couldn’t load. Check your connection and try again.';$('#map-error').hidden=false;
  $('#bar-name').textContent='Let’s try that again.';$('#round-instruction').textContent='Your saved progress is still here.';
 }
}
function ensureToday(){
 if(!state||state.date===dailyDate())return false;
 openCity(state.city);announce('A new daily challenge is ready.');return true;
}
function scheduleRollover(){clearTimeout(rolloverTimer);rolloverTimer=setTimeout(()=>{ensureToday();scheduleRollover();},Math.max(100,nextDailyReset().getTime()-Date.now()+50));}
function syncProgress(){
 if(loading||catalogFailed||!state||ensureToday())return;
 const saved=readState(state.city,state.date);
 if(saved&&JSON.stringify(saved)!==JSON.stringify(state)){
  holdGesture?.cancel();if($('#results-dialog').open)$('#results-dialog').close();state=saved;clearPins();render();
  if(state.phase==='guess'&&state.guess)drawGuess(state.guess,true);
  if(state.phase!=='guess')drawResult();if(state.phase==='finished')showResults();
 }
}
function installHold(){
 const element=$('#map'),indicator=$('#hold-indicator');indicator.style.setProperty('--hold-duration',`${HOLD_MS}ms`);
 holdGesture=createHoldGesture({onStart:point=>{const rect=$('.map-frame').getBoundingClientRect();indicator.style.left=`${point.x-rect.left}px`;indicator.style.top=`${point.y-rect.top}px`;indicator.hidden=false;},onCancel:()=>{indicator.hidden=true;},onCommit:point=>{if(loading||catalogFailed||!state||ensureToday()||state.phase!=='guess')return;placeGuess(point.location);commit();}});
 element.addEventListener('pointerdown',event=>{
  if(loading||catalogFailed||!state||ensureToday()||state.phase!=='guess')return;
  if(event.target.closest('.leaflet-control,.leaflet-marker-icon,.leaflet-tooltip,.maplibregl-ctrl'))return;
  holdGesture.start({pointerId:event.pointerId,button:event.button,isPrimary:event.isPrimary,x:event.clientX,y:event.clientY,location:map.mouseEventToLatLng(event)});
 });
 window.addEventListener('pointermove',event=>holdGesture.move({pointerId:event.pointerId,x:event.clientX,y:event.clientY,buttons:event.buttons}),{passive:true});
 window.addEventListener('pointerup',holdGesture.end);window.addEventListener('pointercancel',holdGesture.end);element.addEventListener('pointerleave',holdGesture.end);
 element.addEventListener('contextmenu',event=>{if(holdGesture.isActive())event.preventDefault();});
 window.addEventListener('blur',holdGesture.cancel);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')holdGesture.cancel();});
 map.on('movestart zoomstart dragstart',holdGesture.cancel);
}
async function init(){
 $('#brand-link').textContent=title;$('#test-banner').hidden=mode!=='mixed';
 $('#data-link').href=new URL('data-sources.html',rootURL).href;
 $('#help-mode').textContent=mode==='mixed'?'This test always mixes three bars with two restaurants. It has its own challenge and scores.':'The main game is bars only. Try the restaurant test for a separate mixed challenge.';
 if(!window.L||!window.MaplibreGLLeaflet)throw new Error('Map library unavailable');
 map=L.map('map',{zoomControl:false,attributionControl:true,maxZoom:18,zoomSnap:.5,maxBoundsViscosity:.8,keyboard:true,doubleClickZoom:false});
 map.attributionControl.setPrefix(false);map.setView([40.73,-73.98],11);
 const tiles=MaplibreGLLeaflet.maplibreGL({style:new URL('assets/map-style.json',rootURL).href,attribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>'}).addTo(map);
 const gl=glMap=tiles.getMaplibreMap();gl.on('error',()=>{if(!loading){$('#error-copy').textContent='The map couldn’t load. Check your connection.';$('#map-error').hidden=false;}});gl.on('idle',()=>{if(state&&!loading&&!catalogFailed)$('#map-error').hidden=true;});
 L.control.zoom({position:'topright'}).addTo(map);labelsLayer=L.layerGroup().addTo(map);map.on('zoomend',renderLabels);map.on('click',e=>placeGuess(e.latlng));installHold();
 $('#map').addEventListener('keydown',event=>{if(event.target===$('#map')&&event.key==='Enter'&&!loading&&state?.phase==='guess'){event.preventDefault();placeGuess(map.getCenter());}});
 $('#reset-map').addEventListener('click',cityView);$('#retry-map').addEventListener('click',()=>location.reload());$('#guess-button').addEventListener('click',commit);
 $('#city-select').addEventListener('change',event=>openCity(event.target.value));
 $('#close-results').addEventListener('click',()=>$('#results-dialog').close());$('#copy-score').addEventListener('click',copyScore);$('#share-score').addEventListener('click',shareScore);
 $('#other-city').addEventListener('click',()=>{$('#results-dialog').close();$('#city-select').focus();try{$('#city-select').showPicker();}catch{/* Keyboard selection remains available. */}});
 $('#help-button').addEventListener('click',()=>$('#help-dialog').showModal());$('#close-help').addEventListener('click',()=>$('#help-dialog').close());
 new ResizeObserver(()=>{map.invalidateSize({pan:false});requestAnimationFrame(()=>gl.resize());}).observe($('#map'));
 window.addEventListener('focus',syncProgress);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncProgress();});
 window.addEventListener('storage',event=>{if(state&&event.key===storageKey(state.city,state.date,mode))syncProgress();});
 let preferred;try{preferred=localStorage.getItem('wheres-the-bar:city');}catch{/* Default to NYC. */}
 const requested=new URLSearchParams(location.search).get('city');await openCity(normalizeCity(requested||preferred));
}
init().catch(error=>{console.error(error);$('#loading-message').hidden=true;$('#bar-name').textContent='The game couldn’t load.';$('#round-instruction').textContent='Check your connection and try again.';$('#guess-button').disabled=false;$('#guess-button').textContent='Try again';$('#guess-button').onclick=()=>location.reload();});
