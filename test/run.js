// 使い方: npm test  … 日次処理の約束ごとを確かめる(本物のデータには触れない)
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), A = require('assert');
const day = (dir, d) => execFileSync('node', [path.join(__dirname, '../src/daily.js'), d], { stdio: 'pipe', env: { ...process.env, SHIOMI_DIR: dir, SHIOMI_SEED: 'test' } }).toString(), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'shiomi-'));
const J = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f))), a = tmp(), b = tmp(), c = tmp(), e = tmp();
try {
  day(a, '2027-01-01'); day(b, '2027-01-01'); const s1 = fs.readFileSync(a + '/data/state.json', 'utf8');
  A.match(day(a, '2027-01-01'), /終わっています/); A.equal(fs.readFileSync(a + '/data/state.json', 'utf8'), s1, '同じ日に2回動かしても進まない');
  for (let i = 2; i <= 9; i++) day(a, `2027-01-0${i}`); day(b, '2027-01-09'); A.deepEqual(J(b, 'data/state.json'), J(a, 'data/state.json'), '休んだ日をまとめて進めても、毎日進めたときと同じ結果になる'); A.deepEqual(J(b, 'site/data/index.json'), J(a, 'site/data/index.json'));
  const I = J(a, 'site/data/index.json'); A.equal(I.days.length, 9); A.equal(I.days[7].kind, 'review'); A.equal(I.days[8].s, 2); for (const p of [...I.squad, ...I.gone]) A.ok(J(a, `site/data/players/${p.id}.json`).log.length); A.ok(!/undefined|NaN/.test(JSON.stringify(I)));
  A.throws(() => day(a, 'x'), /日付/);
  const L = J(a, 'site/data/league.json'), D = J(a, 'site/data/days/2027-01-03.json'), F = L.teams.flatMap(t => t.players); A.equal(L.teams.length, 8); A.equal(new Set(F.map(p => p.id)).size, F.length); A.equal(D.games.length, 4); A.equal(new Set(D.games.flatMap(g => [g.a, g.b])).size, 8, '毎日8チームすべてが1試合ずつ');
  for (const x of I.days) A.ok(!/総合/.test(JSON.stringify(J(a, `site/data/days/${x.d}.json`))), '総合力の数字は記事に出さない');
  // 紙面: 毎日1枚。4試合すべてが載り、写真の場面はメインの試合の記録の中にある
  for (const x of I.days) { const p = J(a, `site/data/days/${x.d}.json`).paper; A.ok(p.big && p.sub && p.kick && p.lead.length > 2 && p.say.length); A.equal(p.tops.length, 5); if (x.kind === 'match') { A.deepEqual([p.g, ...p.games.map(g => g.g)].sort(), [0, 1, 2, 3]); A.ok(p.photo); } A.ok(!/undefined|NaN|\{\w\}/.test(JSON.stringify(p))); }
  for (const g of D.games) A.equal(g.won[0] > g.won[1], g.sets.filter(s => s[0] > s[1]).length > g.sets.filter(s => s[0] < s[1]).length); A.equal(D.table.reduce((x, t) => x + t.w, 0), 12); for (const p of F) A.ok(J(a, `site/data/players/${p.id}.json`).log.length); A.equal(L.next.length, 4); A.ok(!/undefined|NaN/.test(JSON.stringify(L) + JSON.stringify(D)));
  // 観戦の記録: 毎日4試合あり、最後の得点が結果と合い、状態のファイルには混ざらない
  const un = f => JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(a, 'site/data/replays', f)))); A.deepEqual(I.rp, I.days.filter(d => d.kind === 'match').map(d => d.d)); A.ok(!('rps' in D)); A.ok(!/"F0"|"steps"/.test(fs.readFileSync(a + '/data/state.json', 'utf8')));
  D.games.forEach((g, i) => { const R = un(`${D.d}-${i}.json.gz`), won = [0, 0]; A.deepEqual(R.sets, g.sets); A.equal(R.a, g.a); R.sets.forEach((s, k) => { won[s[0] > s[1] ? 0 : 1]++; A.deepEqual(R.r.filter(r => r.n === k + 1).pop().s, s); }); A.deepEqual(won, g.won); for (const r of R.r) { A.ok(r.t.length && r.k.length === 2); for (const s of r.t) A.ok(s.o.every(Number.isFinite)); } });
  // 名前: 古い名前のデータから進めても、初めから今の名前で進めたときと同じになり、古い名前はどこにも残らない
  { const N = require('../src/names.js'), zlib = require('zlib'), all = (dir, x = '') => fs.readdirSync(path.join(dir, x), { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(dir, path.join(x, e.name)) : [path.join(x, e.name)]).sort();
    const text = f => f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)).toString() : fs.readFileSync(f, 'utf8'), back = new Map([...N.MAP].map(([o, n]) => [n, o])), re = new RegExp([...back.keys()].sort((x, y) => y.length - x.length).join('|'), 'g');
    A.equal(back.size, N.MAP.size, '新しい名前は重ならない'); for (const n of back.keys()) A.equal(N.rename(n), n);
    fs.cpSync(a, c, { recursive: true }); for (const x of all(c)) { const f = path.join(c, x), t = text(f).replace(re, n => back.get(n)).replace(/,"named":""/, ''); fs.writeFileSync(f, x.endsWith('.gz') ? zlib.gzipSync(t) : t); }
    A.notEqual(text(c + '/data/state.json'), text(a + '/data/state.json')); const keep = path.join(c, 'site/data/replays', `${D.d}-0.json.gz`), raw = fs.readFileSync(keep);
    for (const x of ['2027-01-09', '2027-01-10']) { day(a, x); day(c, x); fs.writeFileSync(keep, raw); day(c, x); } // 観戦の記録は、毎回 R2 から古い名前のまま戻ってくる
    A.deepEqual(all(c), all(a)); const bare = f => text(f).replace(/,"named":"[^"]*"/, ''); for (const x of all(a)) A.ok(bare(path.join(c, x)) === bare(path.join(a, x)), x + ' に名前の違いが残っている'); }
  // 名前の重なりと外国人選手: 前のデータから進めると、各チームに外国人選手が入り、下の名前の重なりがなくなる。途中で止まってやり直しても同じになる
  { const P = require('../src/people.js'), { swap } = require('../src/names.js'), rosters = W => [W.G.squad, ...W.G.teams.map(T => T.p)], all = (dir, x = '') => fs.readdirSync(path.join(dir, x), { withFileTypes: true }).flatMap(f => f.isDirectory() ? all(dir, path.join(x, f.name)) : [path.join(x, f.name)]);
    A.equal(new Set(P.SEI).size, P.SEI.length); A.equal(new Set(P.MEI).size, P.MEI.length); A.equal(P.family('アナ・シルバ'), 'シルバ'); A.equal(P.given('朝倉 日向'), '日向');
    fs.cpSync(b, e, { recursive: true }); const W0 = J(e, 'data/state.json'), to = [...rosters(W0).flat(), ...W0.G.cand, ...W0.G.fa].filter(p => p.nat).map((p, i) => [p.name, `${P.SEI.filter(s => !JSON.stringify(W0).includes(s))[i]} 七海`]), old = swap(to); A.ok(to.length >= 8);
    for (const x of all(e).filter(x => x.endsWith('.json'))) fs.writeFileSync(path.join(e, x), old(fs.readFileSync(path.join(e, x), 'utf8')).replace(/,"nat":"[^"]*"/g, '').replace(/"mix":\{"d":"","m":\[\]\},/, ''));
    const s0 = fs.readFileSync(e + '/data/state.json'), A0 = J(e, 'data/state.json'); A.ok(!A0.mix); day(e, '2027-01-09'); const s1 = fs.readFileSync(e + '/data/state.json', 'utf8'), W1 = JSON.parse(s1);
    fs.writeFileSync(e + '/data/state.json', s0); day(e, '2027-01-09'); A.equal(fs.readFileSync(e + '/data/state.json', 'utf8'), s1, 'やり直しても同じ名前になる');
    for (const T of rosters(W1)) { const n = T.filter(p => p.nat).length; A.ok(n >= 1 && n <= P.LIMIT, '外国人選手は、各チーム1〜2人'); } const g = rosters(W1).flat().map(p => P.given(p.name)); A.equal(new Set(g).size, g.length, '下の名前は重ならない');
    const bare = W => rosters(W).map(T => T.map(({ name, nat, bm, ...p }) => p)); A.deepEqual(bare(W1), bare(A0), '名前と出身国のほかは変わらない');
    for (const x of all(e).filter(x => x.startsWith('site') && !x.includes('replays'))) { const t = fs.readFileSync(path.join(e, x), 'utf8'); for (const [n] of W1.mix.m) A.ok(!t.includes(n), `${x} に前の名前「${n}」が残っている`); }
    A.ok(!W1.mix.m.some(([, n]) => JSON.stringify(A0).includes(n)), '前からある名前とは重ならない'); }
  // 攻守のつり合い: 同じ量だけ伸ばすなら、大きく育ったとき、攻撃に寄せても役割どおりより強くなりすぎない。守りが育てば、強い攻撃も止められる
  { const { VB, C } = require('../src/game.js'), RD = require('../src/random.js'), G = require('../src/day.js').create('balance').G, K = ['atk', 'blk', 'rec']; RD.seed('balance');
    const add = (T, f) => { T.p = T.p.map(p => ({ ...p })); T.p.forEach(f); return T; }, rate = (f, g, n = 400) => { let w = 0; for (let i = 0; i < n; i++) { const t = i % 7, s = i >> 3 & 1, X = add(C.foeTeam(G, t), f), Y = add(C.foeTeam(G, t), g), M = VB.match(s ? Y : X, s ? X : Y, 25, 3); C.offset(M); while (!M.over) VB.rally(M, { serve: 'aim', block: 'read', attack: 'bal', w: M.t[0].w }); w += M.won[s] > M.won[1 - s]; } return w / n; };
    const spike = p => { p[{ S: 'set', L: 'rec' }[p.role] || 'atk'] += 75; }, role = p => { for (const [k, w] of Object.entries(C.WT[p.role])) p[k] += 75 * w; }, up = (d, ...k) => p => k.forEach(x => p[x] += d), x = rate(spike, role), y = rate(up(50, 'atk'), up(50, 'blk', 'rec')), z = rate(up(50, ...K), up(50, ...K));
    A.ok(x > .3 && x < .55, `攻撃寄り 対 役割どおり ${x}`); A.ok(y < .2, `攻撃+50 対 守り+50 ${y}`); A.ok(z > .4 && z < .6, `同じだけ伸ばす ${z}`); }
  // 選手の絵: 対応表にある選手の絵と、背景12枚がすべてある
  { const dir = path.join(__dirname, '../site'), ART = new Function(fs.readFileSync(path.join(dir, 'art.js'), 'utf8') + 'return ART;')(), no = Object.values(ART); A.ok(no.length); A.equal(new Set(no).size, no.length); for (const f of [...no.flatMap(n => [`${n}-b`, `${n}-f`]), ...Array.from({ length: 12 }, (_, i) => `bg${i}`)]) A.ok(fs.existsSync(path.join(dir, 'art', f + '.webp')), f); for (const n of Object.keys(ART)) A.ok(!/\s/.test(n), n); }
  // 手引き: 値の抜けがなく、総合力の数字を出さず、目次のボタンの行き先がすべてある
  { const { page } = new Function(fs.readFileSync(path.join(__dirname, '../site/guide.js'), 'utf8') + 'return GUIDE;')(), RN = { S: 'セッター', OH: 'アウトサイド', MB: 'ミドル', OP: 'オポジット', L: 'リベロ' }, ALL = new Map(L.teams.flatMap(t => t.players).map(p => [p.id, p]));
    const h = page({ RN, LG: L, I, ALL, esc: String, face: p => p.name, nm: id => ALL.get(id).name }); A.ok(!/undefined|NaN|総合/.test(h)); for (const [, id] of h.matchAll(/data-jump="(\w+)"/g)) A.ok(h.includes(`id="${id}"`), id); for (const t of Object.keys(I.trait)) A.ok(h.includes(t), t); A.equal((h.match(/汐見では<br>/g) || []).length, 5); }
  // 役割と成長: 転向しても人数がそろい、相手チームの選手も一人ひとり違う伸び方をする
  { const { create, run } = require('../src/day.js'), { plus } = require('../src/daily.js'), W = create('role'), sum = p => p.atk + p.blk + p.srv + p.rec + p.set, need = { S: 2, OH: 3, MB: 3, OP: 2, L: 1 }; let turns = 0;
    for (let i = 0; i < 80; i++) { const was = new Map(W.G.teams.flatMap(T => T.p.map(p => [p.pid, sum(p)]))), d = run(W, plus('2027-01-01', i)); if (d.kind === 'review') { turns += d.turns.length; for (const t of d.turns) A.notEqual(t.from, t.to); continue; }
      const up = W.G.teams.flatMap(T => T.p).filter(p => was.has(p.pid)).map(p => sum(p) - was.get(p.pid)); A.ok(up.every(v => v > -1e-6 && v < 12), '能力は急に変わらない'); if (d.w < 7) A.ok(new Set(up.map(v => v.toFixed(3))).size > 20, '伸び方は一人ひとり違う');
      W.G.teams.forEach(T => { A.equal(T.p.length, 12); T.p.slice(0, 7).forEach((p, s) => A.equal(p.role, ['S', 'OH', 'MB', 'OP', 'OH', 'MB', 'L'][s])); }); }
    A.ok(turns > 3, '監督が選手を転向させる'); }
  const real = path.join(__dirname, '../data/state.json'); if (fs.existsSync(real)) { const W = JSON.parse(fs.readFileSync(real)); require('../src/day.js').run(W, '2099-01-01'); } // 本物の続きも計算できるか(保存しない)
  console.log('すべて通りました');
} finally { fs.rmSync(a, { recursive: true }); fs.rmSync(b, { recursive: true }); fs.rmSync(c, { recursive: true }); fs.rmSync(e, { recursive: true }); }
