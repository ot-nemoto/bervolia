// 引退の予告と、後輩への受け継ぎ。p.bye: 今季限りで引退 / p.heir: 後継者の背番号
((C, VB) => {
  const R = Math.random, { by, clamp, skill } = C;
  // シーズンの初めに、その年の終わりに引退する選手が決まる(終了時の年齢で 33歳30%、34歳60%、35歳90%、36歳100%)
  C.farewell = G => {
    if (G.byeY === G.season) return; G.byeY = G.season; const roll = p => { delete p.heir; p.bye = p.age >= 32 && R() < (p.age - 31) * .3; return p.bye; };
    G.teams.forEach(T => T.p.forEach(roll)); G.squad.filter(roll).forEach(p => { G.news.push(`${p.name}（${p.age}歳）が、今季限りでの引退を表明しました。${C.heirs(G, p).length ? '後継者を選ぶと、技を受け継げます。' : '技を託せる後輩がいません。30歳以下の選手を獲得すれば選べます。'}`); note(G, `${p.name}が今季限りでの引退を表明しました。`); });
  };
  const note = (G, t) => { G.evlog = [...(G.evlog || []), { s: G.season, w: G.mi + 1, t }].slice(-20); };
  // 後継者の候補: セッターとリベロは同じ役割だけ。攻撃役は同じ役割を優先し、若く伸びしろのある順に3人
  C.heirs = (G, m) => G.squad.filter(p => p !== m && !p.bye && p.age <= 30 && (p.role === m.role || (C.hitter(p) && C.hitter(m)))).sort((a, b) => (b.role === m.role) - (a.role === m.role) || (b.pot - skill(b) - b.age) - (a.pot - skill(a) - a.age)).slice(0, 3);
  // 受け継ぐ内容。個性だけで、能力は上がらない。個性は3つ目まで持てる
  const GOOD = ['mood', 'clutch', 'brain', 'read', 'dig', 'ace', 'quick', 'back', 'iron'];
  C.legacy = (G, m, h) => {
    const t = GOOD.find(t => m.tr.includes(t) && !h.tr.includes(t) && VB.fits(h.role).includes(t)), nerv = h.tr.includes('nerv');
    return { t: t && (h.tr.length < 3 || nerv) ? t : '', nerv: !!t && nerv };
  };
  C.setHeir = (G, n, h) => { const m = by(G, n), p = by(G, h); if (!m || !m.bye || !p || !C.heirs(G, m).includes(p)) return false; m.heir = h; return true; };
  const pupil = (G, m) => { const p = m.heir && by(G, m.heir); return p && !p.bye ? p : null; }; C.pupil = pupil;
  C.legacyText = (G, m, h) => { const L = C.legacy(G, m, h); return L.t ? `個性「${VB.TRAIT[L.t][0]}」${L.nerv ? '（あがり症を克服）' : ''}` : '思い'; };
  C.lastGame = G => { if (G.mi === C.rounds(G) - 1) G.squad.filter(p => p.bye && !p.out).forEach(p => { p.mo = clamp((p.mo || 0) + 2, -3, 3); G.news.push(`${p.name}の最後の試合です。本人の気持ちも高まっています。`); }); };
  // シーズン終了時。後継者を選んでいなければ、一番合う後輩へ
  C.inherit = G => { if (C.E) return []; C.farewell(G); const out = [], used = []; for (const m of G.squad.filter(p => p.bye)) { const h = pupil(G, m) || C.heirs(G, m).find(p => !used.includes(p.n)); if (!h) continue; used.push(h.n);
      const L = C.legacy(G, m, h), t = C.legacyText(G, m, h); if (L.t) { if (L.nerv) h.tr = h.tr.filter(x => x !== 'nerv'); h.tr.push(L.t); } out.push([m.name, h.name, t]); note(G, `${m.name}が引退し、${h.name}が${t}を受け継ぎました。`); } return out; };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
