// 体力。全選手が持ち、試合で減って一晩で戻る。戻りきらなかった分は次の日に残る。最大はスタミナ(p.sta)で決まる
// p.hp: 残っている体力の割合(0〜1)。満タンのときは持たない
const { VB, C } = require('./game.js'), CD = require('./choushi.js');
const PER = 10, USE = 480, REST = .6, WAVE = .01, DROP = 30; // スタミナ1あたりの体力 / 平均的な試合に最後まで出て、よく動いた選手が減る量 / 一晩で戻る割合 / 調子1で、減り方と戻り方がどれだけ変わるか / 体力が空のとき、能力がいくつ下がるか
const RALLY = 101, BASE = .87, WORK = { at: .008, bk: .008, dg: .005 }; // 平均的な試合の得点の数 / 何もしなくても減る分と、打つ・止める・拾う1回で増える分
const clamp = v => Math.max(0, Math.min(1, v)), r3 = v => Math.round(v * 1000) / 1000, left = p => p.hp ?? 1, max = p => Math.max(1, p.sta) * PER;
const set = (p, v) => { v = r3(clamp(v)); if (v < 1) p.hp = v; else delete p.hp; };
// 減り方と戻り方。選手ごとの強みを作るときは、この2つに足す
const cost = p => USE * (1 - C.cond(p) * WAVE), heal = p => REST + C.cond(p) * WAVE;
C.worn = p => p.pid ? DROP * (1 - left(p)) : 0; // 疲れで下がる能力の数。試合の能力から引き、監督が先発を選ぶときにも引く
C.tire = (p, v) => set(p, left(p) - v); // 出来事で減る(マイナスなら戻る)

// 選手ごとに、コートに立った点の数を数える。後ろで交代するミドルとリベロは、どちらも出ている間ずっと数える
const ON = new WeakMap(), rally = VB.rally;
VB.rally = (M, tac) => { const r = rally(M, tac); if (!ON.has(M)) ON.set(M, [{}, {}]); M.t.forEach((t, i) => { for (const k of [...t.slots, 6]) ON.get(M)[i][k] = (ON.get(M)[i][k] || 0) + 1; }); return r; };
// 1日の初め(先発を決めたとき)の体力を控えておく。W.hp.v: 番号 → [試合の前, 試合で減った分](%)
const note = (W, date, people) => W.hp = { d: date, v: Object.fromEntries(people.map(p => [p.pid, [Math.round(left(p) * 100), 0]])) };
// 試合で減らす。M の選手は写しなので、at(番号 → { p })から元の選手を探す
function spend(W, M, at) {
  const on = ON.get(M); if (!on) return; ON.delete(M);
  M.t.forEach((t, i) => t.p.forEach((q, k) => { const x = q.pid && at.get(q.pid); if (!x || !on[i][k]) return; const p = x.p, z = q.st, was = left(p), work = Object.entries(WORK).reduce((a, [k, w]) => a + (z[k] || 0) * w, BASE);
    set(p, was - cost(p) * on[i][k] / RALLY * work / max(p)); const v = W.hp.v[p.pid]; if (v) v[1] = v[0] - Math.round(left(p) * 100); }));
}
// 一晩の回復。どのチームにもいない選手は、休んでいるので満タンに戻る
function rest(G, people) { for (const p of people) if (p.hp !== undefined) set(p, left(p) + heal(p)); for (const p of [...G.cand, ...G.fa]) delete p.hp; }

// スタミナのなかったころのデータを直す。スタミナを40〜80で決め、60との差をほかの5つから足し引きして、合計を守る
function migrate(W) {
  if (W.sta) return; W.sta = 1; const G = W.G, five = C.SK.filter(k => k !== 'sta'), in5 = n => five[Math.floor(CD.dice(n) * five.length)];
  for (const p of [G.squad, G.cand, G.fa, ...G.teams.map(T => T.p)].flat()) {
    delete p.c; if (p.sta !== undefined) continue; const id = `${W.seed}:${p.pid || p.name}:スタミナ`, d = Math.round((CD.dice(id + 1) + CD.dice(id + 2) + CD.dice(id + 3) - 1.5) * 27), s = Math.sign(d); p.sta = 60 + Math.max(-20, Math.min(20, d));
    const from = five.indexOf(in5(id + 4)); for (let n = Math.abs(p.sta - 60), i = 0; n && i < 500; i++) { const k = five[(from + i) % five.length]; if (p[k] - s < 20) continue; p[k] -= s; n--; }
    if (p.off) p.off.sta = 0;
  }
}
module.exports = { PER, USE, REST, WAVE, DROP, left, max, note, spend, rest, migrate };
