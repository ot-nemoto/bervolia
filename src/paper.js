// 1日1枚の紙面。その日の4試合から一番のニュースを選び、見出しと記事を組む。文章だけを作り、結果には影響しない
const zlib = require('zlib'), { VB, C } = require('./game.js'), CL = require('./clubs.js'), W8 = require('./writer.js'), L8 = require('./league.js'), CD = require('./choushi.js');
const { family } = require('./people.js');
const { short, full, fill } = CL, last = family, KEY = [['pt', '得点', 1], ['bk', 'ブロック', 3], ['ace', 'サービスエース', 4], ['dg', '好守', 5], ['as', 'アシスト', 6]];
// 見出しの型。big: 大見出し(短く) / kick: 縦見出し / sub: 大見出しを補う一文。{s}勝ったチーム {o}負けたチーム {n}立役者の名字 {p}得点 {r}連勝 {a}{b}順位
const TYPE = {
  champ: { big: ['{s}優勝', '{s}が頂点'], kick: ['歓喜の優勝', '長い戦いに決着'], sub: ['{w}勝{x}敗、{z}第{t}シリーズを制す'] },
  upset: { big: ['{s}大金星', '{s}が番狂わせ'], kick: ['{b}位{o}が沈む', '下馬評くつがえす'], sub: ['{a}位の{s}が、{b}位の{o}を破る'] },
  top: { big: ['{s}首位浮上', '{s}が首位奪取'], kick: ['ついに頂へ', '混戦を抜け出す'], sub: ['{o}を下し、順位表の一番上へ'] },
  streak: { big: ['{s}{r}連勝', '{s}止まらぬ{r}連勝'], kick: ['勢いは本物だ', 'もう誰も止められない'], sub: ['{o}もねじ伏せ、白星を重ねる'] },
  star: { big: ['{n}{p}得点', '{n}爆発{p}得点'], kick: ['エースの仕事', '打って打って打ちまくる'], sub: ['{s}、{o}を退ける'] },
  back: { big: ['{s}大逆転', '{s}逆転勝ち'], kick: ['第1セットを失うも', '崖っぷちからの反撃'], sub: ['{o}に先行されながら、2セットを奪い返す'] },
  full: { big: ['{s}死闘制す', '{s}競り勝つ'], kick: ['フルセットの激闘', '最後の1点まで'], sub: ['{o}の追い上げを、第3セットで振り切る'] },
  wide: { big: ['{s}圧勝', '{s}完勝'], kick: ['付け入る隙なし', '攻守に貫禄'], sub: ['{o}に主導権を渡さず、ストレート勝ち'] },
  win: { big: ['{s}快勝', '{s}連取', '{s}白星'], kick: ['勝負どころ逃さず', '確かな手応え'], sub: ['{o}を2対0で下す'] }
};
const lineOf = (r, name) => ({ p: r[0], name, pt: r[1], kl: r[2], bk: r[3], ace: r[4], dg: r[5], as: r[6] }), stat = z => [z.pt && `${z.pt}得点`, z.bk && `ブロック${z.bk}`, z.ace && `エース${z.ace}`, z.dg > 9 && `好守${z.dg}`, z.as > 9 && `アシスト${z.as}`].filter(Boolean).join('、');
// 写真にする1点。立役者が決めた最後のスパイク。なければ、チームの最後の決定打
function shot(gz, side, pid) {
  const D = JSON.parse(zlib.gunzipSync(gz)), hit = D.r.map((r, i) => { const n = r.t.length, k = r.t.map(s => s.a).lastIndexOf('spike'), s = r.t[k]; return s && s.d === side && r.w === side && k >= n - 2 && r.m !== 'attErr' ? { r: i, k, p: D.t[side].p[r.k[side][s.b]], set: r.n, s: r.s } : null; }).filter(Boolean), x = hit.filter(h => h.p[5] === pid).pop() || hit.pop();
  return x ? { r: x.r, k: x.k, p: x.p[5], cap: `第${x.set}セット、${x.p[1]}がスパイクを決める。${D.t[side].short}は${x.s[side]}対${x.s[1 - side]}とした` } : null;
}
function make(W, day, played) {
  const say = CL.chooser(W, 'paper', new Set()), names = new Map([...L8.world(W.G)].map(([id, x]) => [id, x.p.name])), nm = id => names.get(id) || played.get(id) || '', T = day.table, st = Object.entries(W.st).filter(([id, z]) => z.s === day.s && names.has(id));
  const at = L8.world(W.G), tops = KEY.map(([k, n, i]) => ({ n, L: st.map(([id, z]) => [id, nm(id), at.get(id).club, z.a[i]]).sort((a, b) => b[3] - a[3]).slice(0, 5).filter(x => x[3]) }));
  // その日の試合に出た選手のうち、絶好調だった選手と、不調なのにチーム一の活躍をした選手
  const cd = W.cd.v, sides = day.games.flatMap(g => g.st.map((L, i) => [i ? g.b : g.a, L])), hot = sides.flatMap(([c, L]) => L.filter(r => cd[r[0]] >= CD.GREAT && nm(r[0])).map(r => ({ p: r[0], name: nm(r[0]), club: c, v: r[7], st: stat(lineOf(r, '')) }))).sort((a, b) => b.v - a.v).slice(0, 6), grit = sides.filter(([, L]) => L[0] && cd[L[0][0]] <= -CD.GOOD && nm(L[0][0])).map(([c, L]) => `${short(c)}　不調の${nm(L[0][0])}が、チーム一の活躍`).slice(0, 2);
  const brief = [...grit, ...(day.turns || []).map(t => `${short(t.club)}　${t.name}が転向へ`), ...day.moves.filter(m => m.to !== null).map(m => m.from === null ? `${short(m.to)}　${m.name}が加入` : `${short(m.to)}　${m.name}を${short(m.from)}から獲得`), ...Object.entries(day.note).filter(([id, L]) => names.has(id) && L.some(x => x.k === 'hurt')).map(([id]) => `${short(at.get(id).club)}　${nm(id)}がけがで離脱`)].slice(0, 8), next = W.G.phase === 'season' ? [] : L8.pairs(W.G), base = { tops, brief, next, hot };
  if (day.kind === 'review') { const c = T[0], id = day.clubs.find(x => full(x.id) === c.name).id, ok = day.clubs[id], mvp = tops[0].L.find(x => x[2] === id); return { ...base, type: 'review', big: fill(say(['{s}が制した第{t}シリーズ']), { t: day.s, s: short(id) }), kick: say(['戦いの日々に幕', 'つかの間の休息']), sub: `${c.w}勝${c.l}敗で優勝`, id, lead: [`第${day.s}シリーズの全日程が終わり、${c.name}が${c.w}勝${c.l}敗で優勝した。2位は${T[1].name}、3位は${T[2].name}。`, ...(mvp ? [`優勝チームで最も点を取ったのは${mvp[1]}。${mvp[3]}得点を重ねた。`] : []), `一方、最下位は${T[7].name}。${T[7].w}勝${T[7].l}敗と苦しんだ。`, day.turns.length ? `各チームの監督は次のシリーズへ動き出し、${day.turns.length}人の役割を見直した。` : '各チームは顔ぶれを変えず、次のシリーズに臨む。'], say: [[ok.boss, short(id), ok.say || day.coach.say]], games: [] }; }
  const G = day.games.map((g, i) => {
    const m = g.won[0] > g.won[1] ? 0 : 1, id = m ? g.b : g.a, foe = m ? g.a : g.b, c = day.clubs[id], f = day.clubs[foe], hero = lineOf(g.st[m][0], nm(g.st[m][0][0])), ace = g.st[m].map(r => lineOf(r, nm(r[0]))).sort((a, b) => b.pt - a.pt)[0], riv = g.st[1 - m].map(r => lineOf(r, nm(r[0]))).sort((a, b) => b.pt - a.pt)[0], A = day.was.indexOf(id) + 1, B = day.was.indexOf(foe) + 1, run = day.runs[id], three = g.sets.length === 3, back = three && g.sets[0][m] < g.sets[0][1 - m], gap = Math.max(...g.sets.map(s => s[m] - s[1 - m]));
    const K = [['champ', day.champ && [id, foe].includes(day.champ.id) ? 200 : 0], ['upset', day.w > 2 && A - B >= 4 ? 90 + A - B : 0], ['top', day.w > 2 && T[0].name === full(id) && A > 1 ? 85 : 0], ['streak', run >= 3 ? 50 + run * 6 : 0], ['star', ace.pt >= 18 ? 40 + ace.pt : 0], ['back', back ? 55 : 0], ['full', three ? 45 : 0], ['wide', gap >= 9 ? 40 : 0], ['win', 20]].sort((a, b) => b[1] - a[1])[0], ch = K[0] === 'champ' ? day.champ : null, t = T.find(t => t.name === full(ch ? ch.id : id));
    return { i, m, id, foe, c, f, hero, ace, riv, type: K[0], v: K[1] + (A <= 3 && B <= 3 ? 8 : 0), o: { s: short(ch ? ch.id : id), z: ch && ch.left ? `残り${ch.left}試合を前に` : '', o: short(foe), n: last(ace.name), p: ace.pt, r: run, a: A, b: B, w: t.w, x: t.l, t: day.s } };
  }).sort((a, b) => b.v - a.v), M = G[0], Y = TYPE[M.type], body = z => z.c.scene ? [z.c.scene] : [];
  const lose = z => fill(say(['{o}は{n}が{p}得点を挙げたが、及ばなかった。', '一方の{o}は、{n}の{p}得点も実らなかった。', '敗れた{o}では、{n}が{p}得点と気を吐いた。']), { o: short(z.foe), n: z.riv.name, p: z.riv.pt }), tell = z => day.clubs[z].say || day.coach.say, boss = z => day.clubs[z].boss;
  // 各セットの点数と、一番長い連続得点。優勝が決まった日は、記事の初めに書く
  const mine = day.flows[M.i].map(f => Math.max(...f.split(String(1 - M.m)).map(s => s.length))), run = Math.max(...mine), seen = /\d+対\d+/.test(M.c.scene || ''), sets = [seen ? '' : day.games[M.i].sets.map((s, i) => `第${i + 1}セットは${s[M.m]}対${s[1 - M.m]}`).join('、') + 'だった。', run >= 4 && !/連続得点/.test(M.c.scene || '') ? `${short(M.id)}は第${mine.indexOf(run) + 1}セットに${run}連続得点を奪った。` : ''].join('');
  const fin = W.G.phase === 'season', crown = day.champ ? [L8.crown(day.s, day.champ) + (day.champ.id === M.id ? '' : `${short(day.champ.id)}はこの日敗れたが、追うチームも届かなかった。`)] : [];
  const photo = day.rps && day.rps[M.i] ? shot(day.rps[M.i], M.m, M.ace.p) : null, col = M.c.color ? [M.c.color] : [];
  return { ...base, type: M.type, big: fill(say(Y.big), M.o), kick: fill(say(Y.kick), M.o), sub: fill(say(Y.sub), M.o), g: M.i, m: M.m, id: M.id, foe: M.foe, photo, hero: { ...M.ace, st: stat(M.ace) },
    lead: [...crown, M.c.lead[0], ...body(M), ...(sets ? [sets] : []), M.c.star, ...col, lose(M), `${short(M.id)}の${last(boss(M.id))}監督は「${tell(M.id).replace(/。$/, '')}」と振り返った。`, (fin ? M.c.rank.replace('順位は', '最終順位は') : `${short(M.id)}の${M.c.rank}`)], say: [[boss(M.foe), short(M.foe), tell(M.foe)]], voice: (([k]) => k ? { p: k.name, t: k.t } : null)(M.c.diary),
    games: G.slice(1).map(z => ({ g: z.i, m: z.m, id: z.id, foe: z.foe, head: z.c.head, text: [...body(z), z.c.star, lose(z)], say: [[boss(z.id), short(z.id), tell(z.id)], [boss(z.foe), short(z.foe), tell(z.foe)]] })) };
}
module.exports = { make };
