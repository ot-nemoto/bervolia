// クラブ運営：選手の成長・スカウト・リーグ戦。画面に依存しない。Gはそのまま保存できるJSON。
const CLUB = ((VB) => {
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[R() * a.length | 0];
  const SK = ['atk', 'blk', 'srv', 'rec', 'set'];
  const WT = { S: { set: .5, rec: .15, srv: .15, blk: .1, atk: .1 }, OH: { atk: .4, rec: .3, srv: .15, blk: .15 }, MB: { blk: .45, atk: .35, srv: .2 }, OP: { atk: .5, blk: .25, srv: .25 }, L: { rec: .85, set: .15 } };
  // skill: 能力値だけの総合力(成長の計算用) / lift: 身長の上乗せ / ovr: 画面と編成に使う総合力
  const skill = p => Object.entries(WT[p.role]).reduce((a, [k, w]) => a + p[k] * w, 0), lift = p => Object.entries(WT[p.role]).reduce((a, [k, w]) => a + VB.tall(p, k) * w, 0), ovr = p => skill(p) + lift(p) - (p.nw || 0) * .4; // nw: 新しい役割に慣れるまでの残り試合数
  const top = p => p.pot > 94 ? p.pot + 8 : 96; // 能力値の上限。限界突破で上限の伸びた選手だけ高くなる
  const grade = v => v >= 82 ? 'S' : v >= 76 ? 'A' : v >= 70 ? 'B' : 'C';
  const gradeOf = p => api.E ? String(Math.round(p.pot + lift(p))) : grade(p.pot + lift(p)); // 将来性も身長込み
  const AGE = { 1: [25, 75], 4: [24, 80], 10: [26, 70], 9: [27, 72], 7: [30, 66], 12: [21, 77], 2: [28, 78], 8: [29, 64], 14: [20, 83], 15: [19, 82], 11: [20, 74], 5: [19, 78] };
  const member = q => { const a = AGE[q.n] || [22, 72], p = { ...q, st: {}, f: 0, age: a[0], pot: Math.max(a[1], Math.ceil(skill(q))), c: 0 }; p.fo = recommend(p); return p; };
  const rollTrait = (role, not = []) => pick(VB.fits(role).filter(t => !not.includes(t) && !(not.includes('clutch') && t === 'nerv') && !(not.includes('nerv') && t === 'clutch')));
  // 役割に効く能力のうち、伸びる余地が大きいものを勧める
  function recommend(p) { if ((p.c || 0) > .4) return 'rest'; return Object.entries(WT[p.role]).map(([k, w]) => [k, w * (top(p) + 1 - p[k])]).sort((a, b) => b[1] - a[1])[0][0]; }

  const FIT = [['S'], ['OH', 'OP'], ['MB'], ['OP', 'OH'], ['OH', 'OP'], ['MB'], ['L']];
  const by = (G, n) => G.squad.find(p => p.n === n);
  const setter = G => by(G, G.line && G.line[0]), hitter = p => p.role !== 'S' && p.role !== 'L';
  const tie = (G, p, s) => s === 6 ? 0 : p.role === 'S' ? 2 * avg(G.squad.filter(h => hitter(h) && !h.out).map(h => ovr(h) - 55 > 0 ? VB.bond(p, h) : 0)) : hitter(p) && setter(G) ? .4 * VB.bond(setter(G), p) : 0, avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  // おすすめの先発を選ぶときの、個性の値打ち(総合力に換算)
  const SP = { mood: 6, clutch: 4, nerv: -3, slow: 0, moody: 0, hard: 0, late: 0, iron: 1 }, spice = p => (p.tr || []).reduce((a, t) => a + (SP[t] === undefined ? 2.5 : SP[t]), 0);
  const slotVal = (p, s, G) => (G ? tie(G, p, s) : 0) + spice(p) + ovr(p) - (p.role === FIT[s][0] ? 0 : 4) - (p.c || 0) * 12;
  function autoLine(G) { const L = G.line = []; for (const s of [0, 1, 4, 3, 2, 5, 6]) { const c = G.squad.filter(p => !p.out && FIT[s].includes(p.role) && !L.includes(p.n)).sort((a, b) => slotVal(b, s, G) - slotVal(a, s, G))[0]; L[s] = c.n; } G.line = L; }
  function setLine(G, s, n) { if (by(G, n).out || !FIT[s].includes(by(G, n).role)) return false; const o = G.line.indexOf(n); if (o >= 0) { if (!FIT[o].includes(by(G, G.line[s]).role)) return false; G.line[o] = G.line[s]; } G.line[s] = n; return true; }
  const capType = p => p.age >= 26 ? 'vet' : 'young', capText = p => capType(p) === 'vet' ? '経験型：連続失点しても崩れにくい' : '勢い型：連続得点でさらに乗る';
  const ownTeam = G => ({ ...VB.OWN, guard: co(G, 'guard'), run: co(G, 'run'), tire: co(G, 'tire', 0), p: [...G.line.map(n => by(G, n)), ...G.squad.filter(p => !p.out && !G.line.includes(p.n) && p.role !== 'L')].map(p => ({ ...p, cap: p.n === G.cap ? capType(p) : '' })).map(raw) }), raw = q => { if (q.nw) { SK.forEach(k => q[k] -= q.nw * .4); delete q.nw; } return q; }; // 慣れの分は、試合の能力から直接引く
  // 離脱(けが hurt / 合宿 camp)。残りで試合ができる場合だけ離脱させる。w: あと何週か
  const canGo = (G, n) => legal(G.squad.filter(p => !p.out && p.n !== n));
  function setOut(G, p, k, w) { if (p.out || !canGo(G, p.n)) return false; p.out = { k, w }; const s = G.line.indexOf(p.n);
    if (s >= 0) { const c = G.squad.filter(q => !q.out && FIT[s].includes(q.role) && !G.line.includes(q.n)).sort((a, b) => slotVal(b, s) - slotVal(a, s))[0]; if (c) G.line[s] = c.n; else autoLine(G); } return true; }
  function comeBack(G, p) { if (p.out.k === 'camp') { p[p.out.up] = Math.max(p[p.out.up], Math.min(top(p), p[p.out.up] + 5)); G.news.push(`${p.name}が合宿から戻り、${{ atk: 'スパイク', blk: 'ブロック', srv: 'サーブ', rec: 'レシーブ', set: 'トス' }[p.out.up]}が5上がりました。`); } else G.news.push(p.out.k === 'teach' ? `${p.name}が伝授を終えて、チームに戻りました。` : `${p.name}がけがから復帰しました。`); delete p.out; }
  // 相手は名簿(G.teams)の選手 + 組織力(節が進むほど上がる)。連係は bd に1つだけ持つ
  const rounds = G => G.order.length, org = G => .6 + G.mi * 2 / (rounds(G) - 1) + (G.bo === 3 ? .8 : 0);
  const foeTeam = (G, i) => { const up = org(G), th = api.E ? api.theme(G)[2] : {}, T = G.teams[i], s = T.p[0].n; return { ...VB.FOES[i], note: api.note(G, i), p: T.p.map(p => { const q = { ...p, f: 0, st: {}, bm: { [s]: p.bd } }; raw(q); SK.forEach(k => q[k] = Math.min(96 + api.over(G), q[k] + up + (th[k] || 0))); return q; }) }; };
  const foeId = G => G.order[G.mi];
  // エンドレスの高いランクでは、両チームから同じだけ引いて計算する
  const offset = M => { if (api.E) { const L = [...M.t[0].p.slice(0, 7), ...M.t[1].p.slice(0, 7)]; M.off = Math.max(0, L.reduce((a, p) => a + ovr(p), 0) / 14 - 74); } };
  function newMatch(G) { const o = ownTeam(G), M = VB.match(o, foeTeam(G, foeId(G)), G.target, G.bo); offset(M); M.t[0].p.forEach((p, i) => p.f = (o.p[i].c || 0) * .6); return M; }

  // セット間の先発変更。M.line は M.t[0].p の番号の並び(リベロは固定)
  function setMid(M, s, i) { const P = M.t[0].p, o = M.line.indexOf(i); if (!FIT[s].includes(P[i].role)) return false; if (o >= 0) { if (!FIT[o].includes(P[M.line[s]].role)) return false; M.line[o] = M.line[s]; } M.line[s] = i; return true; }
  function autoMid(M) { const P = M.t[0].p, L = []; for (const s of [0, 1, 4, 3, 2, 5]) { const v = i => (ovr(P[i]) + spice(P[i])) * (1 - P[i].f * .3) - (P[i].role === FIT[s][0] ? 0 : 4); L[s] = P.map((p, i) => i).filter(i => i !== 6 && FIT[s].includes(P[i].role) && !L.includes(i)).sort((a, b) => v(b) - v(a))[0]; } M.line = L; }

  /* 育成 */
  const ageF = p => api.E ? (VB.has(p, 'late') ? 1.15 : p.age <= 23 ? 1.2 : p.age <= 28 ? 1 : .85) : VB.has(p, 'late') ? (p.age <= 21 ? 1.1 : p.age <= 29 ? 1.3 : .5) : ageB(p.age), ageB = a => a <= 21 ? 1.5 : a <= 25 ? 1 : a <= 29 ? .5 : .15;
  function train(G) {
    if (G.trained) return; G.trained = true; G.gain = {}; const rv = G.riv ? [G.riv.a, G.riv.b] : [];
    for (const p of G.squad) {
      if (p.out) { p.c = Math.max(0, p.c - .3); continue; }
      if (p.fo === 'rest') { p.c = Math.max(0, p.c - .4); continue; }
      const g = Math.min(top(p) - p[p.fo], 1.8 * 5 / rounds(G) * co(G, 'train') * (p.age <= 23 ? co(G, 'young') : 1) * ageF(p) * (VB.has(p, 'hard') ? 1.35 : VB.has(p, 'nerv') ? 1.2 : 1) * clamp((p.pot - skill(p)) / 12, .03, 1.2) * (.7 + R() * .6) * (p.pl ? 1.25 : 1) * (rv.includes(p.n) ? 1.35 : 1) * (api.taught(G, p) ? 1.15 : 1) * (1 - p.c * .4));
      if (g >= .05) { p[p.fo] += g; G.gain[p.n] = [p.fo, g]; } if (p.c > .5 && R() < .08 && setOut(G, p, 'hurt', 1)) G.news.push(`${p.name}が疲れた体で無理をして足を痛め、今週は欠場です。`); p.c = Math.max(0, p.c - .12);
    }
  }

  /* スカウト */
  const SEI = '相沢 有村 石黒 上原 江口 大西 片桐 川瀬 北川 倉田 桑原 小松 坂井 沢口 椎名 杉本 瀬戸 高見 千葉 津田 長峰 西野 野口 浜田 平野 福永 星川 牧野 松岡 水谷 宮原 村瀬 望月 矢野 吉岡 和田'.split(' ');
  const MEI = 'あおい あかね いろは うみ えま かすみ かんな きこ ことね さき さやか しずく すず ちさと つむぎ なお なぎさ のの はるか ひかり ふうか ほのか まこと まなみ みづき みのり めい ももか ゆずは りお りこ れいな わか'.split(' ');
  const KIND = { young: { n: '高校生', d: '18歳。今は未熟だが大きく伸びる', age: [18, 18], o: [45, 56], up: [14, 34], cost: 10 }, univ: { n: '大学・社会人', d: '21〜24歳。ほどよい実力と伸びしろ', age: [21, 24], o: [56, 66], up: [4, 18], cost: 10 }, pro: { n: '即戦力', d: '26〜31歳。すぐ活躍するが高額', age: [26, 31], o: [67, 77], up: [0, 4], cost: 15 } };
  const HT = { S: [166, 180], OH: [170, 185], MB: [178, 192], OP: [174, 188], L: [155, 168] };
  function make(G, kind, role, at) { // at: {o:能力の目標, age, up} で細かく指定
    const K = KIND[kind], used = [...G.squad, ...G.cand, ...(G.fa || []), ...(G.teams || []).flatMap(t => t.p), ...(G.hall || []), ...(G.alum || []), ...(G.old || [])].map(p => p.name), X = api.over(G), tgt = at ? at.o : ri(...K.o) + (api.E ? Math.round(Math.max(-2, api.lv(G) * .8)) : 0); let name; do name = pick(SEI) + ' ' + pick(MEI); while (used.includes(name));
    const p = { n: 0, name, role, h: ri(...HT[role]), f: 0, st: {}, c: 0, age: at ? at.age : ri(...K.age) };
    SK.forEach(k => p[k] = WT[role][k] ? tgt + ri(-8, 8) : ri(25, 42)); const d = tgt - skill(p); Object.keys(WT[role]).forEach(k => p[k] = clamp(Math.round(p[k] + d), 25, 94 + X));
    p.pot = Math.min(94 + X, Math.round(skill(p) + (at ? at.up : ri(...K.up)))); p.tr = [rollTrait(role)]; if (G.eq) { if (api.mold) { api.mold(G, p, kind, role); p.tr = [rollTrait(role)]; } else api.deal(G, p, { young: .85, univ: 1, pro: 1.3 }[kind]); p.pot = Math.round(skill(p) + (at ? at.up : ri(...{ young: [12, 26], univ: [7, 16], pro: [3, 8] }[kind]))); } p.fo = recommend(p); return p;
  }
  // 監督タイプの係数(coach.js)。未選択なら標準値
  const co = (G, k, d = 1) => { const c = api.CO && api.CO[G.co]; return c && c[k] !== undefined ? c[k] : d; };
  // 市場価値と年俸。どちらも総合力(身長込み)で決まる
  const TV = { mood: 1.4, clutch: 1.25, moody: 1, late: 1.1, hard: 1.1, iron: 1.05, slow: 1, nerv: .85 }; // 個性の値打ち。書いていないもの(専門的な個性)は1.2倍
  const val = p => (Math.max(1, ovr(p) - 45) ** 1.25 + Math.max(0, p.pot - skill(p)) * .6) * (api.E ? (p.age >= 29 ? .85 : 1) : p.age >= 32 ? .4 : p.age >= 30 ? .7 : 1) * (p.bye ? .5 : 1) * (p.tr || []).reduce((a, t) => a * (TV[t] || 1.2), 1);
  // エンドレスでは総合78から先は直線で上がる(際限なく高騰するのを防ぐ)
  const salary = p => { const o = ovr(p), m = api.E ? Math.min(o, 78) : o; return Math.max(2, Math.round(2.5 * 1.08 ** (m - 52) + (o - m) * 1.3)); };
  const cap = G => (api.E ? api.capE(G.rk, G.eq) : Math.min(170, 115 + (G.season - 1) * 11)) + co(G, 'cap', 0), payroll = G => G.squad.reduce((a, p) => a + p.sal, 0);
  // 獲得できない理由。out: 引き換えに出す選手
  const block = (G, fee, sal, out) => G.squad.length - (out ? 1 : 0) >= MAX ? '人数が上限' : payroll(G) - (out ? out.sal : 0) + sal > cap(G) ? '年俸枠が足りない' : G.pt < fee ? '資金が足りない' : '';
  const askFee = (G, p) => Math.max(10, Math.round(co(G, 'buy') * (val(p) + R() * 10 - 5) / 5) * 5);
  function search(G, kind, role, quiet) { // quiet: あふれた候補を他チームへ送らない
    const K = KIND[kind]; if (G.searched || G.pt < K.cost) return false; G.pt -= K.cost; G.searched = true;
    for (let i = 0; i < 3; i++) { const p = make(G, kind, role); p.id = ++G.uid; p.kind = kind; p.lv = 0; p.left = 3; p.off = {}; [...SK, 'pot'].forEach(k => p.off[k] = R() * 1.6 - .8);
      p.fee = askFee(G, p); G.cand.push(p); }
    const over = G.cand.slice().sort((a, b) => !!(a.sp || a.ms) - !!(b.sp || b.ms) || a.id - b.id).slice(0, Math.max(0, G.cand.length - 9)); G.cand = G.cand.filter(p => !over.includes(p)); if (!quiet && over.length) G.lost = [...G.lost, ...api.leave(G, over)]; return true;
  }
  // イベント用: 将来性の高い高校生を1人、候補に加える
  function tip(G) { const role = pick(['S', 'OH', 'OH', 'MB', 'OP', 'L']), o = { p: G.pt, s: G.searched, n: G.cand.slice() }; G.pt = 99; G.searched = false; search(G, 'young', role, true); const p = G.cand[G.cand.length - 1]; G.pt = o.p; G.searched = o.s; G.cand = [...o.n, p]; p.pot = Math.max(p.pot, ri(78, 88)); p.lv = 1; return p; }
  const UNC = [9, 4, 0];
  const seen = (p, k) => { const u = UNC[p.lv], m = p[k] + p.off[k] * u; return u ? [Math.round(m - u), Math.round(m + u)] : [Math.round(p[k])]; };
  const seenPot = p => p.lv === 0 ? '不明' : p.lv === 1 ? (api.E ? Math.round(p.pot + lift(p) + p.off.pot * 6) : grade(p.pot + lift(p) + p.off.pot * 6)) + 'くらい' : gradeOf(p);
  function inspect(G, id) { const p = G.cand.find(x => x.id === id); if (!p || p.lv > 1 || G.pt < 5) return false; G.pt -= 5; p.lv++; return true; }
  const MAX = 14;
  function sign(G, id) { const p = G.cand.find(x => x.id === id); if (!p || block(G, p.fee, salary(p))) return null; G.pt -= p.fee; G.cand = G.cand.filter(x => x !== p); join(G, p); return p; }
  function join(G, p) { let n = 3; while (by(G, n)) n++; const q = { ...p, n, f: 0, c: 0, mo: 0, st: {}, bm: {}, since: G.season, sal: salary(p) }; ['id', 'kind', 'lv', 'left', 'off', 'fee', 'bd', 'ex', 'pl', 'out', 'xp', 'pass', 'star', 'hurt', 'heir', 'yr', 'ypt', 'bx', 'raw', 'seen'].forEach(k => delete q[k]); q.fo = recommend(q); G.squad.push(q); return q; }
  const legal = S => { const c = r => S.filter(p => r.includes(p.role)).length; return c(['S']) >= 1 && c(['MB']) >= 2 && c(['L']) >= 1 && c(['OH', 'OP']) >= 3; };
  // 先発に欠けや役割違いがあれば組み直す(背番号は新入団選手に再利用されるため、役割も確かめる)
  const fixLine = G => { if (!G.line.every((n, s) => { const p = by(G, n); return p && !p.out && FIT[s].includes(p.role); })) autoLine(G); };
  const canLeave = (G, n) => { const S = G.squad.filter(p => p.n !== n); return legal(S.filter(p => !p.out)) && S.length >= 8; };
  function release(G, n) { if (!canLeave(G, n)) return false; drop(G, n); fixLine(G); return true; }
  // 名簿から外す。先発の埋め直しは呼び出し側で行う
  function drop(G, n) { api.part(G, by(G, n)); if (G.cap === n) G.cap = 0; if (G.prom === n) G.prom = 0; if (G.riv && [G.riv.a, G.riv.b].includes(n)) G.riv = null; if (G.offer && G.offer.n === n) G.offer = null; G.squad = G.squad.filter(p => p.n !== n); G.squad.forEach(p => { delete p.bm[n]; if (p.heir === n) delete p.heir; }); }

  /* リーグ戦: 6チーム総当たり。id 0=自チーム, i+1=FOES[i] */
  const power = (G, i) => { const T = foeTeam(G, i).p; return T.reduce((a, p) => a + ovr(p), 0) / T.length; };
  // 1試合の記録 [チームA, チームB, 得点A, 得点B, セットA, セットB]。旧データはセットなし
  const setsOf = x => x.length > 4 ? [x[4], x[5]] : x[2] > x[3] ? [1, 0] : [0, 1], wonA = x => { const s = setsOf(x); return s[0] > s[1]; };
  const total = M => M.sets && M.sets.length ? M.sets.reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]) : M.sc;
  function record(G, r, sc, won) {
    const a = G.order.slice().reverse(), b = a.map((_, i) => a[(i - r + a.length) % a.length]), n = a.length, out = [[0, b[n - 1] + 1, sc[0], sc[1], ...(won || [])]];
    for (let i = 0; i < (n - 1) / 2; i++) { const x = b[i], y = b[n - 2 - i]; const w = R() < 1 / (1 + Math.exp((power(G, y) - power(G, x)) / 3)), bo = won && G.bo === 3, full = bo && R() < .4, A = [0, 0], q = (i, t) => { A[i] += t; A[1 - i] += ri(Math.round(t * .6), t - 2); }, W = w ? 0 : 1;
      q(W, 25); if (bo) q(W, full ? 15 : 25); if (full) q(1 - W, 25); const a2 = bo ? 2 : 1, b2 = full ? 1 : 0; out.push([x + 1, y + 1, ...A, w ? a2 : b2, w ? b2 : a2]); }
    G.rounds[r] = out;
  }
  function table(G) { const T = [0, ...G.teams.map((_, i) => i + 1)].map(id => ({ id, name: id ? VB.FOES[id - 1].name : VB.OWN.name, w: 0, l: 0, s: 0, d: 0 }));
    G.rounds.forEach(r => r.forEach(z => { const [a, b, x, y] = z, k = setsOf(z), v = wonA(z); T[a].s += k[0] - k[1]; T[b].s += k[1] - k[0]; T[a].d += x - y; T[b].d += y - x; T[v ? a : b].w++; T[v ? b : a].l++; })); return T.sort((a, b) => b.w - a.w || b.s - a.s || b.d - a.d || a.id - b.id); }
  function after(G) { // 試合直後
    const M = G.M, w = VB.winner(M) === 0; G.wake = []; record(G, G.mi, total(M), M.sets && M.sets.length ? M.won : null); G.earn = pay(G, w); G.pt += G.earn;
    G.squad.forEach(p => { const q = M.t[0].p.find(x => x.n === p.n), played = q && (G.line.includes(p.n) || Object.keys(q.st).length); p.pl = !!played; if (played) { p.xp = (p.xp || 0) + 1; if (p.xp >= 4 && p.tr.length < 2 && R() < .05) { const t = rollTrait(p.role, [...p.tr, 'nerv', 'moody', 'slow']); p.tr.push(t); G.wake.push([p.name, t]); } } if (q) p.c = clamp(played ? q.f * (M.bo === 3 ? .7 : .9) : p.c - .15, 0, 1); });
    api.tally(G, M, w);
    // 一緒に試合に出たセッターと攻撃役の連係が育つ
    G.tied = []; for (const s of G.squad) if (s.role === 'S' && s.pl) for (const h of G.squad) if (hitter(h) && h.pl) { const o = h.bm[s.n] || 0; h.bm[s.n] = Math.min(100, o + (3 + (100 - o) * .15) * (rounds(G) > 5 ? .8 : 1) * co(G, 'bond')); if (o < 70 && h.bm[s.n] >= 70) G.tied.push([s.name, h.name]); }
    G.teams.forEach(T => T.p.forEach(p => p.bd = Math.min(90, p.bd + 4)));
    // 約束・活躍・けが
    G.hurt = []; const over = payroll(G) - cap(G); if (over > 0) { const t = Math.min(G.pt, over * 3); G.pt -= t; G.earn -= t; G.hurt.push(`年俸枠を${over}超えているため、資金から${t}引かれました。`); if (t < over * 3) { G.squad.forEach(p => p.mo = Math.max(-3, (p.mo || 0) - 1)); G.hurt.push('資金が尽きて給料が遅れ、全員の調子が下がりました。'); } } const top = M.t[0].p.slice().sort((a, b) => (b.st.pt || 0) - (a.st.pt || 0))[0], md = (p, v) => p.mo = clamp((p.mo || 0) + v, -3, 3);
    if (G.prom && by(G, G.prom)) { const p = by(G, G.prom), kept = p.pl; md(p, kept ? 1 : -3); G.hurt.push(kept ? `約束どおり起用された${p.name}の調子が上がりました。` : `${p.name}は約束を守ってもらえず、ひどく落ち込んでいます。`); } G.prom = 0;
    if (w && by(G, top.n)) md(by(G, top.n), 1);
    if (w) for (let i = 0; i < co(G, 'cheer', 0); i++) md(pick(G.squad.filter(p => !p.out)), 1);
    for (const p of G.squad) if (p.pl && !p.out && R() < (.014 + Math.max(0, p.c - .15) * .07) * (VB.has(p, 'iron') ? .4 : 1)) { const n = R() < .55 ? 1 : R() < .7 ? 2 : 3; if (setOut(G, p, 'hurt', n + 1)) { G.hurt.push(`${p.name}が試合で足首を痛めました。${n}週間の離脱です。`); break; } }
  }
  const roll = G => { if (api.roll) api.roll(G); }; // events.js が登録する
  const PRIZE = [80, 60, 45, 35, 30, 25, 20, 15];
  const pay = (G, w) => api.E ? Math.round((w ? 18 : 11) * rich(G)) : rounds(G) > 5 ? (w ? 18 : 11) : w ? 24 : 15, rich = G => api.E ? 1 + (G.rk - 1) * .12 : 1; // 1試合の収入。試合数が増えた分、1回あたりは少なめ
  function nextWeek(G) { G.M = null; G.news = []; G.hurt = []; G.ev = null; G.squad.forEach(p => { if (p.out && --p.out.w <= 0) comeBack(G, p); if (p.mo && R() < .55) p.mo -= Math.sign(p.mo); }); if (G.riv && --G.riv.left <= 0) G.riv = null; G.trained = G.searched = false; G.gain = {}; G.cand.forEach(p => p.left--); G.lost = api.leave(G, G.cand.filter(p => p.left <= 0)); G.cand = G.cand.filter(p => p.left > 0);
    if (G.mi < rounds(G) - 1) { G.mi++; G.phase = 'prep'; api.week(G); roll(G); return; } endSeason(G); }
  function endSeason(G) {
    const rank = table(G).findIndex(t => t.id === 0) + 1, E = { rank, prize: Math.round(PRIZE[rank - 1] * rich(G)), out: [], join: [], down: [] }; G.pt += E.prize; G.hist.push({ s: G.season, rank, n: rounds(G), w: G.rounds.filter(r => wonA(r[0])).length });
    api.honor(G, E); G.newHall = []; G.awayHall = []; E.heir = api.inherit(G); G.riv = null; for (const p of G.squad.slice()) { if (p.out) comeBack(G, p); p.mo = 0; p.c = 0; if (api.E) continue; p.age++; if (p.bye) { api.remember(G, p, 0); E.out.push(`${p.name}（${p.age}歳）`); drop(G, p.n); continue; }
      const old = VB.has(p, 'late') ? 34 : 31; if (p.age >= old) { const d = p.age - old + 2; ['atk', 'blk', 'srv'].forEach(k => p[k] = Math.max(25, p[k] - d * (.5 + R() * .5))); E.down.push(p.name); } }
    const need = [['S', 1], ['OH', 2], ['MB', 2], ['OP', 1], ['L', 1]]; for (const [r, n] of need) while (G.squad.filter(p => p.role === r).length < n) E.join.push(join(G, make(G, 'young', r)).name);
    // 人数が減ったら、足りない役割の若手を下部組織から昇格させて10人にする
    const lack = r => ({ S: 2, OH: 3, MB: 3, OP: 2, L: 2 })[r] - G.squad.filter(p => p.role === r).length; while (G.squad.length < 10) E.join.push(join(G, make(G, 'young', Object.keys(WT).sort((a, b) => lack(b) - lack(a))[0])).name);
    fixLine(G);
    const s0 = payroll(G); E.raise = []; G.squad.forEach(p => { const v = salary(p); if (Math.abs(v - p.sal) >= 2) E.raise.push([p.name, p.sal, v]); p.sal = v; }); E.sal = [s0, payroll(G)]; E.moves = api.offseason(G); E.moves.unshift(...api.bloom(G)); E.hall = G.newHall; E.away = G.awayHall; G.end = E; G.phase = 'season';
  }
  const shuffle = a => a.map(x => [R(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  function newSeason(G) { G.season++; api.expand(G); G.mi = 0; G.rounds = []; G.order = [...shuffle(G.teams.map((_, i) => i).filter(i => i !== 2)), 2]; G.phase = 'prep'; G.end = null; G.news = []; api.week(G); roll(G); }
  function fresh(mode) { api.E = mode === 'endless'; const G = { v: 2, ...(api.E ? { mode, rk: 1, rkMax: 1, eq: 1 } : {}), full: true, co: '', phase: 'prep', season: 1, mi: 0, order: [0, 3, 5, 1, 6, 4, 2], rounds: [], hist: [], squad: VB.OWN.p.map(VB.mk).map(member), line: null, pt: 60, cand: [], uid: 0, trained: false, searched: false, gain: {}, lost: [], wake: [], news: [], hurt: [], ev: null, evlog: [], evold: [], cap: 0, riv: null, prom: 0, tab: 'game', target: 25, bo: 3, tac: { serve: 'safe', attack: 'bal', block: 'read' }, M: null, sp: 1, auto: false }; if (G.eq) G.squad.forEach(p => { const gap = p.pot - skill(p); api.deal(G, p); p.pot = Math.round(skill(p) + Math.max(4, gap)); p.fo = recommend(p); }); api.setup(G); autoLine(G); roll(G); return G; }
  function migrate(o) { // 旧版(3試合大会)の保存データを引き継ぐ
    if (!o) return null; api.E = o.mode === 'endless';
    // 個性がなかった版のデータには、ここで個性を付ける
    const fill = p => { if (!p.tr || !p.tr.length) p.tr = VB.BORN[p.name] ? [VB.BORN[p.name]] : [rollTrait(p.role)]; };
    if (!o.bo) o.bo = 3; if (o.M && !o.M.bo) Object.assign(o.M, { bo: 1, base: o.M.target, sets: [], won: [0, 0], setOver: false, line: o.M.t[0].slots.slice(), srv1: 0 }); // 途中の試合は1セット勝負のまま
    if (o.v === 2) { if (!o.teams) api.setup(o, 5); api.fill(o); o.co = o.co || ''; o.squad.forEach(fill); o.cand.forEach(fill); if (o.M) { o.M.t[0].p.forEach(p => { const q = by(o, p.n); p.tr = q ? q.tr.slice() : p.tr || []; }); o.M.t[1].p.forEach(p => { if (!p.tr) p.tr = VB.BORN[p.name] ? [VB.BORN[p.name]] : []; }); } o.wake = o.wake || []; if (o.cap === undefined) { Object.assign(o, { news: [], hurt: [], ev: null, evlog: [], evold: [], cap: 0, riv: null, prom: 0 }); if (o.phase === 'prep') roll(o); } return o; } if (o.v !== 1) return null;
    const G = { ...fresh(), order: [0, 1, 2, 3, 4], mi: o.mi, target: o.target, tac: o.tac, sp: o.sp, M: o.M, phase: o.phase, squad: o.own.p.map(member) }; api.setup(G, 5); api.fill(G); G.line = G.squad.slice(0, 7).map(p => p.n);
    o.res.forEach((r, i) => { if (i < o.mi) record(G, i, r.s); }); if (o.phase === 'result') after(G); if (o.phase !== 'prep') G.ev = null; return G;
  }
  const api = { E: false, top, offset, askFee, spice, pay, rounds, co, fixLine, val, salary, cap, payroll, block, make, join, drop, canLeave, setter, hitter, ageF, ri, clamp, org, skill, lift, gradeOf, capText, canGo, setOut, tip, setMid, autoMid, wonA, setsOf, SK, WT, KIND, FIT, MAX, ovr, grade, recommend, by, autoLine, setLine, ownTeam, foeTeam, foeId, newMatch, train, search, seen, seenPot, inspect, sign, legal, release, table, after, nextWeek, newSeason, fresh, migrate }; return api;
})(typeof module !== 'undefined' ? require('./engine.js') : VB);
if (typeof module !== 'undefined') module.exports = CLUB;
