// 個性。全チームの全選手が、毎日引く(けが人も控えも)。確率は、持っている個性が1つ増えるたびに NEXT 倍になる。どれも同じ割合で、ポジションや能力は関係しない
// p.tr: 持っている個性。いくつでも持てて、一度ついたものは消えない。効き目は engine/engine.js にある
const { VB } = require('./game.js'), { next: R, pick } = require('./random.js'), RATE = .01, NEXT = .7, ALL = Object.keys(VB.TRAIT);
const rate = p => RATE * NEXT ** p.tr.length;
// まだ持っていない個性から1つ渡す。全部持っていれば null
function give(p) { const L = ALL.filter(t => !p.tr.includes(t)); if (!L.length) return null; const t = pick(L); p.tr.push(t); return t; }
// その日に個性がついた選手 { p: 番号, name, club, t: 個性の名前 }
function draw(G, tell) {
  const out = []; G.teams.forEach((T, club) => { for (const p of T.p) { if (R() >= rate(p)) continue; const t = give(p); if (!t) continue; const n = VB.TRAIT[t][0]; out.push({ p: p.pid, name: p.name, club, t: n }); tell(p.pid, 'trait', `個性「${n}」が身につく。`); } }); return out;
}
module.exports = { RATE, NEXT, rate, give, draw };
