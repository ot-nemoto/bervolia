// 通算記録と殿堂。p.car: 汐見での通算 / G.alum: 退団した選手の通算 / G.hall: 殿堂 / G.best: 1試合の最高記録
((C, VB) => {
  const K = ['pt', 'kl', 'bk', 'ace', 'dg', 'as'], LINE = 1200;
  C.STAT = { pt: '得点', kl: 'スパイク', bk: 'ブロック', ace: 'サービスエース', dg: '好守', as: 'アシスト', m: '出場試合' }; C.HALL = LINE;
  const blank = (p, G) => p.car = p.car || { m: p.xp || 0, pt: 0, kl: 0, bk: 0, ace: 0, dg: 0, as: 0, hp: 0, cup: 0, mvp: 0, from: G.season };
  const init = G => { if (!G.best) Object.assign(G, { best: {}, alum: [], hall: [], run: 0, runMax: 0, tot: [0, 0] }); };
  // 1試合の貢献度。役割による有利不利が小さくなるように重みを付けている
  const worth = s => (s.pt || 0) + (s.bk || 0) * 1.3 + (s.as || 0) * .3 + (s.dg || 0) * .7 + (s.ra || 0) * .5 - ((s.se || 0) + (s.ae || 0)) * .3; C.worth = worth;
  const note = (G, t) => { G.evlog = [...(G.evlog || []), { s: G.season, w: G.mi + 1, t }].slice(-20); };
  const STEP = { pt: [100, 300, 500, 1000, 1500, 2000], m: [50, 100, 150], bk: [50, 100, 200], ace: [30, 60, 100], dg: [100, 300, 500, 1000], as: [300, 1000, 2000, 3000] };
  C.tally = (G, M, win) => { // 試合直後
    init(G); G.feat = []; G.tot[win ? 0 : 1]++; G.run = win ? G.run + 1 : 0; G.runMax = Math.max(G.runMax, G.run); const L = G.squad.filter(p => p.pl).map(p => [p, (M.t[0].p.find(q => q.n === p.n) || {}).st || {}]), sum = L.reduce((a, [, s]) => a + Math.max(0, worth(s)), 0) || 1;
    for (const [p, s] of L) { const c = blank(p, G), was = { ...c }; c.m++; K.forEach(k => c[k] += s[k] || 0); const h = Math.max(0, worth(s)) / sum * 100; c.hp += h; p.yr = (p.yr || 0) + h; p.ypt = (p.ypt || 0) + (s.pt || 0);
      for (const [k, a] of Object.entries(STEP)) { const x = a.filter(v => was[k] < v && c[k] >= v).pop(); if (x) G.feat.push(`${p.name}が通算${x}${k === 'm' ? '試合出場' : k === 'pt' ? '得点' : C.STAT[k]}を達成しました。`); } }
    for (const k of ['pt', 'bk', 'ace', 'dg']) { const [p, s] = L.slice().sort((a, b) => (b[1][k] || 0) - (a[1][k] || 0))[0] || [], v = s ? s[k] || 0 : 0, b = G.best[k]; if (v && (!b || v > b.v)) { G.best[k] = { v, name: p.name, s: G.season, w: G.mi + 1, vs: M.t[1].short }; if (b && G.tot[0] + G.tot[1] > 5) G.feat.push(`${p.name}の${v}${k === 'pt' ? '得点' : C.STAT[k]}は、1試合の球団新記録です。`); } }
  };
  C.honor = (G, E) => { // シーズン終了時: 優勝と年間MVP
    init(G); const L = G.squad.filter(p => p.yr).sort((a, b) => b.yr - a.yr), top = L[0]; E.hall = []; if (E.rank === 1) L.forEach(p => { if (p.yr >= 25) { p.car.cup++; p.car.hp += 30; } });
    if (top) { top.car.mvp++; top.car.hp += 40; E.mvp = [top.name, top.ypt]; note(G, `${G.season}年目のチームMVPは${top.name}でした。`); } G.squad.forEach(p => { delete p.yr; delete p.ypt; });
  };
  // 引退する選手を審査する。team: 引退時の所属(0=汐見)
  const enshrine = (G, p, team) => { const c = p.car; if (!c || c.hp < LINE) return; init(G); p.hall = true; G.hall.push({ name: p.name, role: p.role, h: p.h, tr: p.tr.slice(), to: G.season, team, ab: C.peak ? { ...C.peak(p) } : null, sp: p.sp || 0, ms: p.ms ? p.ms.name : '', ...c }); note(G, `${p.name}が殿堂入りしました。`); if (!team) G.newHall = [...(G.newHall || []), p.name]; else G.awayHall = [...(G.awayHall || []), [p.name, team]]; };
  const rem = C.remember; C.remember = (G, p, team, starter) => { enshrine(G, p, team); rem(G, p, team, starter); };
  C.part = (G, p) => { if (!p.car) return; init(G); G.alum = [...G.alum.filter(x => x.name !== p.name), { name: p.name, role: p.role, to: G.season, ...p.car }].sort((a, b) => b.hp - a.hp).slice(0, 60); };
  // 歴代ランキング。今の選手と退団した選手を合わせる
  C.ranking = (G, k, n = 10) => { init(G); const now = G.squad.filter(p => p.car).map(p => ({ name: p.name, role: p.role, now: true, ...p.car })); return [...now, ...G.alum.filter(a => !now.some(p => p.name === a.name))].filter(x => x[k] > 0).sort((a, b) => b[k] - a[k]).slice(0, n).map(x => ({ ...x, hall: G.hall.some(h => h.name === x.name) })); };
  C.records = G => { init(G); return G; };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
