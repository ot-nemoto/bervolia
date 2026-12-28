// 試合エンジンの読み込み口。乱数(random.js)を、必ず先に読み込む
require('./random.js');
const VB = require('../engine/engine.js'), C = require('../engine/club.js');
for (const f of ['coach', 'market']) require(`../engine/${f}.js`);
module.exports = { VB, C };
