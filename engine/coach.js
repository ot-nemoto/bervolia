// 8チームの監督(並びは VB.CLUBS と同じ)。好みは1人1つで、交代しない。
((C, VB) => {
  const has = VB.has, keys = p => Object.keys(C.WT[p.role]), low = p => Math.min(...keys(p).map(k => p[k])), top = p => Math.max(...keys(p).map(k => p[k]));
  // taste: 選手への点数。交換と、新しい世界の名簿作りに使う / up: 新しい世界の名簿で、重視する能力
  C.BOSS = [
    { name: '早川 司', n: 'スタミナ重視', d: 'スタミナのある選手をそろえ、最後まで動き続ける', up: 'sta', taste: p => p.sta },
    { name: '木暮 雅美', n: '守備の職人', d: 'レシーブのよい選手を集め、粘って速攻で返す', up: 'rec', taste: p => (['OH', 'L', 'S'].includes(p.role) ? p.rec : p.atk) + (has(p, 'dig') || has(p, 'quick') ? 8 : 0) },
    { name: '氷見 隆', n: '高さ至上主義', d: '身長を最優先し、ブロックで止める', up: 'blk', taste: p => p.h * 2 + (p.role === 'L' ? 0 : p.blk * .4) },
    { name: '鷲尾 怜', n: 'スター主義', d: '大物を獲得し、エースに球を集める', up: 'atk', star: true, taste: p => p.role === 'S' ? p.set : p.role === 'L' ? p.rec : p.atk },
    { name: '海老原 仁', n: '奇策家', d: 'バックアタックを多用し、一芸のある選手を好む', up: '', taste: p => top(p) + (has(p, 'back') ? 10 : 0) },
    { name: '雷門 剛', n: 'サーブの鬼', d: 'サーブ力で選び、強打で崩す', up: 'srv', taste: p => p.role === 'L' ? p.rec : p.srv + (has(p, 'ace') ? 8 : 0) },
    { name: '藤森 薫', n: '若さで勝負', d: '若い選手だけを集め、怖いもの知らずの勢いで戦う', up: '', young: true, taste: p => C.ovr(p) - Math.max(0, p.age - 22) * 6 },
    { name: '汐崎 誠', n: '全員バレー', d: '苦手の少ない選手をそろえ、攻撃を均等に散らす', up: '', taste: p => low(p) }
  ];
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
