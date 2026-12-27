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
  // 役割と特性: 転向しても人数がそろい、能力は特性の分だけ変わる。4つまでで、移籍しても残る
  { const { create, run } = require('../src/day.js'), { plus } = require('../src/daily.js'), W = create('role'), all = () => [W.G.squad, ...W.G.teams.map(T => T.p)].flat(), K = ['atk', 'blk', 'srv', 'rec', 'set'], own = p => K.map(k => Math.round((p[k] - (p.bg || []).reduce((a, [x, n]) => a + (x === k ? n : 0), 0)) * 1000) / 1000); let turns = 0, got = 0;
    for (let i = 0; i < 80; i++) { const was = new Map(all().map(p => [p.pid, own(p)])), d = run(W, plus('2027-01-01', i)); got += d.wake.length;
      for (const p of all()) { A.ok((p.bg || []).length <= 4); if (was.has(p.pid)) A.deepEqual(own(p), was.get(p.pid), '特性のほかでは、能力は変わらない'); }
      for (const x of d.wake.filter(x => x.off !== false)) { const p = all().find(p => p.pid === x.p); if (p) A.ok(p.bg.some(t => t[0] === x.t[0] && t[1] === x.t[1])); A.ok(d.note[x.p].some(e => e.t.includes('特性'))); }
      if (d.kind === 'review') { turns += d.turns.length; for (const t of d.turns) A.notEqual(t.from, t.to); continue; }
      W.G.teams.forEach(T => { A.equal(T.p.length, 12); T.p.slice(0, 7).forEach((p, s) => A.equal(p.role, ['S', 'OH', 'MB', 'OP', 'OH', 'MB', 'L'][s])); }); }
    A.ok(turns > 3, '監督が選手を転向させる'); A.ok(got > 80 * 96 * .05 * .8 && got < 80 * 96 * .05 * 1.2, `目覚めた人数 ${got}`); }
  // 特性の引き方: 割合が決めたとおりで、5つ目からは一番低いものより高いときだけ入れ替わる
  { const TK = require('../src/tokusei.js'), RD = require('../src/random.js'), N = 400000, c = Array(31).fill(0), by = {}; RD.seed('tokusei'); for (let i = 0; i < N; i++) { const [k, n] = TK.roll(); c[n]++; by[k] = (by[k] || 0) + 1; } A.equal(c[0], 0); A.equal(c.reduce((a, b) => a + b), N);
    [.6, .3, .08, .016, .003, .001].forEach((q, i) => { const s = c.slice(i * 5 + 1, i * 5 + 6), v = s.reduce((a, b) => a + b) / N; A.ok(Math.abs(v - q) < 5 * Math.sqrt(q / N), `+${i * 5 + 1}〜 ${v}`); A.ok(s.every(Boolean)); }); for (const v of Object.values(by)) A.ok(Math.abs(v / N - .2) < .005); A.equal(Object.keys(by).length, 5);
    const p = { atk: 60, blk: 60, srv: 60, rec: 60, set: 60 }; for (const t of [['atk', 5], ['atk', 3], ['rec', 9], ['set', 4]]) A.equal(TK.give(p, t), null); A.equal(p.atk, 68); A.equal(TK.give(p, ['blk', 3]), false, '同じ数では入れ替わらない'); A.equal(p.blk, 60); A.deepEqual(TK.give(p, ['blk', 12]), ['atk', 3]); A.equal(p.atk, 65); A.equal(p.blk, 72); A.equal(p.bg.length, 4);
    // 毎日少しずつ伸びていたころのデータから続けられる
    const { create, run } = require('../src/day.js'), W = create('old'), G = W.G; delete W.bg; W.coach.type = G.co = 'dev'; W.pol.id = 'young'; G.squad[0].tr = ['hard']; G.squad[1].tr = ['late', 'mood']; G.teams[0].p[0].tr = ['late']; G.squad[2].atk = 101.5; Object.assign(G.squad[3], { bx: 3, lb: 2, fo: 'atk' }); G.riv = { a: 1, b: 4, left: 2 }; G.gain = {}; G.ev = { id: 'camp', a: G.squad[4].n, b: 0, res: '' }; const q = G.squad[2], name = W.coach.name;
    for (let i = 1; i < 10; i++) run(W, `2027-01-0${i}`); A.equal(W.coach.name, name); A.ok(!/"(hard|late|dev|young|camp)"/.test(JSON.stringify([W.coach, G, W.pol]))); A.equal(q.atk - (q.bg || []).reduce((a, [k, n]) => a + (k === 'atk' ? n : 0), 0), 101.5, '今までに伸びた分は残る'); }
  // 調子: 波は番号だけで決まり、型ごとの幅に収まって、長く見れば平均0。記録する能力は変えず、試合の能力にだけ足す
  { const CD = require('../src/choushi.js'), { C } = require('../src/game.js'), { create, run } = require('../src/day.js'), D = i => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), by = {}, at = new Set();
    for (let i = 1; i <= 1000; i++) { const t = CD.of('x', 'p' + i), L = Array.from({ length: t.days * 4 }, (_, d) => CD.wave('x', 'p' + i, D(d))); by[t.n] = (by[t.n] || 0) + 1; at.add(t.at); A.ok(L.every(v => Math.abs(v) <= t.amp)); A.ok(Math.max(...L) > t.amp * .85); A.ok(Math.abs(L.reduce((a, b) => a + b)) < 1e-6); A.ok(t.days % 8); }
    A.equal(Object.keys(by).length, 5); A.ok(Object.values(by).every(n => n > 150 && n < 250), JSON.stringify(by)); A.ok(at.size > 990, '始まりの位置は一人ひとり違う'); A.deepEqual([7, 3, 0, -3, -7].map(CD.level), [0, 1, 2, 3, 4]); A.deepEqual(CD.TYPE.map(t => t[2]), [8, 5, 12, 6, 10]);
    const W = create('mood'), G = W.G; run(W, D(0)); const p = G.teams[2].p[3], q = C.foeTeam(G, 2).p[3], th = C.theme(G)[2]; delete p.nw; A.ok(Math.abs(C.foeTeam(G, 2).p[3].atk - p.atk - C.org(G) - (th.atk || 0) - CD.wave('mood', p.pid, D(0))) < 1e-9); const o = G.squad.find(p => p.n === G.line[1]); A.ok(Math.abs(C.ownTeam(G).p[1].rec - o.rec + (o.nw || 0) * .4 - (th.rec || 0) - CD.wave('mood', o.pid, D(0))) < 1e-9);
    A.equal(Object.keys(W.cd.v).length, 96); for (const id in W.cd.v) A.ok(Number.isFinite(W.cd.v[id])); }
  for (const p of J(a, 'site/data/league.json').teams.flatMap(t => t.players)) { A.equal(p.cd.length, 4); A.equal(J(a, `site/data/players/${p.id}.json`).log.at(-1)[8], p.cd[0]); } A.ok(D.paper.hot.every(x => x.p && x.name));
  // 今日の分が終わった後に新しい版が届いても、更新は止まらず、データはその日のうちに直る
  { const o = tmp(), f = o + '/data/state.json', read = () => fs.readFileSync(f, 'utf8'), sk = W => [W.G.squad, ...W.G.teams.map(T => T.p)].flat().map(p => [p.pid, p.atk, p.blk, p.srv, p.rec, p.set]); try {
    day(o, '2027-01-01'); const W = JSON.parse(read()); delete W.bg; W.coach.type = W.G.co = 'dev'; W.pol.id = 'young'; W.G.squad[0].tr = ['hard']; W.G.teams[0].p[0].tr = ['late']; fs.writeFileSync(f, JSON.stringify(W));
    A.match(day(o, '2027-01-01'), /終わっています/); const s = read(), X = JSON.parse(s), I = J(o, 'site/data/index.json'); A.equal(X.bg, 1); A.equal(X.last, '2027-01-01'); A.deepEqual(sk(X), sk(W)); A.equal(I.coach.name, W.coach.name); A.equal(I.coach.n, '情熱型'); A.ok(!/"(hard|late|dev|young)"/.test(JSON.stringify([X.coach, X.G, X.pol])));
    day(o, '2027-01-01'); A.equal(read(), s); day(o, '2027-01-02'); A.equal(J(o, 'site/data/index.json').last, '2027-01-02'); } finally { fs.rmSync(o, { recursive: true }); } }
  const real = path.join(__dirname, '../data/state.json'); if (fs.existsSync(real)) { const W = JSON.parse(fs.readFileSync(real)); require('../src/day.js').run(W, '2099-01-01'); } // 本物の続きも計算できるか(保存しない)
  console.log('すべて通りました');
} finally { fs.rmSync(a, { recursive: true }); fs.rmSync(b, { recursive: true }); fs.rmSync(c, { recursive: true }); fs.rmSync(e, { recursive: true }); }
