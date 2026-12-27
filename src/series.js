// 前の版(7試合で1期。汐見だけが昇格・降格していた)のデータを、総当たり4周のシリーズに直す
// 進行中の期は、終わった試合をそのまま1周目として続ける。総括を待っていた期も、2周目から続ける
const { C } = require('./game.js');
function migrate(W, A) {
  if (W.sr) return; W.sr = 1; const G = W.G; for (const k of ['rk', 'rkMax']) delete G[k];
  const p = W.pol; if (p && !A.GOAL[p.goal]) { p.goal = { 2: 1, 6: 7 }[p.goal] || 4; p.goalText = A.GOAL[p.goal]; }
  for (const x of W.leagues) { x.l = 7 - x.w; for (const k of ['rk', 'rkn', 'mv']) delete x[k]; }
  for (const x of G.hist) delete x.rk;
  if (G.phase === 'season' && G.rounds.length === G.order.length) { G.hist.pop(); G.end = null; G.mi = G.rounds.length; C.fixture(G); G.phase = 'prep'; G.news = []; C.week(G); if (C.roll) C.roll(G); }
}
module.exports = { migrate };
