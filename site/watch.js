// 試合の再生。記録(data/replays/日付-番号.json.gz)を読み、監督記と同じコート、同じ動きで描く
const VB = { W: (side, x, y, z = 0) => side ? { x: 18 - x, y: 9 - y, z } : { x, y, z } }; // motion.js も使う
{
const $ = i => document.getElementById(i), slow = matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TERM = {
  serve: ['サーブ', '1点ごとにサーブから始まります。強く打つほど相手は崩れますが、ミスすると相手の得点です。'],
  jserve: ['ジャンプサーブ', '助走して跳び、高いところから強く打つサーブ。相手を大きく崩せますが、ミスも増えます。サーブとジャンプの能力が高い選手だけが打ちます。'],
  fserve: ['無回転サーブ', '球を回転させずに打つサーブ。空中でゆれて落ちる所が読みにくく、相手の返球が乱れやすくなります。サーブとレシーブの能力が高い選手だけが打ちます。'],
  serveErr: ['サーブミス', 'サーブがネットにかかる、またはコートの外に出ると相手に1点。攻めたサーブの代償です。'],
  ace: ['サービスエース', 'サーブだけで直接決まった得点。相手はレシーブを返せませんでした。'],
  apass: ['Aパス', 'レシーブがセッターの真上に返ること。速攻も含め全部の攻撃を選べるので、一番得点しやすい状態です。'],
  bpass: ['Bパス', 'セッターが少し動く返球。速攻は使いにくくなり、両サイドからの攻撃が中心になります。'],
  cpass: ['Cパス', '大きく乱れた返球。高いトスをレフトなどに上げるしかなく、相手ブロックが待ち構えます。'],
  left: ['レフト攻撃', 'コート左前からの攻撃。返球が乱れても上げやすく、エースが打つことの多い主力の攻撃です。'],
  quick: ['速攻（クイック）', '中央で、低く速いトスを打つ攻撃。ブロックが間に合いにくい反面、よい返球がないと使えません。'],
  right: ['ライト攻撃', 'コート右前からの攻撃。レフトと使い分けると、相手ブロックを左右に振れます。'],
  broad: ['ブロード攻撃', '中央から右へ走り、片足で踏み切って打つ攻撃。動きながら打つので、ブロックが追いつきにくくなります。スパイクとジャンプの能力が高いミドルブロッカーだけが、返球がきれいで、セッターが前の列にいるときに使います。'],
  back: ['バックアタック', '後衛の選手が、ネットから3mのラインより後ろで踏み切って打つ攻撃。前衛の人数が少ないときの助けになります。'],
  two: ['ツーアタック', 'セッターがトスを上げると見せて、自分で相手のコートへ落とす技。相手の意表をつけます。トスとスパイクの能力が高い選手だけが使います。'],
  super: ['スーパーレシーブ', '決まったと思った球に飛び込んで拾う技。球は大きく乱れますが、ラリーが続きます。レシーブとジャンプの能力が高い選手だけが使います。'],
  tip: ['フェイント', '強く打つと見せて、ブロックの後ろへ軽く落とす技。ブロックには止められませんが、拾われると相手の好機になります。スパイクとトスの能力が高い選手だけが使います。'],
  kill: ['スパイク決定', '打ったボールが相手コートに落ちて1点。プロの試合でも、決まるのは10本中4〜5本ほどです。'],
  noblock: ['ノーブロック', '相手ブロックが間に合わず、壁のない状態で打てました。攻撃を散らすと起こりやすくなります。'],
  attErr: ['スパイクミス', '外に出たり、ネットにかかったりすると相手の1点。疲れや乱れたトスでも増えます。'],
  block: ['ブロックポイント', 'ネット際で跳んで打球を直接はね返し、得点になりました。攻撃を読まれると止められやすくなります。'],
  kblock: ['キルブロック', '手をネットの向こうへ押し出して、真下に落とすブロック。止める力は強いですが、抜かれると決められやすくなります。ブロックとジャンプの能力が高い選手だけが使います。'],
  soft: ['ソフトブロック', '止めにいかず、手に当てて打球の勢いを弱めるブロック。ふわりと上がった球を、後ろの味方が拾います。ブロックとレシーブの能力が高い選手だけが使います。'],
  rebound: ['リバウンド', 'ブロックにわざと軽く当て、はね返った球を味方が拾って、攻撃をやり直す技。拾いそこねると相手の得点です。スパイクとレシーブの能力が高い選手だけが使います。'],
  blockout: ['ブロックアウト', 'ブロックの手に当たって外へ出たボールは、打った側の得点。わざと狙う高等技術です。']
};
const store = { get: (k, z) => { try { return JSON.parse(localStorage.getItem('shiomi-daily-' + k)) ?? z; } catch (e) { return z; } }, set: (k, v) => { try { localStorage.setItem('shiomi-daily-' + k, JSON.stringify(v)); } catch (e) { } } }, ID = location.hash.slice(1);
let D, M, at = 0, anim = null, call = null, on = false, sp = 1, hi = false, HL = new Set(), last = 0, term = 'serve';
// 記録の1ラリーを、動きの計算(MOTION.plan)が読める形に戻す
const rally = i => { const r = D.r[i], F = f => Object.fromEntries(f.flatMap((x, d) => x ? [[d, Object.fromEntries(x.flatMap((p, s) => p ? [[s, p]] : []))]] : [])), P = o => ({ x: o[0], y: o[1], z: o[2] }); return { win: r.w, say: r.y, term: r.m, call: r.c, crew: r.k, x: r.x, steps: r.t.map(s => ({ side: s.d, by: s.b, act: s.a, to: P(s.o), h: s.h, d: s.u, say: s.y, term: s.m, F: F(s.F), from: s.f && P(s.f), F0: s.F0 && F(s.F0), mode: s.mo, sup: s.sp, bd: s.bd, rb: s.rb, block: s.bl && { side: 1 - s.d, s: s.bl, kb: s.kb, sb: s.sb }, lane: s.l, g: s.g, mb: s.q })) }; };

/* ---------- 描画(監督記と同じ) ---------- */
const cv = $('cv'), c = cv.getContext('2d'); let W = 0, H = 0, k = 1, dk = .5, ox = 0, oy = 0, bg = null, dpr = 1;
const S = (x, y, z = 0) => { const s = .84 + .16 * y / 9; return [ox + (x - 9) * k * s, oy + y * dk * k * (.92 + .08 * y / 9) - z * k * s, s * k]; };
function size() {
  W = cv.clientWidth; if (!W) return; dpr = Math.min(2, devicePixelRatio || 1); k = Math.min(W / 21, 40); dk = W < 600 ? .85 : .52; oy = 5.4 * k; ox = W / 2; H = Math.round(oy + 9 * dk * k + 1.9 * k);
  cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(dpr, dpr);
  const poly = (p, f) => { b.beginPath(); p.forEach(q => b.lineTo(q[0], q[1])); b.closePath(); b.fillStyle = f; b.fill(); }, rows = 8, top = oy - .9 * k;
  let g = b.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#04262b'); g.addColorStop(1, '#0d5a5f'); b.fillStyle = g; b.fillRect(0, 0, W, H);
  // 観客席
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, cols = ['#ffd43b', '#f3f8f7', '#e8743b', '#4fa8a8', '#2b7f84', '#1c676c', '#c7e3e0'];
  for (let r = 0; r < rows; r++) { const y = top - .7 * k - (rows - 1 - r) * k * .52, u = k * (.13 + r * .008); b.globalAlpha = .35 + r * .07; b.fillStyle = '#083e43'; b.fillRect(0, y + u, W, k * .1);
    for (let x = (r % 2) * u * 2; x < W + u; x += u * 4) { if (rnd() < .16) continue; const j = rnd() * u; b.fillStyle = cols[rnd() * cols.length | 0]; b.beginPath(); b.roundRect(x - u * 1.3 + j, y, u * 2.6, u * 2.6, u); b.fill(); b.fillStyle = ['#f1c9a5', '#d9a77c', '#f6d7ba'][rnd() * 3 | 0]; b.beginPath(); b.arc(x + j, y - u * .5, u * .85, 0, 7); b.fill(); } } b.globalAlpha = 1;
  // 看板。ヘッダーのタイトルと同じ文字で、V だけ色を変える
  b.fillStyle = '#ffd43b'; b.fillRect(0, top - k * .1, W, k * .75); b.font = `700 ${k * .62}px "Barlow Condensed",sans-serif`; b.letterSpacing = `${k * .06}px`; b.textBaseline = 'middle'; b.textAlign = 'left'; const st = 8.5 * k, wd = s => b.measureText(s).width; for (let x = W / 2 - Math.ceil(W / st) * st; x < W + st; x += st) { let l = x + (st - wd('BERVOLIA')) / 2; for (const [s, f] of [['BER', '#0b3b4a'], ['V', '#c9481a'], ['OLIA', '#0b3b4a']]) { b.fillStyle = f; b.fillText(s, l, top + k * .28); l += wd(s); } }
  g = b.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#0f7f82'); g.addColorStop(1, '#0c6f73'); b.fillStyle = g; b.fillRect(0, top + k * .65, W, H);
  g = b.createLinearGradient(0, oy, 0, H); g.addColorStop(0, '#d9622e'); g.addColorStop(1, '#f08146'); poly([S(0, 0), S(18, 0), S(18, 9), S(0, 9)], g); poly([S(6, 0), S(12, 0), S(12, 9), S(6, 9)], '#ffffff1f');
  b.strokeStyle = '#fff'; b.lineWidth = Math.max(1.5, k * .07); const ln = (a, d) => { b.beginPath(); b.moveTo(a[0], a[1]); b.lineTo(d[0], d[1]); b.stroke(); };
  [[0, 0, 18, 0], [0, 9, 18, 9], [0, 0, 0, 9], [18, 0, 18, 9], [6, 0, 6, 9], [12, 0, 12, 9], [9, 0, 9, 9]].forEach(l => ln(S(l[0], l[1]), S(l[2], l[3])));
}
function net() {
  const a = S(9, -.6, 2.35), b = S(9, 9.6, 2.35), d = S(9, 9.6, 1.35), e = S(9, -.6, 1.35), w = k * .09;
  c.strokeStyle = '#d7dee0'; c.lineWidth = k * .14; [[-.6], [9.6]].forEach(([y]) => { const p = S(9, y), q = S(9, y, 2.45); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); });
  c.fillStyle = '#0b3b4a55'; c.beginPath(); [[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + w, b[1]], [d[0] + w, d[1]], [d[0] - w, d[1]], [e[0] - w, e[1]]].forEach(p => c.lineTo(p[0], p[1])); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = k * .16; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.lineWidth = k * .06; c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(d[0], d[1]); c.stroke();
}
const BODY = () => W < 600 ? 1.28 : 1.12, ST = {}; // ST: 選手ごとの今の位置・姿勢(ラリーをまたいで続く)
// 2本の骨の関節位置。b=1 で前へ、-1 で後ろへ曲がる
const joint = (a, h, l1, l2, b) => { let dx = h[0] - a[0], dy = h[1] - a[1], d = Math.hypot(dx, dy) || .01; const m = l1 + l2 - .005; if (d > m) { h = [a[0] + dx * m / d, a[1] + dy * m / d]; dx = h[0] - a[0]; dy = h[1] - a[1]; d = m; } const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), v = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * b; return [[a[0] + dx / d * u - dy / d * v, a[1] + dy / d * u + dx / d * v], h]; };
// 姿勢を目標へなめらかに近づける。走る足は進んだ距離に合わせて運ぶので滑らない
function move(id, x, y, dir, tgt, dt, o = {}) {
  let q = ST[id]; if (!q || q.gone) q = ST[id] = { x, y, v: 0, ph: 0, P: tgt.slice(), z: 0, tail: 0 }; q.seen = 1;
  const dx = x - q.x, dy = y - q.y, ds = Math.hypot(dx, dy), v = dt > 0 ? Math.min(9, ds / dt) : 0; q.x = x; q.y = y; q.v += (v - q.v) * Math.min(1, dt * 14); const z = o.z || 0, fwd = Math.abs(dx) > Math.abs(dy) * .4 ? Math.sign(dx) * dir || 1 : 1;
  const run = z < .02 && !o.lock ? Math.min(1, Math.max(0, (q.v - .35) / 1.3)) : 0, T = tgt.slice();
  if (run > 0) { const A = .13 + Math.min(.36, q.v * .062), len = A * 4.2 * BODY(); q.ph += ds / len * 6.283 * fwd; const f = p => [Math.cos(p) * A - .03, .05 + Math.max(0, -Math.sin(p)) * (.06 + q.v * .05)], a = f(q.ph), b = f(q.ph + 3.1416), mix = (i, g) => T[i] += (g - T[i]) * run;
    mix(6, a[0]); mix(7, a[1]); mix(8, b[0]); mix(9, b[1]); mix(0, .82 + Math.abs(Math.sin(q.ph)) * .035); if (!o.act) { const w = Math.cos(q.ph) * Math.min(.34, q.v * .075); mix(1, .1 + fwd * q.v * .035); mix(2, .1 - w); mix(3, -.3 + Math.abs(w) * .3); mix(4, .12 + w); mix(5, -.3 + Math.abs(w) * .3); } }
  const kk = slow ? 1 : 1 - Math.exp(-dt * (o.act ? 42 : 13)); q.P = q.P.map((c, i) => c + (T[i] - c) * kk); q.tail += (Math.max(-.22, Math.min(.22, (-dx / Math.max(dt, .008)) * .03 * dir)) - q.tail) * Math.min(1, dt * 9); q.vz = (z - q.z) / Math.max(dt, .008); q.z = z; return q;
}
const HAIR = ['#2a1a14', '#4a2c1b', '#17171c', '#6b3f22'];
function man(q, T, p, dir) { // q: moveの結果。x=前方, y=上の体座標で骨格を組む
  const { x, y, z, P: A } = q, g = S(x, y), o = S(x, y, z), m = o[2] * BODY() * p.h / 178, X = o[0], Y = o[1], lib = p.role === 'L';
  const flat = Math.min(1, Math.max(0, A[1] - .6)), cx = g[0] + m * dir * flat * .1; c.fillStyle = '#5a1f0855'; c.beginPath(); c.ellipse(cx, g[1], m * Math.max(.2, .36 + flat * .4 - z * .12), m * .12, 0, 0, 7); c.fill();
  const pt = a => [X + a[0] * m * dir, Y - a[1] * m], limb = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w * m; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(a => c.lineTo(...pt(a))); c.stroke(); };
  const taper = (a, b, wa, wb, col) => { const p1 = pt(a), p2 = pt(b), an = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), r1 = wa * m / 2, r2 = wb * m / 2; c.fillStyle = col; c.beginPath(); c.arc(p1[0], p1[1], r1, an + 1.57, an - 1.57); c.arc(p2[0], p2[1], r2, an - 1.57, an + 1.57); c.closePath(); c.fill(); };
  const skin = '#f2c6a0', dark = '#dba67c', col = lib ? '#ffb020' : T.col, tc = lib ? '#3a1d00' : T.num, th = A[1], hip = [0, A[0]], sh = [MOTION.TORSO * Math.sin(th), A[0] + MOTION.TORSO * Math.cos(th)], on = (u, w = 0) => [sh[0] * u + Math.cos(th) * w, hip[1] + (sh[1] - hip[1]) * u - Math.sin(th) * w];
  const leg = (f, s, sx) => { const h = [hip[0] + sx, hip[1] - .02], [k, e] = joint(h, f, .43, .42, 1), down = z > .05 ? .07 : 0; taper(h, k, .2, .145, s); taper(k, e, .14, .085, s); limb([[k[0] - .005, k[1] + .035], [k[0] + .01, k[1] - .035]], .165, '#1d2b33'); taper([k[0] + (e[0] - k[0]) * .62, k[1] + (e[1] - k[1]) * .62], e, .115, .095, '#fff'); limb([[e[0] - .02, e[1] - .005], [e[0] + .11, e[1] - .015 - down]], .085, '#fff'); limb([[e[0] - .02, e[1] - .035], [e[0] + .11, e[1] - .045 - down]], .028, T.pants); };
  const arm = (h, s, sleeve) => { const [e, w] = joint(sh, [sh[0] + h[0], sh[1] + h[1]], .3, .28, -1); taper(sh, e, .115, .09, s); taper(e, w, .088, .06, s); limb([w, [w[0] + (w[0] - e[0]) * .16, w[1] + (w[1] - e[1]) * .16]], .075, s); taper(sh, [sh[0] + (e[0] - sh[0]) * .5, sh[1] + (e[1] - sh[1]) * .5], .16, .135, sleeve); };
  leg([A[6], A[7]], dark, -.03); arm([A[2], A[3]], dark, T.pants);
  leg([A[8], A[9]], skin, .03); limb([on(-.04), on(.16)], .29, T.pants);
  limb([on(.24), on(.86)], .33, '#0b3b4a'); limb([on(.24), on(.86)], .295, col); limb([on(.3, -.11), on(.8, -.11)], .05, '#0b3b4a22');
  const mid = pt(on(.58, .01)); c.save(); c.translate(mid[0], mid[1]); c.rotate(th * dir * .9); c.fillStyle = tc; c.font = `700 ${m * .3}px "Barlow Condensed",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.n, 0, 0); c.restore();
  const look = th * .55, hd = [sh[0] + Math.sin(look) * .27 + .02, sh[1] + Math.cos(look) * .27], hr = HAIR[p.n % 4], tl = q.tail, lift = Math.max(-.16, Math.min(.2, -(q.vz || 0) * .05)); limb([sh, hd], .1, dark);
  limb([[hd[0] - .13, hd[1] + .08], [hd[0] - .27 + tl * .5, hd[1] + .04 + lift * .5], [hd[0] - .32 + tl, hd[1] - .15 + lift]], .09, hr);
  let a = pt([hd[0] - .015, hd[1] + .025]); c.fillStyle = hr; c.beginPath(); c.arc(a[0], a[1], m * .175, 0, 7); c.fill(); a = pt([hd[0] + .045, hd[1] - .025]); c.fillStyle = skin; c.beginPath(); c.arc(a[0], a[1], m * .135, 0, 7); c.fill(); a = pt([hd[0] + .115, hd[1] - .01]); c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(a[0], a[1], m * .02, 0, 7); c.fill();
  arm([A[4], A[5]], skin, col);
}
function ball(x, y, z, r) {
  const g = S(x, y), q = S(x, y, z), s = Math.max(4.5, k * .21); c.fillStyle = '#3a120466'; c.beginPath(); c.ellipse(g[0], g[1], s, s * .4, 0, 0, 7); c.fill();
  c.save(); c.translate(q[0], q[1]); c.rotate(r); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); c.strokeStyle = '#1c55a8'; c.lineWidth = s * .42; c.beginPath(); c.arc(-s * .9, 0, s * 1.1, -.75, .75); c.stroke(); c.beginPath(); c.arc(s * 1.25, 0, s * 1.05, 2.45, 3.85); c.stroke(); c.strokeStyle = '#0b3b4a'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); c.restore();
}
const wob = (B, now, i) => { const w = slow ? 0 : Math.sin(now * 2.1 + i * 1.7) * .012, P = B.slice(); P[0] += w; P[3] += w; P[5] += w; return P; }; // 呼吸のゆれ
const G9 = 4.9;
function draw(now, dt) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const a = anim, L = []; let bl = null;
  for (const k in ST) { ST[k].gone = !ST[k].seen; ST[k].seen = 0; }
  if (a) {
    const n = a.r.steps, i = Math.min(a.i, n.length - 1), s = n[i], d = s.d, pre = a.t < 0, tt = a.done ? a.P.end + a.t : a.P.st[i] + (slow ? d : a.t), u = a.done ? 1 : slow ? 1 : Math.max(0, Math.min(1, a.t / d)), off = s.side, nx = n[i + 1];
    a.P.TR.forEach((T, sd) => T.forEach((tr, j) => {
      const p = M.t[sd].p[a.r.crew[sd][j]], dir = sd ? -1 : 1, w = MOTION.at(tr, tt), ac = MOTION.actAt(tr, tt), lx = sd ? 18 - w.x : w.x; let z = 0, P, f = dir;
      if (pre && !ac && sd === s.side && j === s.by) P = MOTION.KEY.serve[0][1];
      else if (ac) { P = MOTION.pose(ac.k, tt - ac.t); z = MOTION.air(ac.h, tt - ac.t); f = ac.face || dir; }
      else if (a.done && a.t > .2) { const win = a.r.win === sd, B = MOTION.BASE; if (win) { const ph = a.t * 6.5 + j * 1.3; z = slow || a.t < .5 ? 0 : Math.max(0, Math.sin(ph)) * (j % 3 ? .2 : .32); P = j % 3 === 1 ? B.fist : B.cheer; if (z < .02 && j % 3 !== 1) P = P.map((v, q) => q ? v : v - .09); f = w.x > (sd ? 13 : 5) ? -1 : 1; } else P = wob([B.knees, B.hips, B.idle][j % 3], now, j); }
      else { const def = pre ? sd !== s.side : off !== sd, B = MOTION.BASE; P = wob(def ? lx > 7.4 ? B.net : B.def : B.idle, now, j + sd * 6);
        if (def && nx && (nx.act === 'spike' || nx.act === 'two' || nx.act === 'tip') && !slow) { const q = d - a.t; if (q < .2) { P[0] -= .05; } } if (def && s.act === 'spike' && !slow && a.t < .16) z = .05 * Math.sin(a.t / .16 * 3.14); } // 相手が打つ瞬間に小さく弾んで構え直す
      const q = move(sd + '-' + p.n, w.x, w.y, f, P, dt, { z, act: !!ac, lock: ac && tt - ac.t > -.34 && ac.k !== 'set' || ac && ac.k === 'dive' }); L.push([w.y, () => man(q, M.t[sd], p, f)]); }));
    const f = a.from, o = s.to; let bx = f.x + (o.x - f.x) * u, by = f.y + (o.y - f.y) * u, bz = f.z + (o.z - f.z) * u + 4 * s.h * u * (1 - u), spin = a.i + a.t * (s.act === 'spike' || a.P.jump && !a.i ? 16 : s.act === 'set' ? 2 : 5);
    if (s.mode === 'float') { const e = Math.sin(u * Math.PI); spin = 0; by += Math.sin(u * 13) * .2 * e; bz += Math.sin(u * 17) * .07 * e; } // 無回転サーブは、回らずにゆれる
    if (pre) { const sv = a.P.TR[s.side][s.by], w = MOTION.at(sv, a.t), k = BODY(), D = s.side ? -1 : 1, t0 = -.78, hx = w.x + D * .42 * k, hz = 1.2 * k; if (a.t < t0) { bx = hx; by = w.y + .02; bz = hz; } else { const h0 = MOTION.at(sv, t0).x + D * .42 * k, e = (a.t - t0) / -t0, v = (f.z - hz + G9 * t0 * t0) / -t0, q = a.t - t0; bx = h0 + (f.x - h0) * e; by = f.y + .02; bz = hz + v * q - G9 * q * q; } spin = a.t * 3; }
    if (a.done) { const q = Math.min(1.6, a.t), net = o.z > .3, sp = Math.min(9, Math.hypot(o.x - f.x, o.y - f.y) / d), h = net ? 0 : Math.min(1.1, .25 + sp * .09), T1 = Math.sqrt(8 * h / 9.8) || .1, far = (1 - Math.exp(-1.6 * q)) / 1.6 * (net ? -.12 : .4); bx += (o.x - f.x) / d * far; by += (o.y - f.y) / d * far * (net ? 0 : 1);
      if (net) bz = Math.max(.12, o.z - G9 * q * q); else { let e = q, hh = h, t2 = T1; while (e > t2 && hh > .02) { e -= t2; hh *= .42; t2 = Math.sqrt(8 * hh / 9.8); } bz = hh > .02 ? 4 * hh * (e / t2) * (1 - e / t2) : 0; } }
    bl = [bx, by, Math.max(.12, bz), slow ? 0 : spin];
  } else {
    // ラリーの合間: 次の1点の立ち位置へ歩く。試合が終わったら、勝った側が喜ぶ
    const r = rally(Math.min(at, D.r.length - 1)), s = r.steps[0], end = at >= D.r.length;
    [0, 1].forEach(sd => { const dir = sd ? -1 : 1; for (let j = 0; j < 6; j++) { const sv = !end && sd === s.side && j === s.by, w = VB.W(sd, ...(sv ? [MOTION.WAIT, 7] : s.F0[sd][j])), p = M.t[sd].p[r.crew[sd][j]], id = sd + '-' + p.n, win = end && r.win === sd;
      const q = slow ? null : ST[id]; let x = w.x, y = w.y; if (q && !q.gone) { const e = Math.hypot(x - q.x, y - q.y), st = Math.min(e, dt * Math.min(3.2, .5 + e * 2.4)); if (e > .01) { x = q.x + (x - q.x) * st / e; y = q.y + (y - q.y) * st / e; } }
      const B = MOTION.BASE, z = win && !slow ? Math.max(0, Math.sin(now * 5 + j * 1.2)) * .22 : 0, P = sv ? MOTION.KEY.serve[0][1] : win ? (j % 3 === 1 ? B.fist : B.cheer) : wob(sd !== s.side && !end ? B.def : B.idle, now, j + sd * 6);
      const m = move(id, x, y, dir, P, dt, { z, act: false }); if (sv) bl = [x + dir * .42 * BODY(), y + .02, 1.2 * BODY(), 0]; L.push([y, () => man(m, M.t[sd], p, dir)]); } });
    if (!bl) bl = [9, 9.9, .15, 0];
  }
  L.sort((x, y) => x[0] - y[0]).forEach(x => x[1]()); net(); ball(...bl);
  if (call) { const z = slow ? 1 : Math.min(1, call.t * 6), fs = Math.min(W / 11, 58) * (1.3 - .3 * z); c.globalAlpha = z; c.font = `900 ${fs}px "Zen Kaku Gothic New",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = fs * .22; c.strokeStyle = '#062f34'; const x = W / 2, y = oy - 3.3 * k; c.strokeText(call.s, x, y); c.fillStyle = call.w ? '#fff' : '#ffd43b'; c.fillText(call.s, x, y);
    const t2 = call.tr ? `${call.tr}！ ${M.t[call.w].short}の得点` : `${M.t[call.w].short}の得点`; c.font = `900 ${fs * .42}px "Zen Kaku Gothic New",sans-serif`; c.lineWidth = fs * .14; c.strokeText(t2, x, y + fs * .85); c.fillText(t2, x, y + fs * .85); c.globalAlpha = 1; }
}

/* ---------- 進行 ---------- */
const prev = i => i && D.r[i - 1].n === D.r[i].n ? D.r[i - 1].s : [0, 0], lastOf = n => D.r.reduce((m, r, i) => r.n === n ? i : m, 0);
function play() {
  if (at >= D.r.length) return stop(); const r = rally(at); call = null; if (D.r[at].e) $('info').textContent = D.r[at].e.join('。'); else $('info').textContent = '';
  anim = { r, i: -1, t: 0, P: MOTION.plan(r, (d, j) => M.t[d].p[r.crew[d][j]], (d, j) => { const q = ST[d + '-' + M.t[d].p[r.crew[d][j]].n]; return q && !slow ? { x: q.x, y: q.y } : null; }, BODY()) }; step(); if (!slow) anim.t = -anim.P.lead; board(); side();
}
function step() {
  const a = anim, r = a.r; a.i++; a.t = 0;
  if (a.i >= r.steps.length) { if (a.done) return; a.done = true; say(r.say, r.steps[r.steps.length - 1].term === 'kblock' ? 'kblock' : r.term); call = { tr: r.x || '', s: r.call, w: r.win, t: 0 }; board(); side(); return; }
  const s = r.steps[a.i]; a.from = s.from || r.steps[a.i - 1].to; say(s.say, s.term);
}
const say = (t, k) => { $('say').textContent = t; if (k && TERM[k]) { term = k; $('term').innerHTML = `<h2>${TERM[term][0]}</h2><p>${TERM[term][1]}</p>`; } };
const nextAt = i => { i++; if (hi) while (i < D.r.length && !HL.has(i)) i++; return i; };
function finish() { anim = null; call = null; at = nextAt(at); if (at >= D.r.length) { store.set('watched', [...new Set([...store.get('watched', []), ID])].slice(-400)); stop(); say(`試合終了。${M.t[D.r[at - 1].w].name}の勝利`); board(); side(); } else if (on) play(); }
function stop() { on = false; ctl(); }
function jump(i, go = on) { anim = null; call = null; at = Math.max(0, Math.min(D.r.length, i)); for (const k in ST) delete ST[k]; board(); side(); if (go && at < D.r.length) { on = true; play(); } else if (at < D.r.length) say(`第${D.r[at].n}セット。${M.t[D.r[at].v].name}のサーブから`, 'serve'); ctl(); }
function board() {
  const end = at >= D.r.length, i = Math.min(at, D.r.length - 1), r = D.r[i], done = end || anim && anim.done, s = done ? r.s : prev(i), won = [0, 0]; D.sets.forEach((x, k) => { if (k + 1 < r.n || k + 1 === r.n && done && i === lastOf(r.n)) won[x[0] > x[1] ? 0 : 1]++; });
  const T = (t, k) => `<div><i class="sw" style="background:${t.col}"></i><div><b>${esc(t.short)}</b><small${r.v === k && !end ? ' class="sv"' : ''}>${r.v === k && !end ? '● サーブ' : esc(t.boss || '')}</small></div></div>`;
  $('board').innerHTML = T(M.t[0], 0) + `<div class="mid"><small>${end ? '試合終了' : `第${r.n}セット`}　セット ${won.join('–')}</small><div id="sc" class="num"><span>${s[0]}</span><i>–</i><span>${s[1]}</span></div></div>` + T(M.t[1], 1); $('seek').value = at; $('seek').setAttribute('aria-valuetext', end ? '試合終了' : `第${r.n}セット ${s.join('対')}${done && Math.abs(tide[i].run) > 1 ? `、${M.t[tide[i].run > 0 ? 0 : 1].short}が${Math.abs(tide[i].run)}点続けて得点` : ''}`); mark();
}
const btn = (a, t, x = '') => `<button data-a="${a}" ${x}>${t}</button>`;
function ctl() {
  const n = at < D.r.length ? D.r[at].n : D.sets.length, f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a;
  $('ctl').innerHTML = btn('back', '前の1点', at ? '' : 'disabled') + btn('go', on ? '一時停止' : at >= D.r.length ? 'もう一度見る' : '再生', 'class="go"') + btn('next', '次の1点', at < D.r.length ? '' : 'disabled') + btn('sp', `速さ ${sp}倍`) + btn('hi', '見どころだけ', `aria-pressed="${hi}"`) + `<span class="sets">${D.sets.slice(0, D.r[shown - 1].n).map((_, k) => btn('set' + (k + 1), `第${k + 1}セット`, `aria-pressed="${n === k + 1}"`)).join('')}</span>`;
  if (f) { const b = document.querySelector(`[data-a="${f}"]`); if (b) b.focus(); }
}
// 点差と勢いの流れ。まだ見ていない所は、勝敗が分からないように灰色で出す
// 必ずあるセットの分だけを出し、最終セットは、そこに着いてから出す(何セットで終わるかを先に見せない)
let shown = 0, tide = []; const sure = () => { const m = Math.ceil(D.bo / 2), n = lastOf(Math.min(m, D.sets.length)) + 1; return seen >= n ? D.r.length : n; };
function flow() {
  const n = shown = sure(), L = D.r.slice(0, n), svg = k => `<svg class="${k}" viewBox="0 0 ${n} 40" preserveAspectRatio="none" aria-hidden="true">${L.map((r, i) => `<rect x="${i + .1}" width=".8"/>`).join('')}${L.map((r, i) => i && r.n !== D.r[i - 1].n ? `<line x1="${i}" x2="${i}" y1="0" y2="40" vector-effect="non-scaling-stroke"/>` : '').join('')}</svg>`;
  $('seek').max = n; $('flow').innerHTML = `<small>点差</small>${svg('df')}<small>勢い</small>${svg('td')}`; $('tos').innerHTML = L.map((r, i) => tide[i].to < 0 ? '' : `<b data-i="${i}" class="${tide[i].to ? 'r' : ''}" style="left:${(i / n * 100).toFixed(2)}%" title="${esc(M.t[tide[i].to].short)}がタイムアウト" hidden>T</b>`).join('');
}
const key = () => { const c = (x, t) => `<span><i style="background:${x}"></i>${t}</span>`; $('key').innerHTML = c('#f3f8f7', `${esc(M.t[0].short)}（左）`) + c('#ffb020', `${esc(M.t[1].short)}（右）`) + c('#8aa3a7', '同点') + c('#8fb9bb', 'これからの見どころ') + '<span><b>T</b>タイムアウト</span>'; };
let seen = 0;
function mark() {
  const lim = anim && anim.done ? at + 1 : at; seen = Math.max(seen, lim); if (shown !== sure()) { flow(); $('seek').value = at; ctl(); }
  // v: 上(左のチーム)が正。h: 棒の高さ。w: 薄くする
  const row = (k, f, idle) => document.querySelectorAll(`#flow .${k} rect`).forEach((q, i) => { const z = i < seen, [v, h, w] = z ? f(i) : [0, idle]; q.setAttribute('y', !z || !v ? 20 - h / 2 : v > 0 ? 20 - h : 20); q.setAttribute('height', h); q.setAttribute('class', (z ? v > 0 ? 'a' : v < 0 ? 'b' : 'e' : HL.has(i) ? 'h' : '') + (w ? ' w' : '') + (i === at ? ' now' : '')); });
  row('df', i => { const d = D.r[i].s[0] - D.r[i].s[1]; return [d, d ? Math.max(3, Math.min(19, Math.abs(d) * 2)) : 4]; }, 6); row('td', i => { const v = tide[i].run, k = Math.min(4, Math.abs(v)); return [v, k * 4.5, k < 3]; }, 3);
  document.querySelectorAll('#tos b').forEach(b => { b.hidden = +b.dataset.i >= seen && +b.dataset.i !== at; });
}
function side() { // 今コートにいる選手と、ここまでの得点。直近の経過
  const i = Math.min(at, D.r.length - 1), upto = anim && anim.done || at >= D.r.length ? i + 1 : i, pt = {}; D.r.slice(0, upto).forEach(r => { const s = r.t[r.t.length - 1], k = r.k[s.d][s.b], h = r.t.slice().reverse().find(x => x.a === 'spike' || x.a === 'two' || x.a === 'tip'); let id = null; if (r.m === 'block' || r.m === 'ace') { const q = r.m === 'ace' ? r.t[0] : s; id = q.d + '-' + r.k[q.d][q.b]; } else if (h && h.d === r.w && r.m !== 'attErr' && r.m !== 'serveErr') id = h.d + '-' + r.k[h.d][h.b]; if (id) pt[id] = (pt[id] || 0) + 1; });
  const k = D.r[i].k; $('crew').innerHTML = [0, 1].map(d => `<div><h3><i class="sw s" style="background:${M.t[d].col}"></i>${esc(M.t[d].short)}</h3><ul>${[...new Set(k[d])].map(j => { const p = M.t[d].p[j], v = pt[d + '-' + j]; return `<li><span class="num">${p.n}</span><span>${esc(p.name)}<small>${p.role}、${p.h}cm</small></span><b class="num">${v ? v + '点' : ''}</b></li>`; }).join('')}</ul></div>`).join('');
  $('log').innerHTML = D.r.slice(Math.max(0, upto - 6), upto).reverse().map(r => `<li><span class="num">${r.s.join('–')}</span><span>${esc(r.y)}</span></li>`).join('') || '<li><span></span><span>再生すると、ここに経過が出ます。</span></li>';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
  if (a === 'go') { if (at >= D.r.length) { jump(hi ? nextAt(-1) : 0, true); return; } on = !on; if (on && !anim) { if (hi && !HL.has(at)) at = nextAt(at); play(); } ctl(); }
  else if (a === 'back') jump(at - 1); else if (a === 'next') jump(nextAt(at)); else if (a === 'sp') { sp = { 1: 2, 2: 4, 4: 1 }[sp]; ctl(); } else if (a === 'hi') { hi = !hi; ctl(); mark(); }
  else if (a.startsWith('set')) jump(D.r.findIndex(r => r.n === +a[3])); });
$('seek').addEventListener('input', e => jump(+e.target.value));
document.addEventListener('keydown', e => { if (/INPUT|BUTTON/.test(e.target.tagName)) return; if (e.key === ' ') { e.preventDefault(); $('ctl').querySelector('.go').click(); } });
function loop(ms) {
  const now = ms / 1000, dt0 = Math.min(.05, now - last), dt = dt0 * sp; last = now;
  if (anim && on) { anim.t += dt * .95; if (call) call.t += dt; if (anim.done) { if (anim.t > 1.6) finish(); } else if (anim.t >= anim.r.steps[anim.i].d) step(); }
  if (bg) draw(now, anim ? on ? dt : 0 : dt0); requestAnimationFrame(loop);
}
async function open() {
  if (!/^\d{4}-\d\d-\d\d-\d+$/.test(ID)) throw Error('id');
  const r = await fetch(`data/replays/${ID}.json.gz`); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(), u = new Uint8Array(b);
  if (u[0] === 0x1f && u[1] === 0x8b) { if (!window.DecompressionStream) throw Error('old'); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); }
  return JSON.parse(new TextDecoder().decode(b));
}
addEventListener('hashchange', () => location.reload());
open().then(x => {
  D = x; M = { t: x.t.map(t => ({ ...t, p: t.p.map(q => ({ n: q[0], name: q[1], role: q[2], h: q[3], atk: q[4], id: q[5], f: 0, mo: 0 })) })) };
  // 見どころ: セットの最後の3点、長いラリー、同点からの勝ち越しが続く終盤
  const val = D.r.map((r, i) => { const p = prev(i), m = Math.max(...r.s), T = r.n === D.bo ? Math.min(15, D.target) : D.target; return (i > lastOf(r.n) - 3 ? 20 : 0) + r.t.length * .8 + (r.m === 'block' ? 3 : 0) + (r.m === 'ace' ? 2 : 0) + (Math.abs(p[0] - p[1]) <= 1 && m > T - 5 ? 5 : 0); });
  HL = new Set(val.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 20).map(q => q[1])); document.title = `${x.t[0].short}対${x.t[1].short}の観戦 | Bervolia`; $('when').textContent = `${x.rkn} 第${x.w}節`; $('bar').hidden = false; $('body').hidden = false; tide = TIDE(D.r, M.t); key(); flow(); jump(0, false); size();
  const ro = new ResizeObserver(() => { if (cv.clientWidth !== W) size(); }); ro.observe(cv); if (document.fonts) document.fonts.ready.then(size); requestAnimationFrame(loop);
}).catch(e => { $('say').textContent = e.message === 'old' ? 'お使いのブラウザでは観戦できません。新しい版に更新してください。' : 'この試合の記録は見つかりませんでした。左上のリンクからリーグに戻れます。'; });
fetch('version.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { v: 'dev' }).catch(() => ({ v: 'dev' })).then(x => { const v = $('ver'); if (v) v.textContent = x.v; if (/dev/.test(x.v)) { const l = document.querySelector('link[rel=icon]'); l.href = l.getAttribute('href').replace('%230c6f73', '%23b8431a'); $('hd').style.background = '#b8431a'; } }); // 開発では、アイコンと上の帯の色を app.js と同じに変える
}
