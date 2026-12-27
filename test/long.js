// 使い方: node test/long.js [世界の名前...]  … DAYS 日ぶん進め、偏りと矛盾を調べる(保存はしない)
const { C } = require('../src/game.js'), { create, run } = require('../src/day.js'), { plus } = require('../src/daily.js'), N = +(process.env.DAYS || 365);
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['a']) {
  const W = create(name), cnt = {}, heads = {}, dia = {}, org = W.G.squad.map(p => p.pid), rk = [], bad = new Set(); let win = 0, m = 0, joins = 0, sz = [99, 0], none = 0, ace = 0, amax = 0, sets = 0;
  for (let i = 0; i < N; i++) {
    const J = JSON.parse(JSON.stringify(W)); Object.assign(W, J); const d = run(W, plus('2027-01-01', i)), G = W.G, t = JSON.stringify(d);
    if (/undefined|NaN|null年|\[object/.test(t)) throw Error(`${name} ${d.d} 文章に不正な値: ${t.match(/.{60}(undefined|NaN|\[object).{40}/)}`);
    (t.match(/.{8}(\d歳|年目|シーズン|引退|週間|今週|来週|画面|タブ|ましょう).{8}/g) || []).forEach(x => bad.add(x));
    const all = [...G.squad, ...G.cand, ...G.fa, ...G.teams.flatMap(T => T.p)]; if (new Set(all.map(p => p.name)).size !== all.length) throw Error('同じ選手が2チームに'); if ([G.squad, ...G.teams.map(T => T.p)].some(P => P.filter(p => p.nat).length > 2)) throw Error('外国人枠を超えた ' + d.d); if (G.pt < 0 || !C.legal(G.squad.filter(p => !p.out)) || G.squad.length > 16 || new Set(G.squad.map(p => p.pid)).size !== G.squad.length) throw Error('不整合 ' + d.d);
    d.decide.forEach(x => { cnt[x.k] = (cnt[x.k] || 0) + 1; if (!x.why) throw Error('理由なし'); }); d.diary.forEach(x => dia[x.k] = (dia[x.k] || 0) + 1); if (!d.decide.length) none++; sz = [Math.min(sz[0], G.squad.length), Math.max(sz[1], G.squad.length)];
    if (d.kind === 'match') { m++; win += d.win; sets += d.sets.length; d.stats.forEach(x => { ace += x.ace; amax = Math.max(amax, x.ace); }); heads[d.head] = (heads[d.head] || 0) + 1; } else rk.push(d.rk);
  }
  console.log(`${name}: 勝率${Math.round(win / m * 100)}% ランク ${rk.join(' ')}\n  監督 ${[...W.coaches, { n: W.coach.type, from: W.coach.from }].map(c => c.n + c.from).join('→')} 信頼${W.coach.trust} 方針 ${W.polLog.map(p => p.id).join(' ')}\n  決断`, JSON.stringify(cnt), '決断なしの日', none, '人数', sz.join('〜'), '最初の12人の残り', W.G.squad.filter(p => org.includes(p.pid)).length, '所属した人数', Object.keys(W.people).length, '資金', W.G.pt, 'エース/セット', (ace / sets).toFixed(1), '1試合最多', amax, '\n  日記', JSON.stringify(dia), '保存', (JSON.stringify(W).length / 1024 | 0) + 'KB', '同じ見出しの最多', Object.entries(heads).sort((a, b) => b[1] - a[1])[0].join(' '), '\n  気になる言葉', [...bad].slice(0, 12).join(' | '));
}
