// 使い方: node src/daily.js [YYYY-MM-DD]  … 前回の翌日から指定日(省略時は日本時間の今日)まで、1日ずつ進めて保存する。
//         node src/daily.js next … 日付に関係なく、1日だけ進める / stay … 進めずに、ページのデータだけを今のプログラムで作り直す(開発は1日に4回進むので、この2つを使う)
// 今日の分が終わっていれば何もしない。実行が飛んだ日は、まとめて追いつく(最大 MAX 日)。
const fs = require('fs'), path = require('path'), { C, VB } = require('./game.js'), { create, run, table } = require('./day.js'), L8 = require('./league.js'), NM = require('./names.js'), { mix } = require('./people.js'), { migrate } = require('./tokusei.js'), CD = require('./choushi.js'), SR = require('./series.js'), SM = require('./stamina.js'), JP = require('./jump.js'), CT = require('./cast.js'), ONE = require('./one.js'), { seed } = require('./random.js');
const ROOT = process.env.SHIOMI_DIR || path.join(__dirname, '..'), STATE = path.join(ROOT, 'data/state.json'), OUT = path.join(ROOT, 'site/data'), RPD = path.join(OUT, 'replays'), KEEP = 7, LOG = 30, EV = 60, MAX = 14, DAY = 864e5;
const jst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
// KEEP: 日報と観戦の記録を残す日数。画面で開けるのは最新の日だけだが、更新の前から開いたままのページが前の日を読むので、少し残す / LOG: 選手の1日の記録を残す日数 / EV: 選手の出来事を残す件数(site/app.js の「これまでの歩み」と同じ)
// 1日の乱数の種に足す言葉: 環境と、動かした時刻(秒まで)。開発と本番で違う結果になり、動かすまで先の結果が分からない。テスト用の合言葉があるときは足さず、毎回同じ結果にする
const salt = (env = process.env, now = Date.now()) => env.SHIOMI_SEED ? '' : `${env.GAME || '手元'}:${new Date(now + 9 * 36e5).toISOString().slice(0, 19)}`;
const read = (f, z) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : z;
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const r1 = v => Math.round(v * 10) / 10;

// 選手の1日の記録: [何日目, 日付, その日のポジションでの総合力(控えは null), 5つの能力, 調子, スタミナ, 試合の前の体力(%), 試合で減った分(%), ジャンプ]。後から増えたものは後ろに足し、前の記録を読めるようにしている
const entry = (p, no, d, cd) => [no, d, p.role ? r1(C.ovr(p, p.role)) : null, ...C.SK.slice(0, 5).map(k => r1(p[k])), cd, r1(p.sta)];
function publish(W, day) { // 表示用のデータを書き出す
  const G = W.G, { note, rps, ...pub } = day; (rps || []).forEach((z, i) => { const f = path.join(RPD, `${day.d}-${i}.json.gz`); fs.mkdirSync(RPD, { recursive: true }); fs.writeFileSync(f, z); }); write(path.join(OUT, 'days', day.d + '.json'), pub);
  const all = L8.world(G);
  for (const [pid, { p, club }] of all) {
    const f = path.join(OUT, 'players', pid + '.json'), P = read(f, { id: pid, name: p.name, log: [], ev: [] }); P.club = club; delete P.role; delete P.wk;
    P.log.push([...entry(p, day.no, day.d, CD.show(W, p)[0]), ...(W.hp.v[pid] || [100, 0]), r1(p.jmp)]); for (const x of note[pid] || []) P.ev.push([day.d, x.k, x.t]); P.log = P.log.slice(-LOG); P.ev = P.ev.slice(-EV); write(f, P);
  }
}
function summary(W) { // ページ全体で使うもの。チームと選手は league.json にある
  const G = W.G; return { v: 2, seed: W.seed, last: W.last, no: W.no, s: G.season, phase: G.phase, table: table(G), leagues: W.leagues, trait: Object.fromEntries(Object.values(VB.TRAIT).map(t => [t[0], t[1]])), rp: replays() };
}
// 記録のない選手に、今の能力を最初の記録として書く
function baseline(W) { for (const [id, { p, club }] of L8.world(W.G)) { const f = path.join(OUT, 'players', id + '.json'); if (!fs.existsSync(f)) write(f, { id, name: p.name, log: [entry(p, W.no, W.last, null)], ev: [], club }); } }
// 観戦できる日。ページに載せるのは直近 KEEP 日分で、それより古い記録は R2 にだけ残る
function replays() { if (!fs.existsSync(RPD)) return []; const L = [...new Set(fs.readdirSync(RPD).filter(f => f.endsWith('.gz')).map(f => f.slice(0, 10)))].sort(), old = new Set(L.slice(0, -KEEP)); for (const f of fs.readdirSync(RPD)) if (old.has(f.slice(0, 10))) fs.unlinkSync(path.join(RPD, f)); return L.slice(-KEEP); }
// 最終順位を残していなかったころのシリーズに、終わった日の日報から足す。日報を消す前に行う
function standings(W) { for (const l of W.leagues) if (!l.rank && l.d) { const t = read(path.join(OUT, 'days', l.d + '.json'), {}).table; if (t) l.rank = t.map(x => [VB.CLUBS.findIndex(c => c.name === x.name), x.w, x.l, x.s]); } }
// 日報は、直近 KEEP 日分だけを残す
function trim() { const dir = path.join(OUT, 'days'); if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(0, -KEEP)) fs.unlinkSync(path.join(dir, f)); }
// 前の名前のデータを、今の名前に直す。先にページのデータを直すので、途中で止まってもやり直せる
// W.named: ひらがなの名前を直した日 / W.mix: 重なりを直し、外国人選手を入れた日 d と、その対応 m。どちらも初めから今の名前なら ''
function names(W) {
  if (W.named === undefined) { NM.pages(OUT); W = JSON.parse(NM.rename(JSON.stringify(W))); W.named = W.last; }
  if (!W.mix) { const dir = path.join(OUT, 'days'), said = fs.existsSync(dir) ? fs.readdirSync(dir).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') : '', m = mix(W.G, W.seed, said, JSON.stringify(W)), fix = NM.swap(m); NM.pages(OUT, fix); W = JSON.parse(fix(JSON.stringify(W))); W.mix = { d: W.last, m }; }
  const until = [W.named, W.mix.d].sort().pop(), fix = NM.swap(W.mix.m); if (until) NM.replays(RPD, until, s => fix(NM.rename(s))); W = CT.migrate(W, OUT); CT.replays(W, RPD); return W;
}
function main(until = jst()) {
  let W = read(STATE, null); if (until === 'next' || until === 'stay') until = !W || !W.last ? jst() : until === 'next' ? plus(W.last, 1) : W.last; const add = salt();
  if (!/^\d{4}-\d\d-\d\d$/.test(until)) throw Error('日付は YYYY-MM-DD で指定してください');
  if (W) { ONE.migrate(W); W = names(W); } let d = W && W.last ? plus(W.last, 1) : until, n = 0; if (!W) W = { ...create(process.env.SHIOMI_SEED || 'shiomi'), named: '' };
  // 前の版のデータを直す(W.lh・p.lh は、なくした利き手の印)。今日の分が終わっていて、次の日に進まないときも要る
  seed(`${W.seed}:特性`); migrate(W); SR.migrate(W); SM.migrate(W); JP.migrate(W); L8.ensure(W); if (W.lh) { delete W.lh; for (const p of W.G.teams.flatMap(T => T.p)) delete p.lh; } if (W.last) CD.start(W, W.last); for (const T of W.G.teams) if (!T.p.some(p => p.sub)) C.bench(T.p.slice(7)); standings(W); if (W.last) baseline(W); if (d > until) console.log(`${W.last} まで進んでいます。今日の分は終わっています。`);
  for (; d <= until && n < MAX; d = plus(d, 1), n++) { const day = run(W, d, add); publish(W, day); console.log(`${d} ${day.no}日目 ${day.lg.head}`); }
  write(path.join(OUT, 'index.json'), summary(W)); write(path.join(OUT, 'league.json'), L8.summary(W)); write(STATE, W); trim(); return n;
}
// 今の160人のまま、1日目の前に戻す。前のデータは手元から消える(R2 には控えが残る)。使い方は src/restart.js
function restart() {
  const W = { ...create('shiomi', CT.begin()), named: '' }; JP.migrate(W); fs.rmSync(OUT, { recursive: true, force: true }); write(STATE, W);
}
module.exports = { main, plus, restart, salt };
if (require.main === module) main(process.argv[2]);
