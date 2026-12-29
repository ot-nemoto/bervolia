// 能力をあとから増やしたときに、今いる選手へ割り振る。ジャンプのなかったころのデータも、ここで直す
const { dice } = require('./choushi.js');
const FIVE = ['atk', 'blk', 'srv', 'rec', 'set'];
// 能力 k を40〜80で決め、60との差をほかの5つから足し引きする。合計は全員ちょうど60増える。特性の分は減らさない
function add(p, k, id) {
  const d = Math.round((dice(id + 1) + dice(id + 2) + dice(id + 3) - 1.5) * 27), s = Math.sign(d); p[k] = 60 + Math.max(-20, Math.min(20, d));
  const own = x => p[x] - (p.bg || []).reduce((a, [y, n]) => a + (y === x ? n : 0), 0), from = Math.floor(dice(id + 4) * FIVE.length);
  for (let n = Math.abs(p[k] - 60), i = 0; n && i < 500; i++) { const x = FIVE[(from + i) % FIVE.length]; if (own(x) - s < 20) continue; p[x] -= s; n--; }
}
// 値のない選手だけに付けるので、何度呼んでも同じ。あとから加わった選手にも、ここで付ける
function migrate(W) { W.jmp = 1; for (const p of W.G.teams.flatMap(T => T.p)) if (p.jmp === undefined) add(p, 'jmp', `${W.seed}:${p.pid || p.name}:ジャンプ`); }
module.exports = { add, migrate };
