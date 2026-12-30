// MVP。シリーズの最後の試合の日に、優勝チームから1人選ぶ。試合・成長・監督の判断には使わない
// W.mv: { s: シリーズ, n: 記録した節の数, m: { 番号: [[その日のポジション, 活躍の点数], …] } }。選手にポジションは持たせず、先発した試合ごとに記録する
const { C } = require('./game.js');
const HALF = 14; // 記録した節がこれより少ないシリーズは、MVP なし。途中から記録を始めたシリーズのため
// 優勝チームでの出やすさ。優勝チームの選手は、点の平均がポジションごとにこれだけ高い。引かないと、MVP の半分がミドルブロッカーになる
// 試し用の世界の480シリーズで測った。試合の計算を変えたら測り直す
const EDGE = { S: .57, OH: .16, MB: .66, OP: .49, L: .19 };
const mean = L => L.reduce((a, v) => a + v, 0) / L.length, dev = L => { const m = mean(L); return Math.sqrt(mean(L.map(v => (v - m) ** 2))) || 1; };
const group = (L, f, v) => { const o = {}; for (const x of L) (o[f(x)] = o[f(x)] || []).push(v(x)); return Object.fromEntries(Object.entries(o).map(([k, V]) => [k, [mean(V), dev(V)]])); };

// 1日の試合を記録する。Ms: その日の試合
function note(W, Ms) {
  const s = W.G.season; if (!W.mv || W.mv.s !== s) W.mv = { s, n: 0, m: {} }; W.mv.n++;
  for (const p of Ms.flatMap(M => M.t.flatMap(t => t.p))) (W.mv.m[p.pid] = W.mv.m[p.pid] || []).push([p.role, Math.round(C.worth(p.st) * 10) / 10]);
}
// 選手ごとの点 { p, role: 一番多く就いたポジション, n: 先発した試合, sum: 活躍の点数の合計, z, v: 同じポジションの選手どうしで比べた点, rk: その順位, of: 比べた人数 }。半分以上の試合に先発した選手だけ
function marks({ n, m }) {
  const base = group(Object.values(m).flat(), x => x[0], x => x[1]);
  const L = Object.entries(m).filter(([, g]) => g.length >= n / 2).map(([p, g]) => { const c = r => g.filter(x => x[0] === r).length; return { p, role: C.ROLE.reduce((a, r) => c(r) > c(a) ? r : a), n: g.length, sum: g.reduce((a, x) => a + x[1], 0), z: g.reduce((a, [r, v]) => a + (v - base[r][0]) / base[r][1], 0) }; });
  const by = group(L, x => x.role, x => x.z); for (const x of L) { const same = L.filter(y => y.role === x.role); x.v = (x.z - by[x.role][0]) / by[x.role][1]; x.rk = 1 + same.filter(y => y.z > x.z).length; x.of = same.length; }
  return L;
}
// 優勝チーム club の MVP { p: 番号, c: チーム, role, n, rk, of, st: シリーズの成績 }。選べないときは null
function choose(W, club) {
  const s = W.G.season; if (!W.mv || W.mv.s !== s || W.mv.n < HALF) return null; const own = new Set(W.G.teams[club].p.map(p => p.pid));
  const x = marks(W.mv).filter(x => own.has(x.p)).sort((a, b) => b.v - EDGE[b.role] - a.v + EDGE[a.role] || b.sum - a.sum || (a.p < b.p ? -1 : 1))[0]; if (!x) return null;
  const st = W.st[x.p].a.slice(); return { p: x.p, c: club, role: x.role, n: Math.max(x.n, st[0]), rk: x.rk, of: x.of, st }; // 途中交代がないので、出た試合はすべて先発
}
module.exports = { HALF, EDGE, note, marks, choose };
