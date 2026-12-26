// 使い方: npm test  … 日次処理の約束ごとを確かめる(本物のデータには触れない)
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), A = require('assert');
const day = (dir, d) => execFileSync('node', [path.join(__dirname, '../src/daily.js'), d], { stdio: 'pipe', env: { ...process.env, SHIOMI_DIR: dir, SHIOMI_SEED: 'test' } }).toString(), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'shiomi-'));
const J = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f))), a = tmp(), b = tmp();
try {
  day(a, '2027-01-01'); day(b, '2027-01-01'); const s1 = fs.readFileSync(a + '/data/state.json', 'utf8');
  A.match(day(a, '2027-01-01'), /終わっています/); A.equal(fs.readFileSync(a + '/data/state.json', 'utf8'), s1, '同じ日に2回動かしても進まない');
  for (let i = 2; i <= 9; i++) day(a, `2027-01-0${i}`); day(b, '2027-01-09'); A.deepEqual(J(b, 'data/state.json'), J(a, 'data/state.json'), '休んだ日をまとめて進めても、毎日進めたときと同じ結果になる'); A.deepEqual(J(b, 'site/data/index.json'), J(a, 'site/data/index.json'));
  const I = J(a, 'site/data/index.json'); A.equal(I.days.length, 9); A.equal(I.days[7].kind, 'review'); A.equal(I.days[8].s, 2); for (const p of [...I.squad, ...I.gone]) A.ok(J(a, `site/data/players/${p.id}.json`).log.length); A.ok(!/undefined|NaN/.test(JSON.stringify(I)));
  A.throws(() => day(a, 'x'), /日付/);
  const L = J(a, 'site/data/league.json'), D = J(a, 'site/data/days/2027-01-03.json'), F = L.teams.flatMap(t => t.players); A.equal(L.teams.length, 8); A.equal(new Set(F.map(p => p.id)).size, F.length); A.equal(D.games.length, 4); A.equal(new Set(D.games.flatMap(g => [g.a, g.b])).size, 8, '毎日8チームすべてが1試合ずつ');
  for (const g of D.games) A.equal(g.won[0] > g.won[1], g.sets.filter(s => s[0] > s[1]).length > g.sets.filter(s => s[0] < s[1]).length); A.equal(D.table.reduce((x, t) => x + t.w, 0), 12); for (const p of F) A.ok(J(a, `site/data/players/${p.id}.json`).log.length); A.equal(L.next.length, 4); A.ok(!/undefined|NaN/.test(JSON.stringify(L) + JSON.stringify(D)));
  const real = path.join(__dirname, '../data/state.json'); if (fs.existsSync(real)) { const W = JSON.parse(fs.readFileSync(real)); require('../src/day.js').run(W, '2099-01-01'); } // 本物の続きも計算できるか(保存しない)
  console.log('すべて通りました');
} finally { fs.rmSync(a, { recursive: true }); fs.rmSync(b, { recursive: true }); }
