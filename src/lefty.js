// 利き手。各チームの2人だけに左利き(p.lh)を付ける。ポジションは見ない。選ぶのは1回だけで、その後は変わらない。ほかの選手は右利き
// 効き方は engine.js の hand と club.js の ovr
const { dice } = require('./choushi.js'), { BASE } = require('./cast.js');
const TOP = 5; // スパイクがチームで何番目までの選手から選ぶか(同点なら、番号の大きい選手が先)。全員から選ぶと、ほとんどが利き手の関係ない仕事に就く
// 登場する選手は、はじめの名簿の数字で選ぶ。育ち方の違う開発と本番で、同じ選手になる
const atk = p => { const b = BASE.get(p.pid); return b && b.name === p.name ? b.atk : p.atk; };
// W.lh: 1チームに何人まで決めたか。1人目は、48人(p301〜)が加わる前に決めたので、その中からは選ばない。2人目は、残りの全員から同じ決め方で選ぶ
function migrate(W) {
  const by = p => dice(`${p.pid}:利き手`);
  for (let n = W.lh || 0; n < 2; W.lh = ++n) for (const { p: P } of W.G.teams) P.filter(p => !p.lh && (n || p.pid < 'p3')).sort((a, b) => atk(b) - atk(a) || (a.pid > b.pid ? -1 : 1)).slice(0, TOP).reduce((a, b) => by(b) < by(a) ? b : a).lh = 1;
}
module.exports = { TOP, migrate };
