// 名簿：先発決め・けが・個性の受け継ぎ。club.js の CLUB に機能を足す。
// 8チームすべてが同じ決まりで動く。選手はチームを移らない
((C, VB) => {
  const R = Math.random, { ri, ovr, pick } = C, ROLE = ['S', 'OH', 'MB', 'OP', 'L'];
  // 14人の並び(先発7人、控え5人、サブ外2人)。同じ役割どうしでだけ入れ替わる。サブ外は試合に出ない
  const SLOT = ['S', 'OH', 'MB', 'OP', 'OH', 'MB', 'L', 'S', 'OH', 'MB', 'OP', 'L', 'OH', 'MB'], BENCH = 12, first = T => T.p.slice(0, 7);
  Object.assign(C, { SLOT, BENCH });

  /* ---------- 新しい世界 ---------- */
  C.setup = G => {
    G.teams = VB.CLUBS.map((c, i) => { const { young, up } = C.BOSS[i]; return { p: c.p.map(VB.mk).map(q => ({ ...C.deal(q, up), age: young ? ri(18, 23) : ri(20, 31), bd: 50 })) }; });
    G.teams.forEach((T, i) => { for (let s = 7; s < SLOT.length; s++) { put(G, i, s, hire(G, i, SLOT[s])); T.p[s].bd = 30; } tidy(G, i); });
  };
  // 控えの選手を1人作る。候補5人から、監督の好みに一番合う選手を選ぶ
  function hire(G, i, role) { const used = G.teams.flatMap(T => T.p).map(p => p.name), one = () => { const p = { n: 0, ...C.naming(G, i, used), role, age: C.BOSS[i].young ? ri(18, 22) : ri(18, 27) }; C.mold(p, role); p.tr = [C.rollTrait(role)]; return p; }; return Array.from({ length: 5 }, one).sort((x, y) => C.BOSS[i].taste(y) - C.BOSS[i].taste(x))[0]; }

  /* ---------- 名簿 ---------- */
  // チームiの枠sに選手pを入れる。来たばかりの選手は、連係が低い
  function put(G, i, s, p) { const T = G.teams[i], q = { ...p, bd: 5 }, used = T.p.filter((x, j) => x && j !== s).map(x => x.n); if (!q.n || used.includes(q.n)) { q.n = 1; while (used.includes(q.n)) q.n++; } return T.p[s] = q; }
  // 並びを決める。まず、けがのない選手から力の順に、先発と控え(ベンチ)の人数分を選ぶ。残りがサブ外。次に、選んだ中から調子と疲れも見て先発を選ぶ
  // どちらも僅差では替えない。けが人(hurt: あと何日か)は一番うしろに回し、OH・MB の穴はサブ外が埋める
  function tidy(G, i) {
    const P = G.teams[i].p, zone = s => s < 7 ? 0 : s < BENCH ? 1 : 2, was = new Map(P.map((p, s) => [p, s])), sort = (L, v) => L.map(p => [p, v(p) - (p.hurt ? 99 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    for (const r of ROLE) {
      const at = P.map((_, s) => s).filter(s => P[s].role === r), L = sort(at.map(s => P[s]), p => ovr(p) + (was.get(p) < BENCH ? 1.5 : 0)), n = at.filter(s => s < BENCH).length;
      const Q = [...sort(L.slice(0, n), p => ovr(p) + C.lean(p) - C.worn(p) + (was.get(p) < 7 ? 1.5 : 0)), ...L.slice(n)]; if (Q.some((p, k) => zone(at[k]) !== zone(was.get(p)))) at.forEach((s, k) => P[s] = Q[k]);
    }
  }

  /* ---------- 毎日 ---------- */
  C.daily = G => {
    G.teams.forEach((T, i) => { T.p.forEach(p => { if (p.hurt && --p.hurt <= 0) delete p.hurt; }); if (G.mi && R() < .14) { const L = first(T).filter(p => p.role !== 'L' && !p.hurt && T.p.slice(7).some(q => q.role === p.role && !q.hurt)); if (L.length) pick(L).hurt = ri(1, 3); } tidy(G, i); }); // けがをするのは、代わりに出られる選手がいる先発だけ
  };

  /* ---------- 1周(7試合)の終わり ---------- */
  // 1チームに1人、同じ役割の先輩から個性を受け継ぐ。戻り値は [選手, 個性, 先輩]。能力は上がらない。個性は3つまで持てる
  const GOOD = ['mood', 'clutch', 'brain', 'read', 'dig', 'ace', 'quick', 'back', 'iron'];
  const legacy = (m, h) => { const t = GOOD.find(t => m.tr.includes(t) && !h.tr.includes(t) && VB.fits(h.role).includes(t)), nerv = h.tr.includes('nerv'); return t && (h.tr.length < 3 || nerv) ? t : ''; };
  function learn(T) { const L = T.p.flatMap((m, k) => T.p.filter(p => p !== m && (p.role === m.role || (C.hitter(p) && C.hitter(m)))).map(p => ({ p, m, k, t: legacy(m, p) }))).filter(z => z.t).sort((a, b) => T.p.indexOf(a.p) - T.p.indexOf(b.p) || a.k - b.k)[0]; if (!L) return []; L.p.tr = L.p.tr.filter(t => t !== 'nerv'); L.p.tr.push(L.t); return [[L.p, L.t, L.m]]; }
  C.lapEnd = G => G.teams.flatMap(learn);
  Object.assign(C, { put, tidy });
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
