// 使い方: npm test  … 画面のプログラム(site/app.js)で、全部のページを1回ずつ作れるかを確かめる。ブラウザーは使わない
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process'), A = require('assert');
const site = path.join(__dirname, '../site'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-')), read = f => fs.readFileSync(f, 'utf8');
const el = () => ({ innerHTML: '', textContent: '', dataset: {}, style: { setProperty() { } }, hidden: false, offsetHeight: 50, addEventListener() { }, setAttribute() { }, getAttribute: () => '', focus() { } });
(async () => {
  try {
    // 今の名簿と、新しい世界で出ることのある国の、すべてに国旗がある
    { const FLAG = new Function(read(path.join(site, 'flag.js')) + 'return FLAG;')(), N = [...[...require('../src/cast.js').BASE.values()].map(b => b.nat).filter(Boolean), ...require('../src/people.js').ABROAD.map(x => x.nat)]; A.ok(N.length); for (const n of N) A.ok(FLAG[n], `${n} の国旗がない`); }
    // エンブレムが8チーム分あり、盾の色がチームの色と同じ
    { const C = require('../src/game.js').VB.CLUBS, F = fs.readdirSync(path.join(site, 'emblem')).sort(); A.deepEqual(F, C.map((_, i) => i + '.svg')); C.forEach((c, i) => A.equal(read(path.join(site, 'emblem', F[i])).match(/<\/clipPath><path d="[^"]+" fill="(#\w{6})"/)[1], c.site || c.col, c.name)); }
    const go = d => execFileSync('node', [path.join(__dirname, '../src/daily.js'), d], { stdio: 'pipe', env: { ...process.env, SHIOMI_DIR: dir, SHIOMI_SEED: 'pages' } }); for (const d of ['2027-01-01', '2027-01-15']) go(d);
    // 試合の日を4つの幅で見てから、シリーズの最後の日(28日目)と、次のシリーズの最初の日(29日目)まで進めて、もう一度見る
    for (const [innerWidth, rev] of [[320], [390], [768], [1200], [390, '2027-01-28'], [1200, '2027-01-28'], [390, '2027-01-29']]) { if (rev) go(rev);
      const ver = { 320: 'v1.0.0', 768: '' }[innerWidth] ?? 'v1.0.0-dev', vf = path.join(dir, 'site/version.json'); if (ver) fs.writeFileSync(vf, JSON.stringify({ v: ver })); else fs.rmSync(vf, { force: true });
      const got = {}, $ = s => got[s] = got[s] || el(), noop = () => { }, location = { hash: '' };
      const X = vm.createContext({ console, Date, location, innerWidth, innerHeight: 900, scrollTo: noop, addEventListener: noop, matchMedia: () => ({ matches: false }), history: { state: null, scrollRestoration: '' }, localStorage: { getItem: () => null, setItem: noop },
        document: { querySelector: $, querySelectorAll: () => [], addEventListener: noop, documentElement: el(), createElement: el, title: '' },
        fetch: async u => { const f = path.join(dir, 'site', u.split('?')[0]), ok = fs.existsSync(f); return { ok, status: ok ? 200 : 404, json: async () => JSON.parse(read(f)) }; } });
      X.window = X; for (const f of ['art.js', 'flag.js', 'guide.js', 'app.js']) vm.runInContext(read(path.join(site, f)), X, { filename: f }); await new Promise(r => setTimeout(r, 200));
      // ヘッダーの色が変わるのは、開発の版だけ。本番の版と、版を読めないとき(幅768で試す)は変わらない
      A.equal($('#ver').textContent, ver); A.equal($('#top').style.background, /dev/.test(ver) ? '#b8431a' : undefined);
      const L = JSON.parse(read(path.join(dir, 'site/data/league.json'))), ps = L.teams.flatMap(t => t.players);
      const open = async h => { location.hash = '#' + h; await X.show(); const m = $('#main').innerHTML; A.ok(m && !/見つかりませんでした|読み込めませんでした/.test(m), `${h || 'リーグ'} のページが作れない（幅${innerWidth}）`); A.ok(!/undefined|NaN|\[object/.test(m), `${h || 'リーグ'} のページに値の抜けがある（幅${innerWidth}）`); A.ok(!/\d月\d|>\d+\/\d+<|\d+\/\d+[は　]/.test(m), `${h || 'リーグ'} のページに日付がある（幅${innerWidth}）`); return m; };
      A.match(await open(''), /class="wake"/); for (const h of ['players', 'teams', 'guide', ...L.teams.flatMap((_, i) => ['t/' + i, 's/' + i])]) await open(h);
      // 手引き: 目次のボタンと本文の項目が、同じ順にそろう。まとまりの帯は、目次のまとまりの始まりにある
      { const m = await open('guide'), nav = m.match(/<nav class="tg"[\s\S]*?<\/nav>/)[0], num = [...nav.split('<h3>').slice(1)].flatMap(x => ['帯' + x.match(/<\/b>([^<]+)/)[1], ...[...x.matchAll(/data-jump="(\w+)"/g)].map(q => q[1])]);
        A.equal(num.length, 18); A.deepEqual([...m.matchAll(/<section id="(g\d+)"|<p class="gp"><b>\d<\/b>([^<]+)/g)].map(q => q[1] || '帯' + q[2]), num); }
      // ブラウザのタイトル: 「ページ名 | Bervolia」
      for (const [h, n] of [['', 'リーグ'], ['teams', 'チーム'], ['players', '選手'], ['team', '選手'], ['guide', '手引き'], ...L.teams.flatMap(t => [['t/' + t.id, t.name], ['s/' + t.id, `${t.name}の試合`]]), ...ps.slice(0, 3).map(p => ['p/' + p.id, p.name])]) { await open(h); A.equal(X.document.title, `${n} | Bervolia`); }
      A.ok(!/>対</.test(await open('')), '明日の対戦に「対」を出さない');
      // 明日の対戦: 左右のチームの順位と勝敗を、チーム名と同じ行に出す。シリーズの最後の日は、次のシリーズの開幕戦なので出さない
      { const m = (await open('')).match(/<ul class="rows nx">([\s\S]*?)<\/ul>/)[1].split('</li>').slice(0, -1), end = !!rev && rev.endsWith('28'); A.equal(m.length, 4);
        m.forEach((h, k) => { const [a, b] = L.next[k].map(i => L.teams[i]), t = h.replace(/<[^>]+>/g, '').replace(/\s/g, ''), r = x => end ? '' : `${x.rank}位（${x.w}勝${x.l}敗）`; A.equal(t, `${a.short}${r(a)}vs${r(b)}${b.short}`); A.deepEqual([...h.matchAll(/<b class="r(\d)">/g)].map(q => +q[1]), end ? [] : [a.rank, b.rank]); }); }
      // 日付の代わりの「第〇シリーズ 第〇節」: 見出しと、選手の出来事・体力のグラフ。通算の「〇日目」は出さない
      { const x = JSON.parse(read(path.join(dir, 'site/data/index.json'))), d = JSON.parse(read(path.join(dir, `site/data/days/${x.last}.json`))), now = `第${d.s}シリーズ 第${d.w}節`, at = k => `第${Math.floor((k - 1) / 28) + 1}シリーズ 第${(k - 1) % 28 + 1}節`; let n = 0; A.equal(at(x.no), now); A.ok((await open('')).includes(`class="day"><b>${now}${d.fin ? '（最終節）' : ''}</b>`)); for (const p of ps) { const P = JSON.parse(read(path.join(dir, `site/data/players/${p.id}.json`))), no = new Map(P.log.map(l => [l[1], l[0]])), e = P.ev.slice(-60).reverse(), m = await open('p/' + p.id), got = [...m.matchAll(/<li><small class="soft">(第\d+シリーズ 第\d+節)<\/small>/g)].map(q => q[1]), g = m.match(/class="hpc"[\s\S]*?<\/svg>/); A.ok(!/日目/.test(m), p.name); A.equal(got.length, e.length, p.name); e.forEach((v, i) => { if (no.has(v[0])) { n++; A.equal(got[i], at(no.get(v[0])), p.name); } }); if (g) { const L = P.log.filter(l => l[10] != null).slice(-14); A.ok(g[0].includes(`>${L.length > 7 ? at(L[0][0]) : `第${(L[0][0] - 1) % 28 + 1}節`}</text>`), p.name); if (L.length > 7) A.ok(g[0].includes(`>${now}</text>`), p.name); } } A.ok(n); }
      // 選手のページの個性: 見出しの下に、持っている個性の札が並び、説明は吹き出し用に持つ。先発の一文は出さない
      { const { VB } = require('../src/game.js'), T = Object.values(VB.TRAIT); for (const p of ps) { const m = await open('p/' + p.id), k = m.match(/<div class="ko">[\s\S]*?<\/div>/)[0]; A.deepEqual([...k.matchAll(/<button data-tip="([^"]+)">([^<]+)</g)].map(q => [q[2], q[1]]), p.tr.map(t => [t, T.find(x => x[0] === t)[1]]), p.name); A.equal(/まだありません/.test(k), !p.tr.length); A.ok(!/で先発|は控え|はベンチ外/.test(m), p.name); } }
      // 選手一覧: 見る数字は3つ。トータル成績は通算(c)、シリーズ成績は今のシリーズ(st)。チームのボタンで絞り込む。説明と、ポジションの絞り込みは出さない
      { const rows = m => [...m.matchAll(/<tr(?: class="ht")?><td>[\s\S]*?data-go="p\/(\w+)"[\s\S]*?<\/tr>/g)].map(q => [q[1], [...q[0].matchAll(/<td class="num[^"]*">([^<]+)</g)].map(z => +z[1])]), set = (m, team) => vm.runInContext(`Object.assign(view, { m: '${m}', team: '${team}', role: 'S' })`, X), by = new Map(ps.map(p => [p.id, p]));
        for (const [m, k] of [['st', 'st'], ['to', 'c']]) for (const team of ['', '0', '3']) { set(m, team); const h = await open('players'), R = rows(h); A.equal(R.length, team === '' ? ps.length : L.teams[team].players.length); for (const [id, v] of R) A.deepEqual(v, by.get(id)[k] || Array(7).fill(0), id); A.deepEqual([...h.matchAll(/aria-pressed="true">(?:<[^>]*>)*([^<]+)</g)].map(q => q[1]), [m === 'st' ? 'シリーズ成績' : 'トータル成績', team === '' ? '全チーム' : L.teams[team].short]); A.equal((h.match(/data-team=/g) || []).length, 9); A.ok(!/<select|見出しを押す|見方|集計して/.test(h)); }
        if (rev === '2027-01-29') A.ok(ps.some(p => (p.c || [0])[0] > (p.st || [0])[0]), '2つ目のシリーズでも、トータル成績は足され続ける'); { const home = async m => { set(m, ''); return (await open('')).match(/<h2>個人ランキング[\s\S]*?<\/section>/)[0]; }; A.equal(await home('to'), await home('st'), '個人ランキングは、一覧の選択に関係なく今のシリーズ'); } vm.runInContext("view = { m: 'sk', k: 'h', team: '' }", X); }
      // 怪我の印: 選手一覧とチームのページで、けが中の選手だけに付く
      { const n = P => P.filter(p => p.hurt).length, c = (m, r) => (m.match(r) || []).length, a = await open('players'); A.deepEqual([c(a, /class="ht"/g), c(a, /class="kg"/g), c(a, /class="hz"/g)], [n(ps), n(ps), 0]); for (const t of L.teams) { const m = await open('t/' + t.id); A.deepEqual([c(m, /class="card pc ht"/g), c(m, /class="kg"/g), c(m, /class="hz"/g)], Array(3).fill(n(t.players)), t.name); A.ok(!/class="bd"/.test(m), t.name); } }
      // MVP: 最後の日の枠と「これまでの優勝」、選んだ選手のページだけに出る
      if (rev) { const x = JSON.parse(read(path.join(dir, 'site/data/index.json'))).leagues[0].mvp, name = ps.find(p => p.id === x.p).name, h = await open(''), fin = rev.endsWith('28'); A.equal(/最終順位/.test(h), fin); A.equal(/第2シリーズの開幕戦/.test(h), fin); A.equal((h.match(/第(\d)シリーズ 第\d+節(（[^）]+）)?(?=<\/b>)/) || [])[0], fin ? '第1シリーズ 第28節（最終節）' : '第2シリーズ 第1節'); A.equal(L.teams.reduce((a, t) => a + t.w, 0), fin ? 112 : 4); if (!fin) A.ok(!/class="mvp"/.test(h)); else A.match(h, new RegExp(`class="mvp">[\\s\\S]*?${name}[\\s\\S]*?${x.st[1] ? x.st[1] + '得点' : '好守' + x.st[5]}`)); A.match(h, new RegExp(`class="who mvr">[\\s\\S]*?${name}`)); for (const p of ps) A.equal(/第1シリーズ MVP/.test(await open('p/' + p.id)), p.id === x.p, p.name); } else A.ok(!/class="mvp"|MVP/.test(await open('')));
      // エンブレムは、チームのページの見出しと、チーム一覧の枠だけに、そのチームのものが出る
      { const c = m => (m.match(/class="em"/g) || []).length; for (const t of L.teams) { const m = await open('t/' + t.id); A.ok(m.includes(`<h2><img class="em" src="emblem/${t.id}.svg" alt="">${t.name}</h2>`), t.name); A.equal(c(m), 1); } const m = await open('teams'); A.deepEqual([...m.matchAll(/<article class="tile"[^>]*><img class="em" src="emblem\/(\d)\.svg" alt=""><h3[^>]*><button class="name" data-go="t\/(\d)">/g)].map(q => q[1] === q[2]), Array(8).fill(true)); A.equal(c(m), 8); for (const h of ['', 'players', 's/0']) A.equal(c(await open(h)), 0, h); }
      // 監督の絵は、そのチームのものが出る
      for (const t of L.teams) for (const [h, k] of [['t/', 'b'], ['s/', 'f']]) A.match(await open(h + t.id), new RegExp(`data-boss="${t.id}" aria-label="${t.boss}監督の絵を大きく見る"><img src="art/c${t.id}-${k}\\.webp`), t.name);
      // 選手のページ: ステータスは基本の値と特性の分に分かれ、足すと元の能力になる
      for (const p of ps) { const m = await open('p/' + p.id); A.equal(/class="kg"/.test(m), !!p.hurt, p.name); A.equal((m.match(/(?:全治\d+日　)?<b>あと\d+日/) || [''])[0], p.hurt ? `${p.hurt.of ? `全治${p.hurt.of}日　` : ''}<b>あと${p.hurt.left}日` : '', p.name); A.equal((m.match(/class="flag".*?<title>([^<]+)/) || [])[1] || '', p.nat || '', p.name); A.ok(!/出身/.test(m), p.name); A.equal((m.match(/<u( class="d")?><\/u>/g) || []).length, p.hurt ? p.hurt.of : 0, p.name); const S = [...m.matchAll(/<span class="num">(-?\d+)<\/span><span class="num add">(?:\+(\d+))?<\/span>/g)]; A.deepEqual(S.map(x => +x[1] + +(x[2] || 0)), p.sk.map(Math.round), p.name); A.equal(S.reduce((a, x) => a + +(x[2] || 0), 0), (p.bg || []).reduce((a, x) => a + x[1], 0), p.name); }
    }
    // 観戦: 記録から求めた勢いとタイムアウトが、試合の計算で使った値と全部の点で一致する
    { const TIDE = require('../site/tide.js'), RP = require('../src/replay.js'), { C, VB } = require('../src/game.js'), { seed } = require('../src/random.js'), G = require('../src/day.js').create('勢い').G; seed('勢い'); let tos = 0;
      for (let k = 0; k < 40; k++) { const M = C.newMatch(G, k % 8, (k + 3) % 8), W = []; let to = -1; while (!M.over) { if (M.setOver) VB.nextSet(M); const r0 = M.run, was = M.t.map(t => t.to), r = VB.rally(M), run = r.win ? Math.min(-1, r0 - 1) : Math.max(1, r0 + 1); W.push({ run, to }); to = M.t.findIndex((t, i) => t.to < was[i]); if (to >= 0) tos++; else A.equal(M.run, run); }
        const x = JSON.parse(require('zlib').gunzipSync(RP.take(M, { d: '2027-01-01', a: k % 8, b: (k + 3) % 8, boss: ['', ''] }))); A.deepEqual(TIDE(x.r, x.t), W); }
      A.ok(tos > 20, 'タイムアウトのある試合で確かめる'); }
    // タブのアイコンは、観戦の画面にも同じものを出す
    { const icon = f => (read(path.join(__dirname, '../site', f)).match(/<link rel="icon"[^\n]*?\/svg>">/) || [])[0]; A.ok(icon('index.html')); A.equal(icon('watch.html'), icon('index.html'));
      // 開発での色の変え方も、app.js と watch.js で同じ
      const dev = f => (read(path.join(__dirname, '../site', f)).match(/if \(\/dev\/\.test\([\w.]+\)\) \{[^\n]*?\.replace\('(%23\w{6})', '(%23\w{6})'\)/) || []).slice(1); A.equal(dev('app.js').length, 2); A.deepEqual(dev('watch.js'), dev('app.js')); A.ok(icon('watch.html').includes(dev('watch.js')[0]));
      // ヘッダーと観戦の上の帯は、開発のアイコンと同じ色
      const top = f => (read(path.join(__dirname, '../site', f)).match(/if \(\/dev\/\.test\([^\n]*?\$\('#?(?:top|hd)'\)\.style\.background = '#(\w{6})'/) || [])[1]; for (const f of ['app.js', 'watch.js']) { A.equal('%23' + top(f), dev(f)[1], f); A.equal(read(path.join(__dirname, '../site', f)).split("{ v: '' }").length, 3, `${f}: 版を読めないときは空にする`); } }
    console.log('全部のページを作れました');
  } finally { fs.rmSync(dir, { recursive: true }); }
})().catch(e => { console.error(e); process.exit(1); });
