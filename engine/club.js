// リーグ運営：能力の決まり・試合に出す姿・順位・日程。画面に依存しない。G はそのまま保存できるJSON。
// G.teams: 8チーム(番号は VB.CLUBS と同じ 0〜7)。どのチームも同じ決まりで動く。T.p は20人。選手に決まったポジションはなく、試合の日に監督が割り当てる(market.js の tidy)
// T.p の 0〜6 が一番新しい試合の先発(並びは SPOT)、7〜19 が控えとベンチ外(p.sub があれば控え)。p.role は、その試合で就いたポジション(先発だけが持つ)
const CLUB = ((VB) => {
  const LAPS = 4; // 1シリーズは、総当たりを何周するか
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[R() * a.length | 0];
  const SK = ['atk', 'blk', 'srv', 'rec', 'set', 'sta', 'jmp']; // sta: スタミナ。試合の計算には使わず、体力の最大を決める(src/stamina.js) / jmp: ジャンプ。身長に足して、スパイクとブロックの高さになる(VB.tall)。増やすときは後ろに足す
  const WT = { S: { set: .5, rec: .15, srv: .15, blk: .1, atk: .1 }, OH: { atk: .4, rec: .3, srv: .15, blk: .15 }, MB: { blk: .45, atk: .35, srv: .2 }, OP: { atk: .5, blk: .25, srv: .25 }, L: { rec: .85, set: .15 } };
  const ROLE = Object.keys(WT), SPOT = [...VB.ROLES, 'L'];
  // 監督の判断に使う総合力。ポジション r で使ったときの、能力値に高さ(身長とジャンプ)の分を足した値
  const ovr = (p, r) => Object.entries(WT[r]).reduce((a, [k, w]) => a + (p[k] + VB.tall(p, k)) * w, 0);
  const rollTrait = role => pick(VB.fits(role));

  /* ---------- 能力の割り振り ---------- */
  // 登場する選手の能力の合計は、全員同じ420。配分だけが違い、その後の差は特性でつく
  const SHAPE = { S: [50, 54, 60, 60, 76, 60, 60], OH: [72, 60, 60, 64, 44, 60, 60], MB: [70, 74, 60, 50, 46, 60, 60], OP: [74, 64, 64, 52, 46, 60, 60], L: [51, 51, 57, 79, 62, 60, 60] }; // ポジションごとの配分の傾向。新しい世界の始まりだけに使う
  const total = SK.length * 60, sum = p => SK.reduce((a, k) => a + p[k], 0);
  function fitSum(p) { // 配分の形を保ったまま、合計を整数でぴったり合わせる
    const hi = 94, d = (total - sum(p)) / SK.length; SK.forEach(k => p[k] = clamp(Math.round(p[k] + d), 20, hi));
    for (let r = total - sum(p), g = 0; r && g < 5000; g++) { const k = pick(SK), s = Math.sign(r); if (p[k] + s >= 20 && p[k] + s <= hi) { p[k] += s; r -= s; } } return p;
  }
  const deal = (p, r) => { SK.forEach((k, i) => p[k] = SHAPE[r][i] + (R() + R() + R() - 1.5) * 18); return fitSum(p); };

  /* ---------- 試合 ---------- */
  // その日の先発7人の姿。調子(src/choushi.js)と疲れ(src/stamina.js)の分を、能力の写しに直接足し引きする。技を使えるか(js: ジャンプサーブ、tw: ツーアタック、sr: スーパーレシーブ、fl: 無回転サーブ、fe: フェイント、kb: キルブロック、br: ブロード攻撃、sb: ソフトブロック、rb: リバウンド)は、足し引きする前の能力で決める
  const side = (G, i) => ({ ...VB.CLUBS[i], p: G.teams[i].p.slice(0, 7).map(p => { const q = { ...p, f: 0, st: {}, js: VB.jumper(p), tw: VB.twoer(p), sr: VB.saves(p), fl: VB.floats(p), fe: VB.feints(p), kb: VB.kills(p), br: VB.broads(p), sb: VB.softs(p), rb: VB.rebounds(p) }, v = api.cond(q) - api.worn(q); SK.forEach(k => q[k] += v); return q; }) });
  // 判定の基準。能力ごとに、その能力を使うポジションの先発(両チーム)の平均を出し、いつも REF の高さで試合をしたことにする
  const REL = { atk: ['OH', 'MB', 'OP'], blk: ['OH', 'MB', 'OP'], srv: ['S', 'OH', 'MB', 'OP'], rec: ['OH', 'L'], set: ['S'], jmp: ['OH', 'MB', 'OP'] };
  const REF = { atk: 76.7, blk: 67.9, srv: 62, rec: 74.8, set: 84.3, jmp: 60 }; // 決まり方のつり合いを決める高さ。新しい世界の始まりの先発に近い
  const mean = (L, k) => { const M = L.filter(p => REL[k].includes(p.role)); return M.reduce((a, p) => a + p[k], 0) / M.length; };
  function level(M) { const F = M.t.flatMap(t => t.p); for (const k in REL) M.ok[k] = mean(F, k) - REF[k]; return M; }
  const newMatch = (G, a, b) => level(VB.match(side(G, a), side(G, b), G.target, G.bo));
  function play(M) { while (!M.over) { VB.rally(M); if (M.setOver) VB.nextSet(M); } return M; }
  // 1試合の貢献度。ポジションによる有利不利が小さくなるように重みを付けている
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

  const heal = p => { delete p.hurt; delete p.ail; };
  // 試合のあとの片付け。1周(7試合)が終わったら、次の順番を決める。28試合が終わったら phase を 'season' にして、順位と成績は次の日まで残す
  function nextDay(G) { if ((G.mi + 1) % G.order.length === 0) fixture(G); if (G.mi === rounds(G) - 1) G.phase = 'season'; else G.mi++; api.daily(G); }
  // 新しいシリーズへ。最後の試合の次の日の初めに切り替える。けがはそのまま持ち越す
  function newSeason(G) { G.season++; G.mi = 0; G.rounds = []; G.phase = 'prep'; }
  // 次の日の組み合わせ
  const coming = G => pairs(G, G.phase === 'season' ? 0 : G.mi);
  function fresh() { const G = { v: 3, season: 1, mi: 0, order: [], rounds: [], phase: 'prep', target: 25, bo: 3, teams: [] }; api.setup(G); fixture(G); return G; }
  // cond・lean は choushi.js、worn は stamina.js、naming は people.js が入れる
  const api = { cond: () => 0, lean: () => 0, worn: () => 0, LAPS, SK, WT, ROLE, SPOT, REL, REF, ri, clamp, pick, ovr, rollTrait, total, sum, fitSum, deal, mean, side, level, newMatch, play, worth, rounds, lap, series, pairs, coming, table, fixture, heal, nextDay, newSeason, fresh }; return api;
})(typeof module !== 'undefined' ? require('./engine.js') : VB);
if (typeof module !== 'undefined') module.exports = CLUB;
