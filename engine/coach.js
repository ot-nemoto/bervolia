// 監督の個性。自分の監督タイプ(CO)と、相手7チームの監督(BOSS: 並びは VB.FOES と同じ)。
((C, VB) => {
  const has = VB.has, keys = p => Object.keys(C.WT[p.role]), low = p => Math.min(...keys(p).map(k => p[k])), top = p => Math.max(...keys(p).map(k => p[k]));
  // 省略した係数は標準(1、または0)
  C.CO = {
    dev: { n: '育成型', d: 'じっくり若手を育て、数年後の優勝を狙う', good: '23歳以下の成長が25%早い', bad: '引き抜きの値段が25%高い', young: 1.25, poach: 1.25 },
    tac: { n: '戦術型', d: '相手を読み、ブロックの作戦で勝つ', good: '警戒した場所に来た攻撃を、より強く止める', bad: '練習の伸びが8%低い', guard: 1.5, train: .92 },
    deal: { n: '交渉型', d: '移籍を駆使して、毎年チームを作り替える', good: '獲得が15%安く、売却は15%高い。年俸枠が8広い', bad: '連係の育ちが30%遅い', buy: .85, sell: 1.15, cap: 8, bond: .7, nego: .2 },
    fire: { n: '情熱型', d: '勢いに乗せて一気に押し切る', good: '連続得点の勢いが強く、勝つと2人の調子が上がる', bad: '選手が25%疲れやすい', run: 1.6, tire: 1.25, cheer: 2 }
  };
  // like: 欲しがる選手か / taste: 同じ強さの候補から選ぶときの点数 / up: オフに伸ばす能力
  C.BOSS = [
    { name: '木暮 まさみ', n: '守備の職人', d: 'レシーブのよい選手を集め、粘って速攻で返す', w: 'レシーブのよい選手と速攻の名手', up: 'rec', like: p => ['OH', 'L'].includes(p.role) ? p.rec >= 68 : has(p, 'quick') || has(p, 'dig'), taste: p => (['OH', 'L', 'S'].includes(p.role) ? p.rec : p.atk) + (has(p, 'dig') || has(p, 'quick') ? 8 : 0) },
    { name: '氷見 たかし', n: '高さ至上主義', d: '身長を最優先し、ブロックで止める', w: '背の高い選手', up: 'blk', like: p => p.h >= { S: 176, OH: 182, MB: 187, OP: 184, L: 999 }[p.role], taste: p => p.h * 2 + (p.role === 'L' ? 0 : p.blk * .4) },
    { name: '鷲尾 れい', n: 'スター主義', d: '大物を獲得し、エースに球を集める', w: '総合力の高いスター', up: 'atk', star: true, like: p => C.ovr(p) >= 75, taste: p => p.role === 'S' ? p.set : p.role === 'L' ? p.rec : p.atk },
    { name: '海老原 じん', n: '奇策家', d: 'バックアタックを多用し、一芸のある選手を好む', w: '1つの能力が飛び抜けた選手', up: '', like: p => top(p) - C.ovr(p) >= 9, taste: p => top(p) + (has(p, 'back') ? 10 : 0) },
    { name: '雷門 つよし', n: 'サーブの鬼', d: 'サーブ力で選び、強打で崩す', w: 'サーブの強い選手', up: 'srv', like: p => p.role !== 'L' && p.srv >= 70, taste: p => p.role === 'L' ? p.rec : p.srv + (has(p, 'ace') ? 8 : 0) },
    { name: '藤森 かおる', n: '若手の育ての親', d: '若い選手だけを集め、数年かけて強くする', w: '22歳以下の選手', up: '', young: true, like: p => p.age <= 22, taste: p => p.pot - Math.max(0, p.age - 22) * 6 },
    { name: '汐崎 まこと', n: '全員バレー', d: '苦手の少ない選手をそろえ、攻撃を均等に散らす', w: '苦手の少ない、何でもこなす選手', up: '', like: p => low(p) >= C.ovr(p) - 7, taste: p => low(p) }
  ];
  C.coach = (G, k) => { if (!C.CO[k]) return false; G.co = k; return true; };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
