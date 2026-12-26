// 試合エンジンの読み込み口
require('./random.js');
const VB = require('../engine/engine.js'), C = require('../engine/club.js');
for (const f of ['events', 'coach', 'market', 'prospects', 'farewell', 'disciples', 'records', 'legend', 'endless']) require(`../engine/${f}.js`);
// 毎日版の調整。元のゲームとの違いは、すべてここに置く
const STEP = 18, PAY = 1.45, capE = C.capE; // STEP: 1ランクごとに増える能力の合計 / PAY: 年俸枠の広さ(選手が長く残れるように)
C.total = G => 300 + (G.rk - 1) * STEP;
C.capE = (rk, eq) => Math.round(capE(rk, eq) * PAY + (rk - 1) * 12);
C.EV.birthday.when = () => null; // 誕生日は、選手ごとに決まった日に day.js が起こす
module.exports = { VB, C };
