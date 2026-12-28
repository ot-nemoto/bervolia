// 8チームそれぞれの日報。結果はすでに決まっているので、ここでは文章だけを作る。
// 乱数は専用のものを使う(ここの文を増やしても、試合や成長の結果は変わらない)
const { VB, C } = require('./game.js'), W8 = require('./writer.js');
const short = i => VB.CLUBS[i].short, full = i => VB.CLUBS[i].name, sum = L => L.reduce((a, b) => a + b, 0);
const dice = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// 言い回しを選ぶ。そのチームが最近使った文と、同じ日にほかのチームが使った文を避ける
const chooser = (W, id, day) => { const R = dice(`${W.last}:${id}`), used = (W.cw = W.cw || {})[id] = W.cw[id] || {}; return L => { const free = L.filter(t => !day.has(t)), P = free.length ? free : L, old = Math.min(...P.map(t => used[t] || 0)), Q = P.filter(t => (used[t] || 0) === old), t = Q[R() * Q.length | 0]; used[t] = W.no; day.add(t); return t; }; };

/* ---------- 監督の談話 ---------- */
const VOICE = [ // 並びは C.BOSS と同じ
  { win: ['最後まで足が止まらなかった。それがうちの強さです。', '相手の息が上がったところからが、うちの時間です。', '走り込みはうそをつきません。選手をほめてやってください。', '長いラリーほど、うちは楽しくなるんです。'], lose: ['先に足が止まったのは、うちのほうでした。', '粘る前に勝負を決められました。出だしを見直します。', '動き続けるだけでは足りない。あと1本の質です。', '体力はまだ残っていました。使い切らせてやれなかった。'] },
  { win: ['拾って、つないで、最後に決める。うちのバレーができました。', '派手さはいりません。1本多く拾えば勝てるんです。', '相手が先にしびれを切らしました。我慢比べなら負けませんよ。', '床に落とさない。それだけを言い続けてきました。'], lose: ['拾えた球を落としました。勝てるはずがありません。', '足が止まっていました。明日は基本からやり直します。', '守りが崩れれば、うちには何も残らない。よく分かった試合です。', 'あと1歩が出なかった。その1歩を練習します。'] },
  { win: ['見上げるような壁でしたでしょう。あれがうちです。', '高さは裏切りません。', 'ブロックの手の上から打てる選手は、そうはいませんよ。', '相手が打つのをためらった。その時点で勝ちです。'], lose: ['壁の間を抜かれました。高いだけではだめですね。', '跳ぶのが半歩遅れた。それだけの差です。', '横に振られると、もろさが出ました。', '高さを生かす前に、勝負がついていました。'] },
  { win: ['大事な場面で決める選手がいる。それが強いチームです。', 'エースに託しました。答えを出すのがエースです。', '客席が沸いたでしょう。スターとはそういうものです。', '役者がそろっています。今日は主役が誰か、迷うほどでした。'], lose: ['エースに頼りすぎました。託した私の責任です。', '看板選手が封じられると、手が続かなかった。', '名前では勝てない。痛い授業料です。', '主役が輝けない夜もあります。次は違います。'] },
  { win: ['相手は、最後まで何をされているか分からなかったでしょうね。', '普通にやっても面白くない。面白くて勝つのが一番です。', '後ろから打つとは思わなかったはずです。にやりとしましたよ。', '奇策と言われますが、うちでは毎日やっている普通のことです。'], lose: ['策におぼれました。笑ってください。', '裏をかいたつもりが、表で待たれていました。', '仕掛けが早すぎました。次は、もっと我慢します。', '手品の種が見えていたようです。新しいのを考えます。'] },
  { win: ['サーブは、誰にも邪魔されない唯一の攻撃です。そこで勝ちました。', '相手のレシーブが下を向いた。あの瞬間に決まりです。', '攻めて打った失敗は責めません。だから、あの1本が出る。', '毎日300本。その成果が出ただけです。'], lose: ['サーブが甘かった。それで全部です。', '入れにいくサーブでは、何も起きない。', '崩しきれなければ、力負けする。課題は明らかです。', '明日はサーブだけで2時間やります。'] },
  { win: ['若い子たちが、自分の力でつかんだ勝利です。', '昨日の失敗が、今日の1点になりました。', '伸びる音が聞こえるようです。楽しみなチームですよ。', 'あの子たちの明日は、今日よりもっと良くなります。'], lose: ['若さが出ました。でも、若さは直ります。', '転んだ数だけ、強くなってもらいます。', 'ベンチで目を真っ赤にしていました。ああいう子は伸びます。', '3年後に笑うための負けもあります。'] },
  { win: ['今日のヒーローは全員です。きれいごとではなく、本当に。', '誰が出ても同じバレーができる。それがうちの強みです。', '1人が10点取るより、5人が2点ずつ取る。そういうチームです。', 'つなぎの1本に、拍手を送ってください。'], lose: ['全員で負けました。誰か1人のせいではありません。', '困ったとき、頼れる形がなかった。それも全員で作ります。', '声が途切れました。うちは、声が切れたら終わりです。', 'みんなでもう一度、同じ方を向き直します。'] }];
const SEASON = { up: ['胸を張れるシリーズでした。次は追われる側です。', '選手たちがよく戦いました。この位置を、当たり前にしたい。'], mid: ['手応えと課題が、半分ずつです。', 'あと1つか2つ、勝ちたい試合がありました。'], low: ['苦しいシリーズでした。でも、下を向いている時間はありません。', '結果がすべてです。やり方から見直します。'] };

/* ---------- 記事 ---------- */
// チームの色。監督の目指す戦い方が、数字に出たか出なかったか。k: 成績の列 [得点,スパイク,ブロック,エース,好守,アシスト]
const COLOR = [null, [4, '{b}監督が大切にする守りが光り、好守は合わせて{n}本。{o}の{m}本を上回った。', '持ち味の守りでは、好守{n}本と{o}の{m}本に及ばなかった。'], [2, '自慢の高さで{n}本のブロックを決め、{o}の{m}本を上回った。', '看板のブロックは{n}本で、{o}の{m}本を下回った。'], null, null, [3, 'サーブの鬼と呼ばれる{b}監督のチームらしく、サービスエースを{n}本奪った。', 'サービスエースは{n}本にとどまり、得意のサーブで崩せなかった。'], null, null];
const OPEN = ['{r}第{w}節、{f}は{o}と対戦し、セットカウント{a}対{c}で{v}。', '{f}は{r}第{w}節で{o}と顔を合わせ、{a}対{c}で{v}。', '{o}を相手にした第{w}節。{f}は{a}対{c}で{v}。'];
const STAR = { L: ['守りの要の{n}は{dg}本の好守でチームを支えた。', 'リベロの{n}が{dg}本を拾い、何度も流れをつないだ。'], S: ['セッターの{n}が{as}本の得点を演出し、攻撃をよく組み立てた。', '{n}のトスから{as}得点が生まれた。'], w: ['活躍が光ったのは{n}。{pt}得点（{st}）を挙げた。', '{n}が{pt}得点（{st}）でチームを引っ張った。', '立役者は{n}。{st}を含む{pt}得点を記録した。'], l: ['敗戦の中でも奮闘したのは{n}。{pt}得点（{st}）を挙げた。', '{n}は{pt}得点（{st}）と気を吐いた。', '{pt}得点（{st}）の{n}の頑張りも、勝利には結びつかなかった。'] };
const NEXT = ['次は{o}（{p}位）と対戦する。', '明日の相手は、{p}位の{o}。', '続く相手は{p}位の{o}だ。'];
const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const title = (c, id, win, h) => c && c.id === id ? win ? `優勝決定！ ${h}` : `優勝決定！ 黒星も、${c.left ? `残り${c.left}試合を前に` : ''}逃げ切る` : h;
function match(W, x) { // x: { games, flows, was, now, streak, next, w, rkn, name(pid), role(pid) }
  const day = new Set(), out = [];
  for (let id = 0; id < 8; id++) {
    const say = chooser(W, id, day), i = x.games.findIndex(g => g.a === id || g.b === id), g = x.games[i], me = g.a === id ? 0 : 1, foe = me ? g.a : g.b, turn = L => me ? [L[1], L[0]] : L.slice(), flow = x.flows[i].map(f => me ? f.replace(/./g, c => 1 - c) : f), sets = g.sets.map(turn), won = turn(g.won), win = won[0] > won[1];
    const L = g.st[me].map(r => ({ name: x.name(r[0]), role: x.role(r[0]), p: r[0], pt: r[1], kl: r[2], bk: r[3], ace: r[4], dg: r[5], as: r[6] })), best = L[0], ace = L.slice().sort((a, b) => b.pt - a.pt)[0], rank = x.now.indexOf(id) + 1, before = x.was.indexOf(id) + 1, foeRank = x.was.indexOf(foe) + 1, s = x.streak(id), o = short(foe), boss = C.BOSS[id].name.split(' ')[0];
    const A = W8.article({ pick: say, me: short(id), win, sets, won, flow, opp: o, best, ace, streak: s }), lead = [fill(say(OPEN), { r: x.rkn, w: x.w, f: full(id), o, a: won[0], c: won[1], v: win ? '勝利した' : '敗れた' })]; if (A.scene) lead.push(A.scene);
    const st = [best.kl && `スパイク${best.kl}`, best.bk && `ブロック${best.bk}`, best.ace && `サービスエース${best.ace}`].filter(Boolean).join('、'); const hero = fill(say(STAR[best.role === 'L' ? 'L' : best.role === 'S' && best.pt < 8 ? 'S' : win ? 'w' : 'l']), { ...best, n: best.name, st }); lead.push(hero);
    let color = ''; const c = COLOR[id]; if (c) { const n = sum(g.st[me].map(r => r[c[0] + 1])), m = sum(g.st[1 - me].map(r => r[c[0] + 1])), good = c[0] === 3 ? n >= 4 : n > m, bad = c[0] === 3 ? n <= 1 : n < m; if (good && win || bad && !win) lead.push(color = fill(good ? c[1] : c[2], { b: boss, n, m, o })); }
    if (!c) { const n = L.filter(p => p.pt >= 3).length; if (id === 0 && sets.length === 3) lead.push(win ? 'スタミナ自慢のチームらしく、最後のセットまで動き続けた。' : '自慢のスタミナで第3セットまで粘ったが、及ばなかった。'); else if (id === 7 && n >= 5) lead.push(`${n}人が3得点以上と、全員バレーらしく攻撃を散らした。`); else if (id === 3 && ace.pt >= 9) lead.push(`${boss}監督が信頼を寄せるエースに、球を集めた。`); }
    if (win && x.w > 2 && before - foeRank >= 4) lead.push(`${foeRank}位の${o}を破る、価値ある1勝だ。`);
    const place = x.w > 1 && rank !== before ? `順位は${before}位から${rank}位に${rank < before ? '上がった' : '下がった'}。` : `順位は${rank}位。`; lead.push(place); if (x.champ && x.champ.id === id) lead.push(`${x.rkn}の優勝が決まった。`); const nx = x.next(id); if (nx !== null) lead.push(fill(say(NEXT), { o: short(nx), p: x.now.indexOf(nx) + 1 }));
    out.push({ id, g: i, head: title(x.champ, id, win, A.head), scene: A.scene, star: hero, color, rank: place, lead, say: say(VOICE[id][win ? 'win' : 'lose']), boss: C.BOSS[id].name });
  }
  return out;
}
// 日記は1チーム2人。1人はその日の出来事のあった選手、もう1人は試合に出た選手。汐見の土地の話は、ほかのチームでは使わない
const KIND = ['join', 'hurt', 'grow', 'best'], ok = (id, L) => id ? L.filter(t => !/海|汐見/.test(t)) : L;
// 移籍とけがは試合のあとに決まるので、日記は1日の最後に、その時点の顔ぶれで書く
function diaries(W, day) {
  const seen = new Set(), of = p => day.note[p] || [];
  for (const c of day.clubs) {
    const g = day.games[c.g], me = g.a === c.id ? 0 : 1, win = g.won[me] > g.won[1 - me], T = W.G.teams[c.id].p, name = new Map(T.map(p => [p.pid, p.name])), say = chooser(W, `d${c.id}`, seen), out = c.diary = [];
    const put = (p, k) => { const L = ok(c.id, W8.lines(k, p)); if (L.length && out.length < 2 && !out.some(d => d.p === p)) out.push({ p, k, name: name.get(p), t: say(L) }); };
    const ev = T.flatMap(p => of(p.pid).map(e => [p.pid, e.k])).filter(e => KIND.includes(e[1]) && (win || e[1] !== 'best')).sort((a, b) => KIND.indexOf(a[1]) - KIND.indexOf(b[1])); for (const e of ev) if (!out.length) put(...e);
    const L = g.st[me].map(r => r[0]).filter(p => name.has(p)), no = W.no % Math.max(1, L.length); for (const p of [...L.slice(no), ...L.slice(0, no)]) put(p, win ? 'win' : 'lose');
  }
}
function review(W, x) { // x: { table, s, turns }
  const day = new Set(), n = x.table.length; return x.table.map((t, k) => { const id = t.id, say = chooser(W, id, day), r = k + 1, T = x.turns.filter(z => z.club === id), lead = [`${full(id)}の第${x.s}シリーズは、${t.w}勝${t.l}敗の${r}位で幕を閉じた。`]; if (T.length) lead.push(`新しいシリーズへ向けて、${T.slice(0, 2).map(z => `${z.name}を${z.from}から${z.to}へ`).join('、')}転向させる。`); if (!T.length) lead.push('新しいシリーズも、今の役割のまま戦う方針だ。');
    return { id, g: -1, head: r === 1 ? `第${x.s}シリーズを制覇、${t.w}勝${t.l}敗で優勝` : r <= 3 ? `${r}位で第${x.s}シリーズを終える、上位を守る` : r <= 5 ? `第${x.s}シリーズは${r}位、中位から次をうかがう` : `苦しんだ第${x.s}シリーズ、${r}位で終える`, lead, say: say(SEASON[r <= 3 ? 'up' : r <= 5 ? 'mid' : 'low']), boss: C.BOSS[id].name, diary: [] }; }).sort((a, b) => a.id - b.id);
}
module.exports = { title, match, diaries, review, chooser, short, full, fill };
