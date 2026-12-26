// 選手イベント：毎週1つ起き、選んだ対応で結果が変わる。G.ev = { id, a, b, res } (a,bは背番号)
(() => {
  const C = typeof module !== 'undefined' ? require('./club.js') : CLUB, V = typeof module !== 'undefined' ? require('./engine.js') : VB;
  const R = Math.random, pick = a => a[R() * a.length | 0], up = (p, k, v) => p[k] = Math.max(p[k], Math.min(C.top(p), p[k] + v));
  const mo = (p, v) => p.mo = Math.max(-3, Math.min(3, (p.mo || 0) + v)), tire = (p, v) => p.c = Math.max(0, Math.min(1, (p.c || 0) + v));
  const SN = { atk: 'スパイク', blk: 'ブロック', srv: 'サーブ', rec: 'レシーブ', set: 'トス' };
  const best = p => { const k = C.recommend({ ...p, c: 0 }); return k; };
  const ok = G => G.squad.filter(p => !p.out), inLine = (G, p) => G.line.includes(p.n), some = (G, f) => pick(ok(G).filter(f));
  const losses = G => { let n = 0; for (let i = G.rounds.length - 1; i >= 0 && !C.wonA(G.rounds[i][0]); i--) n++; return n; };
  const pay = (G, v) => { if (G.pt < v) return false; G.pt -= v; return true; };
  const one = p => p && { a: p.n };
  // when: 起きる条件(関わる選手を返す) / t: 題 / x: 本文 / o: 選択肢 [名前, 見込み, 実行→結果の文, 費用]
  const EV = {
    captain: { when: () => null, t: () => 'キャプテンを任命する', x: () => 'チームをまとめるキャプテンを決めましょう。キャプテンがコートにいる間、チーム全体に効果があります。',
      o: G => { const z = p => C.ovr(p) + (inLine(G, p) ? 8 : 0) + (['mood', 'brain', 'clutch'].some(t => V.has(p, t)) ? 6 : 0) - (p.n === G.capOld ? 50 : 0), L = ok(G).sort((a, b) => z(b) - z(a)), v = L.filter(p => p.age >= 26), y = L.filter(p => p.age < 26), T = [v[0], y[0], v[1] || y[1]].filter(Boolean); return T
        .map(p => [`${p.name}（${p.age}歳）`, C.capText(p), () => { G.cap = p.n; mo(p, 1); return `${p.name}が新キャプテンに就任しました。本人も気合いが入っています。`; }]); } },
    rival: { when: G => { if (G.riv) return null; const L = ok(G).filter(p => p.age <= 27), P = []; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (a.role === b.role && Math.abs(a.age - b.age) <= 5) P.push({ a: a.n, b: b.n }); })); return pick(P); },
      t: () => 'ライバル心に火がついた', x: (G, a, b) => `同じポジションの${a.name}と${b.name}が、練習で張り合っています。`,
      o: (G, a, b) => [['競い合わせる', '4週間、2人の成長が早くなる。片方の調子が落ちることも', () => { G.riv = { a: a.n, b: b.n, left: 4 }; const l = R() < .5 ? a : b; if (R() < .5) { mo(l, -1); return `2人はライバルとして火花を散らし始めました。${l.name}は少し焦っているようです。`; } return '2人はライバルとして認め合い、練習の熱が一段と上がりました。'; }],
        ['協力するよう促す', '2人の調子が上がる', () => { mo(a, 1); mo(b, 1); return '互いに教え合うようになり、2人とも表情が明るくなりました。'; }]] },
    slump: { init: p => mo(p, -2), when: G => one(some(G, p => inLine(G, p) && (p.mo || 0) <= 0)), t: () => 'スランプの気配', x: (G, a) => `${a.name}が思うようなプレーをできず、悩んでいます。調子が落ちています。`,
      o: (G, a) => [['じっくり話を聞く', '高い確率で少し立ち直る', () => R() < .75 ? (mo(a, 2), `話すうちに気持ちが整理できたようです。${a.name}は普段の調子を取り戻しました。`) : `${a.name}はうなずいていましたが、まだ迷いがあるようです。`],
        ['信じて任せる', '大きく立ち直るか、さらに悩むか', () => R() < .5 ? (mo(a, 4), `信頼に応えようと吹っ切れました。${a.name}の調子は急上昇です。`) : (mo(a, -1), `${a.name}は一人で抱え込んでしまいました。`)],
        ['練習を休ませる', '体力が回復し、調子も少し戻る', () => { tire(a, -.5); mo(a, 1); return `${a.name}はゆっくり休み、少し笑顔が戻りました。`; }]] },
    extra: { when: G => one(some(G, p => p.age <= 23 && p.pot - C.skill(p) > 3)), t: () => '居残り練習の申し出', x: (G, a) => `${a.name}が「もっとうまくなりたい」と、居残り練習を願い出ました。`,
      o: (G, a) => { const k = best(a); return [['付き合う', `${SN[k]}が大きく伸びるが、疲れがたまる`, () => { up(a, k, 3); tire(a, .25); return `夜遅くまで練習し、${a.name}の${SN[k]}が3上がりました。`; }], ['休むよう伝える', '体力が回復する', () => { tire(a, -.4); return `${a.name}は素直に休み、体力が回復しました。`; }]]; } },
    losing: { when: G => losses(G) >= 2 ? {} : null, t: () => '連敗中の重い空気', x: G => `${losses(G)}連敗でロッカールームが静まり返っています。監督としてどう声をかけますか。`,
      o: G => [['励ます', '何人かの調子が上がる', () => { const L = ok(G).filter(() => R() < .5); L.forEach(p => mo(p, 1)); return `前向きな言葉に、${L.length}人の調子が上がりました。`; }],
        ['厳しく叱る', '奮起する選手と、落ち込む選手が出る', () => { let u = 0, d = 0; ok(G).forEach(p => { if (R() < .55) { mo(p, 2); u++; } else { mo(p, -1); d++; } }); return `${u}人が奮起しましたが、${d}人は落ち込んでしまいました。`; }],
        ['食事会を開く', '全員の調子が上がる', () => { ok(G).forEach(p => mo(p, 1)); return 'おいしい食事と笑い声で、全員の気持ちがほぐれました。'; }, 15]] },
    fan: { when: () => ({}), t: () => 'ファン感謝イベントの依頼', x: () => '地元の商店街から、選手たちにイベントへ出てほしいと頼まれました。',
      o: G => [['全員で参加する', '資金が25増えるが、全員が少し疲れる', () => { G.pt += 25; ok(G).forEach(p => tire(p, .08)); return '大盛況でした。資金が25増えました。'; }], ['練習を優先する', '3人の調子が上がる', () => { const L = ok(G).sort(() => R() - .5).slice(0, 3); L.forEach(p => mo(p, 1)); return `集中した練習ができ、${L.map(p => p.name).join('、')}の調子が上がりました。`; }]] },
    media: { when: G => one(ok(G).slice().sort((a, b) => C.ovr(b) - C.ovr(a))[0]), t: () => 'テレビ取材の申し込み', x: (G, a) => `${a.name}に密着取材の申し込みが来ました。注目は力にも重圧にもなります。`,
      o: (G, a) => [['取材を受ける', '資金が20増える。調子は上がるか下がるか', () => { G.pt += 20; if (R() < .55) { mo(a, 1); return `放送は好評。${a.name}も乗ってきました。資金が20増えました。`; } mo(a, -1); return `資金が20増えましたが、${a.name}は注目を重く感じているようです。`; }], ['今は断る', '変化なし。落ち着いて試合に臨める', () => `${a.name}は「助かります」と、いつも通りの練習に戻りました。`]] },
    bench: { when: G => one(some(G, p => !inLine(G, p) && p.role !== 'L' && (p.mo || 0) < 2)), t: () => '出場機会を求める声', x: (G, a) => `控えの${a.name}が「試合に出たいです」と監督室を訪ねてきました。`,
      o: (G, a) => [['次の試合の先発を約束する', '守れば調子が大きく上がる。破ると大きく落ちる', () => { G.prom = a.n; mo(a, 1); return `${a.name}は目を輝かせました。「試合準備」で忘れずに先発に入れましょう。`; }],
        ['実力で勝ち取れと伝える', '調子は下がるが、練習で成長する', () => { const k = best(a); mo(a, -1); up(a, k, 2); return `悔しさをばねに練習し、${a.name}の${SN[k]}が2上がりました。`; }]] },
    mentor: { when: G => { const v = some(G, p => p.age >= 27 && p.tr.length), y = some(G, p => p.age <= 22); return v && y ? { a: v.n, b: y.n } : null; }, t: () => 'ベテランの教え', x: (G, a, b) => `${a.name}が、若い${b.name}に助言したいと言っています。`,
      o: (G, a, b) => [['任せる', `${b.name}が成長する。まれに個性「${V.TRAIT[a.tr[0]][0]}」を受け継ぐ`, () => { const k = best(b), t = a.tr[0]; up(b, k, 2); if (b.tr.length < 2 && !b.tr.includes(t) && V.fits(b.role).includes(t) && !['nerv', 'moody', 'slow'].includes(t) && !(t === 'clutch' && b.tr.includes('nerv')) && R() < .25) { b.tr.push(t); return `${b.name}の${SN[k]}が2上がり、個性「${V.TRAIT[t][0]}」も受け継ぎました！`; } return `実戦的な助言で、${b.name}の${SN[k]}が2上がりました。`; }],
        ['それぞれの調整を優先する', '2人の体力が回復する', () => { tire(a, -.3); tire(b, -.3); return '2人とも自分のペースで調整し、体力が回復しました。'; }]] },
    pain: { when: G => one(some(G, p => (p.c > .2 || p.age >= 29) && C.canGo(G, p.n))), t: () => 'ひざの違和感', x: (G, a) => `${a.name}がひざに違和感を訴えています。本人は「出られます」と言っています。`,
      o: (G, a) => [['大事を取って休ませる', '今週の試合は欠場。体力は全回復', () => { a.c = 0; C.setOut(G, a, 'hurt', 1); return `${a.name}は今週の試合を休みます。来週には万全で戻れそうです。`; }],
        ['本人の意思を尊重する', '出場できるが、3割ほどの確率でけがをする', () => { if (R() < .3) { C.setOut(G, a, 'hurt', 2); return `練習中に痛みが強くなり、${a.name}は2週間の離脱になりました。`; } mo(a, 1); return `${a.name}の状態は問題なし。信頼されて調子も上がりました。`; }]] },
    birthday: { when: G => one(some(G, () => true)), t: () => '今週は誕生日', x: (G, a) => `${a.name}の誕生日です。チームメートがそわそわしています。`,
      o: (G, a) => [['全員でお祝いする', '本人の調子が大きく上がり、周りも和む', () => { mo(a, 2); const L = ok(G).filter(p => p !== a && R() < .3); L.forEach(p => mo(p, 1)); return `サプライズは大成功。${a.name}${L.length ? `とほか${L.length}人` : ''}の調子が上がりました。`; }, 8], ['ひと言お祝いを伝える', '本人の調子が少し上がる', () => { mo(a, 1); return `${a.name}は照れくさそうに喜んでいました。`; }]] },
    tip: { when: G => G.cand.length < 8 ? {} : null, t: () => '恩師からの情報', x: () => '昔お世話になった先生から「面白い高校生がいる」と連絡がありました。', o: G => [['会いに行く', '将来性の高い候補がスカウトに加わる', () => { const p = C.tip(G); return `${p.name}（${{ S: 'セッター', OH: 'アウトサイド', MB: 'ミドル', OP: 'オポジット', L: 'リベロ' }[p.role]}）が候補に加わりました。「スカウト」で確認できます。`; }, 12], ['今回は見送る', '変化なし', () => '先生にお礼を伝え、今のチームに集中することにしました。']] },
    camp: { when: G => one(some(G, p => p.age <= 24 && p.pot >= 75 && C.canGo(G, p.n))), t: () => '強化合宿への招待', x: (G, a) => `${a.name}が、若手有望選手の強化合宿に招かれました。`,
      o: (G, a) => { const k = best(a); return [['送り出す', `今週と来週は欠場。戻ると${SN[k]}が大きく伸びる`, () => { C.setOut(G, a, 'camp', 2); a.out.up = k; return `${a.name}は合宿へ出発しました。2週間後の帰りが楽しみです。`; }], ['チームに残す', '本人は残念がるが、今週も出場できる', () => { mo(a, -1); return `${a.name}は少し残念そうですが、チームのために気持ちを切り替えます。`; }]]; } }
  };
  C.EV = EV; C.mo = mo;
  const who = (G, n) => n && C.by(G, n);
  const set = (G, id, x) => { G.ev = { id, a: x.a || 0, b: x.b || 0, res: '' }; if (EV[id].init) EV[id].init(who(G, G.ev.a)); };
  C.recap = G => { if (G.ev && !G.ev.res) return false; G.capOld = G.cap; G.cap = 0; set(G, 'captain', {}); return true; };
  C.roll = G => {
    G.ev = null; if (!G.cap || !C.by(G, G.cap)) { G.cap = 0; set(G, 'captain', {}); return; }
    if (R() < .12) return; const old = G.evold || [], c = [];
    for (const [id, e] of Object.entries(EV)) { if (old.includes(id)) continue; const x = e.when(G); if (x) c.push([id, x], ...(id === 'losing' ? [[id, x], [id, x]] : [])); }
    const z = pick(c); if (z) { set(G, z[0], z[1]); G.evold = [z[0], ...old].slice(0, 5); }
  };
  C.view = G => { const e = G.ev; if (!e) return null; const E = EV[e.id], a = who(G, e.a), b = who(G, e.b); if ((e.a && !a) || (e.b && !b)) { G.ev = null; return null; }
    if (e.res) return { t: e.t, x: e.x, res: e.res, o: [] }; return { t: E.t(), x: E.x(G, a, b), res: '', o: E.o(G, a, b).map(o => ({ n: o[0], d: o[1], cost: o[3] || 0 })) }; };
  C.choose = (G, i) => { const v = C.view(G); if (!v || v.res || !v.o[i] || G.pt < v.o[i].cost) return false; const e = G.ev, o = EV[e.id].o(G, who(G, e.a), who(G, e.b))[i]; pay(G, v.o[i].cost); e.t = v.t; e.x = v.x; e.res = o[2]();
    G.evlog = [...(G.evlog || []), { s: G.season, w: G.mi + 1, t: `${v.t}：${e.res}` }].slice(-20); return true; };
})();
