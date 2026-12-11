import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreShareText} from './docs/classic/share.mjs';

test('shared score uses weighted total, challenge date, and city link without answers',()=>{
  const text=scoreShareText({city:'boston',date:'2026-11-28',results:[100,80,60,40,0].map(score=>({score,name:'SECRET BAR',guess:{lat:42,lng:-71}}))},'https://example.com/game/?city=nyc&debug=1#map');
  assert.equal(text,'Where’s the bar? — Boston\nNov 28, 2026 · 420/1,000\n🟩🟩🟨🟧⬛\nhttps://example.com/game/?city=boston');
  assert.ok(!text.includes('SECRET BAR'));
});
test('perfect and zero scores share correctly; incomplete attempts cannot be shared',()=>{
  const game={city:'nyc',date:'2026-12-31',results:Array.from({length:5},()=>({score:100}))};
  const text=scoreShareText(game,'https://example.com/game/');
  assert.ok(text.includes('NYC\nDec 31, 2026 · 1,000/1,000\n🟩🟩🟩🟩🟩'));
  assert.ok(scoreShareText({...game,results:game.results.map(()=>({score:0}))},'https://example.com/game/').includes('0/1,000\n⬛⬛⬛⬛⬛'));
  assert.equal(scoreShareText({...game,results:game.results.slice(1)},'https://example.com/game/'),'');
});
