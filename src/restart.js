// 今の160人のまま、1日目からやり直す。data/ と site/data/ を作り直すので、このあと node src/daily.js で1日目を進める。
// 使い方: GAME=master node src/restart.js 本番を最初から / GAME=develop node src/restart.js 開発を最初から
// 間違って消さないように、ゲームと文字が合わないときは、何も変えずに止まる
const WORD = { master: '本番を最初から', develop: '開発を最初から' }, word = WORD[process.env.GAME];
if (!word || process.argv[2] !== word) { console.error(`やり直しません。${word ? `「${word}」と入力してください` : 'GAME に master か develop を指定してください'}`); process.exit(1); }
require('./daily.js').restart(); console.log('1日目からやり直します');
