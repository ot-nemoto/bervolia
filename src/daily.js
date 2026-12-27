// 使い方: node src/daily.js [YYYY-MM-DD]  … 前回の翌日から指定日(省略時は日本時間の今日)まで、1日ずつ進めて保存する。
// 今日の分が終わっていれば何もしない。実行が飛んだ日は、まとめて追いつく(最大 MAX 日)。
const fs = require('fs'), path = require('path'), { C, VB } = require('./game.js'), { create, run, next, table, birthday } = require('./day.js'), A = require('./manager.js'), L8 = require('./league.js'), NM = require('./names.js'), { mix } = require('./people.js'), { migrate } = require('./tokusei.js'), CD = require('./choushi.js'), SR = require('./series.js'), SM = require('./stamina.js'), CT = require('./cast.js'), { seed } = require('./random.js');
const ROOT = process.env.SHIOMI_DIR || path.join(__dirname, '..'), STATE = path.join(ROOT, 'data/state.json'), OUT = path.join(ROOT, 'site/data'), RPD = path.join(OUT, 'replays'), KEEP = 365, MAX = 14, DAY = 864e5;
const jst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const read = (f, z) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : z;
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const r1 = v => Math.round(v * 10) / 10;

// 選手の1日の記録: [何日目, 日付, 総合, 5つの能力, 調子, スタミナ, 試合の前の体力(%), 試合で減った分(%)]。後から増えたものは後ろに足し、前の記録を読めるようにしている
const entry = (p, no, d, cd) => [no, d, r1(C.ovr(p)), ...C.SK.filter(k => k !== 'sta').map(k => r1(p[k])), cd, r1(p.sta)];
function publish(W, day, index) { // 表示用のデータを書き出す
  const G = W.G, { note, rps, ...pub } = day; (rps || []).forEach((z, i) => { const f = path.join(RPD, `${day.d}-${i}.json.gz`); fs.mkdirSync(RPD, { recursive: true }); fs.writeFileSync(f, z); }); write(path.join(OUT, 'days', day.d + '.json'), pub);
  const now = new Set(G.squad.map(p => p.pid)), all = L8.world(G);
  for (const pid of new Set([...all.keys(), ...Object.keys(note)])) {
    const f = path.join(OUT, 'players', pid + '.json'), at = all.get(pid), p = at && at.p, who = p || W.people[pid]; if (!who) continue; const P = read(f, { id: pid, name: who.name, role: who.role, log: [], ev: [] });
    if (at) P.club = at.club; else delete P.club; if (p) P.role = p.role; if (p && W.people[pid]) W.people[pid].role = p.role;
    if (p) P.log.push([...entry(p, day.no, day.d, CD.show(W, p)[0]), ...(W.hp.v[pid] || [])]); for (const x of note[pid] || []) P.ev.push([day.d, x.k, x.t]); const wk = day.wake.find(x => x.p === pid); if (wk) (P.wk = P.wk || []).push([day.d, wk.t, wk.off]); write(f, P);
  }
  // 去った選手
  for (const [pid, x] of Object.entries(W.people)) if (!now.has(pid) && !x.to) { x.to = day.no; const i = G.teams.findIndex(T => T.p.some(p => p.pid === pid)); x.now = i >= 0 ? VB.FOES[i].short : ''; const f = path.join(OUT, 'players', pid + '.json'), P = read(f, null); if (P) { P.ev.push([day.d, 'leave', i >= 0 ? `${VB.FOES[i].name}へ移籍。` : '退団。']); write(f, P); } } else if (now.has(pid) && x.to) { delete x.to; delete x.now; }
  index.days.push({ d: day.d, no: day.no, kind: day.kind, head: day.head, win: day.win, s: day.s, w: day.w, rank: day.rank, won: day.won, opp: day.opp && day.opp.short, best: day.best && day.best.p, lg: day.lg && day.lg.head });
}
function summary(W, index) { // 今のチーム
  const G = W.G, T = A.TYPE[W.coach.type], cap = G.cap && C.by(G, G.cap);
  return Object.assign(index, { v: 1, seed: W.seed, last: W.last, no: W.no, s: G.season, theme: C.theme(G).slice(0, 2), pt: G.pt, pay: [C.payroll(G), C.cap(G)], phase: G.phase, next: G.phase === 'season' ? null : next(G), table: table(G),
    coach: { name: W.coach.name, type: W.coach.type, n: T.n, d: T.d, trust: W.coach.trust, from: W.coach.from }, pol: W.pol, coaches: W.coaches, leagues: W.leagues, total: G.tot || [0, 0], best: G.best || {}, hall: (G.hall || []).map(h => ({ name: h.name, role: h.role, pt: h.pt, m: h.m, to: h.to })),
    squad: G.squad.map(p => ({ id: p.pid, name: p.name, nat: p.nat, role: p.role, h: p.h, bd: birthday(p.pid), ovr: r1(C.ovr(p)), sk: C.SK.map(k => r1(p[k])), tr: p.tr.map(t => VB.TRAIT[t][0]), bg: p.bg || [], first: G.line.includes(p.n), cap: cap === p, out: p.out ? p.out.k : '', mo: p.mo || 0, sp: p.sp || 0, from: W.people[p.pid].from, car: p.car ? { m: p.car.m, pt: p.car.pt, kl: p.car.kl, bk: p.car.bk, ace: p.car.ace, dg: p.car.dg, as: p.car.as, mvp: p.car.mvp } : null })).sort((a, b) => b.first - a.first || b.ovr - a.ovr),
    gone: Object.entries(W.people).filter(([, x]) => x.to).map(([id, x]) => ({ id, name: x.name, role: x.role, from: x.from, to: x.to, now: x.now })).reverse(), trait: Object.fromEntries(Object.values(VB.TRAIT).map(t => [t[0], C.word(t[1])])) });
}
// 記録のない選手(汐見以外を記録し始める前からいた選手)に、今の能力を最初の記録として書く
function baseline(W) { for (const [id, { p, club }] of L8.world(W.G)) { const f = path.join(OUT, 'players', id + '.json'); if (!fs.existsSync(f)) write(f, { id, name: p.name, role: p.role, log: [entry(p, W.no, W.last, null)], ev: [], club }); } }
// 観戦できる日。ページに載せるのは直近 KEEP 日分で、それより古い記録は R2 にだけ残る
function replays() { if (!fs.existsSync(RPD)) return []; const L = [...new Set(fs.readdirSync(RPD).filter(f => f.endsWith('.gz')).map(f => f.slice(0, 10)))].sort(), old = new Set(L.slice(0, -KEEP)); for (const f of fs.readdirSync(RPD)) if (old.has(f.slice(0, 10))) fs.unlinkSync(path.join(RPD, f)); return L.slice(-KEEP); }
// 前の名前のデータを、今の名前に直す。先にページのデータを直すので、途中で止まってもやり直せる
// W.named: ひらがなの名前を直した日 / W.mix: 重なりを直し、外国人選手を入れた日 d と、その対応 m。どちらも初めから今の名前なら ''
function names(W) {
  if (W.named === undefined) { NM.pages(OUT); W = JSON.parse(NM.rename(JSON.stringify(W))); W.named = W.last; }
  if (!W.mix) { const dir = path.join(OUT, 'days'), said = fs.existsSync(dir) ? fs.readdirSync(dir).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') : '', m = mix(W.G, W.seed, said, JSON.stringify(W)), fix = NM.swap(m); NM.pages(OUT, fix); W = JSON.parse(fix(JSON.stringify(W))); W.mix = { d: W.last, m }; }
  const until = [W.named, W.mix.d].sort().pop(), fix = NM.swap(W.mix.m); if (until) NM.replays(RPD, until, s => fix(NM.rename(s))); W = CT.migrate(W, OUT); CT.replays(W, RPD); return W;
}
function main(until = jst()) {
  if (!/^\d{4}-\d\d-\d\d$/.test(until)) throw Error('日付は YYYY-MM-DD で指定してください');
  let W = read(STATE, null); if (W) W = names(W); const index = read(path.join(OUT, 'index.json'), { days: [] }); let d = W && W.last ? plus(W.last, 1) : until, n = 0; if (!W) W = { ...create(process.env.SHIOMI_SEED || 'shiomi'), named: '' };
  // 前の版のデータを直す。今日の分が終わっていて、次の日に進まないときも要る
  C.E = true; seed(`${W.seed}:特性`); migrate(W, A); SR.migrate(W, A); SM.migrate(W); L8.ensure(W); if (W.last) baseline(W); if (d > until) console.log(`${W.last} まで進んでいます。今日の分は終わっています。`);
  for (; d <= until && n < MAX; d = plus(d, 1), n++) { const day = run(W, d); publish(W, day, index); console.log(`${d} ${day.no}日目 ${day.head}`); }
  index.rp = replays(); summary(W, index); write(path.join(OUT, 'index.json'), index); write(path.join(OUT, 'league.json'), L8.summary(W)); write(STATE, W); return n;
}
module.exports = { main, plus };
if (require.main === module) main(process.argv[2]);
