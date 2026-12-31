// 試合エンジン：画面に依存しない。1ラリーを「接触の列(steps)」として計算する。
// 座標は自陣基準: x 0=エンドライン 9=ネット, y 0=左サイド 9=右サイド。W()で全体座標(0..18)に変換。
const VB = (() => {
  const R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const N = () => (R() + R() + R() + R() - 2) * 1.73; // 標準偏差ほぼ1
  const W = (side, x, y, z = 0) => side ? { x: 18 - x, y: 9 - y, z } : { x, y, z };
  const LANE = { L: 'レフト', Q: '速攻', R: 'ライト', B: 'バック' };

  // 個性: 名前, 説明, 付くポジション(省略時は全員)。ポジションは、新しい世界で選手を作るときだけに使う。あとからつく個性(src/kosei.js)には関係しない
  const TRAIT = {
    clutch: ['勝負強い', '終盤（あと5点以内）になると全能力が上がる'],
    nerv: ['あがり症', '終盤（あと5点以内）は力を出しにくいが、それまではのびのびと力を出す'],
    slow: ['スロースターター', '序盤は調子が出ないが、その後は力を増す'],
    moody: ['気分屋', '連続得点で大きく乗り、連続失点で大きく落ち込む'],
    mood: ['ムードメーカー', 'コートにいると全員の力が少し上がり、連続失点にも動じにくい'],
    iron: ['鉄人', '攻撃しても疲れにくい', ['OH', 'OP', 'MB']],
    ace: ['サーブ職人', 'サーブミスが少なく、球も鋭い', ['S', 'OH', 'OP', 'MB']],
    quick: ['速攻の名手', '速攻の決定力が高い', ['MB']],
    back: ['後衛の大砲', 'バックアタックの決定力が高い', ['OH', 'OP']],
    read: ['読みの達人', '警戒した場所に来た攻撃を止めやすい', ['MB', 'OP', 'OH']],
    dig: ['粘り強い', '相手のスパイクを拾う力が高い', ['L', 'OH', 'S']],
    brain: ['司令塔', 'レシーブが乱れても、打ちやすいトスを上げられる', ['S']]
  };
  const BORN = { '早瀬 美桜': 'brain', '朝倉 日向': 'clutch', '黒田 咲良': 'read', '南 楓': 'back', '三島 結衣': 'mood', '藤代 凛': 'quick', '小野 千佳': 'dig', '柴 明里': 'ace', '秋山 菜津': 'iron', '大槻 玲': 'nerv', '相原 優月': 'dig', '水城 心': 'dig',
    '京野 菫': 'mood', '桜庭 陽葵': 'slow', '白鳥 由良': 'nerv', '灘 泉': 'brain', '塩屋 杏': 'iron', '須磨 律': 'dig',
    '原 千夏': 'quick', '谷 萌': 'dig', '堀 美咲': 'mood', '鷹野 優': 'read', '氷室 佳奈': 'slow', '伊吹 栞': 'moody', '神崎 梨花': 'clutch', '桐生 葵': 'brain', '東条 紗英': 'read', '潮田 奈美': 'back', '波多野 恵理': 'back', '島田 胡桃': 'mood', '室井 瀬奈': 'ace', '剱持 茉莉奈': 'moody', '富山 彩': 'iron' };
  const has = (p, t) => !!p.tr && p.tr.includes(t);
  const fits = role => Object.keys(TRAIT).filter(t => !TRAIT[t][2] || TRAIT[t][2].includes(role));

  // 選手: [背番号, 名前, ポジション, 身長, スパイク, ブロック, サーブ, レシーブ, トス]
  const mk = a => ({ n: a[0], name: a[1], role: a[2], h: a[3], atk: a[4], blk: a[5], srv: a[6], rec: a[7], set: a[8], tr: BORN[a[1]] ? [BORN[a[1]]] : [], f: 0, st: {} });
  // 8チーム。並びはチームの番号(0〜7)と同じ。site: ページで使う色(省略時は col)
  // 選手の並び: S, OH1, MB1, OP, OH2, MB2, L。この並びは新しい世界の始まりだけに使い、選手に決まったポジションはない。控えの13人は engine/market.js がそろえる
  const CLUBS = [
    { name: '汐見ウェーブス', short: '汐見', col: '#ffffff', site: '#58b4dc', num: '#2b3358', pants: '#2b3358',
      p: [[1, '早瀬 美桜', 'S', 172, 45, 52, 60, 60, 74], [4, '朝倉 日向', 'OH', 180, 74, 58, 66, 58, 40], [10, '黒田 咲良', 'MB', 184, 66, 70, 54, 40, 35], [9, '南 楓', 'OP', 181, 69, 62, 62, 48, 38], [7, '三島 結衣', 'OH', 175, 63, 54, 60, 70, 45], [12, '藤代 凛', 'MB', 183, 63, 66, 56, 40, 35], [2, '小野 千佳', 'L', 160, 20, 20, 40, 80, 50]] },
    { name: '若草ラビッツ', short: '若草', col: '#94ad35', num: '#22401f', pants: '#2a4422',
      p: [[3, '森 小春', 'S', 165, 38, 42, 56, 60, 74], [5, '野沢 麻衣', 'OH', 172, 60, 48, 56, 66, 40], [11, '原 千夏', 'MB', 178, 68, 58, 50, 40, 30], [6, '辻 綾', 'OP', 173, 58, 50, 56, 52, 35], [8, '堀 美咲', 'OH', 171, 57, 46, 58, 68, 40], [13, '岸 由佳', 'MB', 177, 65, 56, 50, 40, 30], [1, '谷 萌', 'L', 157, 20, 20, 40, 78, 45]] },
    { name: '北嶺スノーホークス', short: '北嶺', col: '#364c8c', num: '#ffffff', pants: '#3b3640',
      p: [[2, '白石 麗奈', 'S', 178, 46, 62, 60, 54, 70], [10, '伊吹 栞', 'OH', 184, 69, 68, 60, 50, 38], [15, '鷹野 優', 'MB', 190, 65, 80, 52, 34, 30], [9, '氷室 佳奈', 'OP', 186, 74, 70, 64, 44, 35], [7, '雪村 晴', 'OH', 181, 65, 64, 58, 60, 38], [16, '志賀 真央', 'MB', 188, 62, 77, 50, 36, 30], [4, '冬木 希', 'L', 163, 20, 20, 40, 72, 45]] },
    { name: '帝都レガリア', short: '帝都', col: '#7d2430', num: '#ffffff', pants: '#3b3235',
      p: [[1, '桐生 葵', 'S', 175, 46, 58, 66, 60, 78], [3, '神崎 梨花', 'OH', 187, 84, 68, 76, 56, 40], [12, '東条 紗英', 'MB', 186, 66, 73, 60, 40, 30], [8, '有馬 純', 'OP', 183, 69, 64, 72, 48, 35], [6, '九条 円香', 'OH', 178, 66, 60, 66, 70, 42], [14, '一ノ瀬 蘭', 'MB', 185, 65, 71, 58, 42, 30], [5, '宮下 穂乃', 'L', 162, 20, 20, 40, 80, 48]] },
    { name: '南風シーサイド', short: '南風', col: '#e0682a', num: '#ffffff', pants: '#3d3737',
      p: [[2, '浜野 瑠衣', 'S', 170, 42, 48, 60, 62, 73], [7, '波多野 恵理', 'OH', 178, 68, 54, 62, 60, 40], [11, '磯部 志保', 'MB', 180, 60, 62, 54, 40, 30], [10, '潮田 奈美', 'OP', 181, 72, 58, 66, 48, 35], [4, '真砂 結芽', 'OH', 174, 63, 52, 60, 66, 42], [15, '渚 花音', 'MB', 181, 60, 63, 52, 40, 30], [1, '島田 胡桃', 'L', 159, 20, 20, 40, 76, 45]] },
    { name: '黒部ファルコンズ', short: '黒部', col: '#3a3636', num: '#ffffff', pants: '#2c2828',
      p: [[3, '立花 伊織', 'S', 174, 45, 56, 72, 56, 73], [8, '剱持 茉莉奈', 'OH', 182, 71, 60, 76, 56, 38], [14, '白馬 永遠', 'MB', 185, 65, 69, 66, 38, 30], [9, '室井 瀬奈', 'OP', 183, 70, 63, 78, 46, 35], [5, '富山 彩', 'OH', 177, 65, 56, 70, 62, 40], [12, '宇奈月 圭', 'MB', 184, 63, 68, 64, 38, 30], [6, '朝日 琴', 'L', 161, 20, 20, 40, 75, 45]] },
    { name: '京極ブロッサムズ', short: '京極', col: '#653a70', num: '#ffffff', pants: '#3b3338',
      p: [[8, '京野 菫', 'S', 171, 42, 50, 60, 58, 70], [2, '桜庭 陽葵', 'OH', 181, 71, 58, 62, 56, 38], [14, '嵐山 翼', 'MB', 185, 60, 68, 52, 36, 30], [10, '伏見 朱里', 'OP', 182, 69, 60, 62, 44, 35], [5, '白鳥 由良', 'OH', 177, 66, 54, 60, 60, 40], [17, '宇治 美琴', 'MB', 183, 62, 65, 54, 36, 30], [1, '清水 心菜', 'L', 160, 20, 20, 40, 73, 45]] },
    { name: '瀬戸ドルフィンズ', short: '瀬戸', col: '#1f5a55', num: '#ffffff', pants: '#38353a',
      p: [[6, '灘 泉', 'S', 173, 50, 58, 64, 64, 73], [4, '塩屋 杏', 'OH', 179, 68, 60, 64, 66, 46], [12, '舞子 芹奈', 'MB', 183, 65, 67, 61, 46, 36], [9, '明石 夏芽', 'OP', 180, 68, 61, 65, 58, 42], [3, '須磨 律', 'OH', 177, 66, 58, 62, 69, 46], [15, '垂水 由紀', 'MB', 182, 64, 66, 60, 45, 36], [1, '高砂 乃愛', 'L', 162, 20, 20, 40, 76, 52]] }
  ];
  const ROLES = ['S', 'OH', 'MB', 'OP', 'OH', 'MB'];
  // 戦い方。いまは全チーム同じ。w: 攻撃をどこに集めるか / serve: サーブの打ち方
  const PLAN = { w: { L: 3.18, Q: 2.55, R: 2.45, B: 1.71 }, serve: 'aim' };

  const team = d => ({ name: d.name, short: d.short, col: d.col, num: d.num, pants: d.pants, ...PLAN,
    p: d.p.map(q => Array.isArray(q) ? mk(q) : { ...q, f: 0, st: {} }),
    slots: [0, 1, 2, 3, 4, 5], rot: [0, 1, 2, 3, 4, 5], to: 2, hist: [], lane: { L: [0, 0], Q: [0, 0], R: [0, 0], B: [0, 0] }, err: 0 });
  // bo: 1=1セット勝負, 3=2セット先取(最終セットは15点)
  // ok: 能力ごとの、試合の平均と基準との差(club.js の level が入れる)。どの能力からも引くので、全体が育っても同じように試合ができる
  const match = (a, b, target, bo = 1) => ({ ok: { atk: 0, blk: 0, srv: 0, rec: 0, set: 0, jmp: 0 }, bo, base: target, sets: [], won: [0, 0], setOver: false, srv1: null, t: [team(a), team(b)], sc: [0, 0], srv: R() < .5 ? 0 : 1, run: 0, target, over: false, log: [] });
  // run: 正=左(0)のチームの連続得点, 負=右(1)のチームの連続得点。左と右で、計算に違いはない

  const posOf = (t, s) => t.rot.indexOf(s) + 1;
  const front = (t, s) => { const p = posOf(t, s); return p >= 2 && p <= 4; };
  // スロットsに今コートで立っている選手番号。後衛のMBはサーブ時以外リベロと交代
  const who = (M, side, s) => { const t = M.t[side], p = posOf(t, s);
    return ROLES[s] === 'MB' && !front(t, s) && !(p === 1 && M.srv === side) ? 6 : t.slots[s]; };
  const HOME = { 1: [2, 7.4], 2: [7.4, 7.4], 3: [7.4, 4.5], 4: [7.4, 1.6], 5: [2, 1.6], 6: [1.6, 4.5] };
  const find = (M, side) => { // ポジション→スロット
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
  // 高さの効果: 高さは 身長+(ジャンプ-60)cm。178cmを基準に、1cmごとにスパイク0.3・ブロック0.45。o: 試合の平均と基準との差(M.ok.jmp)
  const SPIKE = 4; // 疲れが入ると守りが有利になるので、スパイクの決定率が元と同じになるように足す
  const HT = { atk: .3, blk: .45 }, tall = (p, k, o = 0) => HT[k] ? (p.h + (p.jmp ?? 60) - 60 - o - 178) * HT[k] : 0;
  const TOSS = .5, SETTER = 84.3, LIFT = 4.8; // トス1あたり、打つ力に足す数 / 平均的なセッターのトス / そのとき打つ力に足す数
  const CHEER = { up: .2, calm: .7 }; // ムードメーカー: 全員に足す数 / 続けて取られたときの落ち込みを何倍にするか
  let MOOD = [false, false]; // ムードメーカーがコートにいるか(ラリーごとに更新)
  const isLate = M => Math.max(...M.sc) >= M.target - 5, isEarly = M => M.sc[0] + M.sc[1] < M.target * .5;
  const eff = (M, side, p, k) => {
    let run = clamp(side ? -M.run : M.run, -4, 4), b = 0; if (run < 0 && MOOD[side]) run *= CHEER.calm; if (has(p, 'moody')) run *= 2.6; 
    if (has(p, 'slow')) b += isEarly(M) ? -4 : 2.5; b += isLate(M) ? (has(p, 'clutch') ? 5 : 0) - (has(p, 'nerv') ? 5 : 0) : has(p, 'nerv') ? 2.5 : 0; // 両方持つと、終盤は打ち消し合う。あがり症の2.5は、終盤の-5と勝率がつり合う数
    return (p[k] + tall(p, k, M.ok.jmp) - M.ok[k]) * (1 - p.f * .22) + run * .9 + b + (MOOD[side] ? CHEER.up : 0);
  };
  // ジャンプサーブ(mode は power): サーブとジャンプが高い選手だけが、rate の割合で打つ(残りは弱点を狙う)。ミスは増えるが、威力に up と、ジャンプが jmp を1超えるごとに high を足す。条件をぎりぎり満たす選手でも、点を取る割合が「弱点を狙う」を下回らない強さにしている
  const JS = { srv: 65, jmp: 60, rate: .5, up: 21, high: .1 }, jumper = p => Math.round(p.srv) >= JS.srv && Math.round(p.jmp) >= JS.jmp; // 画面に出す能力(四捨五入)で決める
  // ツーアタック: トスとスパイクが高い選手が、前の列のセッターのとき、良い返球を rate の割合で自分で落とす
  // 決まる割合は、kill に、試合の平均と比べたトスとスパイクの分(up)を足し、相手の守りの分を引く。ふつうにトスを上げるより、点を取る割合が少しだけ高くなる強さにしている
  const TW = { set: 65, atk: 50, rate: .12, kill: .415, up: [.003, .001] }, twoer = p => Math.round(p.set) >= TW.set && Math.round(p.atk) >= TW.atk;
  // スーパーレシーブ: レシーブとジャンプが高い選手が、守る所(far m 以内)に落ちて決まるはずのスパイクを、rate の割合で拾う。球は大きく乱れる
  const SR = { rec: 70, jmp: 60, rate: .06, far: 3.2 }, saves = p => Math.round(p.rec) >= SR.rec && Math.round(p.jmp) >= SR.jmp;
  // 無回転サーブ(mode は float): サーブとレシーブが高い選手が、rate の割合で打つ(ジャンプサーブも打てる選手は、その残りから)。弱点を狙い、威力に up を足す。球がゆれるので、返球のばらつきに wob を足す
  const FL = { srv: 60, rec: 65, rate: .5, up: 4, wob: .9 }, floats = p => Math.round(p.srv) >= FL.srv && Math.round(p.rec) >= FL.rec;
  // フェイント: スパイクとトスが高い選手が、ブロックが2人来たときに、rate の割合で軽く落とす。ブロックには止められない。拾われると、相手の返球に easy を足す
  const FE = { atk: 70, set: 50, rate: .15, err: .03, kill: .42, up: .002, easy: .25 }, feints = p => Math.round(p.atk) >= FE.atk && Math.round(p.set) >= FE.set;
  // キルブロック: ブロックとジャンプが高い選手が、ブロックに跳ぶときに、rate の割合で手を前に出して止めにいく。止める割合に stop を足すが、抜かれて決まる割合にも out を足す
  const KB = { blk: 70, jmp: 60, rate: .2, stop: .15, out: .05 }, kills = p => Math.round(p.blk) >= KB.blk && Math.round(p.jmp) >= KB.jmp;
  // ブロード攻撃: スパイクとジャンプが高いミドルブロッカーが、セッターが前の列で返球がきれいなとき、速攻のトスの rate の割合で、右へ走って打つ。相手の読みでは速攻と同じに数える。free の割合でブロックが来ない。走りながら打つので、ミスに err を足す
  const BR = { atk: 65, jmp: 65, rate: .5, free: .5, err: .015 }, broads = p => Math.round(p.atk) >= BR.atk && Math.round(p.jmp) >= BR.jmp;
  // ソフトブロック: ブロックとレシーブが高い選手が、ブロックに跳ぶときに、rate の割合で手に当てて勢いを弱める。止める割合は keep 倍に減り、減った分と、残りの球の touch の割合が、手に当たって味方の後ろへ上がる。拾うときの返球に easy を足す
  const SB = { blk: 65, rec: 60, rate: .2, keep: .4, touch: .1, easy: .2 }, softs = p => Math.round(p.blk) >= SB.blk && Math.round(p.rec) >= SB.rec;
  // リバウンド: スパイクとレシーブが高い選手が、ブロックが2人来たときに、rate の割合でわざと軽く当て、はね返りを味方が拾って攻め直す。miss は、平均的な味方が拾いそこねて失点する割合。拾えたときの返球に easy を足す
  const RB = { atk: 70, rec: 60, rate: .1, miss: .04, easy: .9 }, rebounds = p => Math.round(p.atk) >= RB.atk && Math.round(p.rec) >= RB.rec;
  const add = (p, k, v = 1) => p.st[k] = (p.st[k] || 0) + v;
  const tire = (p, v) => p.f = Math.min(1, p.f + v);

  // 監督の読み: 相手の直近の攻撃が偏ると、そこを警戒する
  const guardOf = t => { const h = t.hist.slice(-8); if (h.length < 5) return null; const c = {}; h.forEach(l => c[l] = (c[l] || 0) + 1);
    const m = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return m[1] / h.length >= .5 ? m[0] : null; };

  const winner = M => { const w = M.won || [0, 0]; return (w[0] !== w[1] ? w[0] > w[1] : M.sc[0] > M.sc[1]) ? 0 : 1; };
  // 次のセットへ: 得点・タイムアウトを戻し、少し体力が回復
  function nextSet(M) {
    if (!M.setOver || M.over) return false; const n = M.sets.length; M.setOver = false; M.sc = [0, 0]; M.run = 0; M.srv1 = n === M.bo - 1 ? (R() < .5 ? 0 : 1) : 1 - M.srv1; M.srv = M.srv1;
    M.target = n === M.bo - 1 ? Math.min(15, M.base) : M.base;
    M.t.forEach(t => { t.to = 2; t.hist = []; t.rot = [0, 1, 2, 3, 4, 5]; t.p.forEach(p => p.f = Math.max(0, p.f - .1)); }); return true;
  }
  function rally(M) {
    if (M.setOver) nextSet(M); if (!M.sets.length && !(M.sc[0] + M.sc[1])) M.srv1 = M.srv;
    const steps = [], A = M.srv, B = 1 - A;
    // 相手の攻撃が偏ると、そこを警戒する
    const T = M.t.map((t, i) => ({ serve: t.serve, guard: guardOf(M.t[1 - i]), w: t.w }));
    const P = (side, s) => M.t[side].p[who(M, side, s)];
    const crew = [0, 1].map(d => [0, 1, 2, 3, 4, 5].map(s => who(M, d, s)));
    MOOD = [0, 1].map(d => crew[d].some(i => has(M.t[d].p[i], 'mood')));
    let hero = null, saver = [null, null]; // 個性が効いた場面を実況するための記録
    const push = o => { steps.push(o); return o; };
    const end = (win, say, term, call) => ({ win, say, term, call });
    // 打たれた球を拾ったときの、返球のよさ。gp: 拾う選手 / bl: 跳んだブロック
    const dug = (o, gp, bl) => { const q = 1.35 + (eff(M, o, gp, 'rec') + (has(gp, 'dig') ? 9 : 0) - 60) / 40 + (bl.length > 1 ? .2 : 0) + N() * .8; return q; };
    const go = () => {
      const s0 = M.t[A].rot[0], sv = P(A, s0), mode = T[A].serve === 'aim' && sv.js && R() < JS.rate ? 'power' : T[A].serve === 'aim' && sv.fl && R() < FL.rate ? 'float' : T[A].serve, rq = find(M, B);
      const F0 = { [A]: form(M, A, 'home', { [s0]: [-.7, 7] }), [B]: form(M, B, 'receive') };
      const power = eff(M, A, sv, 'srv') + { safe: -9, power: JS.up + (sv.jmp - JS.jmp) * JS.high, aim: 0, float: FL.up }[mode] + (has(sv, 'ace') ? 3 : 0), pe = clamp({ safe: .035, power: .16, aim: .085, float: .085 }[mode] - (sv.srv - M.ok.srv - 60) / 500, .015, .25) * (has(sv, 'ace') ? .55 : 1);
      const ps = [rq.f, rq.l, rq.b]; let r = ps[R() * 3 | 0];
      if ((mode === 'aim' || mode === 'float') && R() < .75) r = ps.slice().sort((a, b) => P(B, a).rec - P(B, b).rec)[0];
      add(sv, 'sv');
      const base = F0[B][r], land = [base[0] + N() * .5, clamp(base[1] + N() * .6, .6, 8.4)];
      const srvStep = push({ side: A, by: s0, act: 'serve', mode, from: W(A, -.7, 7, 2.6), to: null, h: { power: .7, float: 1.2 }[mode] || 1.6, d: { power: .8, float: 1 }[mode] || 1.1, F: { [A]: form(M, A, 'defend', { [s0]: [-.3, 7] }), [B]: form(M, B, 'receive', { [r]: land }) }, F0,
        say: `${sv.name}の${{ safe: 'サーブ。確実に入れる', power: 'ジャンプサーブ！', aim: 'サーブ。弱点を狙う', float: '無回転サーブ！' }[mode]}`, term: { power: 'jserve', float: 'fserve' }[mode] || 'serve' });
      if (R() < pe) { M.t[A].err++; add(sv, 'se'); const net = R() < .45; srvStep.to = net ? W(A, 8.95, 5, 1.2) : W(B, -1.4, land[1], 0); srvStep.F[B] = form(M, B, 'receive');
        return end(B, `サーブミス。${net ? 'ネットにかかった' : 'エンドラインを越えた'}`, 'serveErr', 'サーブミス'); }
      const rp = P(B, r); add(rp, 'rc'); srvStep.to = W(B, land[0], land[1], .8);
      const gap = (eff(M, B, rp, 'rec') - power) / 26; let q = 2.0 + (gap < 0 ? gap * .55 : gap) + N() * .95; // 毎日版: 力の差があっても、サービスエースばかりにならないように抑える
      if (mode === 'float') q += N() * FL.wob;
      if (q < .5) { hero = [sv, 'ace']; add(sv, 'ace'); add(sv, 'pt'); if (R() < .5) { srvStep.to = W(B, land[0], land[1], 0); srvStep.F[B][r] = [land[0], clamp(land[1] + 1.2, 0, 9)]; }
        else push({ side: B, by: r, act: 'dig', to: W(B, -1.5, land[1] < 4.5 ? -1.2 : 10.2, 0), h: 1.5, d: .7, F: {}, say: `${rp.name}、はじいた！` });
        return end(A, `${sv.name}のサービスエース！`, 'ace', 'サービスエース'); }
      let side = B, dig = r, at = land, first = true, sup = false, own = false; // own: リバウンドのはね返りを、味方が拾うところ
      for (let k = 0; k < 14; k++) {
        const t = M.t[side], o = 1 - side, g = q < 1.15 ? 1 : q < 2.05 ? 2 : 3, qf = find(M, side);
        const dp = P(side, dig); if (first && g === 3) add(dp, 'ra'); if (!first && !own) add(dp, 'dg');
        const s = dig === 0 ? qf.l : 0, setter = P(side, s), two = s === 0 && g > 1 && front(t, 0) && setter.tw && R() < TW.rate, oq = find(M, o), backs = [oq.l, oq.b, front(M.t[o], 0) ? 3 : 0], FT = form(M, o, 'defend');
        const sp = two ? [8.2, 5.3 + N() * .4] : g === 3 ? [8.2, 5.7] : g === 2 ? [6.9, 5 + N() * .7] : [5 + N() * .5, clamp(4.5 + N() * 1.6, 1.5, 7.5)];
        const tb = two && R() < .5 ? [oq.m] : []; tb.forEach(b => FT[b] = [8.65, 9 - sp[1]]); // ツーアタックに気づいて跳ぶブロック
        push({ side, by: dig, act: 'dig', to: W(side, sp[0], sp[1], 2.1), h: g === 1 ? 2.2 : 1.9, d: 1.05, F: { [side]: form(M, side, 'attack', { [s]: sp, [dig]: at }), [o]: FT }, ...(tb.length ? { block: { side: o, s: tb } } : {}), ...(sup ? { sup } : {}),
          say: sup ? `${dp.name}のスーパーレシーブ！` : `${dp.name}が${first ? 'レシーブ' : own ? 'フォロー' : '拾った'}。${['', '乱れた…', 'まずまずの返球', 'きれいに返った！'][g]}`, term: sup ? 'super' : ['', 'cpass', 'bpass', 'apass'][g] }); sup = own = false;
        if (two) {
          const dv = backs.reduce((a, b) => a + eff(M, o, P(o, b), 'rec'), 0) / 3, bv = tb.length ? eff(M, o, P(o, oq.m), 'blk') : 0, tip = (to, d, h = .3) => push({ side, by: s, act: 'two', to, h, d, F: {}, say: `${setter.name}のツーアタック！`, term: 'two' });
          const pErr = .05, pBlk = tb.length ? clamp(.1 + (bv - 68) / 300, .03, .2) : 0, pKill = clamp(TW.kill + (eff(M, side, setter, 'set') - TW.set) * TW.up[0] + (setter.atk - M.ok.atk - TW.atk) * TW.up[1] - (dv - 73) / 130, .2, .8), u = R();
          add(setter, 'at'); tire(setter, has(setter, 'iron') ? .01 : .02); tb.forEach(b => tire(P(o, b), .003));
          if (u < pErr) { t.err++; add(setter, 'ae'); tip(W(side, 8.9, sp[1], 1.6), .4); return end(o, `${setter.name}のツーアタックはミス`, 'attErr', 'ツーアタックミス'); }
          if (u < pErr + pBlk) { const b = tb[0], bp = P(o, b); hero = [bp, '']; add(bp, 'bk'); add(bp, 'pt'); tip(W(side, 8.9, sp[1], 2.8), .14, 0);
            push({ side: o, by: b, act: 'block', to: W(side, 6.6, clamp(sp[1] + N(), .5, 8.5), 0), h: 0, d: .35, F: {}, say: `${bp.name}がブロック！` }); return end(o, `${bp.name}のブロックポイント！`, 'block', 'ブロック'); }
          if (u < pErr + pBlk + pKill) { hero = [setter, '']; add(setter, 'kl'); add(setter, 'pt'); tip(W(o, 5.4 + R() * 1.8, 1 + R() * 7, 0), .7); return end(side, `${setter.name}のツーアタックが決まった！`, 'two', 'ツーアタック'); }
          const ds = backs[R() * 3 | 0], gp = P(o, ds), dl = [clamp(FT[ds][0] + 1.6 + N() * .5, .5, 6.5), clamp(FT[ds][1] + N() * .6, .5, 8.5)]; tip(W(o, dl[0], dl[1], .6), .7); steps[steps.length - 1].F = { [o]: { ...FT, [ds]: dl } };
          tire(gp, .005); if (has(gp, 'dig')) saver[o] = gp; q = dug(o, gp, tb); dig = ds; at = dl; side = o; first = false; continue;
        }
        // トス先を選ぶ
        const sF = front(t, 0), w = T[side].w, opt = [['L', qf.f, w.L]];
        if (g > 1 && s === 0) opt.push(['Q', qf.m, w.Q * (g === 3 ? 1 : .25)]);
        if (!sF) opt.push(['R', 3, w.R]); if (g > 1) opt.push(sF ? ['B', 3, w.B + w.R * .45] : ['B', qf.b, w.B * .7]);
        const c = opt.filter(x => x[1] !== dig || x[0] !== 'Q'); let z = R() * c.reduce((a, x) => a + x[2], 0), pick = c[0]; for (const x of c) if ((z -= x[2]) <= 0) { pick = x; break; }
        const [lane, hs] = pick, hp = P(side, hs), broad = lane === 'Q' && g === 3 && sF && !!hp.br && R() < BR.rate, hit = broad ? [8.1, 8] : { L: [8.1, .9], Q: [8.3, 4.6], R: [8.1, 8.2], B: [6.3, hs === 3 ? 7.2 : 4.5] }[lane];
        const y = 9 - hit[1], rs = front(M.t[o], 0) ? 0 : 3, guard = T[o].guard;
        // ブロック枚数
        const side2 = lane === 'L' ? rs : lane === 'R' ? oq.f : null, laneG = guard === lane || (guard === 'R' && lane === 'B');
        let bl = broad ? (laneG ? [oq.f, oq.m] : R() < BR.free ? [] : [oq.f]) : lane === 'Q' ? (guard && guard !== 'Q' && R() < .55 ? [] : [oq.m]) : lane === 'B' ? (laneG || R() < .55 ? [oq.m] : []) : (guard === 'Q' && R() < .3) || (g === 3 && !laneG && R() < .4) ? [side2] : [side2, oq.m];
        const FO = form(M, o, 'defend'); bl.forEach((b, i) => FO[b] = [8.65, clamp(y + (lane === 'L' ? -1 : 1) * i * .85 + (lane === 'B' ? 0 : 0), .5, 8.5)]);
        const ks = bl.filter(b => P(o, b).kb && R() < KB.rate)[0], killer = ks !== undefined; // キルブロックにいく選手
        const ss = killer ? undefined : bl.filter(b => P(o, b).sb && R() < SB.rate)[0], soft = ss !== undefined; // ソフトブロックにいく選手。1回のブロックで使う技は1つ
        push({ side, by: s, act: 'set', to: W(side, hit[0], hit[1], 2.95), h: broad ? .8 : lane === 'Q' ? .35 : g === 1 ? 2.1 : lane === 'B' ? 1.3 : 1.5, d: broad ? .8 : lane === 'Q' ? .5 : g === 1 ? 1.25 : 1, F: { [side]: form(M, side, 'attack', { [s]: sp, [hs]: hit }), [o]: FO }, block: { side: o, s: bl, ...(killer ? { kb: ks } : {}), ...(soft ? { sb: ss } : {}) }, lane, g, mb: qf.m,
          say: broad ? `${setter.name}のトスは、右へ走る${hp.name}へ` : `${setter.name}のトスは${LANE[lane]}${lane === 'Q' ? '！' : 'へ'}`, term: broad ? 'broad' : { L: 'left', Q: 'quick', R: 'right', B: 'back' }[lane] });
        // 打つ
        const pow = SPIKE + eff(M, side, hp, 'atk') + LIFT + (eff(M, side, setter, 'set') - SETTER) * TOSS + (has(setter, 'brain') ? [0, -8, -.5, 4.3] : [0, -11, -2, 4])[g] + { L: 0, Q: 5, R: 0, B: -3 }[lane] + (lane === 'Q' && has(hp, 'quick') ? 7 : lane === 'B' && has(hp, 'back') ? 9 : 0);
        const bv = bl.length ? bl.reduce((a, b) => a + eff(M, o, P(o, b), 'blk') + (laneG && has(P(o, b), 'read') ? 9 : 0), 0) / bl.length + (bl.length - 1) * 7 : 40;
        const dv = backs.reduce((a, b) => a + eff(M, o, P(o, b), 'rec'), 0) / 3;
        const pBlk = bl.length ? clamp(.075 + (bv - pow) / 260 + (laneG ? .04 : 0), .015, .3) : 0, pErr = clamp(.075 + (g === 1 ? .035 : 0) + hp.f * .04 - (hp.atk - M.ok.atk - 65) / 600, .03, .2) + (broad ? BR.err : 0);
        // 守りの高さ: ブロックとレシーブの平均。攻撃だけに寄せたチームが強くなりすぎないように、ふつうの高さ(73)との差は1.3倍効かせる
        const mean = (bv + dv) / 2, wall = bl.length ? 73 + (mean - 73) * 1.3 : mean;
        const pKill = clamp(.37 + (pow - wall) / 130 - (laneG ? .06 : 0) + (guard && !laneG ? .035 : 0) + (bl.length ? 0 : .06), .12, .68);
        add(hp, 'at'); t.lane[lane][0]++; t.hist.push(lane); if (t.hist.length > 20) t.hist.shift(); tire(hp, has(hp, 'iron') ? .01 : .02); bl.forEach(b => tire(P(o, b), .003));
        const spike = (to, d, x = {}) => push({ side, by: hs, act: 'spike', to, h: 0, d, F: x, say: broad ? `${hp.name}のブロード！` : `${hp.name}、打つ！`, ...(broad ? { bd: 1 } : {}) });
        if (bl.length > 1 && hp.fe && R() < FE.rate) {
          const v = R(), tip = (to, d, x = {}) => push({ side, by: hs, act: 'tip', to, h: .3, d, F: x, say: `${hp.name}、フェイント！`, term: 'tip' });
          if (v < FE.err) { t.err++; add(hp, 'ae'); tip(W(side, 8.9, hit[1], 1.6), .4); return end(o, `${hp.name}のフェイントはミス`, 'attErr', 'フェイントミス'); }
          if (v < FE.err + clamp(FE.kill + (hp.atk - M.ok.atk - FE.atk) * FE.up - (dv - 73) / 130, .15, .7)) { hero = [hp, '']; add(hp, 'kl'); add(hp, 'pt'); add(setter, 'as'); t.lane[lane][1]++;
            tip(W(o, 5.4 + R() * 1.8, clamp(y + N() * 1.5, .6, 8.4), 0), .7); return end(side, `${hp.name}のフェイントが決まった！`, 'tip', 'フェイント'); }
          const ds = backs[R() * 3 | 0], gp = P(o, ds), dl = [clamp(FO[ds][0] + 1.6 + N() * .5, .5, 6.5), clamp(FO[ds][1] + N() * .6, .5, 8.5)]; tip(W(o, dl[0], dl[1], .6), .7, { [o]: { ...FO, [ds]: dl } });
          tire(gp, .005); if (has(gp, 'dig')) saver[o] = gp; q = dug(o, gp, bl) + FE.easy; dig = ds; at = dl; side = o; first = false; continue;
        }
        if (bl.length > 1 && hp.rb && R() < RB.rate) {
          const own3 = [qf.l, qf.b, sF ? 3 : 0], cv = own3.reduce((a, b) => a + eff(M, side, P(side, b), 'rec'), 0) / 3, miss = R() < clamp(RB.miss - (cv - 73) / 500, .01, .15), b = bl[R() * bl.length | 0], bp = P(o, b), fall = [5.6 + N() * .5, clamp(hit[1] + N() * .7, .5, 8.5)];
          push({ side, by: hs, act: 'spike', to: W(side, 8.9, hit[1], 2.8), h: 0, d: .2, F: {}, say: `${hp.name}、リバウンドを狙う！`, term: 'rebound', rb: 1 });
          push({ side: o, by: b, act: 'block', to: W(side, fall[0], fall[1], miss ? 0 : .6), h: miss ? .1 : .7, d: miss ? .5 : .85, F: {}, say: miss ? 'はね返った球が落ちる…' : 'ブロックに当てて、戻した！' });
          if (miss) { hero = [bp, '']; add(bp, 'bk'); add(bp, 'pt'); return end(o, `${hp.name}のリバウンドを拾えず、${bp.name}のブロックポイント`, 'block', 'ブロック'); }
          const A1 = form(M, side, 'attack'), far = b => Math.hypot(A1[b][0] - fall[0], A1[b][1] - fall[1]); dig = own3.filter(b => b !== 0).sort((a, b) => far(a) - far(b))[0];
          const gp = P(side, dig); tire(gp, .005); q = dug(side, gp, []) + RB.easy; at = fall; first = false; own = true; continue;
        }
        const u = R(), stop = pBlk * (soft ? SB.keep : 1) + (killer ? KB.stop : 0);
        if (u < pErr) { t.err++; add(hp, 'ae'); spike(R() < .35 ? W(side, 8.9, hit[1], 1.6) : W(o, -1.3, R() * 9, 0), .5); return end(o, `${hp.name}のスパイクはミス`, 'attErr', 'スパイクミス'); }
        if (u < pErr + stop) { // 2人で跳んだときは、中央のミドルを主に、ブロック力に応じて止めた選手を決める
          const bw = bl.map(b => eff(M, o, P(o, b), 'blk') ** 2 * (b === oq.m ? 1.8 : 1)); let bz = R() * bw.reduce((a, x) => a + x, 0), bi = 0; while (bi < bl.length - 1 && (bz -= bw[bi]) > 0) bi++;
          const b = u < pErr + pBlk ? bl[bi] : ks, bp = P(o, b), kill = b === ks; hero = [bp, laneG ? 'read' : '']; add(bp, 'bk'); add(bp, 'pt'); spike(W(side, 8.9, hit[1], 2.8), .14);
          push({ side: o, by: b, act: 'block', to: W(side, 6.6, clamp(hit[1] + N(), .5, 8.5), 0), h: 0, d: .35, F: {}, say: kill ? `${bp.name}のキルブロック！` : `${bp.name}がブロック！`, ...(kill ? { term: 'kblock' } : {}) });
          return end(o, kill ? `${bp.name}のキルブロックが決まった！` : `${bp.name}のブロックポイント！`, 'block', kill ? 'キルブロック' : 'ブロック'); }
        if (soft && (u < pErr + pBlk || R() < SB.touch)) { // 手に当たって、味方の後ろへ上がる
          const ds = backs[R() * 3 | 0], gp = P(o, ds), dl = [clamp(3 + N() * .7, 1, 5), clamp(FO[ds][1] + N() * .8, .5, 8.5)]; spike(W(side, 8.9, hit[1], 2.8), .14);
          push({ side: o, by: ss, act: 'block', to: W(o, dl[0], dl[1], .6), h: 1.1, d: .95, F: { [o]: { ...FO, [ds]: dl } }, say: `${P(o, ss).name}のソフトブロック！`, term: 'soft' });
          tire(gp, .005); if (has(gp, 'dig')) saver[o] = gp; q = dug(o, gp, bl) + SB.easy; dig = ds; at = dl; side = o; first = false; continue;
        }
        if (u < pErr + stop + pKill + (killer ? KB.out : 0)) {
          const out = bl.length && lane !== 'B' && R() < .22, fall = [1 + R() * 4.5, 1 + R() * 7], away = b => Math.hypot(FO[b][0] - fall[0], FO[b][1] - fall[1]), sv2 = out ? 0 : backs.slice().sort((a, b) => away(a) - away(b))[0];
          if (!out && P(o, sv2).sr && away(sv2) < SR.far && R() < SR.rate) { spike(W(o, fall[0], fall[1], .3), .55, { [o]: { ...FO, [sv2]: fall } }); tire(P(o, sv2), .005); sup = true; q = .8; dig = sv2; at = fall; side = o; first = false; continue; }
          hero = [hp, { Q: 'quick', B: 'back' }[lane] || '']; add(hp, 'kl'); add(hp, 'pt'); add(setter, 'as'); t.lane[lane][1]++;
          if (out) { spike(W(side, 8.9, hit[1], 2.8), .14); push({ side: o, by: bl[0], act: 'block', to: W(o, 6, y < 4.5 ? -1.6 : 10.6, 0), h: .5, d: .6, F: {}, say: 'ブロックに当たって外へ！' }); return end(side, `${hp.name}、ブロックアウトを奪う`, 'blockout', 'ブロックアウト'); }
          spike(W(o, fall[0], fall[1], 0), .42); return end(side, `${hp.name}の${broad ? 'ブロード' : LANE[lane]}${lane === 'Q' ? '' : '攻撃'}が決まった！`, bl.length ? 'kill' : 'noblock', 'スパイク決定'); }
        const di = R() < .42 ? 0 : R() < .55 ? 1 : 2, ds = backs[di], hb = FO[ds], dl = [clamp(hb[0] + N() * .7, .5, 5.5), clamp(hb[1] + N() * .8, .5, 8.5)];
        spike(W(o, dl[0], dl[1], .6), .48, { [o]: { ...FO, [ds]: dl } });
        tire(P(o, ds), .005); const gp = P(o, ds); if (has(gp, 'dig')) saver[o] = gp;
        q = dug(o, gp, bl); dig = ds; at = dl; side = o; first = false;
      }
      const win = R() < .5 ? 0 : 1, L = steps[steps.length - 1]; L.to.z = 0; return end(win, '長いラリーが決着！', 'kill', 'ラリー決着');
    };
    const late = isLate(M), early = isEarly(M), run0 = M.run, res = go();
    if (hero) { const [p, k] = hero, up = res.win ? -run0 : run0;
      const t = late && has(p, 'clutch') && !has(p, 'nerv') ? 'clutch' : k && has(p, k) ? k : has(p, 'moody') && up >= 2 ? 'moody' : has(p, 'slow') && !early && R() < .4 ? 'slow' : null, g = saver[res.win];
      res.trait = t ? { n: p.name, t } : g ? { n: g.name, t: 'dig' } : null; if (res.trait) res.say += ` ${res.trait.n}の個性「${TRAIT[res.trait.t][0]}」が光った`; } res.steps = steps; res.crew = crew; res.touches = steps.length;
    M.sc[res.win]++; M.run = res.win ? Math.min(-1, M.run - 1) : Math.max(1, M.run + 1);
    if (res.win !== M.srv) { const t = M.t[res.win]; t.rot.push(t.rot.shift()); M.srv = res.win; res.sideout = true; }
    M.t.forEach(t => t.p.forEach(p => p.f = Math.max(0, p.f - .0022)));
    const [a, b] = M.sc; if (Math.max(a, b) >= M.target && Math.abs(a - b) >= 2) { M.setOver = true; M.sets.push([a, b]); M.won[a > b ? 0 : 1]++; if (Math.max(...M.won) > M.bo / 2) M.over = true; }
    M.log.push({ n: M.sets.length + (M.setOver ? 0 : 1), w: res.win, c: res.call, s: [a, b], say: res.say });
    if (M.setOver) return res;
    // 4点続けて取られたら、タイムアウトを考える
    if (Math.abs(M.run) >= 4 && R() < .6) timeout(M, M.run > 0 ? 1 : 0);
    return res;
  }
  function timeout(M, side) { const t = M.t[side]; if (!t.to) return false; t.to--; M.run = 0; t.p.forEach(p => p.f = Math.max(0, p.f - .1)); M.t[1 - side].p.forEach(p => p.f = Math.max(0, p.f - .05)); return true; }
  return { JS, jumper, TW, twoer, SR, saves, FL, floats, FE, feints, KB, kills, BR, broads, SB, softs, RB, rebounds, tall, winner, nextSet, TRAIT, BORN, has, fits, CLUBS, ROLES, LANE, mk, match, rally, timeout, who, front, posOf, form, W, guardOf, find };
})();
if (typeof module !== 'undefined') module.exports = VB;
