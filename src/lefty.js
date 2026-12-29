// 利き手。各チームに1人だけ左利き(p.lh)を付ける。ポジションは見ない。選ぶのは1回だけで、その後は変わらない。ほかの選手は右利き
// 効き方は engine.js の hand と club.js の ovr
const { dice } = require('./choushi.js'), { BASE } = require('./cast.js');
const TOP = 5; // スパイクがチームで何番目までの選手から選ぶか(同点なら、番号の大きい選手が先)。全員から選ぶと、ほとんどが利き手の関係ない仕事に就く
// 登場する選手は、はじめの名簿の数字で選ぶ。育ち方の違う開発と本番で、同じ選手になる。利き手を決めたあとに加わった48人(p301〜)は選ばない
const atk = p => { const b = BASE.get(p.pid); return b && b.name === p.name ? b.atk : p.atk; };
function migrate(W) {
  if (W.lh) return; W.lh = 1; const by = p => dice(`${p.pid}:利き手`);
  for (const { p: P } of W.G.teams) P.filter(p => p.pid < 'p3').sort((a, b) => atk(b) - atk(a) || (a.pid > b.pid ? -1 : 1)).slice(0, TOP).reduce((a, b) => by(b) < by(a) ? b : a).lh = 1;
}
module.exports = { TOP, migrate };
