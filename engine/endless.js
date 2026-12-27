// エンドレスモード: 年齢と引退がなく、リーグ戦の順位でランクが上下し続ける。
// C.E: エンドレスで動いているか(fresh と migrate が決める) / G.rk: ランク
((C, VB) => {
  const { clamp, skill, ovr, by } = C;
  const NAME = ['市民リーグ', '地区リーグ', '県リーグ', '地方リーグ', '全国リーグ', 'アジアリーグ', '世界リーグ'];
  C.rankName = rk => NAME[rk - 1] || `頂点リーグ${rk - 7}`;
  // ランクごとのリーグの特色。全チームの能力がその方向に寄る
  C.THEME = [['標準', '特に偏りのないリーグです。', {}], ['守備のリーグ', 'どのチームもよく拾います。強いサーブで崩しましょう。', { rec: 4, atk: -2 }], ['高さのリーグ', 'ブロックの強いチームがそろいます。攻撃を散らし、速攻を使いましょう。', { blk: 4, rec: -3 }], ['サーブのリーグ', '強いサーブが飛んできます。レシーブのよい選手が頼りです。', { srv: 5, blk: -2 }], ['強打のリーグ', '攻撃力の高いチームばかりです。ブロックと守備を固めましょう。', { atk: 4, rec: -3 }]];
  C.theme = G => C.THEME[(G.rk - 1) % C.THEME.length];
  // 画面の言葉。年齢は出さず、年は「期」に置き換える
  const W = [['毎年チームを作り替える', '何度もチームを作り替える'], ['国外や大学へ', '国外へ'], ['大学・社会人', '経験者'], ['高校生', '新人'], [/\d+〜\d+歳。/g, ''], [/（\d+歳、/g, '（'], [/（\d+歳）/g, ''],
    [/(\d+)〜(\d+)年目/g, '第$1〜$2期'], [/(\d+)年目/g, '第$1期'], [/(\d+)年(\d+)節/g, '第$1期$2節'], [/(\d+)年前/g, '$1期前'], [/年代(?!記)/g, 'タイプ'], ['オフシーズン', 'リーグの合間'], ['シーズン終了', 'リーグ終了'], ['1シーズン', '1リーグ'], ['シーズン', 'リーグ戦'], ['来年', '次のリーグ'], ['毎年', '毎期'], ['今年', '今期'], ['今季', '今期'], ['来季', '次期']];
  C.word = s => C.E ? W.reduce((a, [x, y]) => typeof x === 'string' ? a.split(x).join(y) : a.replace(x, y), s) : s;

  /* ---------- 能力の割り振り ---------- */
  // G.eq: 登場する選手の能力の合計が全員同じになるルール。配分は毎回ランダムで、入った後の差は特性でつく
  const SHAPE = { S: [50, 54, 60, 60, 76], OH: [72, 60, 60, 64, 44], MB: [70, 74, 60, 50, 46], OP: [74, 64, 64, 52, 46], L: [51, 51, 57, 79, 62] }; // 役割ごとの配分の傾向(合計300)
  const sum = p => C.SK.reduce((a, k) => a + p[k], 0), R = Math.random; C.sum = sum;
  C.total = G => 300 + (G.rk - 1) * 12;
  C.fitSum = (G, p) => { // 配分の形を保ったまま、合計を整数でぴったり合わせる
    const T = C.total(G), hi = Math.max(Math.floor(94), Math.ceil(T / 5) + 10), d = (T - sum(p)) / 5; C.SK.forEach(k => p[k] = clamp(Math.round(p[k] + d), 20, hi));
    for (let r = T - sum(p), g = 0; r && g < 5000; g++) { const k = C.SK[R() * 5 | 0], s = Math.sign(r); if (p[k] + s >= 20 && p[k] + s <= hi) { p[k] += s; r -= s; } } return p;
  };
  // tilt: 役割らしさの強さ / up: 監督が重視する能力
  C.deal = (G, p, tilt = 1, up = '') => { C.SK.forEach((k, i) => p[k] = 60 + (SHAPE[p.role][i] - 60) * tilt + (R() + R() + R() - 1.5) * 18 + (k === up ? 6 : 0)); return C.fitSum(G, p); };

  /* ---------- 伝授 ---------- */
  const TW = 2, fit = (a, b) => a !== b && (a.role === b.role || (C.hitter(a) && C.hitter(b)));
  C.teachCost = 20;
  C.pupils = (G, m) => G.squad.filter(p => fit(m, p) && C.legacy(G, m, p).t);
  C.teachers = G => G.squad.filter(m => !m.out && C.canGo(G, m.n) && C.pupils(G, m).length);
  C.teachWhy = G => G.tcY === G.season ? '伝授は1リーグに1回です。次のリーグでまた行えます。' : G.pt < C.teachCost ? `資金が${C.teachCost}必要です。` : '';
  C.teach = (G, a, b) => {
    const m = by(G, a), p = by(G, b); if (!C.E || !m || !p || C.teachWhy(G) || !C.teachers(G).includes(m) || !C.pupils(G, m).includes(p)) return ''; const L = C.legacy(G, m, p), t = C.legacyText(G, m, p); if (!C.setOut(G, m, 'teach', TW)) return '';
    G.tcY = G.season; G.pt -= C.teachCost; if (L.nerv) p.tr = p.tr.filter(x => x !== 'nerv'); p.tr.push(L.t);
    G.evlog = [...(G.evlog || []), { s: G.season, w: G.mi + 1, t: `${m.name}が${p.name}に${t}を伝授しました。` }].slice(-20); return `${p.name}が${m.name}から${t}を受け継ぎました`;
  };

  // 引退がなく全員が長く残るので、殿堂の基準は高くする
  const LINE = C.HALL; Object.defineProperty(C, 'HALL', { get: () => C.E ? 3000 : LINE });

  /* ---------- リーグの区切り ---------- */
  const honor = C.honor;
  C.honor = (G, E) => {
    honor(G, E); if (!C.E) return; E.rk = G.rk; E.mv = E.rank <= 2 ? 1 : E.rank >= G.teams.length && G.rk > 1 ? -1 : 0; G.rk += E.mv; G.rkMax = Math.max(G.rkMax || 1, G.rk); G.hist[G.hist.length - 1].rk = E.rk; E.named = [];
    if (E.mv) G.evlog = [...(G.evlog || []), { s: G.season, w: G.mi + 1, t: `${C.rankName(G.rk)}に${E.mv > 0 ? '昇格' : '降格'}しました。` }].slice(-20);
    // 現役のまま殿堂入りする。記録は毎期、最新の成績に更新する
    for (const p of G.squad) if (p.car && p.car.hp >= C.HALL) { const i = G.hall.findIndex(h => h.name === p.name), h = { name: p.name, role: p.role, h: p.h, tr: p.tr.slice(), to: G.season, team: 0, ab: { ...C.peak(p) }, sp: p.sp || 0, ms: '', ...p.car }; if (i >= 0) G.hall[i] = h; else { G.hall.push(h); E.named.push(p.name); } }
  };
  // 相手7チームを新しいランクの強さに合わせる。年齢による入れ替わりの代わり
  C.rescale = (G, T) => { if (C.mold) return T.p.forEach(p => { delete p.hurt; }); if (G.eq) return T.p.forEach(p => { delete p.hurt; const s = skill(p); C.fitSum(G, p); p.pot = Math.max(Math.ceil(skill(p)), Math.round(p.pot + skill(p) - s)); }); const d = T.base + C.lv(G) - T.p.slice(0, 7).reduce((a, p) => a + ovr(p), 0) / 7; T.p.forEach(p => { delete p.hurt; const x = d * (.85 + Math.random() * .3); Object.keys(C.WT[p.role]).forEach(k => p[k] = clamp(p[k] + x, 20, 94)); p.pot = Math.max(p.pot + Math.max(0, x), Math.ceil(skill(p))); }); };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
