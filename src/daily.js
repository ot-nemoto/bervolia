// 使い方: node src/daily.js [YYYY-MM-DD]  … 前回の翌日から指定日(省略時は日本時間の今日)まで、1日ずつ進めて保存する。
// 今日の分が終わっていれば何もしない。実行が飛んだ日は、まとめて追いつく(最大 MAX 日)。
const fs = require('fs'), path = require('path'), { C, VB } = require('./game.js'), { create, run, next, table, birthday } = require('./day.js'), A = require('./manager.js');
const ROOT = process.env.SHIOMI_DIR || path.join(__dirname, '..'), STATE = path.join(ROOT, 'data/state.json'), OUT = path.join(ROOT, 'site/data'), MAX = 14, DAY = 864e5;
const jst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const read = (f, z) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : z;
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const r1 = v => Math.round(v * 10) / 10;

function publish(W, day, index) { // 表示用のデータを書き出す
  const G = W.G, { note, ...pub } = day; write(path.join(OUT, 'days', day.d + '.json'), pub);
  const now = new Set(G.squad.map(p => p.pid));
  for (const pid of new Set([...now, ...Object.keys(note)])) {
    const f = path.join(OUT, 'players', pid + '.json'), P = read(f, { id: pid, name: W.people[pid].name, role: W.people[pid].role, log: [], ev: [] }), p = G.squad.find(x => x.pid === pid);
    if (p) P.log.push([day.no, day.d, r1(C.ovr(p)), ...C.SK.map(k => r1(p[k]))]); for (const x of note[pid] || []) P.ev.push([day.d, x.k, x.t]); write(f, P);
  }
  // 去った選手
  for (const [pid, x] of Object.entries(W.people)) if (!now.has(pid) && !x.to) { x.to = day.no; const i = G.teams.findIndex(T => T.p.some(p => p.pid === pid)); x.now = i >= 0 ? VB.FOES[i].short : ''; const f = path.join(OUT, 'players', pid + '.json'), P = read(f, null); if (P) { P.ev.push([day.d, 'leave', i >= 0 ? `${VB.FOES[i].name}へ移籍。` : '退団。']); write(f, P); } } else if (now.has(pid) && x.to) { delete x.to; delete x.now; }
  index.days.push({ d: day.d, no: day.no, kind: day.kind, head: day.head, win: day.win, s: day.s, w: day.w, rk: day.rk, rank: day.rank, won: day.won, opp: day.opp && day.opp.short, best: day.best && day.best.p });
}
function summary(W, index) { // 今のチーム
  const G = W.G, T = A.TYPE[W.coach.type], cap = G.cap && C.by(G, G.cap);
  return Object.assign(index, { v: 1, seed: W.seed, last: W.last, no: W.no, s: G.season, rk: G.rk, rkn: C.rankName(G.rk), rkMax: G.rkMax, theme: C.theme(G).slice(0, 2), pt: G.pt, pay: [C.payroll(G), C.cap(G)], phase: G.phase, next: G.phase === 'season' ? null : next(G), table: table(G),
    coach: { name: W.coach.name, type: W.coach.type, n: T.n, d: T.d, trust: W.coach.trust, from: W.coach.from }, pol: W.pol, coaches: W.coaches, leagues: W.leagues, total: G.tot || [0, 0], best: G.best || {}, hall: (G.hall || []).map(h => ({ name: h.name, role: h.role, pt: h.pt, m: h.m, to: h.to })),
    squad: G.squad.map(p => ({ id: p.pid, name: p.name, role: p.role, h: p.h, grow: C.growth(p.age), bd: birthday(p.pid), ovr: r1(C.ovr(p)), pot: Math.round(p.pot + C.lift(p)), sk: C.SK.map(k => r1(p[k])), tr: p.tr.map(t => VB.TRAIT[t][0]), first: G.line.includes(p.n), cap: cap === p, out: p.out ? p.out.k : '', mo: p.mo || 0, lb: p.lb || 0, sp: p.sp || 0, from: W.people[p.pid].from, car: p.car ? { m: p.car.m, pt: p.car.pt, kl: p.car.kl, bk: p.car.bk, ace: p.car.ace, dg: p.car.dg, as: p.car.as, mvp: p.car.mvp } : null })).sort((a, b) => b.first - a.first || b.ovr - a.ovr),
    gone: Object.entries(W.people).filter(([, x]) => x.to).map(([id, x]) => ({ id, name: x.name, role: x.role, from: x.from, to: x.to, now: x.now })).reverse(), trait: Object.fromEntries(Object.values(VB.TRAIT).map(t => [t[0], C.word(t[1])])) });
}
function main(until = jst()) {
  if (!/^\d{4}-\d\d-\d\d$/.test(until)) throw Error('日付は YYYY-MM-DD で指定してください');
  let W = read(STATE, null); const index = read(path.join(OUT, 'index.json'), { days: [] }); let d = W && W.last ? plus(W.last, 1) : until, n = 0; if (!W) W = create(process.env.SHIOMI_SEED || 'shiomi');
  if (d > until) { console.log(`${W.last} まで進んでいます。今日の分は終わっています。`); return 0; }
  for (; d <= until && n < MAX; d = plus(d, 1), n++) { const day = run(W, d); publish(W, day, index); console.log(`${d} ${day.no}日目 ${day.head}`); }
  summary(W, index); write(path.join(OUT, 'index.json'), index); write(STATE, W); return n;
}
module.exports = { main, plus };
if (require.main === module) main(process.argv[2]);
