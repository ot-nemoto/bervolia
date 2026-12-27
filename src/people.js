// 新しい選手の名前と出身国。有名な選手や芸能人と同じ氏名になりやすい名前は、一覧に入れない。p.nat: 外国人選手の出身国(日本人にはない)
// 下の名前はリーグで使われていないもの、名字もできるだけ使われていないものから選ぶ。能力や身長の決まりは、出身で変えない
const { C, VB } = require('./game.js'), { next: R, pick } = require('./random.js');
const SEI = `相沢 有村 石黒 上原 江口 大西 片桐 川瀬 北川 倉田 桑原 小松 坂井 沢口 椎名 杉本 瀬戸 高見 千葉 津田 長峰 西野 野口 浜田 平野 福永 星川 牧野 松岡 水谷 宮原 村瀬 望月 矢野 吉岡 和田
  青山 浅井 安藤 飯田 池上 石川 泉田 市原 稲葉 今井 岩崎 植村 内田 梅原 榎本 遠藤 大野 岡部 奥田 小川 小沢 尾崎 落合 小野寺 香川 笠原 金子 川村 菊地 木下 久保 熊谷 栗原 黒木 小池 河野 後藤 小林 近藤 斎藤
  酒井 榊原 桜井 佐々木 笹本 佐野 島崎 清野 白井 新谷 菅原 杉浦 鈴村 須藤 関口 芹沢 園田 高瀬 高橋 滝川 竹内 田代 田村 辻本 土屋 手塚 寺田 戸田 富田 豊田 内藤 中沢 永井 成瀬 二宮 根岸 橋本 長谷川 服部 
  樋口 平井 広瀬 深沢 藤井 古川 細川 本田 前川 増田 松永 丸山 三浦 水野 三宅 宮田 武藤 森下 柳沢 山岸 山根 横山 吉村 米田 若松 渡会`.trim().split(/\s+/);
const MEI = `茜 彩葉 七海 絵麻 香澄 栞奈 希子 琴音 咲希 紗也香 千里 紬 奈緒 渚 乃々花 遥 光莉 風花 穂乃花 真琴 愛美 実里 芽依 桃香 柚葉 莉央 莉子 玲奈 和花
  愛莉 綾乃 杏奈 郁美 一花 詩織 絵里 笑子 香奈 果歩 華蓮 貴子 京香 久美 心春 早紀 紗季 沙耶 里美 志乃 静香 史織 朱音 純奈 翔子 涼香 澄香 聖奈 千晶 千尋 千秋 知世 月乃 天音 智美 朋香 菜摘
  夏希 奈々子 寧々 陽子 日菜子 瞳 深雪 文香 帆夏 舞香 万葉 真由 麻友 真理子 美緒 美沙 美里 瑞希 美鈴 美優 睦美 萌香 桃子 弥生 友香 夕夏 優奈 雪乃 由奈 百合 陽菜 世奈 梨沙 璃子 涼子 瑠美 怜奈 若菜
  亜希 羽奈 映美 織江 楓花 希美 小夜 沙織 珠希 奈月 風香 真帆 未来 結子 莉奈`.trim().split(/\s+/);
// 国: 名前 / 名字
const ABROAD = `ブラジル: ルアナ ベアトリス カミラ イザベラ レチシア / モレイラ カルドーゾ リベイロ ピニェイロ アルメイダ
イタリア: キアラ ジュリア マルティナ エリーザ / ロマーノ コンティ ガッロ モレッティ
トルコ: エリフ デニズ セリン アイリン / ユルマズ カヤ デミル アクソイ
アメリカ: エミリー グレース オリビア メーガン / ミラー カーター ベネット フォスター パーカー
セルビア: ミリツァ ダニツァ ソフィヤ ネヴェナ / ヨヴィッチ イリッチ マルコビッチ ラディッチ
ポーランド: ゾフィア アガタ ユリア マグダ / ノヴァク コヴァル ザヨンツ マズル
オランダ: サンネ フェムケ ロッテ アヌーク / デフリース ヤンセン バッカー フィッセル
ドイツ: クララ マリー ヨハンナ フリーダ / ベッカー シュナイダー ホフマン ヴォルフ
タイ: ナリン ピムチャ カニャ スダー / スクサワット チャイヤー ウォンサー ブンミー
ドミニカ共和国: ヤスミン カルメン ルシア ロサ / ペーニャ カスティーヨ ロサリオ バルデス
フィリピン: マリセル ジャスミン アンジェラ テレサ / サントス レイエス クルス メンドーサ`.split('\n').map(x => { const [nat, L] = x.split(': '), [a, b] = L.split(' / ').map(s => s.split(' ')); return { nat, a, b }; });
const LIMIT = 2, RATE = [.35, .13]; // 1チームの人数の上限 / 新しい選手が外国人になる割合(チームに0人、1人のとき)

// 「アナ・シルバ」は「シルバ」、「朝倉 日向」は「朝倉」、「朝倉 日向」の名前は「日向」
const family = n => n.includes('・') ? n.split('・').pop() : n.split(' ')[0], given = n => n.includes('・') ? n.split('・')[0] : n.split(' ')[1];
const rosters = G => [G.squad, ...(G.teams || []).map(T => T.p)], around = G => [...rosters(G).flat(), ...G.cand, ...(G.fa || [])];
// L から、使われていないもの(なければどれか)を選ぶ
const fresh = (L, used, choose) => { const free = L.filter(x => !used.has(x)); return choose(free.length ? free : L); };
const home = (F, M, choose) => `${fresh(SEI, F, choose)} ${fresh(MEI, M, choose)}`;
function abroad(F, M, seen, choose) { // 国もなるべく散らす
  const n = x => seen.filter(y => y === x.nat).length, min = Math.min(...ABROAD.map(n)), c = choose(ABROAD.filter(x => n(x) === min)); return { name: `${fresh(c.a, M, choose)}・${fresh(c.b, F, choose)}`, nat: c.nat };
}
const sets = L => [new Set(L.map(p => family(p.name))), new Set(L.map(p => given(p.name)))];
// team: 入るチームの番号(0=汐見)。決まっていない選手は、汐見の候補として数える
C.naming = (G, team = 0, past = []) => {
  const L = around(G), [F, M] = sets(L), P = rosters(G)[team] || [], n = P.filter(p => p.nat).length; let x;
  for (let i = 0; i < 50; i++) { x = R() < (RATE[n] || 0) ? abroad(F, M, L.map(p => p.nat), pick) : { name: home(F, M, pick) }; if (!past.includes(x.name)) return x; }
  return x;
};
// 外国人枠。p がチーム(P は名簿)に入れるか。out: 入れ替わりに出る選手
C.room = (P, p, out) => !p.nat || P.filter(q => q.nat && q !== out).length < LIMIT;

/* ---------- 今いる選手の名前を直す ---------- */
// 各チームに外国人選手がいなければ1人を外国人にし、下の名前が重なる選手は1人を残して変える。戻り値は [前の名前, 新しい名前] の並び
// said: これまでの日報の文章。名字だけで見出しになった選手を外国人にすると、昔の見出しと合わなくなるので避ける
// gone: 保存済みの世界の文字列。チームを去った選手とも、氏名が同じにならないようにする
function mix(G, seed, said = '', gone = '') {
  let h = 2166136261; for (const c of `${seed}:名前`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; // 試合の乱数は使わない
  const choose = L => { h = (Math.imul(h ^ h >>> 15, 2246822519) + 0x6D2B79F5) >>> 0; return L[((h ^ h >>> 13) >>> 0) % 65521 % L.length]; };
  const all = around(G), out = [], [F, M] = sets(all), names = all.map(p => p.name), bare = p => new RegExp(family(p.name) + '(?! )').test(said); // 氏名は「名字 名前」なので、後ろが空白でなければ名字だけの呼び名
  const safe = p => !p.sp && !names.some(n => n !== p.name && n.includes(p.name)), turn = (p, x) => { out.push([p.name, x.name]); F.add(family(x.name)); M.add(given(x.name)); p.name = x.name; if (x.nat) p.nat = x.nat; };
  const twin = (P, p, f) => P.some(q => q !== p && f(q.name) === f(p.name));
  rosters(G).forEach((P, i) => {
    if (P.some(p => p.nat)) return; const on = p => i ? P.indexOf(p) < 7 : (G.line || []).includes(p.n), L = P.filter(safe);
    const v = p => (bare(p) ? 0 : 16) + (!i && G.cap === p.n ? 0 : 8) + (on(p) ? 4 : 0) + (twin(P, p, family) ? 2 : 0) + (twin(all, p, given) ? 2 : 0) + (C.hitter(p) ? 1 : 0);
    const p = L.sort((a, b) => v(b) - v(a))[0]; if (p) turn(p, abroad(F, M, all.map(q => q.nat), choose));
  });
  // 注目の新人(p.sp)は、去ったあとに元の名前でまた現れることがあるので変えない。先に数えて、重なる相手のほうを変える
  const keep = p => p.nat || !safe(p), seen = new Set(all.filter(keep).map(p => given(p.name))); for (const p of all.filter(p => !keep(p))) { const g = given(p.name); if (!seen.has(g)) { seen.add(g); continue; } const f = family(p.name); turn(p, { name: `${f} ${fresh(MEI.filter(x => !gone.includes(`${f} ${x}`)), M, choose)}` }); seen.add(given(p.name)); }
  return out;
}
module.exports = { SEI, MEI, ABROAD, LIMIT, family, given, mix };
