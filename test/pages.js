// 使い方: npm test  … 画面のプログラム(site/app.js)で、全部のページを1回ずつ作れるかを確かめる。ブラウザーは使わない
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process'), A = require('assert');
const site = path.join(__dirname, '../site'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-')), read = f => fs.readFileSync(f, 'utf8');
const el = () => ({ innerHTML: '', textContent: '', dataset: {}, style: { setProperty() { } }, hidden: false, offsetHeight: 50, addEventListener() { }, setAttribute() { }, getAttribute: () => '', focus() { } });
(async () => {
  try {
    for (const d of ['2027-01-01', '2027-01-29']) execFileSync('node', [path.join(__dirname, '../src/daily.js'), d], { stdio: 'pipe', env: { ...process.env, SHIOMI_DIR: dir, SHIOMI_SEED: 'pages' } });
    for (const innerWidth of [320, 390, 768, 1200]) {
      const got = {}, $ = s => got[s] = got[s] || el(), noop = () => { }, location = { hash: '' };
      const X = vm.createContext({ console, Date, location, innerWidth, innerHeight: 900, scrollTo: noop, addEventListener: noop, matchMedia: () => ({ matches: false }), history: { state: null, scrollRestoration: '' }, localStorage: { getItem: () => null, setItem: noop },
        document: { querySelector: $, querySelectorAll: () => [], addEventListener: noop, documentElement: el(), createElement: el, title: '' },
        fetch: async u => { const f = path.join(dir, 'site', u.split('?')[0]), ok = fs.existsSync(f); return { ok, status: ok ? 200 : 404, json: async () => JSON.parse(read(f)) }; } });
      X.window = X; for (const f of ['art.js', 'guide.js', 'app.js']) vm.runInContext(read(path.join(site, f)), X, { filename: f }); await new Promise(r => setTimeout(r, 200));
      const L = JSON.parse(read(path.join(dir, 'site/data/league.json'))), ps = L.teams.flatMap(t => t.players);
      const open = async h => { location.hash = '#' + h; await X.show(); const m = $('#main').innerHTML; A.ok(m && !/見つかりませんでした|読み込めませんでした/.test(m), `${h || 'リーグ'} のページが作れない（幅${innerWidth}）`); A.ok(!/undefined|NaN|\[object/.test(m), `${h || 'リーグ'} のページに値の抜けがある（幅${innerWidth}）`); return m; };
      A.match(await open(''), /class="wake"/); for (const h of ['players', 'teams', 'guide', ...L.teams.flatMap((_, i) => ['t/' + i, 's/' + i])]) await open(h);
      // 選手のページ: ステータスは基本の値と特性の分に分かれ、足すと元の能力になる
      for (const p of ps) { const m = await open('p/' + p.id), S = [...m.matchAll(/<span class="num">(-?\d+)<\/span><span class="num add">(?:\+(\d+))?<\/span>/g)]; A.deepEqual(S.map(x => +x[1] + +(x[2] || 0)), p.sk.map(Math.round), p.name); A.equal(S.reduce((a, x) => a + +(x[2] || 0), 0), (p.bg || []).reduce((a, x) => a + x[1], 0), p.name); }
    }
    console.log('全部のページを作れました');
  } finally { fs.rmSync(dir, { recursive: true }); }
})().catch(e => { console.error(e); process.exit(1); });
