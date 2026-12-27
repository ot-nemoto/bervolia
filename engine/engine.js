// 試合エンジン：画面に依存しない。1ラリーを「接触の列(steps)」として計算する。
// 座標は自陣基準: x 0=エンドライン 9=ネット, y 0=左サイド 9=右サイド。W()で全体座標(0..18)に変換。
const VB = (() => {
  const R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const N = () => (R() + R() + R() + R() - 2) * 1.73; // 標準偏差ほぼ1
  const W = (side, x, y, z = 0) => side ? { x: 18 - x, y: 9 - y, z } : { x, y, z };
  const LANE = { L: 'レフト', Q: '速攻', R: 'ライト', B: 'バック' };

  // 個性: 名前, 説明, 付きやすい役割(省略時は全員)
  const TRAIT = {
    clutch: ['勝負強い', '終盤（あと5点以内）になると全能力が上がる'],
    nerv: ['あがり症', '終盤は力を出しにくいが、練習ではよく伸びる'],
    slow: ['スロースターター', '序盤は調子が出ないが、その後は力を増す'],
    moody: ['気分屋', '連続得点で大きく乗り、連続失点で大きく落ち込む'],
    mood: ['ムードメーカー', 'コートにいると全員の力が少し上がり、連続失点にも動じにくい'],
    iron: ['鉄人', '攻撃しても疲れにくい', ['OH', 'OP', 'MB']],
    ace: ['サーブ職人', 'サーブミスが少なく、球も鋭い', ['S', 'OH', 'OP', 'MB']],
    quick: ['速攻の名手', '速攻の決定力が高い', ['MB']],
    back: ['後衛の大砲', 'バックアタックの決定力が高い', ['OH', 'OP']],
    read: ['読みの達人', '警戒した場所に来た攻撃を止めやすい', ['MB', 'OP', 'OH']],
    dig: ['粘り強い', '相手のスパイクを拾う力が高い', ['L', 'OH', 'S']],
    brain: ['司令塔', 'レシーブが乱れても、打ちやすいトスを上げられる', ['S']],
    hard: ['努力家', '練習での成長が早い'],
    late: ['大器晩成', '20代後半まで伸び続け、衰えも遅い']
  };
  const BORN = { '早瀬 美桜': 'brain', '朝倉 日向': 'clutch', '黒田 咲良': 'read', '南 楓': 'back', '三島 結衣': 'mood', '藤代 凛': 'quick', '小野 千佳': 'dig', '柴 明里': 'ace', '秋山 菜津': 'hard', '大槻 玲': 'nerv', '相原 優月': 'dig', '水城 心': 'late',
    '京野 菫': 'hard', '桜庭 陽葵': 'late', '白鳥 由良': 'nerv', '灘 泉': 'brain', '塩屋 杏': 'iron', '須磨 律': 'dig',
    '原 千夏': 'quick', '谷 萌': 'dig', '堀 美咲': 'mood', '鷹野 優': 'read', '氷室 佳奈': 'slow', '伊吹 栞': 'moody', '神崎 梨花': 'clutch', '桐生 葵': 'brain', '東条 紗英': 'read', '潮田 奈美': 'back', '波多野 恵理': 'back', '島田 胡桃': 'mood', '室井 瀬奈': 'ace', '剱持 茉莉奈': 'moody', '富山 彩': 'iron' };
  const has = (p, t) => !!p.tr && p.tr.includes(t);
  const fits = role => Object.keys(TRAIT).filter(t => !TRAIT[t][2] || TRAIT[t][2].includes(role));

  // 選手: [背番号, 名前, 役割, 身長, スパイク, ブロック, サーブ, レシーブ, トス]
  const mk = a => ({ n: a[0], name: a[1], role: a[2], h: a[3], atk: a[4], blk: a[5], srv: a[6], rec: a[7], set: a[8], tr: BORN[a[1]] ? [BORN[a[1]]] : [], f: 0, st: {} });
  // 並び: S, OH1, MB1, OP, OH2, MB2, L, 控え...
  const OWN = {
    name: '汐見ウェーブス', short: '汐見', col: '#ffffff', num: '#2b3358', pants: '#2b3358',
    p: [[1, '早瀬 美桜', 'S', 172, 45, 52, 60, 60, 74], [4, '朝倉 日向', 'OH', 180, 74, 58, 66, 58, 40], [10, '黒田 咲良', 'MB', 184, 66, 70, 54, 40, 35],
      [9, '南 楓', 'OP', 181, 69, 62, 62, 48, 38], [7, '三島 結衣', 'OH', 175, 63, 54, 60, 70, 45], [12, '藤代 凛', 'MB', 183, 63, 66, 56, 40, 35],
      [2, '小野 千佳', 'L', 160, 20, 20, 40, 80, 50],
      [8, '柴 明里', 'OP', 174, 52, 46, 84, 54, 35], [14, '秋山 菜津', 'OH', 177, 68, 55, 58, 56, 38], [15, '大槻 玲', 'MB', 188, 56, 80, 44, 32, 30],
      [11, '相原 優月', 'S', 169, 40, 44, 56, 58, 66], [5, '水城 心', 'L', 161, 20, 20, 40, 66, 44]]
  };
  const FOES = [
    { name: '若草ラビッツ', short: '若草', col: '#94ad35', num: '#22401f', pants: '#2a4422', w: { L: 2.6, Q: 6.5, R: 1.4, B: .9 }, serve: 'safe',
      note: '守備がよく、速攻が多い小柄なチーム。中央の警戒が効きます。高さは低めなので、レフトからの強打が通りやすい相手です。',
      p: [[3, '森 小春', 'S', 165, 38, 42, 56, 60, 74], [5, '野沢 麻衣', 'OH', 172, 60, 48, 56, 66, 40], [11, '原 千夏', 'MB', 178, 68, 58, 50, 40, 30], [6, '辻 綾', 'OP', 173, 58, 50, 56, 52, 35], [8, '堀 美咲', 'OH', 171, 57, 46, 58, 68, 40], [13, '岸 由佳', 'MB', 177, 65, 56, 50, 40, 30], [1, '谷 萌', 'L', 157, 20, 20, 40, 78, 45]] },
    { name: '北嶺スノーホークス', short: '北嶺', col: '#364c8c', num: '#ffffff', pants: '#3b3640', w: { L: 3, Q: 1.6, R: 3.4, B: 1.2 }, serve: 'safe',
      note: '平均身長が高く、ブロックが武器。攻撃を1か所に集めると止められます。レシーブに穴があるので、弱点狙いのサーブが有効です。',
      p: [[2, '白石 麗奈', 'S', 178, 46, 62, 60, 54, 70], [10, '伊吹 栞', 'OH', 184, 69, 68, 60, 50, 38], [15, '鷹野 優', 'MB', 190, 65, 80, 52, 34, 30], [9, '氷室 佳奈', 'OP', 186, 74, 70, 64, 44, 35], [7, '雪村 晴', 'OH', 181, 65, 64, 58, 60, 38], [16, '志賀 真央', 'MB', 188, 62, 77, 50, 36, 30], [4, '冬木 希', 'L', 163, 20, 20, 40, 72, 45]] },
    { name: '帝都レガリア', short: '帝都', col: '#7d2430', num: '#ffffff', pants: '#3b3235', w: { L: 5.4, Q: 1.5, R: 2, B: 1.4 }, serve: 'power',
      note: '絶対的エース・神崎に球を集める優勝候補。強いサーブで崩してきます。レフトを警戒しつつ、エースの疲れを待つのも手です。',
      p: [[1, '桐生 葵', 'S', 175, 46, 58, 66, 60, 78], [3, '神崎 梨花', 'OH', 187, 84, 68, 76, 56, 40], [12, '東条 紗英', 'MB', 186, 66, 73, 60, 40, 30], [8, '有馬 純', 'OP', 183, 69, 64, 72, 48, 35], [6, '九条 円香', 'OH', 178, 66, 60, 66, 70, 42], [14, '一ノ瀬 蘭', 'MB', 185, 65, 71, 58, 42, 30], [5, '宮下 穂乃', 'L', 162, 20, 20, 40, 80, 48]] },
    { name: '南風シーサイド', short: '南風', col: '#e0682a', num: '#ffffff', pants: '#3d3737', w: { L: 2.4, Q: 1.4, R: 2.6, B: 4 }, serve: 'aim',
      note: '後衛からのバックアタックを多用する変則チーム。「ライト警戒」で後衛の攻撃にも備えられます。中央のブロックは薄めなので、速攻が通りやすい相手です。',
      p: [[2, '浜野 瑠衣', 'S', 170, 42, 48, 60, 62, 73], [7, '波多野 恵理', 'OH', 178, 68, 54, 62, 60, 40], [11, '磯部 志保', 'MB', 180, 60, 62, 54, 40, 30], [10, '潮田 奈美', 'OP', 181, 72, 58, 66, 48, 35], [4, '真砂 結芽', 'OH', 174, 63, 52, 60, 66, 42], [15, '渚 花音', 'MB', 181, 60, 63, 52, 40, 30], [1, '島田 胡桃', 'L', 159, 20, 20, 40, 76, 45]] },
    { name: '黒部ファルコンズ', short: '黒部', col: '#3a3636', num: '#ffffff', pants: '#2c2828', w: { L: 3, Q: 2, R: 2.6, B: 1 }, serve: 'power',
      note: '全員が強いサーブを打ち込む攻撃的なチーム。レシーブのよい選手を並べて耐えましょう。サーブミスも多いので、焦らず待つのも作戦です。',
      p: [[3, '立花 伊織', 'S', 174, 45, 56, 72, 56, 73], [8, '剱持 茉莉奈', 'OH', 182, 71, 60, 76, 56, 38], [14, '白馬 永遠', 'MB', 185, 65, 69, 66, 38, 30], [9, '室井 瀬奈', 'OP', 183, 70, 63, 78, 46, 35], [5, '富山 彩', 'OH', 177, 65, 56, 70, 62, 40], [12, '宇奈月 圭', 'MB', 184, 63, 68, 64, 38, 30], [6, '朝日 琴', 'L', 161, 20, 20, 40, 75, 45]] },
    { name: '京極ブロッサムズ', short: '京極', col: '#653a70', num: '#ffffff', pants: '#3b3338', w: { L: 3.4, Q: 2.4, R: 2.6, B: 1.6 }, serve: 'aim',
      note: '10代と20代前半が中心の若いチーム。今は粗さがありますが、毎年のように強くなります。ミスを待つ粘り強い戦い方が効きます。',
      p: [[8, '京野 菫', 'S', 171, 42, 50, 60, 58, 70], [2, '桜庭 陽葵', 'OH', 181, 71, 58, 62, 56, 38], [14, '嵐山 翼', 'MB', 185, 60, 68, 52, 36, 30], [10, '伏見 朱里', 'OP', 182, 69, 60, 62, 44, 35], [5, '白鳥 由良', 'OH', 177, 66, 54, 60, 60, 40], [17, '宇治 美琴', 'MB', 183, 62, 65, 54, 36, 30], [1, '清水 心菜', 'L', 160, 20, 20, 40, 73, 45]] },
    { name: '瀬戸ドルフィンズ', short: '瀬戸', col: '#1f5a55', num: '#ffffff', pants: '#38353a', w: { L: 2.6, Q: 2.6, R: 2.5, B: 2.2 }, serve: 'aim',
      note: '全員が何でもこなす、穴の少ないチーム。攻撃を均等に散らすので的を絞りにくい相手です。突出したエースはいないので、長所をぶつけて押し切りましょう。',
      p: [[6, '灘 泉', 'S', 173, 50, 58, 64, 64, 73], [4, '塩屋 杏', 'OH', 179, 68, 60, 64, 66, 46], [12, '舞子 芹奈', 'MB', 183, 65, 67, 61, 46, 36], [9, '明石 夏芽', 'OP', 180, 68, 61, 65, 58, 42], [3, '須磨 律', 'OH', 177, 66, 58, 62, 69, 46], [15, '垂水 由紀', 'MB', 182, 64, 66, 60, 45, 36], [1, '高砂 乃愛', 'L', 162, 20, 20, 40, 76, 52]] }
  ];
  const ROLES = ['S', 'OH', 'MB', 'OP', 'OH', 'MB'];

  const team = d => ({ name: d.name, short: d.short, col: d.col, num: d.num, pants: d.pants, w: d.w, serve: d.serve, guard: d.guard || 1, run: d.run || 1,
    p: d.p.map(q => Array.isArray(q) ? mk(q) : { ...q, f: 0, st: {} }).map(q => d.tire ? { ...q, tr0: d.tire } : q),
    slots: [0, 1, 2, 3, 4, 5], rot: [0, 1, 2, 3, 4, 5], to: 2, subs: 0, pair: {}, hist: [], lane: { L: [0, 0], Q: [0, 0], R: [0, 0], B: [0, 0] }, err: 0 });
  // bo: 1=1セット勝負, 3=2セット先取(最終セットは15点)
  const match = (own, foe, target, bo = 1) => ({ bo, base: target, sets: [], won: [0, 0], setOver: false, line: [0, 1, 2, 3, 4, 5], srv1: null, t: [team(own), team(foe)], sc: [0, 0], srv: R() < .5 ? 0 : 1, run: 0, target, over: false, log: [] });
  // run: 正=自チーム連続得点, 負=相手連続得点

  const posOf = (t, s) => t.rot.indexOf(s) + 1;
  const front = (t, s) => { const p = posOf(t, s); return p >= 2 && p <= 4; };
  // スロットsに今コートで立っている選手番号。後衛のMBはサーブ時以外リベロと交代
  const who = (M, side, s) => { const t = M.t[side], p = posOf(t, s);
    return ROLES[s] === 'MB' && !front(t, s) && !(p === 1 && M.srv === side) ? 6 : t.slots[s]; };
  const HOME = { 1: [2, 7.4], 2: [7.4, 7.4], 3: [7.4, 4.5], 4: [7.4, 1.6], 5: [2, 1.6], 6: [1.6, 4.5] };
  const find = (M, side) => { // 役割→スロット
    const t = M.t[side], f = [1, 4].find(s => front(t, s)), b = f === 1 ? 4 : 1, m = [2, 5].find(s => front(t, s)), l = m === 2 ? 5 : 2;
    return { S: 0, OP: 3, f, b, m, l };
  };
  const form = (M, side, kind, o = {}) => {
    const t = M.t[side], q = find(M, side), F = {}, sF = front(t, 0);
    if (kind === 'home') for (let s = 0; s < 6; s++) F[s] = HOME[posOf(t, s)];
    if (kind === 'receive') { F[q.f] = [3.4, 1.7]; F[q.l] = [2.8, 4.5]; F[q.b] = [3.4, 7.3]; F[q.m] = [7.6, 3.4]; F[0] = sF ? [7.8, 6] : [5.6, 6.2]; F[3] = sF ? [1.4, 8] : [6.4, 8.3]; }
    if (kind === 'attack') { F[q.f] = [5.6, .9]; F[q.m] = [6.6, 4]; F[3] = sF ? [3.8, 7] : [5.6, 8.2]; F[q.b] = [3.8, 4.6]; F[q.l] = [3.6, 2.4]; F[0] = [8.2, 5.7]; }
    if (kind === 'defend') { const r = sF ? 0 : 3, br = sF ? 3 : 0; F[q.f] = [8.3, 1.9]; F[q.m] = [8.3, 4.5]; F[r] = [8.3, 7.1]; F[q.l] = [2.8, 1.8]; F[q.b] = [1.4, 4.5]; F[br] = [2.8, 7.2]; }
    return Object.assign(F, o);
  };
  // 身長の効果: 178cmを基準に、1cmごとにスパイク0.3・ブロック0.45
  // 178cmより低い分。小柄な選手は低い球を拾いやすく、疲れにくい(リベロは全員小柄なので対象外)
  const low = p => p.role === 'L' ? 0 : Math.max(0, 178 - p.h), light = p => 1 - Math.min(.2, low(p) * .015);
  const HT = { atk: .3, blk: .45 }, tall = (p, k) => HT[k] ? (p.h - 178) * HT[k] : k === 'rec' ? low(p) * .2 : 0;
  // 連係(0〜100): 打つ選手の bm[セッターの背番号]。40が標準、速攻は1.5倍効く。データがない選手や、セッター以外が上げた球には影響しない
  const bond = (s, h, lane) => s.role === 'S' && h.bm ? ((h.bm[s.n] || 0) - 40) * .055 * (lane === 'Q' ? 1.5 : 1) : 0;
  let CAP = null; // 自チームのキャプテンがコートにいるときの型: 'vet'(経験) / 'young'(勢い)
  let MOOD = [false, false]; // ムードメーカーがコートにいるか(ラリーごとに更新)
  const isLate = M => Math.max(...M.sc) >= M.target - 5, isEarly = M => M.sc[0] + M.sc[1] < M.target * .5;
  const eff = (M, side, p, k) => {
    let run = clamp(side ? -M.run : M.run, -4, 4), b = 0; if (run < 0 && MOOD[side]) run *= .4; if (has(p, 'moody')) run *= 2.6; if (run > 0) run *= M.t[side].run || 1; if (!side && CAP) { b += .5; if (CAP === 'vet' && run < 0) run *= .5; if (CAP === 'young' && run > 0) run *= 1.5; }
    if (has(p, 'slow')) b += isEarly(M) ? -4 : 2.5; if (isLate(M)) b += has(p, 'clutch') ? 5 : has(p, 'nerv') ? -5 : 0;
    return (p[k] + tall(p, k) - (M.off || 0)) * (1 - p.f * .22) + run * .9 + b + (MOOD[side] ? .8 : 0) + (p.mo || 0) * 1.2; // mo: 調子 -3〜3
  };
  const add = (p, k, v = 1) => p.st[k] = (p.st[k] || 0) + v;
  const tire = (p, v) => p.f = Math.min(1, p.f + v * (p.tr0 || 1) * light(p));

  // 相手監督AI: 直近の攻撃が偏ると、そこを警戒する
  const guardOf = t => { const h = t.hist.slice(-8); if (h.length < 5) return null; const c = {}; h.forEach(l => c[l] = (c[l] || 0) + 1);
    const m = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return m[1] / h.length >= .5 ? m[0] : null; };
  const PLAN = { bal: { L: 3, Q: 2.4, R: 2.4, B: 1.4 }, ace: { L: 8, Q: 1, R: 1.2, B: .8 }, quick: { L: 1.8, Q: 7, R: 1.4, B: 1 }, right: { L: 1.4, Q: 1.3, R: 6, B: 4.5 } };

  const winner = M => { const w = M.won || [0, 0]; return (w[0] !== w[1] ? w[0] > w[1] : M.sc[0] > M.sc[1]) ? 0 : 1; };
  // 次のセットへ: 得点・交代・タイムアウトを戻し、少し体力が回復。M.line が自チームの先発
  function nextSet(M) {
    if (!M.setOver || M.over) return false; const n = M.sets.length; M.setOver = false; M.sc = [0, 0]; M.run = 0; M.srv1 = n === M.bo - 1 ? (R() < .5 ? 0 : 1) : 1 - M.srv1; M.srv = M.srv1;
    M.target = n === M.bo - 1 ? Math.min(15, M.base) : M.base;
    M.t.forEach((t, i) => { t.to = 2; t.subs = 0; t.pair = {}; t.hist = []; t.rot = [0, 1, 2, 3, 4, 5]; t.slots = i ? [0, 1, 2, 3, 4, 5] : M.line.slice(); t.p.forEach(p => p.f = Math.max(0, p.f - .1)); }); return true;
  }
  function rally(M, tac) {
    if (M.setOver) nextSet(M); if (!M.sets.length && !(M.sc[0] + M.sc[1])) M.srv1 = M.srv;
    const steps = [], A = M.srv, B = 1 - A;
    const foe = M.t[1], foeTac = { serve: M.run >= 3 ? 'safe' : foe.serve, guard: guardOf(M.t[0]), w: foe.w };
    const T = [{ serve: tac.serve, guard: tac.block === 'read' ? null : tac.block, w: tac.w || PLAN[tac.attack] }, foeTac];
    const P = (side, s) => M.t[side].p[who(M, side, s)];
    const crew = [0, 1].map(d => [0, 1, 2, 3, 4, 5].map(s => who(M, d, s)));
    MOOD = [0, 1].map(d => crew[d].some(i => has(M.t[d].p[i], 'mood')));
    const cp = crew[0].map(i => M.t[0].p[i]).find(p => p.cap); CAP = cp ? cp.cap : null;
    let hero = null, saver = [null, null]; // 個性が効いた場面を実況するための記録
    const push = o => { steps.push(o); return o; };
    const end = (win, say, term, call) => ({ win, say, term, call });
    const go = () => {
      const s0 = M.t[A].rot[0], sv = P(A, s0), mode = T[A].serve, rq = find(M, B);
      const F0 = { [A]: form(M, A, 'home', { [s0]: [-.7, 7] }), [B]: form(M, B, 'receive') };
      const power = eff(M, A, sv, 'srv') + { safe: -9, power: 12, aim: 0 }[mode] + (has(sv, 'ace') ? 3 : 0), pe = clamp({ safe: .035, power: .16, aim: .085 }[mode] - (sv.srv - (M.off || 0) - 60) / 500, .015, .25) * (has(sv, 'ace') ? .55 : 1);
      const ps = [rq.f, rq.l, rq.b]; let r = ps[R() * 3 | 0];
      if (mode === 'aim' && R() < .75) r = ps.slice().sort((a, b) => P(B, a).rec + tall(P(B, a), 'rec') - P(B, b).rec - tall(P(B, b), 'rec'))[0];
      add(sv, 'sv');
      const base = F0[B][r], land = [base[0] + N() * .5, clamp(base[1] + N() * .6, .6, 8.4)];
      const srvStep = push({ side: A, by: s0, act: 'serve', mode, from: W(A, -.7, 7, 2.6), to: null, h: mode === 'power' ? .7 : 1.6, d: mode === 'power' ? .8 : 1.1, F: { [A]: form(M, A, 'defend', { [s0]: [-.3, 7] }), [B]: form(M, B, 'receive', { [r]: land }) }, F0,
        say: `${sv.name}のサーブ${{ safe: '。確実に入れる', power: '。強く打ち込む！', aim: '。弱点を狙う' }[mode]}`, term: 'serve' });
      if (R() < pe) { M.t[A].err++; add(sv, 'se'); const net = R() < .45; srvStep.to = net ? W(A, 8.95, 5, 1.2) : W(B, -1.4, land[1], 0); srvStep.F[B] = form(M, B, 'receive');
        return end(B, `サーブミス。${net ? 'ネットにかかった' : 'エンドラインを越えた'}`, 'serveErr', 'サーブミス'); }
      const rp = P(B, r); add(rp, 'rc'); srvStep.to = W(B, land[0], land[1], .8);
      const gap = (eff(M, B, rp, 'rec') - power) / 26; let q = 2.0 + (gap < 0 ? gap * .55 : gap) + N() * .95; // 毎日版: 力の差があっても、サービスエースばかりにならないように抑える
      if (q < .5) { hero = [sv, 'ace']; add(sv, 'ace'); add(sv, 'pt'); if (R() < .5) { srvStep.to = W(B, land[0], land[1], 0); srvStep.F[B][r] = [land[0], clamp(land[1] + 1.2, 0, 9)]; }
        else push({ side: B, by: r, act: 'dig', to: W(B, -1.5, land[1] < 4.5 ? -1.2 : 10.2, 0), h: 1.5, d: .7, F: {}, say: `${rp.name}、はじいた！` });
        return end(A, `${sv.name}のサービスエース！`, 'ace', 'サービスエース'); }
      let side = B, dig = r, at = land, first = true;
      for (let k = 0; k < 14; k++) {
        const t = M.t[side], o = 1 - side, g = q < 1.15 ? 1 : q < 2.05 ? 2 : 3, qf = find(M, side);
        const dp = P(side, dig); if (first && g === 3) add(dp, 'ra'); if (!first) add(dp, 'dg');
        const sp = g === 3 ? [8.2, 5.7] : g === 2 ? [6.9, 5 + N() * .7] : [5 + N() * .5, clamp(4.5 + N() * 1.6, 1.5, 7.5)];
        const s = dig === 0 ? qf.l : 0, setter = P(side, s);
        push({ side, by: dig, act: 'dig', to: W(side, sp[0], sp[1], 2.1), h: g === 1 ? 2.2 : 1.9, d: 1.05, F: { [side]: form(M, side, 'attack', { [s]: sp, [dig]: at }), [o]: form(M, o, 'defend') },
          say: `${dp.name}が${first ? 'レシーブ' : '拾った'}。${['', '乱れた…', 'まずまずの返球', 'きれいに返った！'][g]}`, term: ['', 'cpass', 'bpass', 'apass'][g] });
        // トス先を選ぶ
        const sF = front(t, 0), w = T[side].w, opt = [['L', qf.f, w.L]];
        if (g > 1 && s === 0) opt.push(['Q', qf.m, w.Q * (g === 3 ? 1 : .25)]);
        if (!sF) opt.push(['R', 3, w.R]); if (g > 1) opt.push(sF ? ['B', 3, w.B + w.R * .45] : ['B', qf.b, w.B * .7]);
        const c = opt.filter(x => x[1] !== dig || x[0] !== 'Q'); let z = R() * c.reduce((a, x) => a + x[2], 0), pick = c[0]; for (const x of c) if ((z -= x[2]) <= 0) { pick = x; break; }
        const [lane, hs] = pick, hp = P(side, hs), hit = { L: [8.1, .9], Q: [8.3, 4.6], R: [8.1, 8.2], B: [6.3, hs === 3 ? 7.2 : 4.5] }[lane];
        const y = 9 - hit[1], oq = find(M, o), rs = front(M.t[o], 0) ? 0 : 3, guard = T[o].guard;
        // ブロック枚数
        const side2 = lane === 'L' ? rs : lane === 'R' ? oq.f : null, laneG = guard === lane || (guard === 'R' && lane === 'B');
        let bl = lane === 'Q' ? (guard && guard !== 'Q' && R() < .55 ? [] : [oq.m]) : lane === 'B' ? (laneG || R() < .55 ? [oq.m] : []) : (guard === 'Q' && R() < .3) || (g === 3 && !laneG && R() < .4) ? [side2] : [side2, oq.m];
        const FO = form(M, o, 'defend'); bl.forEach((b, i) => FO[b] = [8.65, clamp(y + (lane === 'L' ? -1 : 1) * i * .85 + (lane === 'B' ? 0 : 0), .5, 8.5)]);
        push({ side, by: s, act: 'set', to: W(side, hit[0], hit[1], 2.95), h: lane === 'Q' ? .35 : g === 1 ? 2.1 : lane === 'B' ? 1.3 : 1.5, d: lane === 'Q' ? .5 : g === 1 ? 1.25 : 1, F: { [side]: form(M, side, 'attack', { [s]: sp, [hs]: hit }), [o]: FO }, block: { side: o, s: bl }, lane, g, mb: qf.m,
          say: `${setter.name}のトスは${LANE[lane]}${lane === 'Q' ? '！' : 'へ'}`, term: { L: 'left', Q: 'quick', R: 'right', B: 'back' }[lane] });
        // 打つ
        const pow = eff(M, side, hp, 'atk') + (eff(M, side, setter, 'set') - 65) * .25 + (has(setter, 'brain') ? [0, -3, 3, 5] : [0, -11, -2, 4])[g] + { L: 0, Q: 5, R: 0, B: -3 }[lane] + bond(setter, hp, lane) + (lane === 'Q' && has(hp, 'quick') ? 7 : lane === 'B' && has(hp, 'back') ? 9 : 0);
        const bv = bl.length ? bl.reduce((a, b) => a + eff(M, o, P(o, b), 'blk') + (laneG && has(P(o, b), 'read') ? 9 : 0), 0) / bl.length + (bl.length - 1) * 7 : 40;
        const backs = [oq.l, oq.b, front(M.t[o], 0) ? 3 : 0], dv = backs.reduce((a, b) => a + eff(M, o, P(o, b), 'rec'), 0) / 3;
        const pBlk = bl.length ? clamp(.075 + (bv - pow) / 260 + (laneG ? .04 * (M.t[o].guard || 1) : 0), .015, .3) : 0, pErr = clamp(.075 + (g === 1 ? .035 : 0) + hp.f * .04 - (hp.atk - (M.off || 0) - 65) / 600, .03, .2);
        // 守りの高さ: ブロックとレシーブの平均。攻撃だけに寄せたチームが強くなりすぎないように、ふつうの高さ(73)との差は1.3倍効かせる
        const mean = (bv + dv) / 2, wall = bl.length ? 73 + (mean - 73) * 1.3 : mean;
        const pKill = clamp(.37 + (pow - wall) / 130 - (laneG ? .06 * (M.t[o].guard || 1) : 0) + (guard && !laneG ? .035 : 0) + (bl.length ? 0 : .06), .12, .68);
        add(hp, 'at'); t.lane[lane][0]++; t.hist.push(lane); if (t.hist.length > 20) t.hist.shift(); tire(hp, has(hp, 'iron') ? .01 : .02); bl.forEach(b => tire(P(o, b), .003));
        const spike = (to, d, x = {}) => push({ side, by: hs, act: 'spike', to, h: 0, d, F: x, say: `${hp.name}、打つ！` });
        const u = R();
        if (u < pErr) { t.err++; add(hp, 'ae'); spike(R() < .35 ? W(side, 8.9, hit[1], 1.6) : W(o, -1.3, R() * 9, 0), .5); return end(o, `${hp.name}のスパイクはミス`, 'attErr', 'スパイクミス'); }
        if (u < pErr + pBlk) { // 2人で跳んだときは、中央のミドルを主に、ブロック力に応じて止めた選手を決める
          const bw = bl.map(b => eff(M, o, P(o, b), 'blk') ** 2 * (b === oq.m ? 1.8 : 1)); let bz = R() * bw.reduce((a, x) => a + x, 0), bi = 0; while (bi < bl.length - 1 && (bz -= bw[bi]) > 0) bi++;
          const b = bl[bi], bp = P(o, b); hero = [bp, laneG ? 'read' : '']; add(bp, 'bk'); add(bp, 'pt'); spike(W(side, 8.9, hit[1], 2.8), .14);
          push({ side: o, by: b, act: 'block', to: W(side, 6.6, clamp(hit[1] + N(), .5, 8.5), 0), h: 0, d: .35, F: {}, say: `${bp.name}がブロック！` });
          return end(o, `${bp.name}のブロックポイント！`, 'block', 'ブロック'); }
        if (u < pErr + pBlk + pKill) { hero = [hp, { Q: 'quick', B: 'back' }[lane] || '']; add(hp, 'kl'); add(hp, 'pt'); add(setter, 'as'); t.lane[lane][1]++;
          if (bl.length && lane !== 'B' && R() < .22) { spike(W(side, 8.9, hit[1], 2.8), .14); push({ side: o, by: bl[0], act: 'block', to: W(o, 6, y < 4.5 ? -1.6 : 10.6, 0), h: .5, d: .6, F: {}, say: 'ブロックに当たって外へ！' }); return end(side, `${hp.name}、ブロックアウトを奪う`, 'blockout', 'ブロックアウト'); }
          spike(W(o, 1 + R() * 4.5, 1 + R() * 7, 0), .42); return end(side, `${hp.name}の${LANE[lane]}${lane === "Q" ? "" : "攻撃"}が決まった！`, bl.length ? 'kill' : 'noblock', 'スパイク決定'); }
        const di = R() < .42 ? 0 : R() < .55 ? 1 : 2, ds = backs[di], hb = FO[ds], dl = [clamp(hb[0] + N() * .7, .5, 5.5), clamp(hb[1] + N() * .8, .5, 8.5)];
        spike(W(o, dl[0], dl[1], .6), .48, { [o]: { ...FO, [ds]: dl } });
        tire(P(o, ds), .005); const gp = P(o, ds); if (has(gp, 'dig')) saver[o] = gp;
        q = 1.35 + (eff(M, o, gp, 'rec') + (has(gp, 'dig') ? 9 : 0) - 60) / 40 + (bl.length > 1 ? .2 : 0) + N() * .8; dig = ds; at = dl; side = o; first = false;
      }
      const win = R() < .5 ? 0 : 1, L = steps[steps.length - 1]; L.to.z = 0; return end(win, '長いラリーが決着！', 'kill', 'ラリー決着');
    };
    const late = isLate(M), early = isEarly(M), run0 = M.run, res = go();
    if (hero) { const [p, k] = hero, up = res.win ? -run0 : run0;
      const t = late && has(p, 'clutch') ? 'clutch' : k && has(p, k) ? k : has(p, 'moody') && up >= 2 ? 'moody' : has(p, 'slow') && !early && R() < .4 ? 'slow' : null, g = saver[res.win];
      res.trait = t ? { n: p.name, t } : g ? { n: g.name, t: 'dig' } : null; if (res.trait) res.say += ` ${res.trait.n}の個性「${TRAIT[res.trait.t][0]}」が光った`; } res.steps = steps; res.crew = crew; res.touches = steps.length;
    M.sc[res.win]++; M.run = res.win ? Math.min(-1, M.run - 1) : Math.max(1, M.run + 1);
    if (res.win !== M.srv) { const t = M.t[res.win]; t.rot.push(t.rot.shift()); M.srv = res.win; res.sideout = true; }
    M.t.forEach(t => t.p.forEach(p => p.f = Math.max(0, p.f - .0022)));
    const [a, b] = M.sc; if (Math.max(a, b) >= M.target && Math.abs(a - b) >= 2) { M.setOver = true; M.sets.push([a, b]); M.won[a > b ? 0 : 1]++; if (Math.max(...M.won) > M.bo / 2) M.over = true; }
    M.log.push({ n: M.sets.length + (M.setOver ? 0 : 1), w: res.win, c: res.call, s: [a, b], say: res.say });
    // 相手も、疲れた先発を同じ役割の控えに代える(各枠1回、1セット3人まで)
    if (!M.setOver && foe.subs < 3) for (let s = 1; s < 6; s++) { const p = foe.p[foe.slots[s]], v = q => (q.atk + q.blk + tall(q, 'atk') + tall(q, 'blk') + q.rec * .5) * (1 - q.f * .4); if (p.f < .42 || foe.pair[s] || R() > .3) continue;
      const b = foe.p.findIndex((q, i) => i > 6 && q.role === p.role && !foe.slots.includes(i) && !Object.values(foe.pair).some(x => x.b === i) && v(q) > v(p)); if (b > 0) { foe.pair[s] = { a: foe.slots[s], b, n: 1 }; foe.slots[s] = b; foe.subs++; res.foeSub = [p.name, foe.p[b].name]; break; } }
    if (!M.setOver && M.run >= 4 && foe.to > 0 && R() < .6) { timeout(M, 1); res.foeTO = true; }
    return res;
  }
  function timeout(M, side) { const t = M.t[side]; if (!t.to) return false; t.to--; M.run = 0; t.p.forEach(p => p.f = Math.max(0, p.f - .1)); M.t[1 - side].p.forEach(p => p.f = Math.max(0, p.f - .05)); return true; }
  function canSub(M, s, b) { const t = M.t[0]; if (t.subs >= 6) return 'このセットの交代は使い切りました'; const pr = t.pair[s];
    if (pr && pr.n >= 2) return 'この枠はもう交代できません'; if (pr && b !== pr.a) return `この枠は${t.p[pr.a].name}しか戻れません`;
    if (!pr && (t.slots.includes(b) || b < 7 || Object.values(t.pair).some(x => x.b === b))) return 'この選手は出られません'; return ''; }
  function sub(M, s, b) { if (canSub(M, s, b)) return false; const t = M.t[0]; if (t.pair[s]) t.pair[s].n++; else t.pair[s] = { a: t.slots[s], b, n: 1 }; t.slots[s] = b; t.subs++; return true; }
  return { tall, light, bond, winner, nextSet, TRAIT, BORN, has, fits, OWN, FOES, ROLES, LANE, mk, match, rally, timeout, sub, canSub, who, front, posOf, form, W, guardOf, find };
})();
if (typeof module !== 'undefined') module.exports = VB;
