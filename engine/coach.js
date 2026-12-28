// 8チームの監督(並びは VB.CLUBS と同じ)。交代しない。いまは名前だけで、戦い方も選手の選び方も全員同じ
(C => {
  C.BOSS = ['早川 司', '木暮 雅美', '氷見 隆', '鷲尾 怜', '海老原 仁', '雷門 剛', '藤森 薫', '汐崎 誠'].map(name => ({ name }));
})(typeof module !== 'undefined' ? require('./club.js') : CLUB);
