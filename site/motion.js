// 選手の動き：試合エンジンのsteps(接触の列)から、選手ごとの移動(seg)と動作(act)の計画を作る。描画はgame.js。
// 姿勢 = 体の座標(身長178cm基準, x=前方, y=上)での [腰高, 上体の前傾(rad), 左手xy, 右手xy, 左足xy, 右足xy]。手は肩から、足は床から。
const MOTION = (() => {
  const LEAD = 1.15, WAIT = -1.5, NET = 2.35, // NET: ネットの上端(watch.js の net と同じ) / WAIT: サーバーの待機位置(エンドラインの後ろ)
     clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = u => u * u * (3 - 2 * u);
  const BASE = {
    idle: [.84, .1, .14, -.42, .2, -.4, -.12, .05, .14, .05], def: [.67, .5, .3, -.32, .36, -.3, -.26, .05, .28, .05],
    net: [.79, .08, .2, .02, .26, .06, -.15, .05, .16, .05], knees: [.74, .75, .08, -.5, .14, -.5, -.14, .05, .18, .05],
    hips: [.85, .06, .02, -.4, -.04, -.4, -.13, .05, .13, .05], cheer: [.85, -.06, .12, .5, .2, .52, -.14, .05, .14, .05], fist: [.76, .2, .1, -.34, .24, .3, -.2, .05, .2, .05]
  };
  // 動作のキーフレーム: 接触の瞬間を0秒とする
  const land = [.62, .38, .18, -.26, .28, -.28, -.2, .05, .24, .05];
  const KEY = {
    spike: [[-.5, [.66, .35, -.2, -.4, -.25, -.38, -.3, .05, .3, .05]], [-.38, [.6, .42, -.38, -.3, -.44, -.24, -.2, .05, .24, .05]], [-.27, [.88, .02, .24, .34, .16, .3, -.14, .0, .05, -.02]], [-.12, [.88, -.34, .3, .44, -.3, .24, -.46, .34, -.3, .22]],
      [0, [.88, .06, .2, -.02, .12, .56, -.2, .2, -.06, .08]], [.12, [.86, .4, -.08, -.36, .42, -.2, .02, .12, .14, .08]], [.3, [.82, .3, .06, -.36, .3, -.38, -.1, .04, .14, .04]], [.42, land], [.7, BASE.idle]],
    block: [[-.5, BASE.net], [-.38, [.6, .16, .2, .02, .26, .04, -.18, .05, .2, .05]], [-.2, [.88, .02, .16, .46, .22, .46, -.08, .02, .06, 0]], [0, [.88, .06, .2, .55, .27, .53, -.12, .06, .02, .02]], [.16, [.88, .06, .18, .5, .25, .48, -.1, .06, .04, .03]], [.36, [.8, .1, .2, .16, .26, .16, -.12, .05, .14, .05]], [.45, [.64, .2, .2, .02, .26, .02, -.18, .05, .2, .05]], [.7, BASE.net]],
    dig: [[-.42, BASE.def], [-.16, [.58, .5, .4, -.34, .43, -.33, -.26, .05, .3, .05]], [0, [.62, .46, .46, -.27, .48, -.26, -.26, .05, .28, .05]], [.16, [.74, .28, .52, -.08, .53, -.06, -.22, .05, .24, .05]], [.5, BASE.idle]],
    set: [[-.4, BASE.idle], [-.18, [.72, .04, .08, .24, .16, .24, -.12, .05, .16, .05]], [0, [.8, .02, .08, .4, .18, .4, -.12, .05, .16, .05]], [.12, [.89, -.02, .1, .57, .18, .56, -.1, .04, .12, .03]], [.34, [.86, .05, .16, .3, .22, .28, -.12, .05, .14, .05]], [.6, BASE.idle]],
    // ツーアタック: 両手でトスの形を作り、当たる瞬間に前の手だけで押し出す
    two: [[-.42, [.66, .22, .1, -.2, .2, -.22, -.24, .05, .24, .05]], [-.3, [.6, .24, .06, -.1, .16, -.14, -.2, .05, .24, .05]], [-.12, [.88, -.02, .1, .44, .18, .46, -.12, .04, .08, .02]], [0, [.88, .08, .02, .22, .34, .46, -.18, .1, .04, .06]], [.12, [.88, .2, -.04, -.1, .44, .2, -.14, .1, .08, .06]], [.36, land], [.66, BASE.idle]],
    dive: [[-.3, [.6, .6, .3, -.3, .38, -.26, -.36, .05, .34, .05]], [-.12, [.44, 1.05, .44, -.16, .5, -.1, -.6, .06, .1, .05]], [0, [.3, 1.36, .5, -.12, .54, -.04, -.78, .22, -.7, .1]], [.2, [.17, 1.5, .52, -.08, .56, -.03, -.84, .14, -.8, .07]], [.5, [.16, 1.45, .4, -.12, .46, -.1, -.84, .07, -.78, .06]], [.85, [.46, .95, .2, -.5, .26, -.5, -.4, .05, .12, .05]], [1.15, BASE.idle]],
    serve: [[-1.15, [.84, .06, .34, -.16, .2, -.3, -.12, .05, .16, .05]], [-.85, [.78, .12, .34, -.2, .12, -.3, -.16, .05, .2, .05]], [-.66, [.88, -.04, .28, .42, -.2, 0, -.2, .05, .2, .05]], [-.2, [.86, -.24, .28, .46, -.3, .22, -.26, .05, .22, .05]], [0, [.87, .08, .16, -.04, .12, .56, -.24, .07, .22, .05]], [.14, [.84, .34, 0, -.34, .42, -.2, -.16, .1, .26, .05]], [.5, BASE.idle]]
  };
  KEY.fake = KEY.spike.map(([t, p]) => t === .12 ? [t, [.86, .2, .1, -.1, .34, .1, 0, .12, .1, .08]] : [t, p]);
  // フェイント: 強く打つ形から、当たる瞬間に力を抜き、指先で前へ押す
  KEY.tip = KEY.spike.map(([t, p]) => t === 0 ? [t, [.88, .04, .16, -.02, .2, .54, -.2, .2, -.06, .08]] : t === .12 ? [t, [.87, .1, .06, -.24, .36, .44, -.06, .14, .08, .08]] : [t, p]);
  // キルブロック: 両手をネットの向こうへ押し出す
  KEY.kblock = KEY.block.map(([t, p]) => t === 0 ? [t, [.88, .14, .4, .46, .46, .44, -.16, .08, 0, .03]] : t === .16 ? [t, [.88, .2, .48, .32, .54, .3, -.16, .08, .02, .03]] : [t, p]);
  // ブロード攻撃: 右へ走り、片足で踏み切る。反対の足は、膝を上げたまま流れる
  KEY.broad = [[-.62, [.76, .24, .34, -.1, -.3, -.16, .34, .1, -.36, .12]], [-.42, [.7, .3, -.32, -.2, .32, -.12, -.42, .16, .32, .05]], [-.28, [.88, .02, .2, .32, .1, .28, .2, .36, -.14, 0]], [-.12, [.88, -.28, .3, .46, -.3, .24, .24, .42, -.3, .12]], [0, [.88, .08, .18, 0, .12, .57, .12, .3, -.3, .16]], [.14, [.86, .36, -.06, -.34, .42, -.18, .1, .16, -.16, .12]], [.32, [.82, .26, .06, -.36, .3, -.36, .1, .04, -.12, .06]], [.46, land], [.74, BASE.idle]];
  // ソフトブロック: 手首を返して、手のひらを上に向ける
  KEY.sblock = KEY.block.map(([t, p]) => t === 0 ? [t, [.88, -.04, .2, .52, .24, .5, -.12, .06, .02, .02]] : t === .16 ? [t, [.88, -.14, .04, .54, .08, .52, -.06, .07, .06, .04]] : [t, p]);
  KEY.jserve = [...KEY.serve.filter(k => k[0] < -.6), ...KEY.spike];
  const TORSO = .5, hand = p => ({ x: TORSO * Math.sin(p[1]) + p[4], y: p[0] + TORSO * Math.cos(p[1]) + p[5] });
  const HAND = {}; for (const k in KEY) HAND[k] = hand(KEY[k].find(f => f[0] === 0)[1]);
  const pose = (kind, t) => { const K = KEY[kind]; if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const u = sm((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])), a = K[i - 1][1], b = K[i][1]; return a.map((v, j) => v + (b[j] - v) * u); } return K[K.length - 1][1]; };
  const span = kind => [KEY[kind][0][0], KEY[kind][KEY[kind].length - 1][0]];
  const G = 9.8, air = (h, t) => Math.max(0, h - G / 2 * t * t);

  const at = (tr, T) => { let s = null; for (const q of tr.seg) if (q.t0 <= T) s = q; else break; if (!s) return { x: tr.x, y: tr.y }; let u = clamp((T - s.t0) / (s.t1 - s.t0), 0, 1); u = s.e === 'lin' ? u : s.e === 'acc' ? u * u * (1.7 - .7 * u) : sm(u); return { x: s.x0 + (s.x1 - s.x0) * u, y: s.y0 + (s.y1 - s.y0) * u }; };
  const actAt = (tr, T) => { let r = null; for (const a of tr.act) { const [p, q] = span(a.k); if (T >= a.t + p && T <= a.t + q && (!r || a.t >= r.t || T > r.t + .3)) r = a; } return r; };

  // start: 前のラリーの立ち位置, who(side,slot): 選手, sc: 体の描画倍率
  function plan(r, who, start, sc) {
    const n = r.steps, st = []; let end = 0; n.forEach(s => { st.push(end); end += s.d; });
    const TR = [0, 1].map(d => [0, 1, 2, 3, 4, 5].map(j => { const c = VB.W(d, ...n[0].F0[d][j]), p = start(d, j) || c; return { x: p.x, y: p.y, seg: [], act: [] }; }));
    const dir = d => d ? -1 : 1, size = (d, j) => sc * who(d, j).h / 178, dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
    const go = (d, j, t0, t1, x, y, e) => { const T = TR[d][j], a = at(T, t0); if (dist(a, x, y) < .06 && e !== 'lin') return; T.seg = T.seg.filter(q => q.t0 < t0); T.seg.push({ t0, t1: Math.max(t1, t0 + .05), x0: a.x, y0: a.y, x1: x, y1: y, e }); };
    const jumpH = p => (.46 + (p.atk - 50) * .004) * (1 - (p.f || 0) * .3) * (1 + (p.mo || 0) * .02); // 疲れると跳躍が落ちる
    const act = (d, j, k, t, o = {}) => TR[d][j].act.push({ k, t, h: 0, ...o });
    const approach = (d, j, k, c, bx, by, from) => { const p = who(d, j), h = jumpH(p), s = size(d, j), tt = Math.sqrt(2 * h / G), D = dir(d), x = bx - D * HAND[k].x * s, a0 = Math.max(from, c - tt - .85); if (k === 'broad') { go(d, j, a0, c - tt, x - D * .15, by - D * .55, 'acc'); go(d, j, c - tt, c + tt, x + D * .1, by + D * .55, 'lin'); act(d, j, k, c, { h }); return HAND[k].y * s + h; } // 右へ流れながら跳ぶ
      go(d, j, a0, c - tt, x - D * .32, by, 'acc'); go(d, j, c - tt, c + tt, x + D * .3, by, 'lin'); act(d, j, k, c, { h }); return HAND[k].y * s + h; };

    // サーブ前: 立ち位置へ。強打は助走つきジャンプサーブ
    const S = n[0], jump = S.mode === 'power', w0 = VB.W(S.side, WAIT, 7), T0 = TR[S.side][S.by]; if (!start(S.side, S.by)) { T0.x = w0.x; T0.y = w0.y; }
    const walk = dist(T0, w0.x, w0.y), lead = LEAD + (walk > .3 ? walk / 3.4 + .1 : 0); // サーバーが位置に着くまで待つ
    if (lead > LEAD) go(S.side, S.by, -lead, -LEAD - .05, w0.x, w0.y);
    [0, 1].forEach(d => TR[d].forEach((_, j) => { if (d === S.side && j === S.by) return; const c = VB.W(d, ...S.F0[d][j]); go(d, j, -lead, -lead + clamp(dist(at(TR[d][j], -lead), c.x, c.y) / 3.6, .4, lead - .1), c.x, c.y); }));
    { const D = dir(S.side), b = S.from, s = size(S.side, S.by); b.z = HAND.serve.y * s + .08;
      if (jump) { b.x += D * .5; b.z = approach(S.side, S.by, 'jserve', 0, b.x, b.y, -.85) + .06; } else { const x = b.x - D * HAND.serve.x * s; go(S.side, S.by, -LEAD + .05, -.22, x, b.y); act(S.side, S.by, 'serve', 0); } }

    n.forEach((s, i) => {
      const t0 = st[i], t1 = t0 + s.d, nx = n[i + 1], busy = new Set([s.side + '-' + s.by]), key = (d, j) => d + '-' + j;
      if (nx && nx.act !== 'block') busy.add(key(nx.side, nx.by));
      const last = !nx, floor = last && s.to.z === 0 && s.to.x > 0 && s.to.x < 18 && s.to.y > 0 && s.to.y < 9, L = s.to.x > 9 ? 1 : 0;
      let fk = null;
      if (s.act === 'set' && s.lane !== 'Q' && s.g === 3 && s.mb !== nx.by && s.mb !== s.by && !(n[i - 1] && n[i - 1].by === s.mb)) { fk = s.mb; busy.add(key(s.side, fk)); const c = VB.W(s.side, 8.3, 4.6); approach(s.side, fk, 'fake', t0 + .42, c.x, c.y, st[i - 1] + .3); } // ミドルのおとり
      // 届かないボールに飛び込む選手
      let diver = -1; if (floor && s.act !== 'dig') { const A = TR[L].map((T, j) => [j, at(T, t0)]).filter(([j]) => !TR[L][j].act.some(a => ['block', 'kblock', 'sblock', 'broad', 'spike', 'tip', 'two', 'fake'].includes(a.k) && a.t > t0 - .5)).map(([j, p]) => [j, p, dist(p, s.to.x, s.to.y)]).sort((a, b) => a[2] - b[2])[0];
        if (A) { const [j, p, q] = A; diver = j; busy.add(key(L, j)); const f = Math.abs(s.to.x - p.x) > .3 ? Math.sign(s.to.x - p.x) : dir(L);
          if (q > .8 && q < 3.6) { const m = Math.min(Math.max(0, q - .85), s.d * 4.6) / q; go(L, j, t0 + .05, t1, p.x + (s.to.x - p.x) * m, p.y + (s.to.y - p.y) * m, 'acc'); act(L, j, 'dive', t1, { face: f, miss: true }); } else if (q <= .8) act(L, j, 'dig', t1 + .04, { miss: true }); } }
      // 一般の移動
      [0, 1].forEach(d => { const F = s.F[d]; if (!F) return; for (let j = 0; j < 6; j++) { if (!F[j] || busy.has(key(d, j))) { if (i === 0 && d === s.side && j === s.by) { const c = VB.W(d, .6, 7); go(d, j, .5, 1.4, c.x, c.y); } continue; }
        let c = VB.W(d, ...F[j]); const bi = s.block && s.block.side === d ? s.block.s.indexOf(j) : -1;
        if (bi >= 0) { const k = s.block.kb === j ? 'kblock' : s.block.sb === j ? 'sblock' : 'block', h = clamp(2.78 - HAND[k].y * size(d, j), .16, .55), tc = t1 + .06, tt = Math.sqrt(2 * h / G); go(d, j, t0 + .1 + bi * .05, Math.max(t0 + .35, tc - tt - .06), c.x, c.y); act(d, j, k, tc, { h }); continue; }
        if (s.act === 'set') { if (d === s.side) c = { x: c.x + (s.to.x - c.x) * .3, y: c.y + (s.to.y - c.y) * .3 }; else if (F[j][0] < 6) c.y += (s.to.y - 4.5) * .16; } // 味方はフォロー、相手守備はコース側へ寄る
        const wait = .05 + (j * 7 % 5) * .035, a = at(TR[d][j], t0 + wait), q = dist(a, c.x, c.y), late = TR[d][j].act.filter(z => z.h && z.t <= t0 + .1).reduce((m, z) => Math.max(m, z.t + Math.sqrt(2 * z.h / G) + .06), 0); if (q > .15) { const b = Math.max(t0 + wait, late); go(d, j, b, b + Math.max(.38, q / 4.2), c.x, c.y); } } });
      // 次にボールへ触る選手
      if (!nx) return; const d = nx.side, j = nx.by, D = dir(d), z = size(d, j), T = TR[d][j];
      if (nx.act === 'spike' || nx.act === 'tip') { s.to.z = approach(d, j, nx.bd ? 'broad' : nx.rb ? 'tip' : nx.act, t1, s.to.x, s.to.y, i ? st[i - 1] + .32 : 0) + .06; }
      if (nx.act === 'two') { s.to.z = approach(d, j, 'two', t1, s.to.x, s.to.y, t0 + .06) + .06; }
      if (nx.act === 'set') { s.to.z = HAND.set.y * z + .14; const x = s.to.x - D * HAND.set.x * z, b = t0 + .06, q = dist(at(T, b), x, s.to.y); go(d, j, b, Math.min(t1 - .1, b + Math.max(.4, q / 4.4)), x, s.to.y); act(d, j, 'set', t1); }
      if (nx.act === 'dig') { const hard = s.act === 'spike', p = at(T, t0 + .08), q = dist(p, s.to.x, s.to.y), dive = hard && (q > 1.25 || nx.sup), k = dive ? 'dive' : 'dig', f = dive && Math.abs(s.to.x - p.x) > .5 ? Math.sign(s.to.x - p.x) : D;
        s.to.z = HAND[k].y * z + .1; const x = s.to.x - f * HAND[k].x * z; go(d, j, t0 + .08, Math.max(t0 + .3, t1 - (hard ? .02 : .2)), x, s.to.y, dive ? 'acc' : ''); act(d, j, k, t1, { face: f }); }
      if (nx.act === 'block') { s.to.z = 2.75; }
    });
    // 相手のコートへ入るサーブとツーアタックはネットの上を、フェイントはブロックの手の上を通るように、山の高さを足りない分だけ上げる
    n.forEach((s, i) => { if (i && s.act !== 'two' && s.act !== 'tip') return; const b = i ? n[i - 1].to : s.from, u = (9 - b.x) / (s.to.x - b.x); if (u > 0 && u < 1) s.h = Math.max(s.h, (NET + (s.act === 'tip' ? .6 : .15) - b.z - (s.to.z - b.z) * u) / (4 * u * (1 - u))); });
    // 得点後: 勝った側は中央に集まる
    TR[r.win].forEach((T, j) => { const a = j / 6 * 6.28, c = VB.W(r.win, 5 + Math.cos(a) * .95, 4.6 + Math.sin(a) * 1.15), dv = T.act.find(x => x.k === 'dive' && x.t > end - 1), b = end + (dv ? 1 : .22 + (j % 3) * .08); go(r.win, j, b, b + Math.max(.4, dist(at(T, b), c.x, c.y) / 4), c.x, c.y); });
    return { TR, st, end, jump, lead };
  }
  return { LEAD, WAIT, BASE, KEY, HAND, TORSO, pose, plan, at, actAt, air, hand, sm };
})();
if (typeof module !== 'undefined') module.exports = MOTION;
