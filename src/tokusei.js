// 特性。選手の能力が上がるのは、特性に目覚めたときだけ。全チームの全選手が、毎日同じ確率で引く(けが人も控えも)
// p.bg: 持っている特性 [[能力, 数], …]。数は能力(p.atk など)に足してあるので、試合や監督の判断は能力だけを見ればよい
const { VB, C } = require('./game.js'), { next: R, pick } = require('./random.js');
const RATE = .05, MAX = 4, SN = { atk: 'スパイク', blk: 'ブロック', srv: 'サーブ', rec: 'レシーブ', set: 'トス', sta: 'スタミナ' };
const TABLE = [[.6, 1], [.3, 6], [.08, 11], [.016, 16], [.003, 21], [.001, 26]]; // [割合, 一番小さい数]。それぞれ5とおりの数が、同じ確率で出る
const roll = () => { let u = R(); const low = (TABLE.find(([q]) => (u -= q) < 0) || TABLE[0])[1]; return [pick(C.SK), low + Math.floor(R() * 5)]; };
const text = ([k, n]) => `${SN[k]}+${n}`;
// 特性 t を渡す。5つ目からは、一番低い特性より高いときだけ入れ替える。戻り値: 外れた特性(なければ null)。持てなかったら false
function give(p, t) {
  const L = p.bg = p.bg || [], i = L.length < MAX ? -1 : L.reduce((a, x, j) => x[1] < L[a][1] ? j : a, 0), out = i < 0 ? null : L[i];
  if (out && t[1] <= out[1]) return false; if (out) { p[out[0]] -= out[1]; L[i] = t; } else L.push(t); p[t[0]] += t[1]; return out;
}
// その日に目覚めた選手 { p: 番号, name, club, t: 特性, off: 外れた特性(見送ったら false) }。見送りは最後で、数の大きい順
function draw(G, tell) {
  const out = []; [G.squad, ...G.teams.map(T => T.p)].forEach((P, club) => { for (const p of P) { if (R() >= RATE) continue; const t = roll(), off = give(p, t); out.push({ p: p.pid, name: p.name, club, t, off }); if (off !== false) tell(p.pid, 'grow', off ? `特性「${text(t)}」に目覚め、「${text(off)}」と入れ替わる。` : `特性「${text(t)}」に目覚める。`); } });
  return out.sort((a, b) => (a.off === false) - (b.off === false) || b.t[1] - a.t[1]);
}
// 毎日少しずつ伸びていたころのデータを直す。それまでに伸びた分は、元の能力として残す
function migrate(W, A) {
  if (W.bg) return; W.bg = 1; const G = W.G, OLD = ['hard', 'late'], people = [G.squad, G.cand, G.fa, ...G.teams.map(T => T.p), G.hall || []].flat();
  for (const p of people) { if (p.tr && p.tr.some(t => OLD.includes(t))) { const keep = p.tr.filter(t => !OLD.includes(t)); p.tr = keep.length ? keep : [pick(VB.fits(p.role))]; } for (const k of ['bx', 'lb', 'fo']) delete p[k]; if (p.out && p.out.k === 'camp') delete p.out; }
  for (const T of G.teams) delete T.gd; for (const k of ['riv', 'gain']) delete G[k]; if (G.ev && !C.EV[G.ev.id]) G.ev = null;
  if (!A.TYPE[W.coach.type]) W.coach.type = G.co = 'fire'; if (!A.POLICY[W.pol.id]) Object.assign(W.pol, { id: 'all', n: A.POLICY.all.n, d: A.POLICY.all.d });
}
module.exports = { RATE, MAX, TABLE, SN, roll, give, draw, migrate, text };
