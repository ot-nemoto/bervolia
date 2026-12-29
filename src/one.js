// 汐見だけが別の決まりで動いていたころのデータを、8チームとも同じ形に直す(1回だけ)。能力・成績・順位・個性は、そのまま引き継ぐ
// 前: G.squad = 汐見の選手(先発は G.line の背番号)、G.teams = ほかの7チーム / 今: G.teams = 8チーム
const KEEP = ['season', 'mi', 'rounds', 'phase', 'target', 'bo'], DROP = ['bm', 'sal', 'since', 'mo', 'pl', 'xp', 'out', 'car', 'cap', 'heir', 'yr', 'ypt', 'bye', 'pot', 'c', 'ex', 'pass', 'star', 'sp', 'ms', 'id', 'fee'];
function migrate(W) {
  const G = W.G; if (!G.squad) return; const line = G.line || [];
  const own = [...line.map(n => G.squad.find(p => p.n === n)).filter(Boolean), ...G.squad.filter(p => !line.includes(p.n))];
  for (const p of own) if (p.out && p.out.k === 'hurt') { p.hurt = p.out.w; W.hurt = { ...W.hurt, [p.pid]: 1 }; } // W.hurt: けがを知らせ済みの選手
  const teams = [own, ...G.teams.map(T => T.p)]; for (const P of teams) for (const p of P) for (const k of DROP) delete p[k];
  W.G = { v: 3, ...Object.fromEntries(KEEP.map(k => [k, G[k]])), order: G.order.map(i => i + 1), teams: teams.map(p => ({ p })) };
  W.leagues = (W.leagues || []).map(x => ({ s: x.s, champ: x.champ, d: x.d })); for (const k of ['coach', 'pol', 'polLog', 'coaches', 'prev', 'streak', 'people', 'meta', 'rested', 'diarySeen', 'words']) delete W[k];
}
module.exports = { migrate };
