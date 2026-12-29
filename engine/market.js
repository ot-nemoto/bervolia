// 名簿：新しい世界の20人・先発決め・けが。club.js の CLUB に機能を足す。
// 8チームすべてが同じ決まりで動く。選手はチームを移らない
((C, VB) => {
  const R = Math.random, { ri, ovr, ROLE, SPOT } = C, STAY = 3; // STAY: 前の試合と同じポジションに就くと、監督の点数に足す数。小さな差で毎日入れ替わるのを防ぐ

  /* ---------- 新しい世界 ---------- */
  // どのポジションもできる選手がそろうように、向くポジションの違う20人を集める。集めたあとは、誰がどこに向くかを記録しない
  const NEED = [...SPOT, 'S', 'OH', 'MB', 'OP', 'L', 'OH', 'MB', 'S', 'OH', 'OH', 'MB', 'OP', 'L'];
  C.setup = G => {
    G.teams = VB.CLUBS.map(c => ({ p: c.p.map(VB.mk).map(({ role, ...q }) => ({ ...C.deal(q, role), age: ri(20, 31) })) }));
    G.teams.forEach((T, i) => { for (const r of NEED.slice(7)) put(G, i, hire(G, i, r)); tidy(G, i); });
  };
  // 控えの選手を1人作る。候補5人から、ポジション r に一番向く選手を選ぶ
  function hire(G, i, r) { const used = G.teams.flatMap(T => T.p).map(p => p.name), one = () => ({ n: 0, ...C.naming(G, i, used), age: ri(18, 27), ...mold(r), tr: [C.rollTrait(r)], f: 0, st: {} }); return Array.from({ length: 5 }, one).sort((x, y) => ovr(y, r) - ovr(x, r))[0]; }
  // 能力の配分も身長もランダム。何人か見た中から、r に一番向く選手を選ぶ
  function mold(r) {
    const one = () => { const q = { h: C.clamp(Math.round(176 + (R() + R() + R() - 1.5) * 17), 156, 196) }; C.SK.forEach(k => q[k] = 60 + (R() + R() + R() - 1.5) * 34); return C.fitSum(q); };
    const v = q => ovr(q, r) - .3 * Math.max(0, ...ROLE.map(x => ovr(q, x) - ovr(q, r))); // ほかのポジションのほうがずっと向く選手は避ける
    return Array.from({ length: 4 }, one).sort((a, b) => v(b) - v(a))[0];
  }
  // チームiに選手pを加える。背番号が重なるときは、空いている番号にする
  function put(G, i, p) { const T = G.teams[i], q = { ...p }, used = T.p.map(x => x.n); if (!q.n || used.includes(q.n)) { q.n = 1; while (used.includes(q.n)) q.n++; } T.p.push(q); return q; }

  /* ---------- 先発決め ---------- */
  // 監督の点数。そのポジションでの総合力に、調子と疲れを足し引きする
  const score = (p, r) => ovr(p, r) + C.lean(p) - C.worn(p) + (p.role === r ? STAY : 0);
  // 選手 P から7人を選び、ポジションに割り当てる。7人の点数の合計が一番高い組み合わせ [[選手, ポジション], …] を返す。けが人は選ばない。7人に足りなければ null
  // 埋めた人数(ROLE の順)ごとに一番よい組み合わせを残しながら、1人ずつ「使わない・どこかに就ける」を調べる
  const SEATS = ROLE.map(r => SPOT.filter(x => x === r).length);
  function seven(P) {
    let best = new Map([[ROLE.map(() => 0).join(''), [0, []]]]);
    for (const p of P) {
      if (p.hurt) continue; const v = ROLE.map(r => score(p, r)), next = new Map(best);
      for (const [key, [sum, L]] of best) ROLE.forEach((r, j) => { if (+key[j] >= SEATS[j]) return; const k = key.slice(0, j) + (+key[j] + 1) + key.slice(j + 1); if (!next.has(k) || next.get(k)[0] < sum + v[j]) next.set(k, [sum + v[j], [...L, [p, r]]]); });
      best = next;
    }
    const x = best.get(SEATS.join('')); return x ? x[1] : null;
  }
  // 控え(p.sub)。先発のほかの元気な選手から、先発と同じ選び方で7人を選ぶ。残りはベンチ外。試合の途中の交代はないので、画面で分けるためだけに使う
  function bench(P) { for (const p of P) delete p.sub; const L = seven(P); for (const p of L ? L.map(x => x[0]) : P.filter(p => !p.hurt)) p.sub = 1; }
  // 先発を決める。けがのない選手の全員から選ぶ
  function tidy(G, i) {
    const T = G.teams[i], L = seven(T.p), on = new Set(L.map(x => x[0])), rest = T.p.filter(p => !on.has(p));
    bench(rest); for (const p of rest) delete p.role; for (const [p, r] of L) { p.role = r; delete p.sub; }
    // 同じポジションの2人は、前と同じ側に置く(並びの順のまま)
    T.p = [...SPOT.map(r => L.splice(L.findIndex(x => x[1] === r), 1)[0][0]), ...rest];
  }

  /* ---------- 毎日 ---------- */
  // けがは試合のたびに、20人の誰にでも同じ割合で起きる(hurt: あと何試合休むか、ail: [けがの名前, 全部で何試合休むか])。試合ができなくなる、7人を下回るけがだけは起きない。その日の試合を休んでいた選手にも起きない
  const HURT = .01;
  // けがの重さ: 割合, 休む試合数(最少・最多), けがの名前。シリーズが終わると全員治るので、休むのは残りの試合まで
  const AIL = [[.7, 1, 3, ['太ももの打撲', '突き指', '腰の張り']], [.25, 4, 7, ['足首のねんざ', '肩の炎症', 'ひざの炎症']], [.05, 8, 14, ['ふくらはぎの肉離れ', '太ももの肉離れ', '足首の重いねんざ']]];
  const injure = (G, p) => { let r = R(); const [, a, b, L] = AIL.find(x => (r -= x[0]) < 0) || AIL[0]; p.hurt = Math.min(ri(a, b), C.rounds(G) - G.mi); p.ail = [C.pick(L), p.hurt]; };
  C.daily = G => { for (const { p: P } of G.teams) { const well = P.filter(p => !p.hurt); for (const p of P) if (p.hurt && --p.hurt <= 0) C.heal(p); if (G.mi) for (const p of well) if (R() < HURT && P.filter(q => !q.hurt).length > 7) injure(G, p); } };
  Object.assign(C, { STAY, HURT, AIL, put, tidy, bench, score });
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
