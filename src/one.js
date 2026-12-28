// 汐見だけが別の決まりで動いていたころのデータを、8チームとも同じ形に直す(1回だけ)。能力・成績・順位・個性は、そのまま引き継ぐ
// 前: G.squad = 汐見の選手(先発は G.line の背番号)、G.teams = ほかの7チーム / 今: G.teams = 8チーム
const { C } = require('./game.js'), avg = L => L.reduce((a, b) => a + b, 0) / L.length;
const KEEP = ['season', 'mi', 'rounds', 'phase', 'target', 'bo'], DROP = ['bm', 'sal', 'since', 'mo', 'pl', 'xp', 'out', 'car', 'cap', 'heir', 'yr', 'ypt', 'bye', 'pot', 'c', 'ex', 'pass', 'star', 'sp', 'ms', 'id', 'fee'];
function migrate(W) {
  const G = W.G; if (!G.squad) return; const line = G.line || [], hit = G.squad.filter(p => C.hitter(p) && p.bm), setter = line[0], tie = hit.length ? Math.round(avg(hit.map(p => p.bm[setter] || 0))) : 50;
  const own = [...line.map(n => G.squad.find(p => p.n === n)).filter(Boolean), ...G.squad.filter(p => !line.includes(p.n))];
  for (const p of own) { p.bd = tie; if (p.out && p.out.k === 'hurt') { p.hurt = p.out.w; W.hurt = { ...W.hurt, [p.pid]: 1 }; } } // W.hurt: けがを知らせ済みの選手
  const teams = [slots(own), ...G.teams.map(T => T.p)]; for (const P of teams) for (const p of P) for (const k of DROP) delete p[k];
  W.G = { v: 3, ...Object.fromEntries(KEEP.map(k => [k, G[k]])), order: G.order.map(i => i + 1), teams: teams.map(p => ({ p })) };
  W.leagues = (W.leagues || []).map(x => ({ s: x.s, champ: x.champ, d: x.d })); for (const k of ['coach', 'pol', 'polLog', 'coaches', 'prev', 'streak', 'people', 'meta', 'rested', 'diarySeen', 'words']) delete W[k];
}
// 1チームの選手を、ほかのチームと同じ人数の役割で並べる。1人だけの転向で人数がずれていたら、一番向く選手に役割を替えてもらう
function slots(P) {
  const S = C.SLOT.slice(0, P.length); if (P.length < C.BENCH || P.length > C.SLOT.length) return P; const n = r => P.filter(p => p.role === r).length, want = r => S.filter(x => x === r).length, as = (p, r) => C.ovr({ ...p, role: r, nw: 0 });
  for (const r of ['S', 'L', 'MB', 'OP', 'OH']) while (n(r) < want(r)) { const p = P.filter(p => n(p.role) > want(p.role)).sort((a, b) => as(b, r) - as(b, b.role) - as(a, r) + as(a, a.role))[0]; p.role = r; for (const k of ['nw', 'rs', 'tn']) delete p[k]; }
  const L = P.slice(); return S.map(r => L.splice(L.findIndex(p => p.role === r), 1)[0]);
}
module.exports = { migrate, slots };
