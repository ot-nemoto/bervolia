// 特別な選手(作り込み24人)と、見送った候補が相手チームに入る仕組み。
((C, VB) => {
  const R = Math.random, { ri, clamp, ovr, skill } = C;
  // 名前, 役割, 年齢, 身長, [スパイク, ブロック, サーブ, レシーブ, トス], 将来性の目安, 個性, 紹介
  const SP = [
    ['久遠 朝陽', 'MB', 18, 192, [48, 60, 40, 24, 26], 88, ['quick'], 'バレー歴2年の元バスケットボール選手。粗削りだが、高さは国内屈指。'],
    ['神楽 昴', 'OH', 18, 179, [58, 46, 56, 52, 36], 90, ['clutch'], '高校全国大会の決勝で、最後の5点を1人で決めた。'],
    ['雨宮 雫', 'L', 18, 158, [20, 20, 32, 64, 46], 88, ['dig'], '雨で練習が休みの日も、体育館の壁を相手にレシーブを続けた。'],
    ['獅子堂 蘭', 'OP', 18, 186, [62, 52, 54, 30, 28], 87, ['moody'], '乗ったら止まらない。監督泣かせの大砲。'],
    ['真鶴 唯', 'S', 18, 175, [40, 48, 50, 48, 62], 88, ['brain'], '将棋の有段者。相手のブロックを数手先まで読む。'],
    ['天童 雛乃', 'OH', 18, 170, [54, 34, 60, 62, 42], 84, ['mood'], '小柄でも誰より声を出す。いるだけで練習が明るくなる。'],
    ['鬼塚 舞', 'MB', 19, 187, [54, 64, 46, 28, 28], 86, ['read'], '中学までは将来を期待されたゴールキーパー。'],
    ['星野原 美月', 'OH', 18, 183, [56, 50, 48, 44, 34], 91, ['nerv'], '10年に1人の逸材と騒がれるが、大舞台が苦手。'],
    ['嵯峨 蓮華', 'S', 19, 168, [36, 38, 58, 60, 64], 83, ['mood'], '実家は旅館。早起きと気配りなら誰にも負けない。'],
    ['九頭竜 岬', 'OP', 20, 184, [64, 54, 62, 36, 30], 84, ['back'], '後ろから助走した一撃は、体育館の空気を変える。'],
    ['鳴海 梨世', 'OH', 21, 176, [62, 48, 72, 56, 38], 82, ['ace'], 'サーブだけで全国に名を知られた大学生。'],
    ['御影 透花', 'L', 20, 163, [22, 22, 36, 68, 52], 86, ['clutch'], '追い込まれるほど拾う。静かな守護神。'],
    ['日向野 心', 'MB', 18, 183, [56, 54, 44, 34, 30], 85, ['quick'], '陸上短距離の県記録を持つ、速攻の申し子。'],
    ['大和田 雅', 'OH', 22, 185, [66, 60, 56, 50, 36], 83, ['slow'], '海外育ち。エンジンがかかるまでは誰よりものんびり。'],
    ['五十鈴 華', 'S', 22, 181, [54, 62, 58, 50, 66], 82, ['clutch'], '打って、止めて、上げる。長身の万能セッター。'],
    ['志摩 伊織', 'L', 23, 160, [20, 20, 34, 72, 50], 82, ['mood'], '試合前に全員の手を握って回るのが習慣。'],
    ['砂川 梓', 'OP', 23, 181, [70, 56, 64, 42, 32], 80, ['clutch'], 'ビーチバレーから転向。風のないコートは楽だと笑う。'],
    ['氷川 雪菜', 'MB', 24, 189, [62, 72, 52, 30, 28], 80, ['read'], '一度は引退して会社員に。仲間の誘いで戻ってきた。'],
    ['朝比奈 優希', 'OH', 25, 178, [70, 56, 60, 66, 42], 79, ['iron'], '大けがから2年かけて復帰した、不屈のアタッカー。'],
    ['葛城 恵', 'S', 27, 173, [44, 52, 64, 62, 76], 78, ['brain', 'clutch'], '優勝請負人。渡り歩いた3チームすべてを頂点に導いた。'],
    ['海道 成美', 'OP', 28, 188, [76, 66, 66, 44, 34], 77, ['back'], '海外リーグ帰りのベテラン。若手に惜しまず技を教える。'],
    ['東雲 楓', 'MB', 29, 186, [68, 76, 56, 38, 32], 76, ['mood'], '最後のチームを探している、元日本一のキャプテン。'],
    ['双葉 美千留', 'OH', 18, 174, [50, 38, 52, 58, 44], 86, ['slow'], '双子の姉は先にプロ入り。いつか対戦するのが夢。'],
    ['風見 美空', 'OH', 19, 180, [58, 50, 50, 46, 34], 87, ['back', 'moody'], '助走の長さは部内で一番。空中で止まって見える。']
  ];
  C.SPECIAL = SP; const story = p => p.sp ? SP[p.sp - 1][7] : ''; C.story = story;
  function build(G, k) {
    const [name, role, age, h, a, pot, tr] = SP[k], p = { n: 0, name, role, h, age, f: 0, st: {}, sp: k + 1, tr: tr.filter(t => VB.fits(role).includes(t)) };
    C.SK.forEach((x, i) => p[x] = clamp((a[i] || 60) + ri(-2, 2), 18, 94)); if (!p.tr.length) p.tr = ['mood'];
    p.pot = clamp(pot + ri(-7, 4), Math.ceil(skill(p)) + 1, 94); if (G.eq) { const gap = p.pot - skill(p); C.fitSum(G, p); p.pot = Math.round(skill(p) + clamp(gap, 6, 28)); } else if (C.E) { const X = Math.round(Math.max(-2, C.lv(G) * .8)); Object.keys(C.WT[role]).forEach(x => p[x] += X); p.pot += Math.max(0, X); } return p;
  }
  // 1周(エンドレス以外では1シーズン)に2〜3人。どの週に誰が現れるかを決めておく
  function plan(G) {
    const y = C.lap(G); if (G.spY === y) return; G.spY = y; G.spUsed = G.spUsed || []; if (C.E && G.spUsed.length >= SP.length) { const on = [...G.squad, ...G.cand, ...G.fa, ...G.teams.flatMap(t => t.p)].map(p => p.name); G.spUsed = SP.map((_, k) => k).filter(k => on.includes(SP[k][0])); } const left = SP.map((_, k) => k).filter(k => !G.spUsed.includes(k)), n = G.order.length, end = G.mi - G.mi % n + n - 2; G.spq = [];
    for (let i = ri(2, 3); i > 0 && left.length; i--) G.spq.push({ k: left.splice(ri(0, left.length - 1), 1)[0], w: ri(Math.min(G.mi, end), end) });
  }
  C.arrive = G => { plan(G); for (const x of G.spq.filter(x => x.w <= G.mi)) {
    const p = build(G, x.k); G.spUsed.push(x.k); Object.assign(p, { id: ++G.uid, kind: 'sp', lv: 1, left: 3, off: {} }); [...C.SK, 'pot'].forEach(k => p.off[k] = R() * 1.6 - .8); p.fee = C.askFee(G, p); G.cand.push(p); G.news.push(`スカウト班が特別な選手を見つけました。${p.name}（${p.age}歳、${p.h}cm）が候補に加わっています。`); }
    G.spq = G.spq.filter(x => x.w > G.mi); };

  // 見送った候補の行き先。今の力で、同じ役割の選手と比べる
  C.settle = (G, p) => {
    const L = G.teams.map((T, i) => { const s = C.worst(G, i, p.role); return { i, s, v: C.promise(p) - C.promise(T.p[s]) + (C.likes(i, p) ? 5 : 0) + (p.ms && p.ms.team === i + 1 ? 8 : 0) + R() * 4 }; }).filter(x => C.room(G.teams[x.i].p, p, G.teams[x.i].p[x.s]) && (!C.E || C.better(p, G.teams[x.i].p[x.s]))).sort((a, b) => b.v - a.v)[0];
    if (!L || (L.v <= 0 && !p.sp && !p.ms)) return ''; const q = { ...p, pass: G.season }; ['kind', 'lv', 'left', 'off'].forEach(k => delete q[k]); C.place(G, L.i, L.s, q); return VB.FOES[L.i].short;
  };
  C.leave = (G, L) => L.map(p => { const t = C.settle(G, p); if ((p.sp || p.ms) && t) G.news.push(`見送った${p.ms ? p.ms.name + 'の教え子、' : ''}${p.name}は、${t}に入団しました。いつか対戦する日が来そうです。`); return `${p.name}（${t || '国外や大学へ'}）`; });
  // 見送った選手が初めて先発になったら知らせる
  C.bloom = G => { const out = []; G.teams.forEach((T, i) => T.p.slice(0, 7).forEach(p => { if (p.pass && !p.star) { p.star = true; const y = G.season + 1 - p.pass; out.push(`${VB.FOES[i].short}：${y <= 1 ? '今季' : y + '年前に'}見送った${p.name}が、先発に定着`); } })); return out; };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
