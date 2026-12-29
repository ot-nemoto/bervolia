// 観戦の記録から、1点ごとの「勢い」を求める。試合の計算(engine/engine.js の M.run)と同じ数え方
// R: 記録の x.r、T: 記録の x.t。戻り値は1点ごとの { run: 続けて取った点の数(左のチームは正、右は負), to: この点の前にタイムアウトを取ったチーム(0か1。なければ -1) }
const TIDE = (R, T) => { let run = 0; return R.map((r, i) => { const to = T.findIndex(t => (r.e || []).includes(`${t.short}がタイムアウト`)); if (to >= 0 || i && R[i - 1].n !== r.n) run = 0; run = r.w ? Math.min(-1, run - 1) : Math.max(1, run + 1); return { run, to }; }); };
if (typeof module !== 'undefined') module.exports = TIDE;
