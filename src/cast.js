// 選手の顔ぶれ。8チーム×14人の112人だけで続け、新しい選手は入れない。チームも移らない
// ここでは、新しい選手が入っていたころのデータ(開発・本番)を1回だけ直す。名前を絵(site/art.js)と同じ名前にそろえ、入った選手を外して、去った選手を元のチームに戻す
const fs = require('fs'), path = require('path'), { VB, C } = require('./game.js'), NM = require('./names.js');
// 番号/名前/チーム/役割/身長/能力(C.SK の順)/個性/特性/出身国/背番号。2026-12-28 の姿で、去った選手を戻すときと、足りない選手を加えるときに使う。p201 からの16人は、あとから加わったサブ外の選手
const BASE = new Map(`
  p001/早瀬 美桜/0/S/172/57,62,60,55,73,56/brain/-/- | p002/ヨハンナ・ホフマン/0/OH/180/78,48,62,54,58,65/clutch/-/ドイツ | p003/黒田 咲良/0/MB/184/71,71,44,55,41,80/read/-/-
  p004/南 楓/0/OP/181/74,51,65,60,45,67/back/-/- | p005/三島 結衣/0/OH/175/65,73,50,53,47,73/mood/-/- | p006/藤代 凛/0/MB/183/70,77,52,56,55,57/quick/-/-
  p007/小野 千佳/0/L/160/41,63,63,86,62,49/dig/-/- | p008/柴 明里/0/OP/174/75,60,70,49,67,40/ace/-/- | p009/秋山 菜津/0/OH/177/73,53,46,75,55,65/dig/-/-
  p010/大槻 玲/0/MB/188/81,76,60,55,38,58/nerv/-/- | p011/相原 優月/0/S/169/46,74,55,60,82,52/dig/-/- | p012/水城 心/0/L/161/44,35,63,78,63,79/moody/-/-
  p013/浜田 真琴/1/S/174/36,62,56,71,71,66/ace/-/- | p014/ユリア・マズル/1/OH/176/70,59,41,83,46,64/moody/-/ポーランド | p015/原 千夏/1/MB/178/67,74,72,53,47,51/quick/-/-
  p016/宮原 彩葉/1/OP/181/81,62,60,45,38,74/slow/-/- | p017/野沢 麻衣/1/OH/172/71,61,65,74,48,47/-/-/- | p018/岸 由佳/1/MB/177/74,77,54,49,54,53/-/-/-
  p019/谷 萌/1/L/157/48,33,66,86,54,75/dig/-/- | p020/森 小春/1/S/165/55,53,69,54,68,62/-/-/- | p021/堀 美咲/1/OH/171/60,48,74,67,41,72/mood/-/-
  p022/牧野 穂乃花/1/MB/183/83,65,59,70,43,43/moody/-/- | p023/辻 綾/1/OP/173/78,66,59,47,33,80/-/-/- | p024/沢口 希子/1/L/161/53,50,40,83,59,75/mood/-/-
  p025/有村 紬/2/S/179/55,55,56,64,90,40/dig/-/- | p026/ジャスミン・クルス/2/OH/184/70,49,56,71,36,78/moody/-/フィリピン | p027/鷹野 優/2/MB/190/73,87,55,58,45,42/read/-/-
  p028/吉岡 香奈/2/OP/186/92,62,72,39,33,62/read/-/- | p029/雪村 晴/2/OH/181/71,61,63,63,49,53/-/-/- | p030/志賀 真央/2/MB/188/58,73,77,38,34,80/-/-/-
  p031/冬木 希/2/L/163/38,53,71,85,73,40/-/-/- | p032/白石 麗奈/2/S/178/48,49,69,53,72,69/-/-/- | p033/和田 莉子/2/OH/184/73,67,56,51,54,59/ace/-/-
  p034/牧野 奈緒/2/MB/192/75,79,62,49,53,42/moody/-/- | p035/氷室 佳奈/2/OP/186/82,59,60,54,40,65/slow/-/- | p036/杉本 麻友/2/L/168/36,48,52,70,74,80/mood/-/-
  p037/長峰 和花/3/S/168/30,50,61,63,84,72/dig/-/- | p038/神崎 梨花/3/OH/187/84,62,58,63,38,55/clutch/-/- | p039/一ノ瀬 蘭/3/MB/185/64,80,53,47,41,75/-/-/-
  p040/有馬 純/3/OP/183/86,68,57,32,37,80/-/-/- | p041/九条 円香/3/OH/178/69,52,63,57,39,80/-/-/- | p042/千葉 実里/3/MB/185/81,69,60,46,35,69/ace/-/-
  p043/ダニツァ・イリッチ/3/L/157/55,46,50,85,70,54/mood/-/セルビア | p044/桐生 葵/3/S/175/53,61,62,49,76,59/brain/-/- | p045/西野 絵麻/3/OH/174/82,61,64,64,49,40/nerv/-/-
  p046/東条 紗英/3/MB/186/75,62,49,53,46,75/read/-/- | p047/小松 月乃/3/OP/176/79,66,55,61,36,63/mood/-/- | p048/宮下 穂乃/3/L/162/64,46,60,85,61,44/-/-/-
  p049/小松 乃々花/4/S/179/47,53,47,47,86,80/nerv/-/- | p050/坂井 茜/4/OH/171/71,57,42,76,41,73/back/-/- | p051/川瀬 遥/4/MB/186/84,76,59,44,37,60/iron/-/-
  p052/ロッテ・フィッセル/4/OP/182/76,58,58,53,36,79/clutch/-/オランダ | p053/真砂 結芽/4/OH/174/69,55,72,57,37,70/-/-/- | p054/渚 花音/4/MB/181/77,62,75,37,39,70/-/-/-
  p055/野口 香澄/4/L/163/55,38,46,93,72,56/mood/-/- | p056/浜野 瑠衣/4/S/170/55,60,63,55,73,54/-/-/- | p057/波多野 恵理/4/OH/178/82,53,62,56,55,52/back/-/-
  p058/磯部 志保/4/MB/180/89,57,54,52,46,62/-/-/- | p059/潮田 奈美/4/OP/181/70,59,66,54,39,72/back/-/- | p060/島田 胡桃/4/L/159/60,38,49,72,61,80/mood/-/-
  p061/立花 伊織/5/S/174/30,41,76,65,83,71/-/-/- | p062/剱持 茉莉奈/5/OH/182/77,69,67,61,48,40/moody/-/- | p063/白馬 永遠/5/MB/185/70,76,67,43,48,57/-/-/-
  p064/ナリン・スクサワット/5/OP/188/79,65,86,58,33,41/iron/-/タイ | p065/富山 彩/5/OH/177/71,65,71,51,44,61/iron/-/- | p066/宇奈月 圭/5/MB/184/64,76,72,54,41,53/-/-/-
  p067/石黒 桃子/5/L/156/48,51,54,91,70,46/slow/-/- | p068/杉本 光莉/5/S/172/51,53,67,68,71,53/ace/-/- | p069/上原 七海/5/OH/171/63,66,71,35,45,80/nerv/-/-
  p070/沢口 渚/5/MB/184/83,63,78,64,31,41/slow/-/- | p071/室井 瀬奈/5/OP/183/69,59,88,48,47,50/ace/-/- | p072/朝日 琴/5/L/161/55,49,65,79,62,51/-/-/-
  p073/北川 風花/6/S/176/37,60,64,60,79,60/slow/-/- | p074/桜庭 陽葵/6/OH/181/73,72,59,71,37,48/read/-/- | p075/宇治 美琴/6/MB/183/72,81,61,47,39,60/-/-/-
  p076/エミリー・パーカー/6/OP/187/77,64,71,52,29,67/nerv/-/アメリカ | p077/白鳥 由良/6/OH/177/79,70,47,65,41,58/nerv/-/- | p078/村瀬 陽子/6/MB/183/69,80,68,50,43,50/nerv/-/-
  p079/清水 心菜/6/L/160/47,55,41,94,68,55/-/-/- | p080/京野 菫/6/S/171/41,61,58,70,55,75/moody/-/- | p081/和田 亜希/6/OH/183/72,71,57,58,31,71/back/-/-
  p082/嵐山 翼/6/MB/185/88,69,52,52,44,55/-/-/- | p083/伏見 朱里/6/OP/182/73,55,60,50,51,71/-/-/- | p084/千葉 紗也香/6/L/164/38,55,60,83,71,53/slow/-/-
  p085/長峰 柚葉/7/S/168/58,50,67,60,90,40/brain/-/- | p086/須磨 律/7/OH/177/77,64,59,70,35,60/dig/-/- | p087/舞子 芹奈/7/MB/183/77,88,57,46,47,49/-/-/-
  p088/明石 夏芽/7/OP/180/77,57,81,61,45,42/-/-/- | p089/塩屋 杏/7/OH/179/68,61,57,68,49,59/iron/-/- | p090/マルティナ・モレッティ/7/MB/192/78,68,61,41,48,68/slow/-/イタリア
  p091/高砂 乃愛/7/L/162/50,45,73,70,58,65/-/-/- | p092/灘 泉/7/S/173/59,64,53,58,70,58/brain/-/- | p093/相沢 雫/7/OH/179/78,71,66,60,33,52/iron/-/-
  p094/垂水 由紀/7/MB/182/50,74,72,41,44,80/-/-/- | p095/矢野 友香/7/OP/182/76,64,63,59,45,54/slow/-/- | p096/椎名 千里/7/L/157/40,58,74,71,67,50/clutch/-/-
  p201/月岡 円/0/OH/169/55,73,54,65,43,70/read/-/-/19 | p202/アワ・ディオプ/0/MB/190/50,75,59,48,55,73/iron/-/セネガル/18 | p203/榊 透子/1/OH/169/70,49,42,67,48,84/moody/-/-/18
  p204/リンネア・ベルイ/1/MB/191/71,60,71,34,57,67/nerv/-/スウェーデン/16 | p205/雪代 紫乃/2/OH/171/70,55,49,70,61,55/mood/-/-/18 | p206/イネス・ロサノ/2/MB/180/66,78,62,36,55,63/quick/-/メキシコ/20
  p207/鷲尾 雅/3/OH/177/61,50,60,69,50,70/ace/-/-/19 | p208/ビアンカ・フェッリ/3/MB/181/67,71,48,50,58,66/moody/-/イタリア/20 | p209/海野 陽波/4/OH/172/75,52,73,50,44,66/back/-/-/19
  p210/タイス・アゼベド/4/MB/187/62,66,68,50,51,63/slow/-/ブラジル/16 | p211/鳴海 凪/5/OH/175/58,64,52,49,61,76/clutch/-/-/18 | p212/ディラ・アルスラン/5/MB/189/76,71,53,45,54,61/moody/-/トルコ/20
  p213/花岡 桜子/6/OH/176/81,73,75,39,43,49/nerv/-/-/19 | p214/ブレア・マクレイ/6/MB/184/69,79,63,42,38,69/quick/-/カナダ/13 | p215/浦野 澪/7/OH/179/81,37,52,64,49,77/read/-/-/17
  p216/ザラ・キャンベル/7/MB/183/65,70,51,71,36,67/clutch/-/ジャマイカ/20`.trim().split(/\s*[|\n]\s*/).map(s => { const [pid, name, club, role, h, sk, tr, bg, nat, n] = s.split('/'), L = x => x === '-' ? [] : x.split(','); return [pid, { pid, name, club: +club, role, h: +h, ...Object.fromEntries(sk.split(',').map((v, i) => [C.SK[i], +v])), tr: L(tr), bg: L(bg).map(x => x.split(':')).map(([k, n]) => [k, +n]), nat: nat === '-' ? '' : nat, n: +(n || 0) }]; }));
const REAL = 'shiomi', rosters = G => G.teams.map(T => T.p);

// W: 保存した世界。out: ページのデータの場所。戻り値は直した世界
function migrate(W, out) {
  if (W.cast) return settle(grow(W), out); const real = W.seed === REAL;
  if (real) { // 入れ替わる名前(A→B と C→A)があるので、まとめて1回で置き換える
    const fix = NM.swap(rosters(W.G).flat().filter(p => BASE.has(p.pid) && BASE.get(p.pid).name !== p.name).map(p => [p.name, BASE.get(p.pid).name])); NM.pages(out, fix); W = JSON.parse(fix(JSON.stringify(W)));
    for (const p of rosters(W.G).flat()) { const b = BASE.get(p.pid); if (!b) continue; if (b.nat) p.nat = b.nat; else delete p.nat; }
    if (rosters(W.G).some(P => P.length !== 12 || P.some(p => !BASE.has(p.pid)))) restore(W, out);
  }
  W.cast = { d: real ? W.last : '' }; return settle(grow(W), out);
}
// サブ外の選手がいなかったころ(1チーム12人)のデータに、2人ずつを1回だけ加える。並びも決め直す
function grow(W) {
  if (W.res) return W; W.res = 1; if (!W.cast.d) return W; const G = W.G, here = new Set(rosters(G).flat().map(p => p.pid));
  G.teams.forEach((T, i) => { for (const b of home(i)) if (!here.has(b.pid)) { const s = T.p.length; T.p.push(null); C.put(G, i, s, join(b)).bd = 30; } C.tidy(G, i); }); return W;
}
// 選手の交換をやめる前に移籍した選手を、1回だけ元のチームに戻す
function settle(W, out) { if (W.stay) return W; if (W.cast.d && rosters(W.G).some((P, i) => P.some(p => BASE.get(p.pid).club !== i))) restore(W, out, true); W.stay = 1; return W; }
const home = i => [...BASE.values()].filter(b => b.club === i), join = ({ club, nat, ...p }) => ({ ...structuredClone(p), ...(nat ? { nat } : {}), f: 0, st: {}, age: 24, bd: 30 });
// 全員を元のチームに戻す。今いる選手は、伸びた能力や成績をそのまま持って戻る
// keep: 転向した役割のままで14人の並びにそろうチームは、役割を戻さない
function restore(W, out, keep) {
  const G = W.G, at = new Map(rosters(G).flatMap((P, club) => P.map(p => [p.pid, { p, club }]))), moved = [...BASE.values()].filter(b => !at.has(b.pid) || at.get(b.pid).club !== b.club);
  const fit = i => keep && home(i).map(b => at.get(b.pid).p.role).sort().join() === C.SLOT.slice().sort().join(), take = (b, keep) => { const x = at.get(b.pid); if (x) { if (keep) return x.p; if (x.p.role !== b.role) for (const k of ['nw', 'rs', 'tn']) delete x.p[k]; return Object.assign(x.p, { role: b.role }); } return join(b); };
  const page = id => path.join(out, 'players', id + '.json');
  G.teams.forEach((T, i) => { const ok = fit(i), L = home(i).map(b => take(b, ok)); T.p = C.SLOT.map(r => L.splice(L.findIndex(p => p.role === r), 1)[0]); }); for (const b of moved) { const P = G.teams[b.club].p; C.put(G, b.club, P.findIndex(p => p.pid === b.pid), P.find(p => p.pid === b.pid)); } G.teams.forEach((_, i) => C.tidy(G, i));
  for (const b of moved) if (fs.existsSync(page(b.pid))) { const P = JSON.parse(fs.readFileSync(page(b.pid))); P.club = b.club; P.ev.push([W.last, 'join', `${VB.CLUBS[b.club].name}に戻る。`]); fs.writeFileSync(page(b.pid), JSON.stringify(P)); }
  const dir = path.join(out, 'players'), gone = [...new Set([...at.keys(), ...Object.keys(W.st || {}), ...(fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^p\d+\.json$/.test(f)).map(f => f.slice(0, -5)) : [])])].filter(id => !BASE.has(id)); for (const id of gone) { for (const o of [W.st, W.cd && W.cd.v, W.hp && W.hp.v, W.hurt]) if (o) delete o[id]; fs.rmSync(page(id), { force: true }); }
}
// 観戦の記録は、毎回 R2 から前の名前のまま戻ってくる。番号で選手を見つけて直す(何度直しても同じ)
const replays = (W, dir) => { if (W.cast.d) NM.replays(dir, W.cast.d, s => { const x = JSON.parse(s); let n = 0; for (const t of x.t) for (const q of t.p) { const b = BASE.get(q[5]); if (b && b.name !== q[1]) { q[1] = b.name; n++; } } return n ? JSON.stringify(x) : s; }); };
module.exports = { BASE, migrate, replays };
