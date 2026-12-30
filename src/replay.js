// 観戦用の記録。試合の計算(VB.rally)を横から写し取り、再生に必要なものだけに縮める。計算の結果には影響しない
const { VB } = require('./game.js'), zlib = require('zlib');
const n2 = v => Math.round(v * 100) / 100, n1 = v => Math.round(v * 10) / 10, xyz = o => [n2(o.x), n2(o.y), n2(o.z || 0)], F = f => [0, 1].map(d => f && f[d] ? [0, 1, 2, 3, 4, 5].map(s => f[d][s] ? f[d][s].map(n1) : 0) : 0);
const REC = new WeakMap(), rally = VB.rally;
VB.rally = M => {
  if (M.setOver) VB.nextSet(M); if (!REC.has(M)) REC.set(M, { r: [], was: null });
  const X = REC.get(M), r0 = X.r[X.r.length - 1], n = M.sets.length + 1, v = M.srv, e = [];
  // 前の1点のあとにあったタイムアウト
  if (r0 && r0.n === n) M.t.forEach((t, i) => { if (t.to < X.was[i]) e.push(`${t.short}がタイムアウト`); });
  X.was = M.t.map(t => t.to); const r = rally(M), g = M.log[M.log.length - 1];
  X.r.push({ n, v, w: r.win, s: g.s.slice(), c: r.call, y: r.say, m: r.term, k: r.crew, ...(r.trait ? { x: VB.TRAIT[r.trait.t][0] } : {}), ...(e.length ? { e } : {}), t: r.steps.map((s, i) => ({ d: s.side, b: s.by, a: s.act, o: xyz(s.to), h: n2(s.h), u: n2(s.d), y: s.say, ...(s.term ? { m: s.term } : {}), F: F(s.F), ...(i ? {} : { f: xyz(s.from), F0: F(s.F0), mo: s.mode }), ...(s.block ? { bl: s.block.s, ...(s.block.kb === undefined ? {} : { kb: s.block.kb }), ...(s.block.sb === undefined ? {} : { sb: s.block.sb }) } : {}), ...(s.bd ? { bd: 1 } : {}), ...(s.rb ? { rb: 1 } : {}), ...(s.sup ? { sp: 1 } : {}), ...(s.lane ? { l: s.lane, g: s.g, q: s.mb } : {}) })) });
  return r;
};
// ユニフォームの色が似ているときは、右のチームを控えの色にする
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
function kit(a, b) { if (far(a.col, b.col) >= 110) return b; const o = [{ col: '#ffffff', num: b.col }, { col: '#ffd43b', num: '#0b3b4a' }, { col: '#17222b', num: '#ffffff' }].find(k => far(k.col, a.col) >= 110); return { ...b, ...o }; }
// 記録を取り出して縮める。info: 日付、リーグ、節、監督の名前
function take(M, info) {
  const X = REC.get(M); if (!X) return null; REC.delete(M); const K = [M.t[0], kit(M.t[0], M.t[1])];
  return zlib.gzipSync(JSON.stringify({ v: 1, ...info, bo: M.bo, target: M.base, sets: M.sets, t: M.t.map((t, i) => ({ name: t.name, short: t.short, boss: info.boss[i], col: K[i].col, num: K[i].num, pants: t.pants, p: t.p.map(p => [p.n, p.name, p.role, p.h, Math.round(p.atk), p.pid || '']) })), r: X.r }), { level: 9 });
}
module.exports = { take, kit };
