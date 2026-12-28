// リーグ運営：能力の決まり・試合に出す姿・順位・日程。画面に依存しない。G はそのまま保存できるJSON。
// G.teams: 8チーム(番号は VB.CLUBS と同じ 0〜7)。どのチームも同じ決まりで動く。T.p の 0〜6 が先発(VB.ROLES の並び + リベロ)、7〜11 が控え
const CLUB = ((VB) => {
  const LAPS = 4; // 1シリーズは、総当たりを何周するか
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[R() * a.length | 0];
  const SK = ['atk', 'blk', 'srv', 'rec', 'set', 'sta']; // sta: スタミナ。試合の計算には使わず、体力の最大を決める(src/stamina.js)
  const WT = { S: { set: .5, rec: .15, srv: .15, blk: .1, atk: .1 }, OH: { atk: .4, rec: .3, srv: .15, blk: .15 }, MB: { blk: .45, atk: .35, srv: .2 }, OP: { atk: .5, blk: .25, srv: .25 }, L: { rec: .85, set: .15 } };
  // skill: 能力値だけの総合力 / lift: 身長の上乗せ / ovr: 監督の判断に使う総合力
  const skill = p => Object.entries(WT[p.role]).reduce((a, [k, w]) => a + p[k] * w, 0), lift = p => Object.entries(WT[p.role]).reduce((a, [k, w]) => a + VB.tall(p, k) * w, 0), ovr = p => skill(p) + lift(p) - (p.nw || 0) * .4; // nw: 新しい役割に慣れるまでの残り試合数
  const hitter = p => p.role !== 'S' && p.role !== 'L';
  const rollTrait = (role, not = []) => pick(VB.fits(role).filter(t => !not.includes(t) && !(not.includes('clutch') && t === 'nerv') && !(not.includes('nerv') && t === 'clutch')));

  /* ---------- 能力の割り振り ---------- */
  // 登場する選手の能力の合計は、全員同じ360。配分だけが違い、その後の差は特性でつく
  const SHAPE = { S: [50, 54, 60, 60, 76, 60], OH: [72, 60, 60, 64, 44, 60], MB: [70, 74, 60, 50, 46, 60], OP: [74, 64, 64, 52, 46, 60], L: [51, 51, 57, 79, 62, 60] }; // 役割ごとの配分の傾向
  const total = SK.length * 60, sum = p => SK.reduce((a, k) => a + p[k], 0);
  function fitSum(p) { // 配分の形を保ったまま、合計を整数でぴったり合わせる
    const hi = 94, d = (total - sum(p)) / SK.length; SK.forEach(k => p[k] = clamp(Math.round(p[k] + d), 20, hi));
    for (let r = total - sum(p), g = 0; r && g < 5000; g++) { const k = pick(SK), s = Math.sign(r); if (p[k] + s >= 20 && p[k] + s <= hi) { p[k] += s; r -= s; } } return p;
  }
  // up: 監督が重視する能力
  const deal = (p, up) => { SK.forEach((k, i) => p[k] = SHAPE[p.role][i] + (R() + R() + R() - 1.5) * 18 + (k === up ? 6 : 0)); return fitSum(p); };

  /* ---------- 試合 ---------- */
  // リーグの特色。シリーズごとに順番に変わる。全チームの能力がその方向に寄る
  const THEME = [['標準', {}], ['守備のリーグ', { rec: 4, atk: -2 }], ['高さのリーグ', { blk: 4, rec: -3 }], ['サーブのリーグ', { srv: 5, blk: -2 }], ['強打のリーグ', { atk: 4, rec: -3 }]], theme = G => THEME[(G.season - 1) % THEME.length];
  // その日の試合に出す12人(サブ外を除く)の姿。調子(src/choushi.js)・疲れ(src/stamina.js)・慣れ・リーグの特色の分を、能力の写しに直接足し引きする
  const side = (G, i) => { const th = theme(G)[1]; return { ...VB.CLUBS[i], p: G.teams[i].p.slice(0, api.BENCH).map(p => { const q = { ...p, f: 0, st: {} }, v = api.cond(q) - api.worn(q) - (q.nw || 0) * .4; SK.forEach(k => q[k] += v + (th[k] || 0)); delete q.nw; return q; }) }; };
  // 能力が高くなっても同じように試合ができるように、両チームから同じだけ引いて計算する
  function level(M) { const L = [...M.t[0].p.slice(0, 7), ...M.t[1].p.slice(0, 7)]; M.off = Math.max(0, L.reduce((a, p) => a + ovr(p), 0) / 14 - 74); return M; }
  const newMatch = (G, a, b) => level(VB.match(side(G, a), side(G, b), G.target, G.bo));
  function play(M) { while (!M.over) { VB.rally(M); if (M.setOver) VB.nextSet(M); } return M; }
  // 1試合の貢献度。役割による有利不利が小さくなるように重みを付けている
  const worth = s => (s.pt || 0) + (s.bk || 0) * 1.3 + (s.as || 0) * .3 + (s.dg || 0) * .7 + (s.ra || 0) * .5 - ((s.se || 0) + (s.ae || 0)) * .3;

  /* ---------- 日程と順位 ---------- */
  // G.rounds: 節ごとの4試合 [チームA, チームB, 得点A, 得点B, セットA, セットB] / G.mi: 次が何節目か(0から) / G.order: この周の順番(0番のほかの7チーム)
  const rounds = G => G.order.length * LAPS, lap = G => (G.season - 1) * LAPS + Math.floor(G.mi / G.order.length) + 1, series = G => `第${G.season}シリーズ`;
  // r 節目の組み合わせ。0番の場所を止めて、ほかの7チームを1つずつずらす(総当たりの組み方で、有利不利はない)
  const pairs = (G, r = G.mi) => { const a = G.order.slice().reverse(), n = a.length, b = a.map((_, i) => a[(i - r % n + n) % n]); return [[0, b[n - 1]], ...[0, 1, 2].map(i => [b[i], b[n - 2 - i]])]; };
  function table(G) { const T = VB.CLUBS.map((c, id) => ({ id, name: c.name, w: 0, l: 0, s: 0, d: 0 }));
    G.rounds.forEach(r => r.forEach(([a, b, x, y, m, n]) => { T[a].s += m - n; T[b].s += n - m; T[a].d += x - y; T[b].d += y - x; T[m > n ? a : b].w++; T[m > n ? b : a].l++; })); return T.sort((a, b) => b.w - a.w || b.s - a.s || b.d - a.d || a.id - b.id); }
  const shuffle = a => a.map(x => [R(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  // 次の1周の順番を決める。周の変わり目で、同じ組み合わせが2日続かないようにする
  function fixture(G) { const key = x => Math.min(x[0], x[1]) + '-' + Math.max(x[0], x[1]), was = new Set((G.rounds[G.rounds.length - 1] || []).map(key)); for (let k = 0; k < 50; k++) { G.order = shuffle([1, 2, 3, 4, 5, 6, 7]); if (!pairs(G, 0).some(x => was.has(key(x)))) return; } }

  // 試合のあと。連係が育ち、先発は2つ目の個性に目覚めることがある。戻り値: 目覚めた [選手, 個性]
  function after(G) { const out = []; G.teams.forEach(T => T.p.forEach((p, s) => { p.bd = Math.min(100, p.bd + 4); if (s < 7 && p.tr.length < 2 && R() < .05) { const t = rollTrait(p.role, [...p.tr, 'nerv', 'moody', 'slow']); p.tr.push(t); out.push([p, t]); } })); return out; }
  // 次の日へ。戻り値: 1周(7試合)が終わったら、個性を受け継いだ [選手, 個性, 先輩] の並び。途中なら null。28試合が終わったら、次は総括の日(phase: 'season')
  function nextDay(G) {
    const end = G.mi === rounds(G) - 1, lapped = (G.mi + 1) % G.order.length === 0 ? api.lapEnd(G) : null;
    if (lapped) { if (end) { G.phase = 'season'; G.teams.forEach(T => T.p.forEach(p => { delete p.hurt; })); return lapped; } fixture(G); }
    G.mi++; api.daily(G); return lapped;
  }
  function newSeason(G) { G.season++; G.mi = 0; fixture(G); G.rounds = []; G.phase = 'prep'; api.daily(G); }
  function fresh() { const G = { v: 3, season: 1, mi: 0, order: [], rounds: [], phase: 'prep', target: 25, bo: 3, teams: [] }; api.setup(G); fixture(G); return G; }
  // cond・lean は choushi.js、worn は stamina.js、mold は roles.js、naming は people.js が入れる
  const api = { cond: () => 0, lean: () => 0, worn: () => 0, LAPS, SK, WT, THEME, ri, clamp, pick, skill, ovr, hitter, rollTrait, total, sum, fitSum, deal, theme, side, level, newMatch, play, worth, rounds, lap, series, pairs, table, fixture, after, nextDay, newSeason, fresh }; return api;
})(typeof module !== 'undefined' ? require('./engine.js') : VB);
if (typeof module !== 'undefined') module.exports = CLUB;
