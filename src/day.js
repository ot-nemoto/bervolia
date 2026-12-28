// 1日を進める。W: 保存する世界の状態 { G, ... }。戻り値: その日の記事のデータ。8チームすべてを同じ手順で動かす
const { VB, C } = require('./game.js'), { seed } = require('./random.js'), L8 = require('./league.js'), RL = require('./roles.js'), CL = require('./clubs.js'), PP = require('./paper.js'), PE = require('./people.js'), TK = require('./tokusei.js'), CD = require('./choushi.js'), SM = require('./stamina.js');

function create(name) { // 新しい世界
  seed(`${name}:はじまり`); const G = C.fresh(); PE.mix(G, name); const W = { cast: { d: '' }, sta: 1, sr: 1, mix: { d: '', m: [] }, bg: 1, v: 1, seed: name, no: 0, last: '', seq: 0, G, leagues: [] }; L8.ensure(W); return W;
}
const table = G => C.table(G).map(t => ({ name: t.name, w: t.w, l: t.l, s: t.s }));

function run(W, date) {
  const G = W.G; if (W.last && date <= W.last) throw Error(`${date} はもう終わっています`); seed(`${W.seed}:${date}`); CD.start(W, date); W.no++; W.last = date;
  const was = L8.where(G), note = {}, tell = (pid, k, t) => { (note[pid] = note[pid] || []).push({ k, t }); }, played = new Map(), wake = TK.draw(G, tell);
  const day = { d: date, no: W.no, kind: G.phase === 'season' ? 'review' : 'match', ...(G.phase === 'season' ? review(W, tell) : match(W, note, tell, played)), wake, note };
  L8.moves(W, was, day); if (day.kind === 'match') CL.diaries(W, day); SM.rest(L8.rosters(G).flat()); day.paper = PP.make(W, day, played); return day;
}

/* ---------- 試合の日 ---------- */
function match(W, note, tell, played) { // played: 番号 → 試合に出た時点の名前
  const G = W.G, s = G.season, w = G.mi + 1, rkn = C.series(G), people = L8.rosters(G).flat(); G.teams.forEach((_, i) => C.tidy(G, i)); CD.note(W, people); SM.note(W, W.last, people);
  const { was, now, ...lg } = L8.playAll(W, note), folk = L8.world(G), runs = G.teams.map((_, i) => L8.streak(G, i)), tb = table(G); for (const [id, x] of folk) played.set(id, x.p.name);
  C.after(G).forEach(([p, t]) => tell(p.pid, 'grow', `個性「${VB.TRAIT[t][0]}」に目覚める。`)); RL.settle(W, tell);
  // 1周の終わり。選手の交換のあと、監督が転向を考える(28試合目のあとは、総括の日に考える)
  const lapped = C.nextDay(G); (lapped || []).forEach(([p, t, m]) => tell(p.pid, 'grow', `${m.name}から個性「${VB.TRAIT[t][0]}」を受け継ぐ。`)); const end = G.phase === 'season', turns = lapped && !end ? turned(W, tell) : [];
  const nx = end ? [] : C.pairs(G), at = id => folk.get(id).p, clubs = CL.match(W, { ...lg, was, now, w, rkn, streak: i => runs[i], next: i => { const x = nx.find(x => x.includes(i)); return x ? x[0] === i ? x[1] : x[0] : null; }, name: id => at(id).name, role: id => at(id).role });
  return { s, w, rkn, clubs, was, runs, turns, table: tb, ...lg };
}
// 転向の知らせ
function turned(W, tell) { const L = RL.review(W); for (const t of L) tell(t.p, 'turn', `${t.from}から${t.to}へ転向。`); return L; }

/* ---------- シリーズの総括の日 ---------- */
function review(W, tell) {
  const G = W.G, s = G.season, rkn = C.series(G), people = L8.rosters(G).flat(), tb0 = C.table(G), tb = table(G); CD.note(W, people); SM.note(W, W.last, people);
  W.leagues.push({ s, champ: tb[0].name, d: W.last }); C.newSeason(G); const turns = turned(W, tell);
  return { s, w: 0, rkn, clubs: CL.review(W, { table: tb0, s, turns }), turns, table: tb, games: [], lg: L8.closing(tb, s) };
}
module.exports = { create, run, table };
