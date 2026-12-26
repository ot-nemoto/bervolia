// 教え子: 引退した選手が指導者になり、3〜5年後に、よく似た18歳の新人がスカウトに現れる。
((C, VB) => {
  const R = Math.random, { ri, clamp, skill, ovr } = C, NG = ['nerv', 'moody', 'slow'];
  // ゲーム開始前に引退していたOG。[名前, 役割, 身長, 個性, 得意な能力, チーム(0=汐見, i+1=FOES[i]), 在籍年数, 何年後に教え子が出るか]
  const ELDER = [['浦野 ともえ', 'OH', 178, 'mood', 'rec', 0, 9, 1], ['磯貝 まつり', 'S', 174, 'brain', 'set', 0, 7, 2], ['鳳 さくや', 'OP', 187, 'back', 'atk', 3, 8, 3]];
  const init = G => { if (!G.old) G.old = ELDER.map(([name, role, h, t, k, team, yrs, d]) => ({ name, role, h, t, k, team, yrs, due: G.season + d })); };
  // 引退した選手を覚えておく。相手は、先発で実力があったか、汐見と縁のあった選手だけ
  C.remember = (G, p, team, starter) => {
    init(G); if (team && !(starter && (ovr(p) >= 74 || p.ex || p.pass || p.sp)) && !p.hall) return;
    const k = Object.keys(C.WT[p.role]).sort((a, b) => p[b] * C.WT[p.role][b] ** .3 - p[a] * C.WT[p.role][a] ** .3)[0]; // 役割に効く能力のうち、秀でていたもの
    G.old.push({ name: p.name, role: p.role, h: p.h, t: p.tr.find(t => !NG.includes(t)) || '', k, team, hall: !!p.hall, yrs: team ? 0 : G.season - p.since + 1, due: G.season + ri(3, 5) }); if (G.old.length > 40) G.old.shift();
  };
  const HOW = { mood: '明るい声でチームを引っぱる姿', clutch: '大事な場面ほど強気に打つ姿', brain: '相手の裏をかくトス回し', read: '相手の攻撃を見抜く目', dig: '最後まで球を追う姿', ace: '鋭いサーブ', quick: '素早く跳ぶ速攻', back: '後ろから打ち込む豪快な一撃', iron: '疲れを見せずに跳び続ける姿', hard: '誰より遅くまで練習する姿', late: 'こつこつと力をつけていく姿' };
  C.mentorText = p => { const m = p.ms; if (!m) return ''; return `${m.team ? VB.FOES[m.team - 1].short : '汐見'}で活躍し${m.hall ? '、殿堂入りし' : ''}た${m.name}の教え子。${HOW[m.t] || '基本に忠実なプレー'}は、師匠にそっくり。${!m.team && !p.sal && p.off ? '汐見に憧れているため、割安で獲得できます。' : ''}`; };
  function raise(G, m) {
    const p = C.make(G, 'young', m.role, { o: ri(47, 57), age: 18, up: ri(18, 34) }), before = skill(p);
    p.h = clamp(m.h + ri(-5, 5), m.role === 'L' ? 152 : 164, 194); p[m.k] = clamp(p[m.k] + 7, 25, 94); p.pot = clamp(p.pot + Math.round(skill(p) - before), Math.ceil(skill(p)) + 5, 94); if (m.hall) p.pot = Math.min(94, p.pot + 3); if (m.t) p.tr = [m.t]; p.fo = C.recommend(p); p.ms = { name: m.name, t: m.t, team: m.team, hall: m.hall }; return p;
  }
  // 1シーズンに2人まで。教え子が重なった年は翌年に回す
  C.disciples = G => {
    init(G); if (G.dqY !== G.season) { G.dqY = G.season; const end = C.rounds(G) - 2, now = G.old.filter(m => m.due <= G.season).sort((a, b) => a.due - b.due || !!a.team - !!b.team).slice(0, 2); G.old = G.old.filter(m => !now.includes(m)); G.dq = [...(G.dq || []), ...now.map(m => ({ m, w: ri(Math.min(G.mi, end), end) }))]; }
    for (const { m } of G.dq.filter(x => x.w <= G.mi)) {
      const p = raise(G, m); Object.assign(p, { id: ++G.uid, kind: 'ms', lv: 1, left: 3, off: {} }); [...C.SK, 'pot'].forEach(k => p.off[k] = R() * 1.6 - .8); p.fee = Math.max(5, Math.round(C.askFee(G, p) * (m.team ? 1 : 1 - Math.min(.5, m.yrs * .1)) / 5) * 5); G.cand.push(p);
      G.news.push(`${m.team ? `${VB.FOES[m.team - 1].short}の名選手だった` : '汐見で活躍した'}${m.name}の教え子、${p.name}（18歳）が高校を卒業します。スカウトの候補に加わりました。`);
    }
    G.dq = G.dq.filter(x => x.w > G.mi);
  };
})(typeof module !== 'undefined' ? require('./club.js') : CLUB, typeof module !== 'undefined' ? require('./engine.js') : VB);
