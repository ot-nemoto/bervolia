// 前の版(7試合で1期)のデータを、総当たり4周のシリーズに直す
// 進行中の期は、終わった試合をそのまま1周目として続ける。総括を待っていた期も、2周目から続ける
const { C } = require('./game.js');
function migrate(W) {
  if (W.sr) return; W.sr = 1; const G = W.G;
  if (G.phase === 'season' && G.rounds.length === G.order.length) { G.mi = G.rounds.length; C.fixture(G); G.phase = 'prep'; C.daily(G); }
}
module.exports = { migrate };
