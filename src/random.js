// 日付ごとに決まる乱数。同じ日を何度計算しても同じ結果になるので、やり直しても結果は変わらない。
// エンジンは読み込み時に Math.random を覚えるため、必ずエンジンより先に読み込む。
let a = 1;
const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
Math.random = next;
const seed = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); a = h; for (let i = 0; i < 5; i++) next(); };
module.exports = { seed, next, pick: L => L[Math.floor(next() * L.length)] };
