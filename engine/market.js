// 移籍市場・相手チームの名簿・オフシーズンの補強。club.js の CLUB に機能を足す。
((C, VB) => {
  const R = Math.random, { ri, clamp, ovr, skill, val, by } = C, pick = a => a[R() * a.length | 0], r5 = v => Math.round(v / 5) * 5;
  const ROLES = { S: 'セッター', OH: 'アウトサイド', MB: 'ミドル', OP: 'オポジット', L: 'リベロ' }, POACH = 2;
  const keys = p => Object.keys(C.WT[p.role]), nm = i => VB.FOES[i].short, avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  // 相手は全チーム12人。0〜6が先発(ROLESの並び)、7〜11が控え。同じ役割どうしでだけ入れ替わる
  const BENCH = ['S', 'OH', 'MB', 'OP', 'L'], first = T => T.p.slice(0, 7), power = T => avg(first(T).map(ovr));
  const level = s => Math.min(7.2, (s - 1) * 1.4); // 年ごとのリーグ全体の底上げ
  C.lv = (G, d = 0) => C.E ? (G.rk - 1) * 2.4 - 3 : level(G.season + d); // エンドレスではランクで決まる
  C.capE = (rk, eq) => (eq ? 146 + (rk - 1) * 6 : 112) + (rk - 1) * 14 + Math.max(0, rk - 6) * 10;

  /* ---------- 準備 ---------- */
  function newTeam(G, i) {
    const up = 2 + C.lv(G), Y = C.BOSS[i].young; const p = VB.FOES[i].p.map(VB.mk).map(q => { C.SK.forEach(k => q[k] = Math.min(94, q[k] + up)); q.age = Y ? ri(18, 23) : ri(20, 31); q.pot = Math.min(94, skill(q) + (q.age <= 22 ? ri(5, 12) : q.age <= 25 ? ri(2, 7) : ri(0, 3))); if (G.eq) { C.deal(G, q, 1, C.BOSS[i].up); q.pot = Math.round(skill(q) + ri(4, 14)); } q.bd = 50; return q; });
    return { p, base: avg(p.map(ovr)) - C.lv(G) };
  }
  // 控えをそろえて12人にする
  function bench(G, i) { const T = G.teams[i]; for (let s = T.p.length; s < 12; s++) { const role = BENCH[s - 7], top = Math.min(...first(T).filter(p => p.role === role).map(ovr)); put(G, i, s, hire(G, i, role, top - ri(4, 10), ri(18, 27))); T.p[s].bd = 30; } tidy(G, i); }
  // 強い順に先発へ。僅差では替えず、けが人(hurt: あと何週か)は外す。正セッターが替わると連係は下がる
  function tidy(G, i) {
    const P = G.teams[i].p, v = (p, s) => ovr(p) + C.lean(p) + (s < 7 ? 1.5 : 0) - (p.hurt ? 99 : 0), was = P[0].name;
    for (const r of ['S', 'OH', 'MB', 'OP', 'L']) { const at = P.map((_, s) => s).filter(s => P[s].role === r), L = at.map(s => [P[s], v(P[s], s)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); if (L.some((p, k) => (at[k] < 7) !== (P.indexOf(p) < 7))) { const Q = L.slice(); at.forEach((s, k) => P[s] = Q[k]); } }
    if (P[0].name !== was) P.forEach(p => p.bd = Math.min(p.bd, 30));
  }
  // 旧データの人数をそろえる。チームは新しいシーズンの開始時に増やす
  C.fill = G => { G.teams.forEach((T, i) => { if (T.p.length < 12) bench(G, i); }); if (!G.full) { G.full = true; const add = []; for (const [r, n] of [['S', 2], ['L', 2]]) if (G.squad.length < 12 && G.squad.filter(p => p.role === r).length < n) add.push(C.join(G, C.make(G, 'young', r)).name); if (add.length) (G.news = G.news || []).push(`各チームの登録人数を12人にそろえるため、${add.join('と')}が下部組織から加わりました。`); } };
  C.expand = G => { const add = []; while (G.teams.length < VB.FOES.length) { const i = G.teams.length; G.teams.push(newTeam(G, i)); bench(G, i); add.push(VB.FOES[i].name); } G.grown = add; };
  C.setup = (G, n = VB.FOES.length) => {
    G.teams = VB.FOES.slice(0, n).map((_, i) => newTeam(G, i));
    G.teams.forEach((_, i) => bench(G, i));
    G.squad.forEach(p => { p.sal = C.salary(p); p.since = 0; p.bm = {}; if (C.hitter(p)) G.squad.forEach(s => { if (s.role === 'S') p.bm[s.n] = s === G.squad.find(x => x.role === 'S') ? Math.min(80, 40 + (p.xp || 0) * 3) : 20; }); });
    Object.assign(G, { fa: [], list: [], offer: null, poach: 0, tied: [] }); refresh(G);
  };

  /* ---------- 相手の名簿 ---------- */
  const at = (G, i, n) => G.teams[i].p.find(p => p.n === n);
  function put(G, i, s, p) { // チームiの枠sに選手pを入れる
    const T = G.teams[i], q = { ...p, f: 0, st: {}, bd: 5 }; ['id', 'bm', 'sal', 'since', 'mo', 'c', 'fo', 'pl', 'xp', 'out', 'cap', 'fee', 'hurt', 'heir', 'raw', 'seen', 'kind', 'lv', 'left', 'off'].forEach(k => delete q[k]);
    const used = T.p.filter((_, j) => j !== s).map(x => x.n); if (!q.n || used.includes(q.n)) { q.n = 1; while (used.includes(q.n)) q.n++; }
    T.p[s] = q; return q;
  }
  const place = (G, i, s, p) => { const q = put(G, i, s, p); tidy(G, i); return q; };
  // i: 雇うチーム。同じ強さの候補5人から、監督の好みに一番合う選手を選ぶ
  const hire = (G, i, ...a) => { if (i >= 0 && C.BOSS[i].young) a[2] = ri(18, 22); C.hiring = i + 1; const L = Array.from({ length: i < 0 ? 1 : 5 }, () => scoutOne(G, ...a)); C.hiring = 0; return i < 0 ? L[0] : L.sort((x, y) => C.BOSS[i].taste(y) - C.BOSS[i].taste(x))[0]; };
  const likes = (i, p) => C.BOSS[i].like(p);
  const scoutOne = (G, role, o, age = ri(23, 28)) => { const p = C.make(G, 'univ', role, { o: 60, age, up: age <= 22 ? ri(5, 12) : ri(0, 5) }); if (G.eq) return p; const d = clamp(o, 50, 90) - ovr(p); keys(p).forEach(k => p[k] = clamp(Math.round(p[k] + d), 25, 94)); p.pot = clamp(p.pot + d, skill(p), Math.max(skill(p), 94)); return p; };
  C.note = (G, i) => { // 顔ぶれが変わったら、今の名簿から持ち味を説明する
    const F = VB.FOES[i], P = first(G.teams[i]); if (!G.eq && F.p.filter(a => !P.some(p => p.name === a[1])).length < 2) return F.note;
    const K = { 攻撃: ['atk', ['OH', 'OP', 'MB']], ブロック: ['blk', ['OH', 'OP', 'MB']], サーブ: ['srv', ['S', 'OH', 'OP', 'MB']], レシーブ: ['rec', ['OH', 'L']], トス: ['set', ['S']] };
    const m = (T, [k, r]) => avg(first(T).filter(p => r.includes(p.role)).map(p => p[k] + VB.tall(p, k))), d = Object.entries(K).map(([n, x]) => [n, m(G.teams[i], x) - avg(G.teams.map(T => m(T, x)))]).sort((a, b) => b[1] - a[1]);
    const ace = P.filter(C.hitter).sort((a, b) => ovr(b) - ovr(a))[0], w = d[4][0];
    return `${G.eq ? '' : 'メンバーが入れ替わり、'}${d[0][0]}が持ち味のチームになりました。最も警戒したいのは${ROLES[ace.role]}の${ace.name}です。${{ 攻撃: '攻撃力は低めなので、粘ってラリーに持ち込みましょう。', ブロック: 'ブロックは低めなので、強打が通りやすい相手です。', サーブ: 'サーブは弱めなので、落ち着いて攻撃を組み立てられます。', レシーブ: 'レシーブに隙があるので、弱点狙いのサーブが有効です。', トス: 'トスの質は低めなので、サーブで崩せばさらに攻撃が鈍ります。' }[w]}`;
  };

  /* ---------- 毎週の市場 ---------- */
  function refresh(G) {
    G.fa = G.fa.filter(p => p.fresh).slice(-2); G.fa.forEach(p => delete p.fresh);
    const add = p => { p.id = ++G.uid; G.fa.push(p); }; add(hire(G, -1, pick(['S', 'OH', 'OH', 'MB', 'OP', 'L']), ri(58, 69) + C.lv(G) * .6, ri(23, 31)));
    const all = G.teams.flatMap((T, i) => T.p.filter(p => !p.hurt).map(p => ({ i, n: p.n }))); G.list = []; while (G.list.length < 3) { const x = pick(all); if (!G.list.some(y => y.i === x.i)) G.list.push(x); }
  }
  C.week = G => { if (G.mi === 0) G.poach = 0; refresh(G); G.offer = null;
    if (R() < .3) { // 相手どうしの交換
      // 双方の監督の好みに一番合う組み合わせ
      const T = Array.from({ length: 12 }, () => { const N = G.teams.length, i = ri(0, N - 1), j = (i + ri(1, N - 1)) % N, s = ri(0, 11), a = G.teams[i].p[s], b = G.teams[j].p[s], t = C.BOSS; return { i, j, s, a, b, v: t[i].taste(b) - t[i].taste(a) + t[j].taste(a) - t[j].taste(b) }; }).filter(x => Math.abs(ovr(x.a) - ovr(x.b)) < 6 && x.v > 0 && !x.a.hurt && !x.b.hurt && C.room(G.teams[x.i].p, x.b, x.a) && C.room(G.teams[x.j].p, x.a, x.b)).sort((x, y) => y.v - x.v)[0]; if (T) { const { i, j, s, a, b } = T; place(G, i, s, b); place(G, j, s, a); G.list = G.list.filter(x => at(G, x.i, x.n)); G.news.push(`${nm(i)}の${a.name}と${nm(j)}の${b.name}（${ROLES[a.role]}）が、交換で移籍しました。`); } }
    // 相手のけが。今週の相手の先発だけ知らせる
    G.teams.forEach((T, i) => { T.p.forEach(p => { if (p.hurt && --p.hurt <= 0) delete p.hurt; }); if (G.mi && R() < .14) { const p = pick(first(T).filter(p => p.role !== 'L')); p.hurt = ri(1, 3); } tidy(G, i); });
    G.teams[C.foeId(G)].p.forEach(p => { if (p.hurt) G.news.push(`今週の相手、${nm(C.foeId(G))}の${p.name}（${ROLES[p.role]}）は、けがで欠場します。`); }); G.list = G.list.filter(x => !at(G, x.i, x.n).hurt);
    if (G.grown && G.grown.length) { G.news.push(`リーグが${G.teams.length + 1}チームに拡大しました。${G.grown.join('と')}が加わり、1シーズン${G.teams.length}試合になります。`); G.grown = []; }
    if (C.E) C.arrive(G); else { C.farewell(G); C.lastGame(G); C.arrive(G); C.disciples(G); }
    if (R() < .4) offer(G);
  };
  // 同じ役割で一番弱い選手の位置。main: 先発だけで比べる
  function weakest(G, i, role, main) { const P = G.teams[i].p; return P.map((p, s) => s).filter(s => P[s].role === role && (!main || s < 7)).sort((a, b) => main ? ovr(P[a]) - ovr(P[b]) : promise(P[a]) - promise(P[b]))[0]; }
  const promise = p => ovr(p) + (C.E ? 0 : Math.max(0, p.pot - skill(p)) * .5); // 若手は伸びしろも見て残す(エンドレスには伸びしろがない)
  Object.assign(C, { place, promise, tidy, worst: (G, i, r) => weakest(G, i, r) });
  const suitor = (G, p) => G.teams.map((_, i) => [i, ovr(p) - ovr(G.teams[i].p[weakest(G, i, p.role, true)]) + (likes(i, p) ? 4 : 0)]).filter(x => C.room(G.teams[x[0]].p, p) && x[1] > (likes(x[0], p) ? 4 : 0)).sort((a, b) => b[1] - a[1]);
  const sellable = (G, p) => !p.out && !p.bye && p.since < G.season;
  function offer(G) {
    const p = pick(G.squad.filter(p => sellable(G, p)).sort((a, b) => val(b) - val(a)).slice(0, 5)); if (!p) return; const t = suitor(G, p).slice(0, 3); if (!t.length) return; const i = pick(t)[0];
    const g = G.teams[i].p.filter(q => q.role === p.role && !q.hurt && C.room(G.squad, q, p) && val(p) * 1.1 - val(q) >= 5), swap = g.length && R() < .5 ? pick(g) : null; if (!swap && !C.canLeave(G, p.n)) return;
    G.offer = { i, n: p.n, g: swap ? swap.n : 0, fee: Math.max(5, r5((swap ? val(p) * 1.1 - val(swap) : val(p) * (1 + R() * .3)) * C.co(G, 'sell') * (likes(i, p) ? 1.2 : 1))), neg: false };
  }

  /* ---------- 売る ---------- */
  // 売却額。今季入団した選手は売れず、放出のみ(転売防止)
  C.price = (G, p) => sellable(G, p) ? Math.max(0, r5(val(p) * .7 * C.co(G, 'sell') * (likes((suitor(G, p)[0] || [0])[0], p) && suitor(G, p).length ? 1.2 : 1))) : 0;
  function sendOff(G, p, i) { // 選手pがチームiへ。押し出された選手は自由契約で市場へ
    const s = weakest(G, i, p.role), old = G.teams[i].p[s]; place(G, i, s, { ...p, ex: true }); G.list = G.list.filter(x => at(G, x.i, x.n)); G.fa.push({ ...old, id: ++G.uid, fresh: true }); return old;
  }
  C.sell = (G, n) => {
    const p = by(G, n); if (!C.canLeave(G, n)) return null; const fee = C.price(G, p), t = fee ? suitor(G, p)[0] : null; C.drop(G, n); G.pt += fee; if (t) sendOff(G, p, t[0]); C.fixLine(G);
    return { fee, to: t ? nm(t[0]) : '' };
  };

  /* ---------- 買う・交換する ---------- */
  // 相手選手の値段。放出候補は割安、それ以外は引き抜き(回数制限)。give: 引き換えに出す自チームの選手
  C.quote = (G, i, n, give) => {
    const p = at(G, i, n), open = G.list.some(x => x.i === i && x.n === n), g = give ? by(G, give) : null, fee = Math.max(0, r5(Math.max(10, val(p) * (open ? 1.1 : 1.6 * C.co(G, 'poach')) * (likes(i, p) ? 1.2 : 1) * C.co(G, 'buy')) - (g ? val(g) * (likes(i, g) ? 1.05 : .85) : 0)));
    return { p, open, fee, sal: C.salary(p), why: p.hurt ? 'けがで欠場中' : !open && G.poach >= POACH ? '引き抜きは今季終了' : g && (g.role !== p.role || !sellable(G, g)) ? '交換できない選手' : !C.room(G.squad, p, g) || (g && !C.room(G.teams[i].p, g, p)) ? '外国人枠が上限' : C.block(G, fee, C.salary(p), g) };
  };
  C.swaps = (G, role) => G.squad.filter(p => p.role === role && sellable(G, p));
  C.buy = (G, i, n, give) => {
    if (!at(G, i, n)) return null; const q = C.quote(G, i, n, give); if (q.why) return null; const T = G.teams[i], s = T.p.findIndex(p => p.n === n), g = give ? by(G, give) : null, was = g && G.line.indexOf(give);
    G.pt -= q.fee; if (!q.open) G.poach++; if (g) C.drop(G, give); const p = C.join(G, q.p), z = place(G, i, s, g ? { ...g, ex: true } : hire(G, i, p.role, ovr(p) - ri(2, 6)));
    G.list = G.list.filter(x => at(G, x.i, x.n) && !(x.i === i && x.n === z.n)); if (G.offer && G.offer.i === i && G.offer.g && !at(G, i, G.offer.g)) G.offer = null;
    if (g && was >= 0) { G.line[was] = p.n; } C.fixLine(G); return p;
  };
  C.faFee = (G, p) => Math.max(10, r5(val(p) * .9 * C.co(G, 'buy')));
  C.buyFree = (G, id) => { const p = G.fa.find(x => x.id === id); if (!p || !C.room(G.squad, p) || C.block(G, C.faFee(G, p), C.salary(p))) return null; G.pt -= C.faFee(G, p); G.fa = G.fa.filter(x => x !== p); const q = C.join(G, p); return q; };

  /* ---------- 届いたオファー ---------- */
  C.offerView = G => { const o = G.offer; if (!o) return null; const p = by(G, o.n), g = o.g ? at(G, o.i, o.g) : null; if (!p || p.out || (o.g && (!g || g.role !== p.role)) || (!g && !C.canLeave(G, o.n)) || !C.room(G.teams[o.i].p, p, g) || (g && !C.room(G.squad, g, p))) { G.offer = null; return null; }
    const over = g && C.payroll(G) - p.sal + C.salary(g) > Math.max(C.cap(G), C.payroll(G)); return { ...o, p, give: g, team: VB.FOES[o.i], over }; };
  C.answer = (G, a) => { const v = C.offerView(G); if (!v) return ''; const { p, give, i, fee } = v;
    if (a === 'no') { G.offer = null; return `${nm(i)}からの${p.name}へのオファーを断りました`; }
    if (a === 'neg') { if (v.neg) return ''; if (R() < .55 + C.co(G, 'nego', 0)) { G.offer.fee = r5(fee * 1.25) > fee ? r5(fee * 1.25) : fee + 5; G.offer.neg = true; return `交渉成功。${nm(i)}が${G.offer.fee}まで上げてきました`; } G.offer = null; return `交渉は決裂。${nm(i)}はオファーを取り下げました`; }
    if (v.over) return ''; const was = G.line.indexOf(p.n), T = G.teams[i], s = give ? T.p.indexOf(give) : 0; G.offer = null; C.drop(G, p.n); G.pt += fee; let q = null;
    if (give) { q = C.join(G, give); const z = place(G, i, s, { ...p, ex: true }); G.list = G.list.filter(x => at(G, x.i, x.n) && !(x.i === i && x.n === z.n)); if (was >= 0) G.line[was] = q.n; } else sendOff(G, p, i);
    C.fixLine(G); return `${p.name}が${nm(i)}へ移籍。${q ? `${q.name}と` : ''}資金${fee}を獲得しました`;
  };

  /* ---------- 監督の色 ---------- */
  const better = (p, old) => ovr(p) > ovr(old) + 2; C.better = better; // 特性で伸びた選手を、力の劣る新人に替えない
  function recolor(G, i, out) { // 得意分野を伸ばし(総合力はほぼ変えない)、ときどき方針に合わない選手を入れ替える
    const B = C.BOSS[i], T = G.teams[i]; if (B.up && !C.mold) T.p.forEach(p => { if (p.role === 'L') return; C.SK.forEach(k => p[k] = clamp(p[k] + (k === B.up ? 1 : G.eq ? -.25 : -.4), 20, 94)); });
    if (R() > .4) return; const lack = s => { const p = T.p[s]; return avg(G.teams.flatMap(t => t.p).filter(q => q.role === p.role).map(B.taste)) - B.taste(p); }, s = first(T).map((_, s) => s).filter(s => !likes(i, T.p[s])).sort((a, b) => lack(b) - lack(a))[0]; if (s === undefined || lack(s) <= 0) return;
    const old = T.p[s], x = hire(G, i, old.role, ovr(old)); if (!better(x, old)) return; const q = place(G, i, s, x);
    out.push(`${nm(i)}：${B.n}の${B.name}監督が、${old.name}に代えて${ROLES[q.role]}の${q.name}（${q.h}cm）を獲得`);
  }
  // 期に1人、リーグの中で一番見劣りする役割に新しい選手を迎える(汐見の補強と同じ機会を、ほかのチームにも)
  function reinforce(G, i, out) {
    const all = G.teams.flatMap(first), v = (P, r) => avg(P.filter(p => p.role === r).map(ovr)), role = BENCH.map(r => [r, v(all, r) - v(first(G.teams[i]), r) + R() * 3]).sort((a, b) => b[1] - a[1])[0][0];
    const x = hire(G, i, role, 60), s = weakest(G, i, role), old = G.teams[i].p[s]; if (!better(x, old)) return; const q = place(G, i, s, x); out.push(`${nm(i)}：${ROLES[role]}の${q.name}（${q.h}cm）を補強。${old.name}は退団`);
  }
  function stars(G, out) { // スター主義の監督は、よそのエースを交換で引き抜くことがある
    C.BOSS.forEach((B, i) => { if (!B.star || R() > .5) return; const L = G.teams.flatMap((T, j) => j === i ? [] : first(T).map((p, s) => ({ j, s, p }))).filter(x => C.hitter(x.p)).map(x => ({ ...x, m: weakest(G, i, x.p.role, true) })).filter(x => { const d = ovr(x.p) - ovr(G.teams[i].p[x.m]); return d > 2 && d < 8 && C.room(G.teams[i].p, x.p, G.teams[i].p[x.m]) && C.room(G.teams[x.j].p, G.teams[i].p[x.m], x.p); }).sort((a, b) => ovr(b.p) - ovr(a.p))[0]; if (!L) return;
      const mine = G.teams[i].p[L.m]; place(G, i, L.m, L.p); place(G, L.j, L.s, mine); out.push(`${nm(i)}：${B.n}の${B.name}監督が、${nm(L.j)}のエース級${L.p.name}（${L.p.h}cm）を獲得`); });
  }
  C.likes = likes;

  /* ---------- オフシーズン ---------- */
  C.offseason = G => { // 終わった季節の処理。戻り値は主な動き
    const out = [], next = C.lv(G, 1); G.offer = null; G.fa = []; G.list = [];
    if (C.E) { G.teams.forEach((T, i) => { C.rescale(G, T); tidy(G, i); recolor(G, i, out); reinforce(G, i, out); }); stars(G, out); if (G.eq) { if (!C.mold) G.teams.forEach((T, i) => { T.p.forEach(p => C.fitSum(G, p)); tidy(G, i); }); G.cand.forEach(p => { const gap = p.pot - skill(p); C.fitSum(G, p); p.pot = Math.round(skill(p) + gap); }); } return out; }
    G.teams.forEach((T, i) => {
      // 目標の戦力を上回るチームほど伸びを抑え、リーグ全体が際限なく強くなるのを防ぐ
      const goal = T.base + next, damp = clamp(1 - (power(T) - goal) / 3, 0, 1);
      T.p.slice().forEach((p, s) => { p.age++; delete p.hurt;
        if (p.bye) { C.remember(G, p, i + 1, s < 7); const q = put(G, i, s, hire(G, i, p.role, Math.min(ovr(p), goal + 2) - ri(0, 4), ri(18, 23))); if (s < 7) out.push(`${nm(i)}：${p.name}が引退し、${q.age}歳の${q.name}が加入`); return; }
        const g = Math.min(Math.max(0, p.pot - skill(p)), C.ageF(p) * 3 * (.6 + R() * .8)) * (.25 + damp * .75); keys(p).forEach(k => p[k] = Math.min(94, p[k] + g)); if (p.age >= 31) ['atk', 'blk', 'srv'].forEach(k => p[k] = Math.max(20, p[k] - (p.age - 29) * (.5 + R() * .5))); });
      // 伸びの止まった控えは、若手に入れ替わる
      for (let s = 7; s < 12; s++) { const p = T.p[s]; if (p.age >= 27 && R() < .5) put(G, i, s, hire(G, i, p.role, power(T) - ri(5, 11), ri(18, 22))); }
      tidy(G, i);
      // 目標の戦力に届かなければ、弱い所を補強する。弾き出された控えは退団
      for (let t = 0; t < 3 && power(T) < T.base + next; t++) { const B = C.BOSS[i], s = first(T).map((_, s) => s).filter(s => !B.star || C.hitter(T.p[s])).sort((a, b) => ovr(T.p[a]) - ovr(T.p[b]))[0], old = T.p[s], need = (T.base + next - power(T)) * 7, q = place(G, i, weakest(G, i, old.role), hire(G, i, old.role, ovr(old) + clamp(need, 3, 12))); out.push(`${nm(i)}：${old.name}に代わる${ROLES[q.role]}の${q.name}（${q.h}cm）を補強`); }
      recolor(G, i, out);
    });
    stars(G, out);
    return out;
  };
  C.POACH = POACH;
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
