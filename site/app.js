// ファン向けの表示。data/ のJSONを読むだけで、推しと予想はこの端末だけに保存する。
const RN = { S: 'セッター', OH: 'アウトサイド', MB: 'ミドル', OP: 'オポジット', L: 'リベロ' }, SK = ['スパイク', 'ブロック', 'サーブ', 'レシーブ', 'トス'], SID = { atk: 0, blk: 1, srv: 2, rec: 3, set: 4 };
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), md = d => `${+d.slice(5, 7)}月${+d.slice(8)}日`, sd = d => `${+d.slice(5, 7)}/${+d.slice(8)}`, plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const store = { get: (k, z) => { try { return JSON.parse(localStorage.getItem('shiomi-daily-' + k)) ?? z; } catch (e) { return z; } }, set: (k, v) => { try { localStorage.setItem('shiomi-daily-' + k, JSON.stringify(v)); } catch (e) { } } };
const memo = {}, load = f => memo[f] = memo[f] || fetch('data/' + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete memo[f]; throw e; });
let I, oshi = store.get('oshi', ''), guess = store.get('guess', {}), skill = 0;
const person = id => I.squad.find(p => p.id === id) || I.gone.find(p => p.id === id), nm = id => { const p = person(id); return p ? `<button class="name" data-go="p/${id}">${esc(p.name)}</button>` : ''; };
const link = t => { const L = [...I.squad, ...I.gone], hit = L.filter(p => t.includes(p.name)); return hit.reduce((a, p) => a.replace(esc(p.name), `<button class="name" data-go="p/${p.id}">${esc(p.name)}</button>`), esc(t)); };

/* ---------- グラフ ---------- */
function line(pts, o) { // pts: [横の値, 縦の値, 吹き出し]。1系列の折れ線
  const W = o.w || Math.min(600, innerWidth - 32), H = o.h || 220, L = 34, B = o.x ? 24 : 8, T = 12, Rr = o.r || 14, xs = pts.map(p => p[0]), lo0 = Math.min(...pts.map(p => p[1]), o.zero ? 0 : 1e9), hi0 = Math.max(...pts.map(p => p[1]), o.zero ? 0 : -1e9), step = [1, 2, 5, 10, 20, 50, 100].find(s => (hi0 - lo0) / s <= 4) || 200, lo = Math.floor(lo0 / step) * step, hi = Math.max(lo + step, Math.ceil(hi0 / step) * step);
  const x = v => L + (W - L - Rr) * (xs.length > 1 ? (v - xs[0]) / (xs[xs.length - 1] - xs[0]) : .5), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), g = []; for (let v = lo; v <= hi; v += step) g.push(`<line class="grid" x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" ${v === 0 && o.zero ? 'style="stroke:var(--soft)"' : ''}/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${o.zero && v > 0 ? '+' : ''}${v}</text>`);
  const e = pts[pts.length - 1], P = pts.map(p => [Math.round(x(p[0]) * 10) / 10, Math.round(y(p[1]) * 10) / 10, p[2]]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}" data-pts="${esc(JSON.stringify(P))}">${g.join('')}${(o.x || []).map(([v, t], i, a) => `<text x="${x(v)}" y="${H - 6}" text-anchor="${a.length < 2 ? 'middle' : i ? i === a.length - 1 ? 'end' : 'middle' : 'start'}">${t}</text>`).join('')}<path class="ln" d="M${P.map(p => p[0] + ' ' + p[1]).join('L')}"/><line class="cur" y1="${T}" y2="${H - B}" hidden/><circle class="dot" r="4.5" cx="${x(e[0])}" cy="${y(e[1])}"/></svg>`;
}
const tip = $('#tip'), hide = () => { tip.hidden = true; document.querySelectorAll('.chart').forEach(s => { const P = JSON.parse(s.dataset.pts), e = P[P.length - 1], c = s.querySelector('.dot'); c.setAttribute('cx', e[0]); c.setAttribute('cy', e[1]); s.querySelector('.cur').setAttribute('hidden', ''); }); };
document.addEventListener('pointermove', e => { const s = e.target.closest && e.target.closest('.chart'); if (!s) return tip.hidden || hide(); const b = s.getBoundingClientRect(), v = s.viewBox.baseVal.width / b.width, x = (e.clientX - b.left) * v, p = JSON.parse(s.dataset.pts).reduce((a, q) => Math.abs(q[0] - x) < Math.abs(a[0] - x) ? q : a), c = s.querySelector('.dot'), l = s.querySelector('.cur'); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); l.removeAttribute('hidden'); l.setAttribute('x1', p[0]); l.setAttribute('x2', p[0]); tip.textContent = p[2]; tip.hidden = false; const tx = b.left + p[0] / v; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, tx - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, b.top + p[1] / v - tip.offsetHeight - 14) + 'px'; });
document.addEventListener('scroll', hide, { passive: true });

/* ---------- 今日 ---------- */
const result = d => { const g = guess[d.d]; return d.kind !== 'match' || !g ? '' : `<p><b>${(g === 'w') === d.win ? '予想的中！' : '予想は外れ。'}</b>${g === 'w' ? '汐見の勝ち' : '相手の勝ち'}と予想していました。</p>`; };
const tally = () => { const L = I.days.filter(d => d.kind === 'match' && guess[d.d]), hit = L.filter(d => (guess[d.d] === 'w') === d.win).length; return L.length ? `これまでの予想は${L.length}回中${hit}回的中。` : ''; };
function nextBox() {
  const n = I.next, d = plus(I.last, 1); if (!n) return `<section><h2>明日</h2><p>期の総括と、伝説チームとの特別試合の日です。監督が次の期の方針を発表します。</p></section>`; const me = I.squad.filter(p => p.first).reduce((a, p) => a + p.ovr, 0) / 7, g = guess[d];
  return `<section><h2>明日の相手は${esc(n.short)}</h2><p>${esc(n.name)}は、${esc(n.style)}の${esc(n.boss)}監督が率いるチーム。${esc(n.about)}。</p><p class="soft">先発の総合力は、汐見${me.toFixed(1)}、${esc(n.short)}${n.ovr}。</p><div class="guess" role="group" aria-label="明日の勝敗を予想"><button data-guess="w" aria-pressed="${g === 'w'}">汐見が勝つ</button><button data-guess="l" aria-pressed="${g === 'l'}">${esc(n.short)}が勝つ</button></div><p class="soft">${g ? '予想を受け付けました。更新までは変えられます。' : '勝敗を予想すると、翌日に答え合わせができます。'}${tally()}</p></section>`;
}
async function oshiBox(d) {
  if (!oshi || !person(oshi)) return `<section class="oshi"><h2>推しを選ぶ</h2><p>推しを1人選ぶと、その日の様子がここに届きます。</p><button data-go="team" style="margin-top:10px">選手を見る</button></section>`;
  const P = await load(`players/${oshi}.json`), p = person(oshi), ev = P.ev.filter(e => e[0] === d.d), st = (d.stats || []).find(x => x.p === oshi), i = P.log.findIndex(l => l[1] === d.d), a = P.log[i], b = P.log[i - 1], di = d.diary.find(x => x.p === oshi), ch = a && b ? SK.map((n, k) => [n, a[3 + k] - b[3 + k]]).filter(x => x[1] >= .1).map(x => `${x[0]}+${x[1].toFixed(1)}`) : [];
  const L = [st ? `出場：${st.pt}得点${st.bk ? `、ブロック${st.bk}` : ''}${st.as > 5 ? `、アシスト${st.as}` : ''}${st.dg ? `、好守${st.dg}` : ''}` : a ? d.kind === 'match' ? '試合の出番なし' : '' : 'この日は汐見に所属していません', ch.length ? `成長：${ch.join('、')}` : '', ...ev.map(e => e[2])].filter(Boolean);
  return `<section class="oshi"><h2>推しの${esc(p.name)}</h2><ul>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${di ? `<p style="margin-top:8px">「${esc(di.t)}」</p>` : ''}<button data-go="p/${oshi}" style="margin-top:10px">成長の記録を見る</button></section>`;
}
const flowChart = (d, i) => { let v = 0, a = 0, b = 0; const pts = [[0, 0, '0対0']]; [...d.flow[i]].forEach((c, j) => { +c ? b++ : a++; v = a - b; pts.push([j + 1, v, `${a}対${b}`]); }); return `<div><h3>第${i + 1}セット <span class="num" style="font-size:20px">${d.sets[i].join('–')}</span></h3>${line(pts, { w: 300, h: 130, zero: 1, r: 8, label: `第${i + 1}セットの点差の動き。${d.sets[i].join('対')}` })}</div>`; };
async function today(date) {
  const i = date ? I.days.findIndex(d => d.d === date) : I.days.length - 1; if (i < 0) throw Error(); const x = I.days[i], d = await load(`days/${x.d}.json`), last = i === I.days.length - 1, prev = I.days[i - 1], nx = I.days[i + 1], ob = await oshiBox(d);
  const btn = (z, t, l) => `<button ${z ? `data-go="d/${z.d}"` : 'disabled'} aria-label="${l}">${t}</button>`;
  return `<div class="day">${btn(prev, '←', '前の日')}<b>${md(d.d)}<small>${d.no}日目、${d.kind === 'match' ? `第${d.s}期 ${esc(d.rkn)} 第${d.w}節` : `第${d.s}期の総括`}</small></b>${btn(nx, '→', '次の日')}</div>
  <div class="cols"><div><article class="head"><h2>${esc(d.head)}</h2>${d.kind === 'match' ? `<div class="score"><span>汐見</span><span class="num"><span class="${d.win ? 'w' : ''}">${d.won[0]}</span> – <span class="${d.win ? '' : 'w'}">${d.won[1]}</span></span><span>${esc(d.opp.short)}</span></div>` : ''}<div class="lead">${d.lead.map(t => `<p>${link(t)}</p>`).join('')}${result(d)}</div></article>
  ${d.kind === 'match' ? `<section><h2>試合の流れ</h2><p class="soft" style="margin-bottom:8px">線が0より上なら汐見がリード。触れると、そのときの点数が出ます。</p><div class="flows">${d.flow.map((_, j) => flowChart(d, j)).join('')}</div><details><summary>各セットの最後の4点</summary>${d.live.map((L, j) => `<h3 style="margin-top:8px">第${j + 1}セット</h3><ul class="time">${L.map(l => `<li><span class="num">${l.s.join('–')}</span><span>${l.w ? '相手' : '汐見'}の得点。${esc(l.t)}</span></li>`).join('')}</ul>`).join('')}</details></section>
  <section><h2>選手の成績</h2><div class="scroll"><table><thead><tr><th>選手</th><th>得点</th><th>ブロック</th><th>エース</th><th>好守</th><th>アシスト</th></tr></thead><tbody>${d.stats.map(s => `<tr${s.p === oshi ? ' class="me"' : ''}><td>${nm(s.p) || esc(s.name)}</td>${['pt', 'bk', 'ace', 'dg', 'as'].map(k => `<td class="num">${s[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="soft" style="margin-top:8px">エースはサーブだけで取った点、好守は難しい球を拾った数、アシストは得点につながったトスの数です。</p></section>` : ''}</div>
  <div><section class="say"><p>「${esc(d.coach.say)}」</p><small>${esc(d.coach.name)}監督（${esc(d.coach.n)}）</small></section>${ob}
  <section><h2>監督の決断</h2>${d.decide.length ? `<ul class="rows">${d.decide.map(c => `<li><h3>${link(c.h)}</h3>${c.t ? `<p>${esc(c.t)}</p>` : ''}<p class="why"><b>理由</b>　${esc(c.why)}</p></li>`).join('')}</ul>` : '<p>この日は大きな決断はなく、いつもどおりの準備で臨みました。</p>'}</section>
  ${d.diary.length ? `<section><h2>選手の日記</h2><ul class="diary">${d.diary.map(x => `<li><p>${esc(x.t)}</p><p class="soft">${nm(x.p) || esc(x.name)}</p></li>`).join('')}</ul></section>` : ''}
  ${d.growth.length ? `<section><h2>よく伸びた選手</h2><table><tbody>${d.growth.slice(0, 3).map(g => `<tr><td>${nm(g.p)}</td><td>${SK[SID[g.k]]}</td><td class="num">${g.v}</td><td class="num up">+${g.g.toFixed(1)}</td></tr>`).join('')}</tbody></table></section>` : ''}
  ${last ? nextBox() : ''}${d.news.length ? `<section><h2>ほかの話題</h2><ul class="rows">${d.news.map(t => `<li><p>${link(t)}</p></li>`).join('')}</ul></section>` : ''}</div></div>`;
}

/* ---------- 選手 ---------- */
const star = p => `<button class="star" data-oshi="${p.id}" aria-pressed="${oshi === p.id}" aria-label="${esc(p.name)}を推しにする">${oshi === p.id ? '★' : '☆'}</button>`;
async function team() {
  const L = await Promise.all(I.squad.map(async p => { const P = await load(`players/${p.id}.json`), a = P.log[Math.max(0, P.log.length - 8)]; return { p, up: P.log.length > 1 ? p.ovr - a[2] : 0 }; }));
  const card = ({ p, up }) => `<div class="card"><div><h3>${nm(p.id)}</h3><p class="soft">${RN[p.role]}、${p.h}cm${p.cap ? '、キャプテン' : ''}${p.out ? `、${{ hurt: 'けがで離脱中', camp: '合宿中', teach: '伝授で離脱中' }[p.out]}` : ''}</p></div><div class="num">${Math.round(p.ovr)}${up >= .1 ? `<small class="up">+${up.toFixed(1)}</small>` : ''}</div>${star(p)}</div>`;
  return `<section><h2>先発の7人</h2><p class="soft" style="margin-bottom:10px">右の数字は総合力。小さい数字は、この7日間の伸びです。☆を押すと推しになります。</p><div class="cards">${L.filter(x => x.p.first).map(card).join('')}</div></section><section><h2>控え</h2><div class="cards">${L.filter(x => !x.p.first).map(card).join('')}</div></section>${I.gone.length ? `<section><h2>汐見を巣立った選手</h2><div class="scroll"><table><thead><tr><th>選手</th><th class="l">役割</th><th class="l">今の所属</th><th>在籍</th></tr></thead><tbody>${I.gone.map(p => `<tr><td>${nm(p.id)}</td><td class="l">${RN[p.role]}</td><td class="l">${esc(p.now || '退団')}</td><td>${p.from}〜${p.to}日目</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
}
async function player(id) {
  const p = person(id), P = await load(`players/${id}.json`), now = !!p.sk, L = P.log, g = skill, title = ['総合力', ...SK][g], pts = L.map(l => [l[0], l[2 + g], `${sd(l[1])}　${title} ${l[2 + g]}`]), mid = L[Math.floor(L.length / 2)], xs = L.length > 2 ? [[L[0][0], sd(L[0][1])], [mid[0], sd(mid[1])], [L[L.length - 1][0], sd(L[L.length - 1][1])]] : L.map(l => [l[0], sd(l[1])]), a = L[0], z = L[L.length - 1];
  return `<div><button data-go="team">← 選手一覧</button></div><section><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><h2 style="font-size:28px;margin:0">${esc(P.name)}</h2>${now ? star(p) : ''}</div><p>${RN[P.role]}${now ? `、${p.h}cm、${esc(p.grow)}、誕生日${+p.bd.slice(0, 2)}月${+p.bd.slice(3)}日` : `。${p.to}日目に汐見を離れました${p.now ? `（今は${esc(p.now)}）` : ''}`}</p>${now ? `<ul style="margin-top:8px">${p.tr.map(t => `<li><span class="tag">${esc(t)}</span>${esc(I.trait[t])}</li>`).join('')}</ul>` : ''}</section>
  <div class="cols"><div><section><h2>成長の記録</h2><div class="seg" role="group" aria-label="見る能力">${['総合力', ...SK].map((n, i) => `<button data-skill="${i}" aria-pressed="${i === g}">${n}</button>`).join('')}</div>${L.length > 1 ? line(pts, { x: xs, label: `${title}の移り変わり。${a[2 + g]}から${z[2 + g]}` }) : '<p>グラフは、2日分の記録がたまると表示されます。</p>'}<p class="soft">${sd(a[1])}の${a[2 + g]}から、${sd(z[1])}の${z[2 + g]}へ。${now ? `成長の上限は総合${p.pot}${p.lb ? `（限界突破${p.lb}回）` : ''}。` : ''}</p>
  <details><summary>能力の表</summary><table><thead><tr><th>能力</th><th>${sd(a[1])}</th><th>${sd(z[1])}</th><th>差</th></tr></thead><tbody>${['総合力', ...SK].map((n, i) => { const v = z[2 + i] - a[2 + i]; return `<tr><td>${n}</td><td class="num">${a[2 + i]}</td><td class="num">${z[2 + i]}</td><td class="num">${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}</td></tr>`; }).join('')}</tbody></table></details></section>
  ${now && p.car ? `<section><h2>汐見での通算</h2><dl class="facts">${[['試合', 'm'], ['得点', 'pt'], ['ブロック', 'bk'], ['エース', 'ace'], ['好守', 'dg'], ['アシスト', 'as'], ['MVP', 'mvp']].map(([n, k]) => `<div><dt>${n}</dt><dd class="num">${p.car[k]}</dd></div>`).join('')}</dl></section>` : ''}</div>
  <div><section><h2>これまでの歩み</h2>${P.ev.length ? `<ul class="time">${P.ev.slice(-60).reverse().map(e => `<li><span class="num">${sd(e[0])}</span><span>${esc(e[2])}</span></li>`).join('')}</ul>` : '<p>まだ出来事はありません。</p>'}</section></div></div>`;
}

/* ---------- 監督・順位・歴史 ---------- */
function coach() {
  const c = I.coach, P = I.pol, t = c.trust, L = I.leagues.slice().reverse();
  return `<div class="cols"><div><section><h2>${esc(c.name)}監督</h2><p><span class="tag">${esc(c.n)}</span>${esc(c.d)}。${c.from > 1 ? `第${c.from}期に就任。` : 'クラブの初代監督。'}</p><h3 style="margin-top:18px">ファンとクラブからの信頼　<span class="num" style="font-size:24px">${t}</span></h3><div class="bar" role="img" aria-label="信頼 ${t}（最大100）"><i style="width:${t}%"></i></div><p class="soft">期の順位と、目標を果たせたかで変わります。15以下になると退任です。</p></section>
  <section class="say"><h2>第${P.s}期の方針「${esc(P.n)}」</h2><p style="font-size:16px">${esc(P.d)}。</p><small>選んだ理由：${esc(P.why)}。目標は${esc(P.goalText)}。</small></section>
  <section><h2>チームの台所</h2><dl class="facts"><div><dt>資金</dt><dd class="num">${I.pt}</dd></div><div><dt>年俸の合計</dt><dd class="num">${I.pay[0]}</dd></div><div><dt>年俸の枠</dt><dd class="num">${I.pay[1]}</dd></div></dl></section></div>
  <div><section><h2>方針と結果</h2>${L.length ? `<ul class="rows">${L.slice(0, 20).map(x => `<li><h3>第${x.s}期「${esc(x.pol)}」</h3><p>${esc(x.rkn)}で${x.rank}位（${x.w}勝${7 - x.w}敗）${x.mv > 0 ? '、昇格' : x.mv < 0 ? '、降格' : ''}。目標は${x.ok ? '達成' : '未達成'}。</p></li>`).join('')}</ul>` : '<p>最初の期が終わると、方針と結果がここに並びます。</p>'}</section>${I.coaches.length ? `<section><h2>歴代の監督</h2><ul class="rows">${I.coaches.slice().reverse().map(x => `<li><h3>${esc(x.name)}（${esc(x.n)}）</h3><p>第${x.from}〜${x.to}期</p></li>`).join('')}</ul></section>` : ''}</div></div>`;
}
function league() {
  const L = I.leagues, M = I.days.slice().reverse(), pts = [...L.map(x => [x.s, x.rk, `第${x.s}期　${x.rkn}　${x.rank}位`]), [I.s, I.rk, `第${I.s}期　${I.rkn}　進行中`]];
  return `<div class="cols"><div><section><h2>${esc(I.rkn)}の順位</h2><div class="scroll"><table><thead><tr><th>順位</th><th class="l">チーム</th><th>勝</th><th>敗</th><th>セット差</th></tr></thead><tbody>${I.table.map((t, i) => `<tr${t.me ? ' class="me"' : ''}><td class="num">${i + 1}</td><td class="l wrap">${esc(t.name)}</td><td class="num">${t.w}</td><td class="num">${t.l}</td><td class="num">${t.s > 0 ? '+' : t.s < 0 ? '−' : ''}${Math.abs(t.s)}</td></tr>`).join('')}</tbody></table></div><p class="soft" style="margin-top:8px">2位以内で昇格、${I.rk > 1 ? '7位以下で降格。' : '一番下のリーグなので降格はありません。'}特色は「${esc(I.theme[0])}」。</p></section>
  <section><h2>クラブの歩み</h2>${L.length ? line(pts, { x: [[pts[0][0], `第${pts[0][0]}期`], [I.s, `第${I.s}期`]], label: `リーグの段階の移り変わり。今は${I.rkn}` }) + '<p class="soft">縦はリーグの段階。1が市民リーグで、上へ行くほど強い相手が待っています。</p>' : '<p>最初の期が終わると、昇格と降格の歩みがグラフになります。</p>'}<dl class="facts" style="margin-top:14px"><div><dt>通算</dt><dd class="num">${I.total[0]}勝${I.total[1]}敗</dd></div>${[['1試合最多得点', 'pt'], ['最多ブロック', 'bk'], ['最多エース', 'ace']].filter(x => I.best[x[1]]).map(([n, k]) => `<div><dt>${n}</dt><dd class="num">${I.best[k].v}</dd><p class="soft">${esc(I.best[k].name)}</p></div>`).join('')}</dl></section></div>
  <div><section><h2>これまでの日報</h2><ul class="rows">${M.slice(0, 40).map(d => `<li><p class="soft">${md(d.d)}${d.opp ? `　${esc(d.opp)}戦 ${d.won.join('–')}` : ''}</p><h3><button class="name" data-go="d/${d.d}">${esc(d.head)}</button></h3></li>`).join('')}</ul></section></div></div>`;
}

/* ---------- 切り替え ---------- */
const TAB = [['', '日報'], ['team', '選手'], ['coach', '監督'], ['league', 'リーグ']];
async function show(keep) {
  const [k, a] = decodeURIComponent(location.hash.slice(1)).split('/'), tab = k === 'd' ? '' : k === 'p' ? 'team' : k || ''; tip.hidden = true;
  $('#nav').innerHTML = TAB.map(([id, n]) => `<button data-go="${id}" ${id === tab ? 'aria-current="page"' : ''}>${n}</button>`).join('');
  let h; try { h = await ({ d: () => today(a), team, p: () => player(a), coach, league }[k] || (() => today()))(); } catch (e) { h = '<p>この記録は見つかりませんでした。上の「日報」から、最新のページに戻れます。</p>'; }
  $('#main').innerHTML = h; if (!keep) scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.go !== undefined) { if (location.hash.slice(1) === s.go) show(); else location.hash = s.go; }
  else if (s.oshi) { oshi = oshi === s.oshi ? '' : s.oshi; store.set('oshi', oshi); show(true).then(() => { const q = document.querySelector(`[data-oshi="${s.oshi}"]`); if (q) q.focus(); }); }
  else if (s.guess) { guess[plus(I.last, 1)] = s.guess; store.set('guess', guess); show(true).then(() => $(`[data-guess="${s.guess}"]`).focus()); }
  else if (s.skill) { skill = +s.skill; show(true).then(() => $(`[data-skill="${s.skill}"]`).focus()); }
});
addEventListener('hashchange', () => show());
load('index.json').then(x => { I = x; if (oshi && !person(oshi)) oshi = ''; $('#top').innerHTML = `<h1>汐見ウェーブス日報</h1><p>第${I.s}期 ${esc(I.rkn)}　${I.no}日目　${md(I.last)}更新</p>`; return show(); }).catch(() => { $('#main').innerHTML = '<p>データを読み込めませんでした。少し待ってから、ページを開き直してください。</p>'; });
