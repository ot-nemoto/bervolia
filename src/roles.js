// 役割(ポジション)と、全チームの成長。
// 選手は役割を持たずに生まれ、監督が能力・身長・好みを見て決める。p.role は「今まかされている役割」
// p.nw: 新しい役割に慣れるまでの残り試合数(総合が1試合分につき .4 下がる) / p.rs: 経験した役割 / p.tn: 最後に転向した期 / p.raw: まだどのチームにも使われていない選手
const { C, VB } = require('./game.js'), { next: R, pick } = require('./random.js');
const RO = ['S', 'OH', 'MB', 'OP', 'L'], RN = { S: 'セッター', OH: 'アウトサイド', MB: 'ミドル', OP: 'オポジット', L: 'リベロ' }, SN = { atk: 'スパイク', blk: 'ブロック', srv: 'サーブ', rec: 'レシーブ', set: 'トス' };
// 転向に踏み切る条件。NEED: どれだけよくなれば替えるか(新監督 / 汐見 / 相手) / LOSS: 好みのために、チームの力をどこまで落としてよいか
const NEED = [.5, 1, 1.5], LOSS = 2.5;
const NEW = 8, BACK = 3, MIN = { S: 2, OH: 4, MB: 3, OP: 2, L: 1 }, clamp = C.clamp, avg = L => L.reduce((a, b) => a + b, 0) / L.length, mean = p => avg(C.SK.map(k => p[k]));
// 役割 r で使ったときの総合(慣れは含めない)。like: 監督が重視する能力と強さ
const at = (p, r) => { const q = { ...p, role: r, nw: 0 }; return C.ovr(q); };
const worth = (p, r, like = {}) => at(p, r) + Object.entries(C.WT[r]).reduce((a, [k, w]) => a + (like[k] || 0) * (p[k] - mean(p)) * w, 0);
const fits = p => RO.map(r => Math.round(at(p, r) * 10) / 10);

/* ---------- 新しい選手 ---------- */
// 能力の配分も身長もランダム。r を探しているクラブは、何人か見た中から r に一番向く選手を連れてくる
function mold(G, p, kind, r) {
  const one = () => { const q = { role: r, h: clamp(Math.round(176 + (R() + R() + R() - 1.5) * 17), 156, 196) }; C.SK.forEach(k => q[k] = 60 + (R() + R() + R() - 1.5) * 34); return C.fitSum(G, q); };
  const v = q => at(q, r) - .3 * Math.max(0, ...RO.map(x => at(q, x) - at(q, r))); // ほかの役割のほうがずっと向く選手は避ける
  Object.assign(p, Array.from({ length: { young: 2, univ: 4, pro: 7 }[kind] }, one).sort((a, b) => v(b) - v(a))[0], { raw: 1 });
}
// 役割を替える。伸びしろは引き継ぎ、向いた役割に移るほど大きく開く
function change(p, r, s) {
  const gap = p.pot - C.skill(p), was = p.role, up = at(p, r) - at(p, was), rs = new Set(p.rs || []); if (!p.nw) rs.add(was); p.role = r; p.nw = rs.has(r) ? BACK : NEW; p.rs = [...rs]; p.tn = s; p.pot = Math.round(C.skill(p) + clamp(gap + Math.max(0, up) * .2, 4, 30)); p.fo = C.recommend(p); return was;
}
// まだ使われていない選手の役割を選び直す(獲得する側の監督が決める)
function assign(p, r) { if (p.role === r) return p; const gap = p.pot - C.skill(p); p.role = r; p.pot = Math.round(C.skill(p) + gap); if (!VB.fits(r).includes(p.tr[0])) p.tr = [pick(VB.fits(r))]; p.fo = C.recommend(p); return p; }

/* ---------- 転向 ---------- */
// 理由は、前の役割よりも大事になる能力から説明する。o: 入れ替わる相手。自分は得をしない側なら、相手を生かすためと答える
const why = (p, r, o) => {
  if (o && at(p, r) - at(p, p.role) < Math.min(0, at(o, p.role) - at(o, r))) return `${o.name}を${RN[p.role]}で使いたい。その代わりを任せられる選手だから`;
  const [k, v] = C.SK.map(k => [k, (p[k] - mean(p)) * ((C.WT[r][k] || 0) - (C.WT[p.role][k] || 0))]).sort((a, b) => b[1] - a[1])[0], n = `${SN[k]}${Math.round(p[k])}`;
  return p[k] < mean(p) ? `苦手な${SN[k]}の出番が少ない${RN[r]}で、持ち味を出してほしい` : p.h >= 184 && k === 'blk' ? `${p.h}cmの高さと${n}を、もっと生かしたい` : `${n}を、${RN[r]}でもっと生かしたい`;
};

// チームの力: 先発の人数分までを満点、控えを少しだけ数える。控えに埋もれた選手を別の役割で生かす動きも、これで測れる
const FIRST = { S: 1, OH: 2, MB: 2, OP: 1, L: 1 };
// P の中で、役割を替えると一番よくなる組み合わせ(ふつうは2人の入れ替え)を選ぶ。lone: 人数に余りのある役割からは、1人だけの転向も考える
function plan(P, like, s, need, lone) {
  const ok = P.filter(p => !p.out && !p.hurt && !p.nw && (!p.tn || s - p.tn >= 2)), n = r => P.filter(p => p.role === r).length, val = z => new Map(P.map(p => [p, Object.fromEntries(RO.map(r => [r, worth(p, r, z)]))])), V = val(like), V0 = val({}), L = [];
  const F = (m, V) => { const to = new Map(m), by = { S: [], OH: [], MB: [], OP: [], L: [] }; for (const p of P) { const r = to.get(p) || p.role; by[r].push(V.get(p)[r]); } return RO.reduce((a, r) => a + by[r].sort((x, y) => y - x).reduce((z, v, i) => z + v * (i < FIRST[r] ? 1 : .3), 0), 0); }, base = F([], V), base0 = F([], V0);
  for (let i = 0; i < ok.length; i++) { const a = ok[i];
    for (const b of ok.slice(i + 1)) if (a.role !== b.role) L.push([[a, b.role], [b, a.role]]);
    if (lone && n(a.role) > MIN[a.role]) for (const r of RO) if (r !== a.role && n(r) <= MIN[r]) L.push([[a, r]]); }
  const x = L.map(m => ({ m, v: F(m, V) - base })).filter(x => F(x.m, V0) > base0 - LOSS).sort((a, b) => b.v - a.v)[0]; return x && x.v >= need ? x.m : null;
}
// 相手の監督の好み。これに、期ごとに変わる「今期の課題」が1つ加わる
const BOSS = [{ rec: .8 }, { blk: .8 }, { atk: .8 }, { set: .5, srv: .5 }, { srv: .9 }, {}, {}];
// 期の区切りに、全チームの監督が転向を考える。own: { like, fresh(新監督か) }。戻り値は転向した選手
function review(W, own) {
  const G = W.G, s = G.season, out = [], go = (club, m) => m.map((x, i) => why(x[0], x[1], m[1 - i] && m[1 - i][0])).forEach((t, i) => { const [p, r] = m[i], o = m[1 - i], from = change(p, r, s); out.push({ p: p.pid, name: p.name, club, from, to: r, back: p.nw === BACK, why: t, with: o ? o[0].name : '' }); });
  for (let i = 0; i < (own.fresh ? 2 : 1); i++) { const m = plan(G.squad, own.like, s, own.fresh ? NEED[0] : NEED[1], true); if (m) go(0, m); }
  G.squad.forEach(p => p.bm = p.bm || {}); if (out.length) C.autoLine(G);
  G.teams.forEach((T, i) => { const like = { ...BOSS[i] }, k = pick(C.SK); like[k] = (like[k] || 0) + 1; const m = plan(T.p, like, s, NEED[2], false); if (!m) return; go(i + 1, m); const [a, b] = m.map(x => T.p.indexOf(x[0])); [T.p[a], T.p[b]] = [T.p[b], T.p[a]]; C.tidy(G, i); }); // 並びの前から7人が先発なので、場所も入れ替える
  return out;
}
// 試合に出ると早く慣れる
function settle(W, tell) { const G = W.G, go = (p, on) => { if (!p.nw) return; p.nw = Math.max(0, p.nw - (on ? 1 : .5)); if (!p.nw) { delete p.nw; p.rs = [...new Set([...(p.rs || []), p.role])]; tell(p.pid, 'turn', `${RN[p.role]}の役割に慣れる。`); } }; G.squad.forEach(p => go(p, p.pl)); G.teams.forEach(T => T.p.forEach((p, i) => go(p, i < 7))); }

/* ---------- 相手7チームの毎日の成長 ---------- */
// リーグの段階で決まる目標の強さ(先発の総合の平均)へ、期の終わりまでに届く速さで伸びる。目標は期ごとに少し変わり、チームの浮き沈みになる
const goal = (G, T) => 74.2 + (G.rk - 1) * 3.5 + (T.gd || 0);
const newGoals = G => G.teams.forEach(T => T.gd = clamp((T.gd || 0) * .5 + (R() + R() - 1) * 2.6, -3, 3));
function grow(G) {
  const left = G.order.length - G.mi + 1;
  G.teams.forEach((T, i) => {
    const day = clamp((goal(G, T) - avg(T.p.slice(0, 7).map(p => at(p, p.role)))) / left, .05, 1.4), up = C.BOSS[i].up, young = C.BOSS[i].young;
    const f = T.p.map((p, s) => p.hurt ? 0 : C.ageF(p) ** 2 * clamp((p.pot - C.skill(p)) / 10, .2, 1.4) * (.4 + R() * 1.2) * (s < 7 ? 1.1 : .9) * (young && p.age <= 23 ? 1.2 : 1) * (p.nw ? 1.2 : 1)), m = avg(f.slice(0, 7)) || 1;
    T.p.forEach((p, s) => { if (!f[s]) return; const W = Object.entries(C.WT[p.role]).map(([k, w]) => [k, w * (k === up ? 1.6 : 1) * (p[k] >= C.top(p) ? .05 : 1)]), t = W.reduce((a, x) => a + x[1], 0), use = W.reduce((a, [k, w]) => a + w / t * C.WT[p.role][k], 0); let z = R() * t, k = W[0][0]; for (const [x, w] of W) if ((z -= w) <= 0) { k = x; break; }
      p[k] = Math.min(Math.max(p[k], C.top(p)), p[k] + Math.min(3, day * f[s] / m / use)); p.pot = Math.max(p.pot, Math.ceil(C.skill(p)) + 1); });
  });
}
C.mold = mold;
module.exports = { RO, RN, worth, fits, assign, review, settle, grow, newGoals };
