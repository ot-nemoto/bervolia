// 8チームの監督(並びは VB.CLUBS と同じ)。交代しない。いまは名前だけで、戦い方も選手の選び方も全員同じ
(C => {
  C.BOSS = ['早川 美沙', '木暮 雅美', '氷見 冴子', '鷲尾 玲子', '海老原 仁美', '雷門 律子', '藤森 香織', '汐崎 朋子'].map(name => ({ name }));
})(typeof module !== 'undefined' ? require('./club.js') : CLUB);
