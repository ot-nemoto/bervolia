// 使い方: node test/long.js [世界の名前...]  … DAYS 日ぶん進め、偏りと矛盾を調べる(保存はしない)
const { VB, C } = require('../src/game.js'), { create, run } = require('../src/day.js'), { plus } = require('../src/daily.js'), N = +(process.env.DAYS || 365);
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['a']) {
  const W = create(name), Z = f => Array(8).fill(0).map(f || (() => 0)), win = Z(), cup = Z(), hurt = Z(), left = [], heads = {}, bad = new Set(), big = {}, own = p => C.sum(p) - (p.bg || []).reduce((a, x) => a + x[1], 0), pool = G => G.teams.flatMap(T => T.p); let sets = 0, ace = 0, amax = 0, wake = 0, miss = 0, turns = 0, side = 0, games = 0;
  const home = Object.fromEntries(W.G.teams.flatMap((T, i) => T.p.map(p => [p.pid, i])));
  for (let i = 0; i < N; i++) {
    Object.assign(W, JSON.parse(JSON.stringify(W))); const base = new Map(pool(W.G).map(p => [p.pid, own(p)])), d = run(W, plus('2027-01-01', i)), G = W.G, t = JSON.stringify(d), all = pool(G);
    if (/undefined|NaN|null年|\[object/.test(t)) throw Error(`${name} ${d.d} 文章に不正な値: ${t.match(/.{60}(undefined|NaN|\[object).{40}/)}`);
    (t.match(/.{8}(\d歳|年目|シーズン|引退|週間|今週|来週|画面|タブ|ましょう).{8}/g) || []).forEach(x => bad.add(x));
    if (new Set(all.map(p => p.name)).size !== 96 || new Set(all.map(p => p.pid)).size !== 96 || G.teams.some(T => T.p.length !== 12)) throw Error('96人・12人ずつが崩れた ' + d.d); if (G.teams.some(T => T.p.filter(p => p.nat).length > 2)) throw Error('外国人枠を超えた ' + d.d); if (G.teams.some(T => T.p.some((p, s) => p.role !== C.SLOT[s]))) throw Error('役割の並びが崩れた ' + d.d);
    for (const p of all) if (Math.abs(own(p) - base.get(p.pid)) > .01) throw Error(`特性のほかで能力が変わった ${d.d} ${p.name}`); wake += d.wake.length; miss += d.wake.filter(x => x.off === false).length; d.wake.forEach(x => { const k = Math.ceil(x.t[1] / 5) * 5; big[k] = (big[k] || 0) + 1; });
    for (const [i, T] of G.teams.entries()) for (const p of T.p) if (home[p.pid] !== i) throw Error(`チームを移った選手がいる ${d.d} ${p.name}`); turns += d.turns.length; G.teams.forEach((T, i) => hurt[i] += T.p.filter(p => p.hurt).length); if (d.kind !== 'match') continue;
    for (const g of d.games) { const a = g.won[0] > g.won[1]; win[a ? g.a : g.b]++; side += a; games++; sets += g.sets.length; for (const x of g.st.flat()) { ace += x[4]; amax = Math.max(amax, x[4]); } } heads[d.paper.big] = (heads[d.paper.big] || 0) + 1; if (d.champ) { cup[d.champ.id]++; left.push(d.champ.left); }
  }
  const show = L => VB.CLUBS.map((c, i) => c.short + L[i]).join(' ');
  console.log(`${name}: 勝率(%) ${show(win.map(v => Math.round(v / games * 400)))}\n  優勝 ${show(cup)} 決まったときの残り試合 ${left.join(' ')} 左のコートの勝率 ${(side / games * 100).toFixed(1)}%\n  けが人の平均 ${show(hurt.map(v => (v / N).toFixed(2)))} 個性の数 ${show(W.G.teams.map(T => (T.p.reduce((a, p) => a + p.tr.length, 0) / 12).toFixed(1)))}\n  転向 ${turns}人 エース/セット ${(ace / sets).toFixed(1)} 1試合最多 ${amax} 保存 ${JSON.stringify(W).length / 1024 | 0}KB 同じ見出しの最多 ${Object.entries(heads).sort((a, b) => b[1] - a[1])[0].join(' ')}\n  特性 1日${(wake / N).toFixed(1)}人 ${JSON.stringify(big)} 見送り ${miss} 持っている数 ${JSON.stringify(pool(W.G).reduce((a, p) => { a[(p.bg || []).length]++; return a; }, [0, 0, 0, 0, 0]))} 能力の合計の平均 ${show(W.G.teams.map(T => Math.round(T.p.reduce((a, p) => a + C.sum(p), 0) / 12)))}\n  気になる言葉 ${[...bad].slice(0, 12).join(' | ')}`);
}
