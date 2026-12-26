// 特別試合: シーズン終了後に年1回、歴代の名選手をそろえた伝説チームに挑む。リーグ戦と通算記録には影響しない。
// G.sm: 進行中の特別試合 / G.leg: 挑戦の記録
((C, VB) => {
  const { clamp, skill, ovr, by } = C, N = 90; // 助っ人の背番号
  // 名前, 役割, 身長, [スパイク, ブロック, サーブ, レシーブ, トス], 個性, 異名。並びは先発7人と控え5人
  const OLD = [
    ['磯貝 まつり', 'S', 174, [48, 56, 66, 64, 84], ['brain'], '元汐見。指先ひとつで相手を惑わせた魔術師'],
    ['浦野 ともえ', 'OH', 178, [80, 62, 68, 78, 44], ['mood'], '元汐見。一声で会場の空気を変えた主将'],
    ['剣崎 とわこ', 'MB', 191, [72, 86, 58, 38, 30], ['read'], '10年連続でブロック王に輝いた「北の壁」'],
    ['鳳 さくや', 'OP', 187, [86, 70, 72, 48, 34], ['back'], '元帝都。後ろから打っても止まらない女王'],
    ['常磐 すず', 'OH', 182, [84, 66, 74, 66, 40], ['clutch'], '優勝を決める1点を、7度も決めた'],
    ['疾風 なぎ', 'MB', 184, [80, 74, 64, 44, 32], ['quick'], '目で追えないと言われた速攻の元祖'],
    ['千石 ふみ', 'L', 158, [20, 20, 42, 88, 58], ['dig'], '床に落ちるまで終わらない、と教えた守備の神様'],
    ['早乙女 りつこ', 'S', 180, [58, 66, 68, 60, 80], ['clutch'], '自らも打つ、攻めの司令塔'],
    ['雷電 みき', 'OH', 180, [78, 60, 88, 60, 38], ['ace'], 'サーブだけで1セットを終わらせた伝説を持つ'],
    ['巌 しのぶ', 'MB', 188, [70, 82, 60, 42, 32], ['iron'], '300試合連続で出場した鉄人'],
    ['朱雀 えれな', 'OP', 185, [82, 68, 70, 46, 34], ['moody'], '乗った日は誰にも止められない'],
    ['水無瀬 あや', 'L', 162, [20, 20, 40, 84, 62], ['mood'], '拾って笑う、コートの太陽']
  ];
  C.LEG = [
    { n: '思い出の一戦', d: '現役を離れて久しい伝説たち。まずは腕試し。', o: 73.5, pr: 40 },
    { n: '黄金時代', d: '全盛期の動きを取り戻した伝説たち。', o: 80, pr: 80 },
    { n: '史上最強', d: '歴代の名選手が最高の状態で待つ、究極の相手。', o: 85, pr: 150 }
  ];
  // エンドレスでは、勝つたびに次の相手が強くなる
  const legs = G => { if (!C.E) return C.LEG; const n = init(G).won[0] + 1; return [{ n: `伝説 第${n}戦`, d: '勝つたびに、伝説たちはさらに強くなって戻ってきます。', o: 71 + n * 2.5, pr: 30 + n * 10 }]; }; C.legs = legs;
  const AGAIN = 25, LOSE = 10;
  const worth = p => ovr(p) + C.spice(p) + (p.cap ? 2 : 0);
  const init = G => { C.records(G); return G.leg = G.leg || { y: 0, won: [0, 0, 0], log: [] }; }; C.legend = init;
  C.legOpen = (G, k) => k === 0 || init(G).won[k - 1] > 0;
  C.legReady = G => G.phase === 'season' && init(G).y !== G.season;
  // 殿堂の選手を、全盛期の能力で呼び戻す。能力を残していない古い記録は、役割の標準から作る
  const revive = h => { const b = OLD.find(o => o[1] === h.role), p = { name: h.name, role: h.role, h: h.h, tr: (h.tr || []).slice(), f: 0, st: {}, hof: 1 }; C.SK.forEach((k, i) => p[k] = h.ab ? h.ab[k] : b[3][i] - (C.WT[h.role][k] ? 4 : 0)); return p; };
  const level = (p, o) => { const d = o - ovr(p); Object.keys(C.WT[p.role]).forEach(k => p[k] = clamp(p[k] + d, 25, C.E ? 999 : 97)); return p; };
  const aid = h => { const p = revive(h); return level(p, ovr(p) + 6); }; // 助っ人は憧れの舞台で、全盛期以上の力を出す
  const here = (G, h) => G.squad.some(p => p.name === h.name); // エンドレスでは殿堂選手が現役でいる
  C.legHelpers = G => { init(G); return G.hall.map((h, i) => ({ i, p: aid(h) })).filter(x => !here(G, x.p)).sort((a, b) => ovr(b.p) - ovr(a.p)); };
  // 伝説チームの12人。殿堂入りした選手が、功績の大きい順に先発から入る
  C.legTeam = (G, k, help) => {
    init(G); const P = OLD.map(([name, role, h, a, tr, d]) => { const p = { name, role, h, tr, d, f: 0, st: {} }; C.SK.forEach((x, i) => p[x] = a[i]); return p; });
    for (const { h } of G.hall.map((h, i) => ({ h, i })).filter(x => x.i !== help && !here(G, x.h)).sort((a, b) => b.h.hp - a.h.hp)) { const s = P.findIndex(p => p.role === h.role && !p.hof); if (s >= 0) P[s] = { ...revive(h), d: `${h.from}〜${h.to}年目に活躍した、汐見の殿堂選手` }; }
    const base = P.map(p => ovr(p)), avg = base.reduce((a, b) => a + b, 0) / 12;
    return P.map((p, i) => ({ ...level(p, legs(G)[k].o + clamp((base[i] - avg) * .5, -2, 2)), n: i + 1, bm: { 1: 75, 8: 75 } }));
  };
  C.legStart = (G, k, help = -1) => {
    if (!C.legReady(G) || !legs(G)[k] || !C.legOpen(G, k)) return false; const own = C.ownTeam(G), h = G.hall[help]; let who = '';
    if (h) { // 助っ人は、役割の合う先発のうち総合力と個性の合計が一番低い選手と入れ替わる
      const p = { ...aid(h), n: N, c: 0, mo: 0, cap: '', bm: {} }, s = [0, 1, 2, 3, 4, 5, 6].filter(s => C.FIT[s][0] === p.role).sort((a, b) => worth(own.p[a]) - worth(own.p[b]))[0], out = own.p[s]; own.p[s] = p; if (p.role !== 'L') own.p.push(out);
      if (p.role === 'S') own.p.forEach(q => { q.bm = { ...q.bm, [N]: 70 }; }); else own.p.forEach(q => { if (q.role === 'S') p.bm[q.n] = 70; }); who = p.name;
    }
    G.leg.y = G.season; G.sm = { k, help: who }; G.M = VB.match(own, { name: '伝説のレジェンズ', short: '伝説', col: '#c9992b', num: '#1d1503', pants: '#3a2b08', w: { L: 3.4, Q: 2.8, R: 2.6, B: 2 }, serve: 'aim', p: C.legTeam(G, k, help) }, G.target, G.bo); C.offset(G.M); G.phase = 'match'; return true;
  };
  // 試合後。出場した一番若い選手が、伝説から技を学ぶ
  function done(G) {
    const M = G.M, { k, help } = G.sm, S = legs(G)[k], w = VB.winner(M) === 0, first = w && (C.E || !G.leg.won[k]); G.wake = []; G.tied = []; G.hurt = []; G.feat = []; G.earn = w ? first ? S.pr : AGAIN : LOSE; G.pt += G.earn; if (w) G.leg.won[k]++;
    G.leg.log = [...G.leg.log, { s: G.season, k, n: S.n, w, help, r: M.bo === 3 ? M.won.slice() : M.sc.slice() }].slice(-30);
    if (first) { G.feat.push(C.E ? `「${S.n}」に勝ちました。次はさらに強い伝説が待っています。` : `「${S.n}」を初めて制覇しました。${C.LEG[k + 1] ? `次の「${C.LEG[k + 1].n}」に挑めるようになりました。` : '伝説を超えたチームとして、歴史に名を残します。'}`); G.evlog = [...(G.evlog || []), { s: G.season, w: G.mi + 1, t: `特別試合「${S.n}」で伝説チームに勝ちました。` }].slice(-20); }
    const p = M.t[0].p.filter(q => Object.keys(q.st).length).map(q => by(G, q.n)).filter(Boolean).sort((a, b) => C.E ? ovr(a) - ovr(b) : a.age - b.age || b.pot - a.pot)[0];
    if (p && C.E && skill(p) > p.pot - 1) { p.bx = (p.bx || 0) + 3; G.feat.push(`伝説の選手から学び、${p.name}が限界突破に近づきました（出場3試合分）。`); }
    else if (p) { const x = Object.keys(C.WT[p.role]).sort((a, b) => C.WT[p.role][b] - C.WT[p.role][a])[0], up = w ? 3 : 2, was = p[x]; p[x] = Math.max(was, Math.min(C.E ? C.top(p) : 94, was + up)); p.pot = Math.max(p.pot, Math.min(C.E ? 999 : 94, Math.ceil(skill(p)))); if (p[x] > was) G.feat.push(`伝説の選手から学び、${p.name}の${{ atk: 'スパイク', blk: 'ブロック', srv: 'サーブ', rec: 'レシーブ', set: 'トス' }[x]}が${Math.round(p[x] - was) || 1}上がりました。`); }
  }
  const after = C.after, next = C.nextWeek, honor = C.honor;
  C.after = G => G.sm ? done(G) : after(G);
  C.nextWeek = G => { if (!G.sm) return next(G); G.M = null; G.sm = null; G.feat = []; G.phase = 'season'; };
  // 全盛期の能力を毎年覚えておく。衰えたあとに引退しても、殿堂には一番強かった年の姿が残る
  C.peak = p => { if (!p.pk || skill(p) > skill({ role: p.role, ...p.pk })) p.pk = Object.fromEntries(C.SK.map(k => [k, Math.round(p[k])])); return p.pk; };
  C.honor = (G, E) => { G.squad.forEach(C.peak); honor(G, E); };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
