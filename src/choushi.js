// 調子の波(バイオリズム)。全選手が、型・周期・始まりの位置の違う波を持つ。どれも番号(pid)から決まるので、保存しなくても変わらない
// 波の値は、その日の試合の間だけ、能力に足す(engine/club.js の side)。記録する能力は変えない
const { C } = require('./game.js');
// 型: 名前, 説明, 振れ幅, 周期(日)の候補。さざ波は4とおりに散らす。並び順で選手の型が決まるので、順番は変えない。変えたら手引き(site/guide.js の TYPE)も直す
const TYPE = [['白波', 'ほどよく上がり下がりする', 8, [21, 22, 23, 25, 26, 27]], ['小波', 'ゆっくり、小さく上がり下がりする', 5, [25, 26, 27, 28, 29, 30, 31]], ['荒波', '良い日と悪い日の差が、とても大きい', 12, [21, 22, 23, 25, 26, 27]], ['さざ波', '数日ごとに、ほんの少し上がり下がりする', 3, [6, 7, 9, 10]], ['うねり', '好調も不調も、長く続く', 10, [45, 46, 47, 49, 50, 51, 52, 53, 54, 55]]];
const NAME = ['絶好調', '好調', '普通', '不調', '絶不調'], GREAT = 7, GOOD = 3, level = v => v >= GREAT ? 0 : v >= GOOD ? 1 : v > -GOOD ? 2 : v > -GREAT ? 3 : 4;
const LEAN = .5; // 監督が先発を選ぶとき、調子をどれだけ重く見るか。セッターは、打つ選手との息を優先して見ない
const dice = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const memo = new Map(), of = (seed, pid) => { const id = `${seed}:${pid}`; if (!memo.has(id)) { const [n, d, amp, D] = TYPE[Math.floor(dice(id + ':型') * TYPE.length)]; memo.set(id, { n, d, amp, days: D[Math.floor(dice(id + ':周期') * D.length)], at: dice(id + ':始まり') }); } return memo.get(id); };
const turn = (t, date) => Date.parse(date + 'T00:00:00Z') / 864e5 / t.days + t.at, wave = (seed, pid, date) => { const t = of(seed, pid); return t.amp * Math.sin(2 * Math.PI * turn(t, date)); };
let seed = '', date = ''; // いま計算している日
C.cond = p => date && p.pid ? wave(seed, p.pid, date) : 0; C.lean = p => p.role === 'S' ? 0 : LEAN * C.cond(p);
const start = (W, d) => { seed = W.seed; date = d; };
// 画面に出す値
const now = p => Math.round(C.cond(p) * 10) / 10;
const note = (W, people) => W.cd = { d: date, v: Object.fromEntries(people.map(p => [p.pid, now(p)])) };
// 表示用: [値, 型, 型の説明, 周期, 振れ幅, 1回りの中の今日の位置(0〜1)]。後ろの3つで、画面が前後の日の波を描く(site/app.js の wavy)。まだ調子を付けた日がないときは null
const show = (W, p) => W.cd ? [W.cd.v[p.pid] ?? Math.round(wave(W.seed, p.pid, W.cd.d) * 10) / 10, ...(t => [t.n, t.d, t.days, t.amp, Math.round(turn(t, W.cd.d) % 1 * 1e4) / 1e4])(of(W.seed, p.pid))] : null;
module.exports = { dice, TYPE, NAME, GREAT, GOOD, LEAN, level, of, wave, start, now, note, show };
