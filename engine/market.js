// 名簿：先発決め・けが・選手の交換・個性の受け継ぎ。club.js の CLUB に機能を足す。
// 8チームすべてが同じ決まりで動く。移籍は、同じ役割の選手どうしの1対1の交換だけ
((C, VB) => {
  const R = Math.random, { ri, ovr, pick } = C, ROLE = ['S', 'OH', 'MB', 'OP', 'L'];
  // 12人の並び(先発7人と控え5人)。同じ役割どうしでだけ入れ替わる
  const SLOT = ['S', 'OH', 'MB', 'OP', 'OH', 'MB', 'L', 'S', 'OH', 'MB', 'OP', 'L'], first = T => T.p.slice(0, 7);
  C.SLOT = SLOT;

  /* ---------- 新しい世界 ---------- */
  C.setup = G => {
    G.teams = VB.CLUBS.map((c, i) => { const { young, up } = C.BOSS[i]; return { p: c.p.map(VB.mk).map(q => ({ ...C.deal(q, up), age: young ? ri(18, 23) : ri(20, 31), bd: 50 })) }; });
    G.teams.forEach((T, i) => { for (let s = 7; s < 12; s++) { put(G, i, s, hire(G, i, SLOT[s])); T.p[s].bd = 30; } tidy(G, i); });
  };
  // 控えの選手を1人作る。候補5人から、監督の好みに一番合う選手を選ぶ
  function hire(G, i, role) { const used = G.teams.flatMap(T => T.p).map(p => p.name), one = () => { const p = { n: 0, ...C.naming(G, i, used), role, age: C.BOSS[i].young ? ri(18, 22) : ri(18, 27) }; C.mold(p, role); p.tr = [C.rollTrait(role)]; return p; }; return Array.from({ length: 5 }, one).sort((x, y) => C.BOSS[i].taste(y) - C.BOSS[i].taste(x))[0]; }

  /* ---------- 名簿 ---------- */
  // チームiの枠sに選手pを入れる。来たばかりの選手は、連係が低い
  function put(G, i, s, p) { const T = G.teams[i], q = { ...p, bd: 5 }, used = T.p.filter((_, j) => j !== s).map(x => x.n); if (!q.n || used.includes(q.n)) { q.n = 1; while (used.includes(q.n)) q.n++; } return T.p[s] = q; }
  function swap(G, i, s, j, t) { const a = G.teams[i].p[s], b = G.teams[j].p[t]; put(G, i, s, b); put(G, j, t, a); tidy(G, i); tidy(G, j); }
  // 強い順に先発へ。僅差では替えず、けが人(hurt: あと何日か)は外す
  function tidy(G, i) {
    const P = G.teams[i].p, v = (p, s) => ovr(p) + C.lean(p) - C.worn(p) + (s < 7 ? 1.5 : 0) - (p.hurt ? 99 : 0);
    for (const r of ROLE) { const at = P.map((_, s) => s).filter(s => P[s].role === r), L = at.map(s => [P[s], v(P[s], s)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); if (L.some((p, k) => (at[k] < 7) !== (P.indexOf(p) < 7))) at.forEach((s, k) => P[s] = L[k]); }
  }
  const taste = (i, p) => C.BOSS[i].taste(p), fits = (G, i, a, j, b) => !a.hurt && !b.hurt && C.room(G.teams[i].p, b, a) && C.room(G.teams[j].p, a, b); // a(iの選手)と b(jの選手)を交換できるか

  /* ---------- 毎日 ---------- */
  const TRY = 24; // 交換の相談をする組の数
  C.daily = G => {
    if (R() < .3) { // 交換。力の近い2人のうち、どちらの監督にも今より好みの選手が来る組み合わせから、一番合うものを選ぶ
      const n = G.teams.length, L = Array.from({ length: TRY }, () => { const i = ri(0, n - 1), j = (i + ri(1, n - 1)) % n, s = ri(0, 11), a = G.teams[i].p[s], b = G.teams[j].p[s]; return { i, j, s, a, b, x: taste(i, b) - taste(i, a), y: taste(j, a) - taste(j, b) }; });
      const x = L.filter(x => Math.abs(ovr(x.a) - ovr(x.b)) < 6 && x.x > 0 && x.y > 0 && fits(G, x.i, x.a, x.j, x.b)).sort((p, q) => q.x + q.y - p.x - p.y)[0]; if (x) swap(G, x.i, x.s, x.j, x.s);
    }
    G.teams.forEach((T, i) => { T.p.forEach(p => { if (p.hurt && --p.hurt <= 0) delete p.hurt; }); if (G.mi && R() < .14) { const L = first(T).filter(p => p.role !== 'L' && !p.hurt && T.p.slice(7).some(q => q.role === p.role && !q.hurt)); if (L.length) pick(L).hurt = ri(1, 3); } tidy(G, i); }); // けがをするのは、代わりに出られる控えがいる先発だけ
  };

  /* ---------- 1周(7試合)の終わり ---------- */
  // 1チームに1人、同じ役割の先輩から個性を受け継ぐ。戻り値は [選手, 個性, 先輩]。能力は上がらない。個性は3つまで持てる
  const GOOD = ['mood', 'clutch', 'brain', 'read', 'dig', 'ace', 'quick', 'back', 'iron'];
  const legacy = (m, h) => { const t = GOOD.find(t => m.tr.includes(t) && !h.tr.includes(t) && VB.fits(h.role).includes(t)), nerv = h.tr.includes('nerv'); return t && (h.tr.length < 3 || nerv) ? t : ''; };
  function learn(T) { const L = T.p.flatMap((m, k) => T.p.filter(p => p !== m && (p.role === m.role || (C.hitter(p) && C.hitter(m)))).map(p => ({ p, m, k, t: legacy(m, p) }))).filter(z => z.t).sort((a, b) => T.p.indexOf(a.p) - T.p.indexOf(b.p) || a.k - b.k)[0]; if (!L) return []; L.p.tr = L.p.tr.filter(t => t !== 'nerv'); L.p.tr.push(L.t); return [[L.p, L.t, L.m]]; }
  // スター主義の監督は、よそのエースを交換で呼ぶことがある。相手の監督も好みに合うときだけ
  function stars(G) {
    C.BOSS.forEach((B, i) => { if (!B.star || R() > .5) return; const P = G.teams[i].p, weak = r => P.map((_, s) => s).filter(s => s < 7 && P[s].role === r).sort((a, b) => ovr(P[a]) - ovr(P[b]))[0];
      const x = G.teams.flatMap((T, j) => j === i ? [] : first(T).map((p, t) => ({ j, t, p, s: weak(p.role) }))).filter(({ j, p, s }) => { const d = ovr(p) - ovr(P[s]); return C.hitter(p) && d > 2 && d < 8 && taste(j, P[s]) > taste(j, p) && fits(G, i, P[s], j, p); }).sort((a, b) => ovr(b.p) - ovr(a.p))[0]; if (x) swap(G, i, x.s, x.j, x.t); });
  }
  C.lapEnd = G => { const got = G.teams.flatMap(learn); stars(G); return got; };
  Object.assign(C, { put, tidy });
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
