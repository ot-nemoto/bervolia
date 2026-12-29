// リーグ全体。1日の4試合を計算し、8チーム全員の成績とけがを記録する。チームの番号は VB.CLUBS と同じ 0〜7
const { VB, C } = require('./game.js'), { next: R, pick } = require('./random.js'), RP = require('./replay.js'), CD = require('./choushi.js'), SM = require('./stamina.js'), MV = require('./mvp.js');
const r1 = v => Math.round(v * 10) / 10, short = i => VB.CLUBS[i].short, full = i => VB.CLUBS[i].name, KEY = ['pt', 'kl', 'bk', 'ace', 'dg', 'as'];
const rosters = G => G.teams.map(T => T.p);
const world = G => new Map(rosters(G).flatMap((P, club) => P.map(p => [p.pid, { p, club }])));
// 全選手に通し番号を付ける
function ensure(W) {
  for (const T of W.G.teams) for (const p of T.p) if (!p.pid) p.pid = 'p' + String(++W.seq).padStart(3, '0');
  if (!W.st) Object.assign(W, { st: {}, stFrom: { s: W.G.season, w: W.G.rounds.length + 1 } }); // 個人成績。途中から集計を始めたときは stFrom に残す
}

/* ---------- 試合 ---------- */
const statOf = p => [p.pid, ...KEY.map(k => p.st[k] || 0), r1(C.worth(p.st))], stats = t => t.p.filter(p => p.pid && Object.keys(p.st).length).map(statOf).sort((a, b) => b[7] - a[7]);
const line = (a, b, M) => ({ a, b, won: M.won.slice(), sets: M.sets.map(x => x.slice()), st: [stats(M.t[0]), stats(M.t[1])] });
function playAll(W, note) { // 今日の4試合。どちらが左のコートに立つかは、毎回くじで決める
  const G = W.G, r = G.mi, s = G.season, before = rank(G, r), rps = [], games = [], flows = [], Ms = [], at = world(G), out = G.rounds[r] = [];
  for (const x of C.pairs(G)) {
    const [a, b] = R() < .5 ? [x[1], x[0]] : x, M = C.play(C.newMatch(G, a, b)), t = M.sets.reduce((z, q) => [z[0] + q[0], z[1] + q[1]], [0, 0]); out.push([a, b, ...t, ...M.won]);
    Ms.push(M); SM.spend(W, M, at); games.push(line(a, b, M)); flows.push(M.sets.map((_, i) => M.log.filter(l => l.n === i + 1).map(l => l.w).join(''))); rps.push(RP.take(M, { d: W.last, rkn: C.series(G), w: r + 1, a, b, boss: [a, b].map(i => C.BOSS[i].name) }));
  }
  MV.note(W, Ms); const tell = (pid, k, t) => { (note[pid] = note[pid] || []).push({ k, t }); };
  for (const g of games) g.st.forEach((L, i) => { const me = i ? g.b : g.a, vs = i ? g.a : g.b; if (L[0]) tell(L[0][0], 'best', `${short(vs)}戦でチーム一の活躍（${L[0][1]}得点${L[0][5] ? `、好守${L[0][5]}` : ''}）。`);
    for (const x of L) { const z = W.st[x[0]] = W.st[x[0]] || { s, a: [0, 0, 0, 0, 0, 0, 0], c: [0, 0, 0, 0, 0, 0, 0] }; if (z.s !== s) { z.s = s; z.a = [0, 0, 0, 0, 0, 0, 0]; } [1, ...x.slice(1, 7)].forEach((v, k) => { z.a[k] += v; z.c[k] += v; }); } });
  const seen = new Set(at.keys()); for (const id of Object.keys(W.st)) if (!seen.has(id) && W.st[id].s < s - 1) delete W.st[id];
  const all = games.flatMap(g => g.st.flatMap((L, i) => L.map(x => ({ x, club: i ? g.b : g.a })))).sort((a, b) => b.x[7] - a.x[7])[0], star = { p: all.x[0], name: at.get(all.x[0]).p.name, club: all.club, pt: all.x[1], bk: all.x[3], ace: all.x[4], dg: all.x[5], as: all.x[6] };
  const now = rank(G, r + 1), champ = clinch(W, r + 1); return { games, rps, star, flows, was: before, now, champ, lg: news(W, games, before, now, star, r + 1, champ) };
}
// 優勝が決まった日だけ { id, left: 残り試合 }。勝ち数で、残り試合を全部勝っても追いつかれなくなったら決まり
function clinch(W, w) {
  const G = W.G, T = C.table(G), left = C.rounds(G) - w; if (W.champ && W.champ.s === G.season || left && T.slice(1).some(t => t.w + left >= T[0].w)) return null;
  W.champ = { s: G.season, id: T[0].id, w }; return { id: T[0].id, left };
}
const crown = (s, c) => `第${s}シリーズの優勝が、${c.left ? `残り${c.left}試合を前に` : '最終節で'}${full(c.id)}に決まった。`;
// n 節までの順位(チーム番号の並び)
const rank = (G, n) => C.table({ ...G, rounds: G.rounds.slice(0, n) }).map(t => t.id);
const streak = (G, id) => { let n = 0; for (let i = G.rounds.length - 1; i >= 0; i--) { const x = G.rounds[i].find(x => x[0] === id || x[1] === id), w = (x[0] === id) === (x[4] > x[5]); if (!n) n = w ? 1 : -1; else if (w === n > 0) n += w ? 1 : -1; else break; } return n; };
function news(W, games, was, now, star, w, champ) {
  const G = W.G, rkn = C.series(G), top = now[0], n = streak(G, top), used = W.words = W.words || {}, win = g => g.won[0] > g.won[1] ? [g.a, g.b] : [g.b, g.a];
  const upset = w > 2 && games.map(win).find(([x, y]) => was.indexOf(x) - was.indexOf(y) >= 4), fulls = games.filter(g => g.sets.length === 3).length, L = [];
  const H = champ ? [`${short(champ.id)}が優勝、${champ.left ? `残り${champ.left}試合を前に決める` : '最終節で決着'}`] : upset ? [`${short(upset[0])}が${was.indexOf(upset[1]) ? `${was.indexOf(upset[1]) + 1}位の` : '首位'}${short(upset[1])}を破る波乱`] : w > 1 && was[0] !== top ? [`首位交代、${short(top)}がトップに立つ`] : n >= 3 ? [`${short(top)}が止まらない、${n}連勝で首位快走`, `首位${short(top)}、${n}連勝`] : fulls >= 3 ? [`4試合中${fulls}試合がフルセットの激戦`] : [`${short(star.club)}の${star.name}が躍動、${star.pt >= 8 ? `${star.pt}得点` : star.dg >= 8 ? `好守${star.dg}` : `アシスト${star.as}`}`];
  if (champ) L.push(crown(G.season, champ)); L.push(`${rkn}第${w}節の4試合が行われた。首位は${short(top)}${now[1] !== undefined ? `、2位は${short(now[1])}` : ''}。`); if (upset && w === C.rounds(G)) L.push(`${short(upset[0])}は、上位の${short(upset[1])}を破ってシリーズを締めくくった。`);
  L.push(`この日もっとも活躍したのは、${short(star.club)}の${star.name}。${[star.pt && `${star.pt}得点`, star.bk && `ブロック${star.bk}`, star.dg && `好守${star.dg}`, star.as > 5 && `アシスト${star.as}`].filter(Boolean).join('、')}を記録した。`); if (fulls) L.push(`フルセットにもつれた試合は${fulls}つ。`);
  const t = pick(H.filter(h => (used[h] || 0) <= Math.min(...H.map(h => used[h] || 0)))); used[t] = W.no; return { head: t, lead: L };
}
const closing = (tb, s) => ({ head: `第${s}シリーズは${tb[0].name}が優勝`, lead: [`${tb[0].name}が${tb[0].w}勝${tb[0].l}敗で第${s}シリーズを制した。2位は${tb[1].name}、3位は${tb[2].name}。`, `次の第${s + 1}シリーズで、8チームが再び競い合う。`] });

/* ---------- けが ---------- */
function hurts(W, day) { // 新しいけが人を day.note に書く
  const now = world(W.G), tell = (pid, k, t) => { (day.note[pid] = day.note[pid] || []).push({ k, t }); };
  const hurt = W.hurt || {}, h2 = {};
  for (const [id, x] of now) if (x.p.hurt) { h2[id] = 1; if (!hurt[id]) tell(id, 'hurt', `${x.p.ail ? x.p.ail[0] : 'けが'}で離脱。`); } W.hurt = h2;
}

/* ---------- 表示用のまとめ ---------- */
// 並び: 先発はポジションの順、控え、ベンチ外、けが人の順。同じ組の中は能力の合計の順
const at = p => p.first ? C.ROLE.indexOf(p.role) : p.hurt ? 10 : p.sub ? 8 : 9, total = p => p.sk.reduce((a, b) => a + b, 0);
function summary(W) {
  const G = W.G, tb = C.table(G);
  const teams = rosters(G).map((P, i) => { const F = P.slice(0, 7), t = tb.find(t => t.id === i), K = VB.CLUBS[i]; return { id: i, name: K.name, short: K.short, col: K.site || K.col, boss: C.BOSS[i].name, rank: tb.indexOf(t) + 1, w: t.w, l: t.l, s: t.s, run: G.rounds.length ? streak(G, i) : 0,
    form: G.rounds.map(r => { const x = r.find(x => x[0] === i || x[1] === i), m = x[0] === i; return [m ? x[1] : x[0], ...(m ? [x[4], x[5]] : [x[5], x[4]])]; }), ovr: r1(F.reduce((a, p) => a + C.ovr(p, p.role), 0) / 7),
    pw: C.SK.map(k => r1(k === 'sta' ? F.reduce((a, p) => a + p.sta, 0) / 7 : C.mean(F, k))),
    // hurt: けがの残りの試合数・名前・全部で休む試合数。重さをつける前のけがは、残りだけ
    // role: 一番新しい試合で就いたポジション(先発の7人だけ) / ovr: そのポジションでの総合力
    players: P.map(p => ({ id: p.pid, name: p.name, nat: p.nat, ...(p.lh ? { lh: 1 } : {}), ...(F.includes(p) ? { role: p.role, ovr: r1(C.ovr(p, p.role)) } : {}), h: p.h, sk: C.SK.map(k => Math.round(p[k])), tr: p.tr.map(t => VB.TRAIT[t][0]), bg: p.bg || [], cd: CD.show(W, p), hp: Math.round(SM.left(p) * 100), first: F.includes(p), ...(p.sub ? { sub: 1 } : {}), hurt: p.hurt ? { left: p.hurt, ...(p.ail ? { name: p.ail[0], of: p.ail[1] } : {}) } : false, st: W.st[p.pid] && W.st[p.pid].s === G.season ? W.st[p.pid].a : null, c: W.st[p.pid] ? W.st[p.pid].c : null })).sort((a, b) => at(a) - at(b) || total(b) - total(a))}; });
  return { v: 1, s: G.season, w: G.rounds.length, teams, next: G.phase === 'season' ? [] : C.pairs(G), from: W.stFrom.s === G.season && W.stFrom.w > 1 ? W.stFrom.w : 0 };
}
module.exports = { crown, streak, rosters, ensure, world, playAll, hurts, summary, closing, short };
