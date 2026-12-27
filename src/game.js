// 試合エンジンの読み込み口
require('./random.js');
const VB = require('../engine/engine.js'), C = require('../engine/club.js');
for (const f of ['events', 'coach', 'market', 'prospects', 'farewell', 'disciples', 'records', 'legend', 'endless']) require(`../engine/${f}.js`);
// 毎日版の調整。元のゲームとの違いは、すべてここに置く
// 年俸枠は、相手7チームの年俸の平均に合わせて動く。リーグの段階では変わらない
const CAP = [212, 1.1]; // 一番小さい枠 / 平均の何倍か
C.total = () => 300; // 新しい選手の能力の合計。リーグの段階が上がっても変わらない
C.capE = G => Math.max(CAP[0], Math.round(CAP[1] * G.teams.reduce((a, T) => a + T.p.reduce((b, p) => b + C.salary(p), 0), 0) / G.teams.length));
C.EV.birthday.when = () => null; // 誕生日は、選手ごとに決まった日に day.js が起こす
module.exports = { VB, C };
