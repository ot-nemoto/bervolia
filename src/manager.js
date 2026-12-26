// 監督の頭脳(ロジック版)。どの関数も「何をしたか t」と「なぜか why」を返す。
// 後でAI監督に替えるときは、このファイルの判断だけを置き換える。実行はすべてエンジンの関数を通すので、ルール違反は起きない。
const { VB, C } = require('./game.js'), { next: R, pick } = require('./random.js'), RL = require('./roles.js');
const SN = { atk: 'スパイク', blk: 'ブロック', srv: 'サーブ', rec: 'レシーブ', set: 'トス' };
const RN = { S: 'セッター', OH: 'アウトサイド', MB: 'ミドル', OP: 'オポジット', L: 'リベロ' };
const avg = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;

/* ---------- 監督本人 ---------- */
const SEI = '相馬 榊 早川 日向 真壁 結城 若林 滝沢 冬木 久我 柏木 御堂'.split(' '), MEI = 'けいこ まもる ひろみ あきら ようこ つかさ なおみ しのぶ みちる たまき'.split(' ');
const TYPE = {
  dev: { n: '育成型', d: '今日の1勝より、半年後の伸びを大事にする', like: ['young', 'all', 'rec'], buy: 1, gap: 7, kind: 'young', rest: .4 },
  tac: { n: '戦術型', d: '相手をよく調べ、弱点を突いて勝つ', like: ['blk', 'srv', 'all'], buy: 1, gap: 5, kind: 'univ', rest: .4 },
  deal: { n: '交渉型', d: '移籍市場を駆使して、チームを作り替えていく', like: ['atk', 'blk', 'srv'], buy: 2, gap: 3, kind: 'pro', rest: .4 },
  fire: { n: '情熱型', d: '勢いと気持ちを何より大切にする', like: ['atk', 'srv', 'young'], buy: 2, gap: 5, kind: 'univ', rest: .5 }
};
const hire = (s, not = '') => { const type = pick(Object.keys(TYPE).filter(t => t !== not)); return { name: `${pick(SEI)} ${pick(MEI)}`, type, trust: 60, from: s }; };

/* ---------- 期ごとの方針 ---------- */
const POLICY = {
  rec: { n: '守りから作る', d: 'まず拾う。レシーブを鍛え、粘り勝つチームを目指す', k: 'rec' },
  blk: { n: '壁を築く', d: 'ブロックを鍛え、相手の強打を止めるチームを目指す', k: 'blk' },
  srv: { n: 'サーブで攻める', d: '最初の1本から相手を崩すチームを目指す', k: 'srv' },
  atk: { n: '打ち勝つ', d: 'スパイクを磨き、力で押し切るチームを目指す', k: 'atk' },
  young: { n: '若い力を育てる', d: '伸びしろの大きい選手を使い、試合の中で育てる', k: '' },
  all: { n: '穴のないチーム', d: '全員の苦手を減らし、誰が出ても戦えるチームを目指す', k: '' }
};
const POS = { rec: ['OH', 'L'], blk: ['OH', 'OP', 'MB'], srv: ['S', 'OH', 'OP', 'MB'], atk: ['OH', 'OP', 'MB'] };
const mean = (P, k) => avg(P.filter(p => POS[k].includes(p.role)).map(p => p[k]));
const first = G => G.line.map(n => C.by(G, n)), foes = G => G.teams.map(T => T.p.slice(0, 7));
const strength = G => { const me = avg(first(G).map(C.ovr)), all = foes(G).map(P => avg(P.map(C.ovr))); return { me, place: 1 + all.filter(v => v > me).length, gap: me - avg(all) }; };
function makePolicy(G, coach, log) {
  const last = log[log.length - 1], used = log.slice(-3).map(p => p.id), base = avg(Object.keys(POS).map(k => avg(foes(G).map(P => mean(P, k))) - mean(first(G), k)));
  const T = TYPE[coach.type], lack = k => avg(foes(G).map(P => mean(P, k))) - mean(first(G), k) - base, th = C.theme(G)[2];
  const score = Object.keys(POLICY).map(id => { const k = POLICY[id].k, l = k ? lack(k) : 0; return { id, l, v: (T.like.includes(id) ? 5 - T.like.indexOf(id) : 0) + l * .7 + (k === 'rec' && th.srv > 0 ? 3 : 0) + (last && last.id === id ? (last.ok ? 1 : -6) : used.includes(id) ? -3 : 0) + R() * 5 }; }).sort((a, b) => b.v - a.v)[0];
  const s = strength(G), goal = s.place <= 3 ? 2 : s.place <= 5 ? 4 : 6, k = POLICY[score.id].k;
  const why = last && last.id === score.id && last.ok ? '前の期の手応えを信じて続ける' : k && score.l > 1.5 ? `${SN[k]}が、ほかの能力に比べて見劣りする。ここが一番の課題と見た` : T.like.includes(score.id) ? `「${T.d}」という信念に沿った選択` : '今の顔ぶれに一番合うと判断した';
  return { id: score.id, n: POLICY[score.id].n, d: POLICY[score.id].d, why, goal, goalText: goal === 2 ? '2位以内で昇格' : goal === 4 ? '4位以内' : '6位以内で残留', s: G.season };
}

/* ---------- 出来事への対応 ---------- */
// 監督の型ごとに、選ぶ番号。選べないときは次の選択肢へ
const ANSWER = { captain: [1, 0, 0, 1], rival: [0, 1, 0, 0], slump: [0, 2, 2, 1], extra: [0, 1, 1, 0], losing: [0, 0, 2, 1], fan: [1, 1, 0, 0], media: [1, 1, 0, 0], bench: [0, 1, 1, 0], mentor: [0, 0, 1, 0], pain: [0, 0, 0, 1], birthday: [0, 1, 0, 0], tip: [0, 0, 0, 0], camp: [0, 1, 1, 0] };
const CREED = { dev: ['急がず、育つのを待ちたい', '先の成長につながる道を選んだ'], tac: ['感情より、勝つ確率で決めた', '次の試合への影響を一番に考えた'], deal: ['クラブ全体の得になる方を選んだ', '損得をはっきりさせておきたかった'], fire: ['選手の気持ちに応えたかった', 'ここは勢いを大事にしたい'] };
// 選択肢ごとの理由。書いていない出来事は、監督の信念(CREED)で答える
const WHY = { captain: ['経験のある選手に、苦しい時の支えになってほしい', '若い力で、チームの空気を変えてほしい', '背中で引っ張れる選手だと見込んだ'], birthday: ['仲間を大切にするチームでありたい', '言葉だけでも、気持ちは伝えたかった'], pain: ['1試合のために、選手の体を危険にさらせない', '本人の「やれる」という言葉を信じた'], fan: ['応援してくれる街の人に、恩返しがしたい', '今は練習で結果を出すことが一番の恩返しになる'], media: ['チームを知ってもらう良い機会になる', '今は競技に集中させたい'], bench: ['その目を見て、任せたいと思った', '先発は、与えられるものではなく勝ち取るもの'], losing: ['下を向いたままでは、次も勝てない', '甘えを断ち切る必要があると感じた', 'まず、固くなった気持ちをほぐしたかった'], slump: ['抱えているものを、言葉にさせたかった', '自分で乗り越えたとき、一番強くなる', '休むことも、立派な練習になる'], extra: ['やる気のある時が、一番伸びる時', '疲れをためては、せっかくの練習が身につかない'], camp: ['高いレベルを体験することが、大きな財産になる', '今のチームには欠かせない選手だから'] };
function answer(G, coach) {
  const v = C.view(G); if (!v || v.res) return null; const id = G.ev.id, i0 = (ANSWER[id] || [0, 0, 0, 0])[Object.keys(TYPE).indexOf(coach.type)];
  for (let j = 0; j < v.o.length; j++) { const i = (i0 + j) % v.o.length, o = v.o[i], who = [G.ev.a, G.ev.b].map(n => n && C.by(G, n)).filter(Boolean).map(p => p.pid); if (C.choose(G, i)) { const cap = id === 'captain' && C.by(G, G.cap); return { k: 'event', id, h: cap ? `${cap.name}をキャプテンに指名` : `${v.t}：${o.n}`, t: cap ? C.capText(cap) : `${v.x}${G.ev.res}`, why: (WHY[id] || [])[i] || pick(CREED[coach.type]), who: cap ? [cap.pid] : who }; } }
  return null;
}

/* ---------- 練習 ---------- */
function practice(G, coach, pol) {
  const k = POLICY[pol.id].k, T = TYPE[coach.type], rest = [];
  for (const p of G.squad) {
    if ((p.c || 0) > T.rest) { p.fo = 'rest'; rest.push(p); continue; }
    const W = C.WT[p.role], low = Math.min(...Object.keys(W).map(x => p[x]));
    p.fo = Object.entries(W).map(([x, w]) => [x, w * Math.max(.5, C.top(p) + 1 - p[x]) * (x === k ? 1.8 : pol.id === 'all' && p[x] === low ? 1.8 : 1)]).sort((a, b) => b[1] - a[1])[0][0];
  }
  const was = Object.fromEntries(G.squad.map(p => [p.pid, C.SK.map(x => p[x])])); C.train(G);
  return { was, rest: rest.map(p => p.name) };
}

/* ---------- 編成: 移籍とスカウト ---------- */
const taste = (p, pol) => { const k = POLICY[pol.id].k; return C.ovr(p) + Math.max(0, p.pot - C.skill(p)) * (pol.id === 'young' ? .7 : .4) + (k && C.WT[p.role][k] ? (p[k] - 65) * .15 : 0); };
const weakRole = G => ['S', 'OH', 'MB', 'OP', 'L'].map(r => [r, avg(G.teams.flatMap(T => T.p.slice(0, 7).filter(p => p.role === r)).map(C.ovr)) - avg(first(G).filter(p => p.role === r).map(C.ovr)) + R() * 3]).sort((a, b) => b[1] - a[1])[0][0];
// 長くいる選手ほど手放しにくい。交渉型の監督は、そこを割り切る
const bond = (coach, p) => Math.min(9, ((p.car && p.car.m) || 0) * .12) * (coach.type === 'deal' ? .5 : 1);
const spare = (G, role) => G.squad.filter(p => p.role === role && !p.out && p.since < G.season && p.n !== G.cap).sort((a, b) => C.ovr(a) - C.ovr(b));
function trim(G, out) { // 年俸枠を超えていたら、控えを放出する
  for (let g = 0; g < 2 && G.squad.length > 10 && C.payroll(G) > C.cap(G) * 1.05; g++) { const w = G.squad.filter(p => !G.line.includes(p.n) && !p.out && p.n !== G.cap && C.canLeave(G, p.n)).sort((a, b) => b.sal - a.sal)[0]; if (!w) return; const r = C.sell(G, w.n); if (!r) return; out.push({ k: 'leave', h: `${w.name}が${r.to ? r.to + 'へ移籍' : '退団'}`, t: r.fee ? `移籍金${r.fee}を得た。` : '', why: '年俸の合計が上限を超えたための、苦しい決断', who: [w.pid] }); }
}
function market(G, coach, pol, meta) {
  const out = [], T = TYPE[coach.type], keep = 60 + (G.rk - 1) * 8;
  // 他チームからの申し込み
  const o = C.offerView(G);
  if (o) { const p = o.p, star = G.line.includes(p.n) || p.n === G.cap, good = o.give ? taste(o.give, pol) > taste(p, pol) + 1 + bond(coach, p) : o.fee >= C.val(p) * (coach.type === 'deal' ? 1.05 : 1.2);
    if (!o.over && good && (!star || o.give) && G.squad.length > 10) { C.answer(G, 'ok'); if (!C.by(G, p.n) || C.by(G, p.n).pid !== p.pid) out.push({ k: o.give ? 'trade' : 'leave', h: o.give ? `${p.name}と${o.team.short}の${o.give.name}を交換` : `${p.name}が${o.team.short}へ移籍`, t: o.fee ? `移籍金${o.fee}を得た。` : '', why: o.give ? '方針に合う選手を迎える好機と見た' : '出場機会を考え、本人のためにもなると判断した', who: [p.pid], add: o.give ? o.give.name : '' }); }
    else { C.answer(G, 'no'); if (star) out.push({ k: 'refuse', h: `${o.team.short}からの${p.name}獲得の申し込みを断る`, t: `提示額は${o.fee}だった。`, why: 'チームに欠かせない選手だから', who: [p.pid] }); } }
  // 補強。1期の人数は監督の型で決まる
  if (meta.bought < T.buy) {
    const bar = (p, fee, sal) => { const W = spare(G, p.role), w = W[0]; if (!w || G.pt < fee + keep) return null; const d = taste(p, pol) - taste(w, pol) - bond(coach, w); if (d < T.gap) return null; const need = G.squad.length >= 13 || C.payroll(G) + sal > C.cap(G); if (need && (!C.canLeave(G, w.n) || C.payroll(G) - w.sal + sal > C.cap(G))) return null; return { d, w: need ? w : null }; };
    // まだ使われていない選手は、うちのチームならどこで使うかを監督が決める
    const best = p => { if (p.raw) { p.seen = p.seen || p.role; const L = RL.RO.map(r => { RL.assign(p, r); const w = spare(G, r)[0]; return [r, w ? taste(p, pol) - taste(w, pol) : -99]; }).sort((a, b) => b[1] - a[1]); RL.assign(p, L[0][0]); } return p; }; [...G.cand, ...G.fa].forEach(best);
    const L = [...G.cand.map(p => ({ p, fee: p.fee, from: p.kind === 'young' ? '新人' : 'スカウト', go: () => C.sign(G, p.id) })), ...G.fa.map(p => ({ p, fee: C.faFee(G, p), from: '自由契約', go: () => C.buyFree(G, p.id) })), ...G.list.map(x => { const q = C.quote(G, x.i, x.n, 0); return q.p.hurt ? null : { p: q.p, fee: q.fee, from: VB.FOES[x.i].short, go: () => C.buy(G, x.i, x.n, 0) || (f => f && C.buyFree(G, f.id))(G.fa.find(f => f.name === q.p.name)) }; }).filter(Boolean)]
      .map(x => ({ ...x, b: bar(x.p, x.fee, C.salary(x.p)) })).filter(x => x.b).sort((a, b) => b.b.d - a.b.d), x = L[0];
    if (x) { let bye = ''; if (x.b.w) { const w = x.b.w, r = C.sell(G, w.n); if (r) { bye = w.name; out.push({ k: 'leave', h: `${w.name}が${r.to ? r.to + 'へ移籍' : '退団'}`, t: r.fee ? `移籍金${r.fee}を得た。` : '', why: `同じ${RN[w.role]}に新しい選手を迎えるため`, who: [w.pid] }); } }
      if (x.go()) { meta.bought++; const k = POLICY[pol.id].k, q = x.p; out.push({ k: 'join', h: `${RN[q.role]}の${q.name}を獲得（${x.from}）`, t: `身長${q.h}cm、総合${Math.round(C.ovr(q))}。移籍金は${x.fee}。`, why: q.seen && q.seen !== q.role ? `スカウトの報告は${RN[q.seen]}だったが、監督は${RN[q.role]}で光ると見た` : k && C.WT[q.role][k] && q[k] >= 68 + (G.rk - 1) * 3 ? `${SN[k]}${Math.round(q[k])}が、「${pol.n}」という方針に合う` : q.pot - C.skill(q) > 9 ? '伸びしろの大きさにほれ込んだ' : `${RN[q.role]}の層を厚くしたかった`, add: q.name }); } }
  }
  // 候補探し。期に1回
  if (!meta.scouted && G.mi >= 1 && G.pt > keep + 15 && meta.bought < T.buy) { const role = weakRole(G), kind = pol.id === 'young' ? 'young' : T.kind; if (C.search(G, kind, role)) { meta.scouted = true; out.push({ k: 'scout', h: `${RN[role]}の${{ young: '新人', univ: '経験者', pro: '即戦力' }[kind]}を探し始める`, t: '3人の候補が見つかった。', why: `先発の${RN[role]}が、リーグの中で見劣りすると感じた` }); } }
  trim(G, out); C.fixLine(G); return out;
}

/* ---------- 育成の決断 ---------- */
function raise(G) {
  const out = [];
  for (const p of G.squad.slice().sort((a, b) => G.line.includes(b.n) - G.line.includes(a.n) || C.ovr(b) - C.ovr(a))) { const cost = C.breakInfo(G, p).cost; if (C.breakUp(G, p.n)) { out.push({ k: 'break', h: `${p.name}が限界突破`, t: `特別な強化に資金${cost}を使い、成長の上限が${Math.round(p.pot)}に上がった。`, why: G.line.includes(p.n) ? '主力にもう一段の成長を求めた' : 'まだ終わる選手ではないと信じた', who: [p.pid] }); break; } }
  const m = G.pt > C.teachCost + 30 && C.teachers(G).filter(m => !G.line.includes(m.n)).sort((a, b) => C.ovr(b) - C.ovr(a))[0];
  if (m) { const p = C.pupils(G, m).sort((a, b) => b.pot - a.pot)[0], t = C.teach(G, m.n, p.n); if (t) out.push({ k: 'teach', h: `${m.name}から${p.name}への伝授`, t: `${t}。${m.name}は2日間、試合を離れる。`, why: '経験は、人から人へ渡してこそ残る', who: [m.pid, p.pid] }); }
  return out;
}

/* ---------- 先発 ---------- */
function lineup(G, coach, pol, prev) {
  C.autoLine(G); const out = [], line = () => first(G);
  if (G.prom && C.by(G, G.prom) && !G.line.includes(G.prom)) { const p = C.by(G, G.prom), s = C.FIT.map((r, i) => i).filter(i => C.FIT[i].includes(p.role)).sort((a, b) => C.ovr(line()[a]) - C.ovr(line()[b]))[0]; C.setLine(G, s, p.n); }
  else if ((coach.type === 'dev' || pol.id === 'young') && R() < .5) { // 抜てき: 伸びしろのある控えを、力の差が小さければ使う
    const c = G.squad.filter(p => !p.out && !G.line.includes(p.n) && p.role !== 'S' && (p.c || 0) < .3 && p.pot - C.skill(p) > 7).map(p => { const s = [0, 1, 2, 3, 4, 5, 6].filter(i => C.FIT[i][0] === p.role).sort((a, b) => C.ovr(line()[a]) - C.ovr(line()[b]))[0]; return { p, s, d: C.ovr(line()[s]) - C.ovr(p) }; }).filter(x => x.d < 5).sort((a, b) => b.p.pot - a.p.pot)[0]; if (c) { C.setLine(G, c.s, c.p.n); c.p.try = 1; } }
  const now = line(); if (!prev.length) return out;
  for (const p of now.filter(p => !prev.includes(p.pid))) { const gone = G.squad.find(q => prev.includes(q.pid) && q.role === p.role && !now.includes(q)); const why = p.n === G.prom ? '先発の約束を守った' : p.try ? '試合の中で育てたいという、思い切った起用' : gone && gone.out ? `${gone.name}の離脱を受けて` : gone && (gone.c || 0) > .3 ? `疲れの見える${gone.name}を休ませるため` : '力と周りとの息の合い方を見て決めた'; out.push({ k: 'start', h: `${p.name}を先発に${p.try ? '抜てき' : '起用'}`, t: gone ? `${gone.name}に代わっての出場。` : '', why, who: [p.pid, ...(gone ? [gone.pid] : [])] }); }
  G.squad.forEach(p => delete p.try); return out;
}

/* ---------- 試合中の采配 ---------- */
// 戦術型は1点ごとに読み直す。ほかの型は得意な戦い方を軸にして、セットの間に見直す
function tactics(M, coach, pol) {
  const g = VB.guardOf(M.t[0]), b = Object.entries(M.t[1].lane).sort((a, b) => b[1][1] - a[1][1])[0], read = b[1][1] > 3 ? (b[0] === 'B' ? 'R' : b[0]) : 'read';
  return { serve: pol.id === 'srv' || coach.type !== 'dev' ? 'aim' : M.run <= -2 ? 'safe' : 'aim', attack: g === 'L' ? 'quick' : g === 'Q' ? 'right' : 'bal', block: read };
}
const play = (G, coach, pol) => { const M = G.M; while (!M.over) { if (M.run <= -(coach.type === 'fire' ? 3 : 4)) VB.timeout(M, 0); VB.rally(M, tactics(M, coach, pol)); if (M.setOver && !M.over) { C.autoMid(M); VB.nextSet(M); } } return M; };

// 転向を考えるときの好み。期の方針と、監督の信念で決まる
const roleLike = (coach, pol) => { const o = {}, k = POLICY[pol.id].k; for (const x of TYPE[coach.type].like) if (POLICY[x].k) o[x] = .4; if (k) o[k] = (o[k] || 0) + 1; return o; };

module.exports = { roleLike, TYPE, POLICY, SN, RN, hire, makePolicy, answer, practice, market, raise, lineup, play, strength };
