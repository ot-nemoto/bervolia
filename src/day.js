// 1日を進める。W: 保存する世界の状態 { G, ... }。戻り値: その日の記事のデータ。8チームすべてを同じ手順で動かす
const { C } = require('./game.js'), { seed } = require('./random.js'), L8 = require('./league.js'), CL = require('./clubs.js'), PP = require('./paper.js'), PE = require('./people.js'), TK = require('./tokusei.js'), KO = require('./kosei.js'), CD = require('./choushi.js'), SM = require('./stamina.js'), MV = require('./mvp.js');

const SEEDS = 30; // 使った種を残す日数
// 新しい世界。teams(8チームの選手)を渡すと、選手を作らずに、その顔ぶれで始める
function create(name, teams) {
  seed(`${name}:はじまり`); const G = C.fresh(); if (teams) G.teams = teams.map(p => ({ p })); else PE.mix(G, name); const W = { cast: { d: '' }, stay: 1, res: 2, free: 1, sta: 1, jmp: 1, sr: 1, mix: { d: '', m: [] }, bg: 1, v: 1, seed: name, no: 0, last: '', seq: 0, G, leagues: [] }; L8.ensure(W); return W;
}
const table = G => C.table(G).map(t => ({ name: t.name, w: t.w, l: t.l, s: t.s }));

// salt: 乱数の種に足す言葉(環境と動かした時刻。src/daily.js の salt)。なければ、合言葉と日付だけで決まる。使った種は W.seeds に残す
function run(W, date, salt = '') {
  const G = W.G; if (W.last && date <= W.last) throw Error(`${date} はもう終わっています`); const key = [W.seed, date, salt].filter(Boolean).join(':'); seed(key); if (salt) W.seeds = [...(W.seeds || []), key].slice(-SEEDS); CD.start(W, date); W.no++; W.last = date;
  // 前の日が最後の試合だったら、今日から新しいシリーズ。まだ記録していないのは、総括の日があった版で28試合目を終えたデータだけ
  if (G.phase === 'season') { if (!W.leagues.some(l => l.s === G.season)) settle(W); C.newSeason(G); }
  const note = {}, tell = (pid, k, t) => { (note[pid] = note[pid] || []).push({ k, t }); }, played = new Map(), wake = TK.draw(G, tell), gift = KO.draw(G, tell);
  const day = { d: date, no: W.no, kind: 'match', ...match(W, note, played), wake, gift, note };
  L8.hurts(W, day); CL.diaries(W, day); SM.rest(L8.rosters(G).flat()); day.paper = PP.make(W, day, played); return day;
}

/* ---------- 試合の日 ---------- */
// played: 番号 → 試合に出た時点の名前。戻り値の fin は、シリーズの最後の日の印
function match(W, note, played) {
  const G = W.G, s = G.season, w = G.mi + 1, rkn = C.series(G), people = L8.rosters(G).flat(); G.teams.forEach((_, i) => C.tidy(G, i)); CD.note(W, people); SM.note(W, W.last, people);
  const { was, now, ...lg } = L8.playAll(W, note), folk = L8.world(G), runs = G.teams.map((_, i) => L8.streak(G, i)), tb = table(G); for (const [id, x] of folk) played.set(id, x.p.name);
  C.nextDay(G); const fin = G.phase === 'season', mvp = fin && settle(W), nx = C.coming(G), at = id => folk.get(id).p, clubs = CL.match(W, { ...lg, was, now, w, rkn, fin: fin && s, streak: i => runs[i], next: i => { const x = nx.find(x => x.includes(i)); return x ? x[0] === i ? x[1] : x[0] : null; }, name: id => at(id).name, role: id => at(id).role });
  return { s, w, rkn, ...(fin ? { fin: 1 } : {}), ...(mvp ? { mvp } : {}), clubs, was, runs, table: tb, ...lg };
}

// 最後の試合の日に、最終順位と MVP を記録する
function settle(W) {
  const G = W.G, s = G.season, tb = C.table(G), mvp = MV.choose(W, tb[0].id);
  W.leagues.push({ s, champ: tb[0].name, d: W.last, rank: tb.map(t => [t.id, t.w, t.l, t.s]), ...(mvp ? { mvp } : {}) }); return mvp; // rank: 最終順位。順に [チーム, 勝ち, 負け, セットの差]
}
module.exports = { create, run, table };
