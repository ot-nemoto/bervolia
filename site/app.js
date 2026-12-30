// ファン向けの表示。data/ のJSONを読むだけで、表示の設定と観戦した試合は、この端末だけに保存する。
const FN = { S: 'セッター', OH: 'アウトサイドヒッター', MB: 'ミドルブロッカー', OP: 'オポジット', L: 'リベロ' }, RO = Object.keys(FN), SK = ['スパイク', 'ブロック', 'サーブ', 'レシーブ', 'トス', 'スタミナ', 'ジャンプ'], SID = { atk: 0, blk: 1, srv: 2, rec: 3, set: 4, sta: 5, jmp: 6 };
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get: (k, z) => { try { return JSON.parse(localStorage.getItem('shiomi-daily-' + k)) ?? z; } catch (e) { return z; } }, set: (k, v) => { try { localStorage.setItem('shiomi-daily-' + k, JSON.stringify(v)); } catch (e) { } } };
// aid: けが中の選手の名前の横に付ける「怪我」の印。今の状態なので、記事や過去の日には出さない。hurtBox: けがの名前と、復帰までのゲージ
// gauge: 1マスが1試合(試合は1日1つなので、1日でもある)。休んだ分を塗る
const gauge = (left, of) => `<span class="hz" role="img" aria-label="休む${of}試合のうち、${of - left}試合が終わり">${Array.from({ length: of }, (_, i) => `<u${i < of - left ? ' class="d"' : ''}></u>`).join('')}</span>`;
// flag: 外国籍の選手の国旗(flag.js)
const flag = p => FLAG[p.nat] ? `<svg class="flag" viewBox="0 0 30 20" role="img" aria-label="${esc(p.nat)}"><title>${esc(p.nat)}</title>${FLAG[p.nat]}</svg>` : '';
const aid = p => p.hurt ? '<span class="kg">怪我</span>' : '', hurtBox = ({ hurt: h }) => h && h.left ? `<span class="hx">${h.name ? `<b>${esc(h.name)}</b>` : ''}${gauge(h.left, h.of || h.left)}</span>` : '';
const memo = {}, load = f => memo[f] = memo[f] || fetch('data/' + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete memo[f]; throw e; });
let I, LG, ALL = new Map(), view = store.get('view', { m: 'sk', k: 'h', team: '', role: '' });
const T = i => LG.teams[i], chip = i => `<i class="chip" style="background:${T(i).col}"></i>`, tm = i => `<button class="name" data-go="t/${i}">${chip(i)}${esc(T(i).short)}</button>`;
const person = id => ALL.get(id), nm = id => { const p = person(id); return p ? `<button class="name" data-go="p/${id}">${esc(p.name)}</button>` : ''; };
const link = t => { const hit = [...ALL.values()].filter(p => t.includes(p.name)); return hit.reduce((a, p) => a.replace(esc(p.name), `<button class="name" data-go="p/${p.id}">${esc(p.name)}</button>`), esc(t)); };

// 選手の絵。b: ひざ上 / f: 顔。名前で探し、絵のない選手は影の形にする。名前がすぐ横にあるので、読み上げには出さない
const SHADE = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="19"/><path d="M12 100c2-26 18-36 38-36s36 10 38 36z"/></svg>', pic = (p, k) => { const n = ART[p.name.replace(' ', '')]; return n ? `<img src="art/${n}-${k}.webp" alt="" loading="lazy">` : SHADE; };
// 絵のある選手は、押すと大きな絵が開く
const zoom = (p, c, st, h) => ART[p.name.replace(' ', '')] ? `<button class="${c}" style="${st}" data-art="${p.id}" aria-label="${esc(p.name)}の絵を大きく見る">${h}</button>` : `<span class="${c}" style="${st}">${h}</span>`, bg = p => `background-image:url(art/bg${p.club}.webp)`;
// 調子。p.cd: [値, 型, 型の説明, 周期, 振れ幅, 今日の位置]。付け始める前のデータでは null
const CN = ['絶好調', '好調', '普通', '不調', '絶不調'], lv = v => v >= 7 ? 0 : v >= 3 ? 1 : v > -3 ? 2 : v > -7 ? 3 : 4, cm = k => `<svg class="cm c${k}" viewBox="0 0 24 24" role="img" aria-label="${CN[k]}"><circle cx="12" cy="12" r="11"/><path transform="rotate(${k * 45} 12 12)" d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/></svg>`;
// k: 顔に付ける調子の矢印(省略時は付けない。古い日のページで、今の調子を見せないため)
const face = (p, k) => p && T(p.club) ? (h => k === undefined ? h : `<span class="fc">${h}${cm(k)}</span>`)(zoom(p, 'face', `--t:${T(p.club).col}`, pic(p, 'f'))) : '', mark = p => p && p.cd ? lv(p.cd[0]) : undefined, poster = p => zoom(p, 'poster', bg(p), pic(p, 'b'));
// 監督の絵(art/c0〜c7)。番号はチームの番号と同じ
const cpic = (t, k) => `<img src="art/c${t.id}-${k}.webp" alt="" loading="lazy">`, cbtn = (t, c, k, st) => `<button class="${c}" style="${st}" data-boss="${t.id}" aria-label="${esc(t.boss)}監督の絵を大きく見る">${cpic(t, k)}</button>`, cface = t => cbtn(t, 'face', 'f', `--t:${t.col}`), cposter = t => cbtn(t, 'poster', 'b', bg({ club: t.id }));
const big = $('#big'), openBig = (n, st, h) => { big.setAttribute('aria-label', `${n}の絵`); big.innerHTML = `<div class="poster" style="${st}">${h}</div><button data-close="1" aria-label="閉じる">×</button>`; big.showModal(); }, openArt = p => openBig(p.name, bg(p), pic(p, 'b')), openBoss = t => openBig(`${t.boss}監督`, bg({ club: t.id }), cpic(t, 'b'));

/* ---------- 特性 ---------- */
// バッジ。能力の名前や数の桁が違っても、大きさは同じ
const bd = ([k, n]) => `<span class="bd"><i>${SK[SID[k]]}</i><b>+${n}</b></span>`, bds = p => (p.bg || []).slice().sort((a, b) => b[1] - a[1]), swapped = o => o === false ? '<small>いまの4つを超えず、見送り</small>' : o ? `<small>${SK[SID[o[0]]]}+${o[1]}と入れ替え</small>` : '';
const abilities = p => { const L = bds(p), max = Math.max(110, ...p.sk); return `<section><h2>特性</h2><ul class="slots">${[0, 1, 2, 3].map(i => `<li>${L[i] ? bd(L[i]) : '<span class="bd none">空き</span>'}</li>`).join('')}</ul></section>
  <section><h2>ステータス</h2><ul class="ab">${SK.map((n, i) => { const v = L.reduce((a, [k, x]) => a + (SID[k] === i ? x : 0), 0), base = Math.round(p.sk[i]) - v; return `<li><span>${n}</span><i><u style="width:${base / max * 100}%"></u>${v ? `<b style="width:${v / max * 100}%"></b>` : ''}</i><span class="num">${base}</span><span class="num add">${v ? `+${v}` : ''}</span></li>`; }).join('')}</ul></section>`; };
// 調子の波。過去14日・今日・これから15日の30日分。波は決まった形なので、記録がない日も、これからの日も描ける。biorhythm(p, n): 今日から n 日後の値
const biorhythm = (p, n) => p.cd[4] * Math.sin(2 * Math.PI * (p.cd[5] + n / p.cd[3]));
const wavy = (p, W, H) => { if (!p.cd) return ''; const A = -14, B = 15, v = n => Math.round(biorhythm(p, n) * 10) / 10, up = v(0) - v(-1), k = lv(p.cd[0]), L = 22, M = Math.max(9, p.cd[4]), X = n => +(L + (W - L - 6) * (n - A) / (B - A)).toFixed(1), Y = a => +(16 + (H - 36) * (1 - a / M) / 2).toFixed(1), day = n => n ? `${Math.abs(n)}日${n < 0 ? '前' : '後'}` : '今日', N = Array.from({ length: B - A + 1 }, (_, i) => A + i), path = (a, b) => 'M' + Array.from({ length: (b - a) * 4 + 1 }, (_, i) => a + i / 4).map(n => `${X(n)} ${Y(biorhythm(p, n))}`).join('L'); // 線は、1日を4つに分けて角をなくす
  return `<div class="md"><p class="mo">${cm(k)}<b>${CN[k]}</b><span class="soft">${up > .2 ? '上向き' : up < -.2 ? '下向き' : '横ばい'}</span></p><svg class="chart bio" viewBox="0 0 ${W} ${H}" role="img" aria-label="調子の波。今日は${CN[k]}。${[5, 10, 15].map(n => `${day(n)}は${CN[lv(v(n))]}`).join('、')}の見込み" data-now="${-A}" data-pts="${esc(JSON.stringify(N.map(n => [X(n), Y(v(n)), `${day(n)}　${CN[n ? lv(v(n)) : k]}`])))}"><rect class="next" x="${X(0)}" y="14" width="${X(B) - X(0)}" height="${H - 32}"/>${[[7, 0], [0, 2], [-7, 4]].map(([a, c]) => `<line class="grid" x1="${L}" x2="${W - 6}" y1="${Y(a)}" y2="${Y(a)}"/><svg x="0" y="${Y(a) - 8}" width="16" height="16" viewBox="0 0 24 24" class="cm c${c}"><circle cx="12" cy="12" r="11"/><path transform="rotate(${c * 45} 12 12)" d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/></svg>`).join('')}<line class="today" x1="${X(0)}" x2="${X(0)}" y1="14" y2="${H - 18}"/><text class="now" x="${X(0)}" y="10" text-anchor="middle">今日</text><path class="ln" d="${path(A, 0)}"/><path class="ln dash" d="${path(0, B)}"/><line class="cur" y1="14" y2="${H - 18}" hidden/><text x="${L}" y="${H - 4}">${day(A)}</text><text x="${W - 6}" y="${H - 4}" text-anchor="end">${day(B)}</text><circle class="dot" r="4.5" cx="${X(0)}" cy="${Y(v(0))}"/></svg><p class="soft ty"><span class="tag">${esc(p.cd[1])}</span>およそ${p.cd[3]}日で1回り</p></div>`; };
// 体力。p.hp: 次の試合の前の体力(%)。記録(log)の11個目と12個目に、その日の試合の前の体力と、試合で減った分が入っている
const DROP = 30, energy = (p, log, W, H) => { if (p.hp === undefined) return ''; const dn = Math.round((100 - p.hp) / 100 * DROP), D = log.filter(l => l[10] != null).slice(-14), n = D.length, L = 34, w = Math.min(40, (W - L) / n), y = v => 6 + (H - 26) * (1 - v / 100), tag = d => w * n > 230 ? turn(d) : `第${round(d)[1]}節`; // 棒が少ない間は、両はしの文字が重なるので、節だけにする
  return `<div class="en"><p class="hpm"><span>体力</span><i class="hp"><b style="width:${p.hp}%"></b></i><b class="num">${p.hp}%</b></p>${dn ? `<p class="soft">次の試合に出ると、疲れで能力が${dn}下がります。</p>` : ''}
  ${n ? `<svg class="hpc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${D.map(l => `${turn(l[0])}は${l[10]}%${l[11] ? `から${l[11]}%減る` : 'で休み'}`).join('、')}">${[100, 50, 0].map(v => `<line class="grid" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}${D.map((l, i) => { const a = l[10], u = l[11], X = L + 1 + w * i, B = w - 3; return `${u ? `<rect class="use" x="${X}" width="${B}" y="${y(a)}" height="${y(a - u) - y(a)}"/>` : ''}<rect class="left" x="${X}" width="${B}" y="${y(a - u)}" height="${y(0) - y(a - u)}"/>${u ? '' : `<text x="${X + B / 2}" y="${a > 20 ? y(a) + 15 : y(a) - 4}" text-anchor="middle"${a > 20 ? ' class="off"' : ''}>休</text>`}`; }).join('')}<text x="${L + 1}" y="${H - 4}">${tag(D[0][0])}</text>${w * n > 76 ? `<text x="${L + w * n - 2}" y="${H - 4}" text-anchor="end">${tag(D[n - 1][0])}</text>` : ''}</svg><p class="soft lg"><i class="use"></i>試合で使った分<i class="left"></i>残った分</p>` : '<p class="soft">日ごとのグラフは、次の更新の日から始まります。</p>'}</div>`; };
const wakeRows = L => `<ul class="wake">${L.map(x => { const p = ALL.get(x.p); return `<li>${face(p)}<div>${nm(x.p) || esc(x.name)}<small>${esc(T(x.club).short)}${p && p.role ? `、${p.role}` : ''}</small></div><div class="got">${bd(x.t)}${swapped(x.off)}</div></li>`; }).join('')}</ul>`;
const wakeBox = (d, id) => { const L = (d.wake || []).filter(x => x.club === id); return L.length ? `<section><h2>目覚めた選手</h2>${wakeRows(L)}</section>` : ''; };

// 新しくついた個性。d.gift がない日(足す前の日報)では、何も出さない
const giftRows = L => `<ul class="wake">${L.map(x => { const p = ALL.get(x.p); return `<li>${face(p)}<div>${nm(x.p) || esc(x.name)}<small>${esc(T(x.club).short)}${p && p.role ? `、${p.role}` : ''}</small><small>${esc(I.trait[x.t] || '')}</small></div><div class="got"><span class="tag">${esc(x.t)}</span></div></li>`; }).join('')}</ul>`;
const giftBox = (d, id) => { const L = (d.gift || []).filter(x => x.club === id); return L.length ? `<section><h2>新しい個性</h2>${giftRows(L)}</section>` : ''; };

/* ---------- グラフ ---------- */
function line(pts, o) { // pts: [横の値, 縦の値, 吹き出し]。1系列の折れ線
  const W = o.w || Math.min(600, innerWidth - 32), H = o.h || 220, L = 34, B = o.x ? 24 : 8, T = 12, Rr = o.r || 14, xs = pts.map(p => p[0]), lo0 = Math.min(...pts.map(p => p[1]), o.zero ? 0 : 1e9), hi0 = Math.max(...pts.map(p => p[1]), o.zero ? 0 : -1e9), step = [1, 2, 5, 10, 20, 50, 100].find(s => (hi0 - lo0) / s <= 4) || 200, lo = Math.floor(lo0 / step) * step, hi = Math.max(lo + step, Math.ceil(hi0 / step) * step);
  const x = v => L + (W - L - Rr) * (xs.length > 1 ? (v - xs[0]) / (xs[xs.length - 1] - xs[0]) : .5), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), g = []; for (let v = lo; v <= hi; v += step) g.push(`<line class="grid" x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" ${v === 0 && o.zero ? 'style="stroke:var(--soft)"' : ''}/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${o.zero && v > 0 ? '+' : ''}${v}</text>`);
  const e = pts[pts.length - 1], P = pts.map(p => [Math.round(x(p[0]) * 10) / 10, Math.round(y(p[1]) * 10) / 10, p[2]]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}" data-pts="${esc(JSON.stringify(P))}">${g.join('')}${(o.x || []).map(([v, t], i, a) => `<text x="${x(v)}" y="${H - 6}" text-anchor="${a.length < 2 ? 'middle' : i ? i === a.length - 1 ? 'end' : 'middle' : 'start'}">${t}</text>`).join('')}<path class="ln" d="M${P.map(p => p[0] + ' ' + p[1]).join('L')}"/><line class="cur" y1="${T}" y2="${H - B}" hidden/><circle class="dot" r="4.5" cx="${x(e[0])}" cy="${y(e[1])}"/></svg>`;
}
const tip = $('#tip'), hide = () => { tip.hidden = true; document.querySelectorAll('.chart').forEach(s => { const P = JSON.parse(s.dataset.pts), e = P[s.dataset.now ?? P.length - 1], c = s.querySelector('.dot'); c.setAttribute('cx', e[0]); c.setAttribute('cy', e[1]); s.querySelector('.cur').setAttribute('hidden', ''); }); };
// 個性の説明。札の下に出し、下に入らなければ上に出す
const tell = b => { tip.textContent = b.dataset.tip; tip.hidden = false; tip.style.left = 0; const r = b.getBoundingClientRect(), h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - tip.offsetWidth - 8, r.left)) + 'px'; tip.style.top = (r.bottom + 8 + h > innerHeight ? r.top - h - 8 : r.bottom + 8) + 'px'; }, told = e => e.target.closest && e.target.closest('[data-tip]');
document.addEventListener('click', e => { const b = told(e); if (b) tell(b); });
document.addEventListener('pointerdown', e => { if (!tip.hidden && !told(e)) hide(); });
document.addEventListener('focusin', e => { const b = told(e); if (b) requestAnimationFrame(() => requestAnimationFrame(() => { if (document.activeElement === b) tell(b); })); }); // 画面が動いて消えたあとに出す
document.addEventListener('focusout', e => { if (told(e)) hide(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !tip.hidden) hide(); });
document.addEventListener('pointermove', e => { const n = told(e); if (n) return tell(n); const s = e.target.closest && e.target.closest('.chart'); if (!s) return tip.hidden || hide(); const b = s.getBoundingClientRect(), v = s.viewBox.baseVal.width / b.width, x = (e.clientX - b.left) * v, p = JSON.parse(s.dataset.pts).reduce((a, q) => Math.abs(q[0] - x) < Math.abs(a[0] - x) ? q : a), c = s.querySelector('.dot'), l = s.querySelector('.cur'); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); l.removeAttribute('hidden'); l.setAttribute('x1', p[0]); l.setAttribute('x2', p[0]); tip.textContent = p[2]; tip.hidden = false; const tx = b.left + p[0] / v; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, tx - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, b.top + p[1] / v - tip.offsetHeight - 14) + 'px'; });
document.addEventListener('scroll', hide, { passive: true });

// 日付の下に出す、シリーズと節。1周は7試合
const when = d => `第${d.s}シリーズ 第${d.w}節${d.fin ? '（最終節）' : ''}`;

/* ---------- 今日 ---------- */
const flowChart = (d, i) => { let v = 0, a = 0, b = 0; const pts = [[0, 0, '0対0']]; [...d.flow[i]].forEach((c, j) => { +c ? b++ : a++; v = a - b; pts.push([j + 1, v, `${a}対${b}`]); }); return `<div><h3>第${i + 1}セット <span class="num" style="font-size:20px">${d.sets[i].join('–')}</span></h3>${line(pts, { w: 300, h: 130, zero: 1, r: 8, label: `第${i + 1}セットの点差の動き。${d.sets[i].join('対')}` })}</div>`; };
// 画面に日付は出さない(開発は1日に4回進み、本当の日付と合わないため)。いつのことかは、シリーズと節で表す
// round: 通算の n 日目がどの節か。1シリーズは28節で、休みの日はない。nth: データの日付が通算の何日目か。1日に1つずつ進むので、最新の日との差で分かる
const round = n => [Math.ceil(n / 28), (n - 1) % 28 + 1], turn = n => `第${round(n)[0]}シリーズ 第${round(n)[1]}節`;
const nth = d => I.no - Math.round((Date.parse(I.last) - Date.parse(d)) / 864e5);
const latest = () => load(`days/${I.last}.json`), dayHead = d => `<div class="day"><b>${when(d)}</b></div>`;
// チームごとの1日
async function teamDay(id) {
  id = +id || 0; const d = await latest(), c = d.clubs && d.clubs[id], t = T(id);
  const top = `<div><button data-go="t/${id}">← ${esc(t.name)}</button></div>${dayHead(d)}`;
  if (!c) return `${top}<section><h2>${esc(t.name)}</h2><p>この日の詳しい記録はありません。次の更新の日から始まります。</p></section>`;
  const g = d.games[c.g], me = g && g.a === id ? 0 : 1, turn = L => me ? [L[1], L[0]] : L, won = g && turn(g.won), foe = g && (me ? g.a : g.b), view = g && { sets: g.sets.map(turn), flow: d.flows[c.g].map(f => me ? f.replace(/./g, z => 1 - z) : f) };
  return `${top}<div class="cols"><div><article class="head"><h2>${esc(c.head)}</h2>${g ? `<div class="score"><span>${esc(t.short)}</span><span class="num"><span class="${won[0] > won[1] ? 'w' : ''}">${won[0]}</span> – <span class="${won[0] > won[1] ? '' : 'w'}">${won[1]}</span></span><span>${esc(T(foe).short)}</span></div>${canWatch(d) ? `<div class="watch" style="margin-bottom:12px">${watchBtn(d, c.g)}</div>` : ''}` : ''}<div class="lead">${c.lead.map(t => `<p>${link(t)}</p>`).join('')}</div></article>
  ${g ? `<section><h2>試合の流れ</h2><p class="soft" style="margin-bottom:8px">線が0より上なら${esc(t.short)}がリード。触れると、そのときの点数が出ます。</p><div class="flows">${view.flow.map((_, j) => flowChart(view, j)).join('')}</div></section>
  <section><h2>選手の成績</h2><div class="scroll"><table><thead><tr><th>選手</th><th>得点</th><th>ブロック</th><th>エース</th><th>好守</th><th>アシスト</th></tr></thead><tbody>${g.st[me].map(s => `<tr><td>${nm(s[0]) || '退団した選手'}</td>${[1, 3, 4, 5, 6].map(k => `<td class="num">${s[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="soft" style="margin-top:8px">エースはサーブだけで取った点、好守は難しい球を拾った数、アシストは得点につながったトスの数です。</p></section>` : ''}</div>
  <div>${c.say ? `<section class="say"><div class="sb">${cface(t)}<div><p>「${esc(c.say)}」</p><small>${esc(c.boss)}監督</small></div></div><button data-go="t/${id}" class="plain">チームのページを見る</button></section>` : ''}
  ${c.diary.length ? `<section><h2>選手の日記</h2><ul class="diary">${c.diary.map(x => `<li><p>${esc(x.t)}</p><p class="soft">${nm(x.p) || esc(x.name)}</p></li>`).join('')}</ul></section>` : ''}
  ${wakeBox(d, id)}${giftBox(d, id)}</div></div>`;
}
/* ---------- 選手 ---------- */
const form = t => t.form.slice(-7).map(f => `<span class="${f[1] > f[2] ? 'o' : 'x'}">${f[1] > f[2] ? '○' : '●'}</span>`).join('') || '−';
// 先発とポジションは、一番新しい試合のもの
const played = () => LG.w ? '今日' : '前の試合';
const PW = SK, pwRank = (i, k) => 1 + LG.teams.filter(t => t.pw[k] > T(i).pw[k]).length;
function teams() {
  return `<section><h2>8チームの顔ぶれ</h2><p class="soft" style="margin-bottom:10px">チーム名を押すと、選手全員と試合結果を見られます。</p><div class="tiles">${LG.teams.slice().sort((a, b) => a.rank - b.rank).map(t => { const best = PW.map((n, k) => [n, pwRank(t.id, k)]).sort((a, b) => a[1] - b[1]), ace = t.players.filter(p => p.st && p.st[1]).sort((a, b) => b.st[1] - a.st[1])[0]; return `<article class="tile" style="--t:${t.col}"><h3 style="font-size:19px"><button class="name" data-go="t/${t.id}">${esc(t.name)}</button></h3><p><b>${t.rank}位</b>　${t.w}勝${t.l}敗　先発の平均身長${tall(t)}cm</p><p class="bo">${cface(t)}${esc(t.boss)}監督</p><p class="soft">得意は${best[0][0]}（リーグ${best[0][1]}位）、課題は${best[best.length - 1][0]}（${best[best.length - 1][1]}位）。${ace ? `このシリーズの得点が一番多いのは${nm(ace.id)}（${ace.st[1]}点）。` : ''}</p></article>`; }).join('')}</div></section>`;
}
// 優勝した回数と、試合結果を1周ずつに分けたもの(新しい周が先)
const cups = n => I.leagues.filter(l => l.champ === n).length, laps = L => Array.from({ length: Math.ceil(L.length / 7) }, (_, i) => ({ n: i + 1, L: L.slice(i * 7, i * 7 + 7) })).reverse();
// 顔ぶれは一番新しい試合のもの。試合のあとにけがをした選手も、出た欄に残す。前からのけがで休んだ選手は、ベンチ外の一番下(並びは src/league.js の at)
function teamPage(id) {
  const t = T(+id), L = t.players;
  const card = p => `<div class="card pc${p.hurt ? ' ht' : ''}"><div class="fr">${p.role ? `<b class="ps">${p.role}</b>` : ''}${face(ALL.get(p.id), mark(p))}</div><div><h3>${nm(p.id)}${flag(p)}${aid(p)}</h3><p class="soft">${[...(p.cd ? [`<b class="t${mark(p)}">${CN[mark(p)]}</b>`] : []), ...p.tr.map(esc)].join('、')}</p>${p.hp === undefined ? '' : `<p class="hpm"><span>体力</span><i class="hp"><b style="width:${p.hp}%"></b></i><b class="num">${p.hp}%</b></p>`}${hurtBox(p)}</div><div class="num">${p.h}<small>cm</small></div></div>`;
  const group = (n, P, note) => { return P.length ? `<section><h2>${n}</h2>${note ? `<p class="soft" style="margin-bottom:10px">${note}</p>` : ''}<div class="cards">${P.map(card).join('')}</div></section>` : ''; };
  return `<div><button data-go="teams">← チーム一覧</button></div><section class="th">${cposter(t)}<div><h2>${chip(t.id)}${esc(t.name)}</h2><p><b>${t.rank}位</b>　${t.w}勝${t.l}敗${cups(t.name) ? `　優勝${cups(t.name)}回` : ''}　最近の試合 ${form(t)}</p><p style="margin-top:6px">${esc(t.boss)}監督</p><p style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px"><button data-go="s/${t.id}">今日の試合を詳しく見る</button></p></div></section>
  <div class="cols"><div>${group('先発', L.filter(p => p.first), `${played()}の試合の顔ぶれです。顔の上はポジション。右の数字は身長。顔の矢印は、この試合の調子。けがは試合のあとの状態、体力は次の試合の前の値です。`)}${group('控え', L.filter(p => p.sub), '先発の次に、同じ選び方で選ばれた選手です。')}${group('ベンチ外', L.filter(p => !p.first && !p.sub), `先発にも控えにも入らなかった選手です。けがで休んだ選手は、下に並びます。`)}</div>
  <div><section><h2>チームの力</h2><table><thead><tr><th>先発の平均</th><th>数値</th><th>リーグ内</th></tr></thead><tbody>${PW.map((n, k) => `<tr><td>${n}</td><td class="num">${t.pw[k].toFixed(1)}</td><td class="num">${pwRank(t.id, k)}位</td></tr>`).join('')}</tbody></table><p class="soft" style="margin-top:8px">それぞれ、その力を使うポジションの選手だけで平均しています。</p></section><section><h2>このシリーズの試合</h2>${laps(t.form).map(({ n, L }, i) => `<details${i ? '' : ' open'}><summary>${n}周目　${L.filter(f => f[1] > f[2]).length}勝${L.filter(f => f[1] < f[2]).length}敗</summary><table><tbody>${L.map((f, k) => `<tr><td>第${(n - 1) * 7 + k + 1}節</td><td class="l">${tm(f[0])}</td><td class="num">${f[1]}–${f[2]}</td><td>${f[1] > f[2] ? '勝ち' : '負け'}</td></tr>`).join('')}</tbody></table></details>`).join('') || '<p>このシリーズの試合はこれからです。</p>'}</section></div></div>`;
}
const ST = [['m', '試合'], ['pt', '得点'], ['kl', 'スパイク'], ['bk', 'ブロック'], ['ace', 'エース'], ['dg', '好守'], ['as', 'アシスト']], SV = [['h', '身長'], ...SK.map((n, i) => ['s' + i, n])];
const tall = t => { const P = t.players.filter(p => p.first); return (P.reduce((n, p) => n + p.h, 0) / P.length).toFixed(1); };
const val = (p, k) => k === 'h' ? p.h : k[0] === 's' && k.length === 2 ? Math.round(p.sk[k[1]]) : p.st ? p.st[ST.findIndex(x => x[0] === k)] : 0;
const since = () => LG.from ? `このシリーズの成績は、第${LG.from}節から集計しています。` : '';
const cols = () => { const C = view.m === 'sk' ? SV : ST; if (!C.some(c => c[0] === view.k)) view.k = C[view.m === 'sk' ? 0 : 1][0]; return C; };
const sum = p => p.sk.reduce((a, b) => a + b, 0);
const listed = () => (cols(), [...ALL.values()].filter(p => (view.team === '' || p.club === +view.team) && (!view.role || p.role === view.role)).sort((a, b) => val(b, view.k) - val(a, view.k) || sum(b) - sum(a)));
// 前後の選手。選手一覧から来たとき(window.history.state.list)は一覧の順、それ以外は同じチームの順。端まで行ったら反対の端に戻る
function around(id) {
  const p = ALL.get(id); if (!p) return null; let L = (window.history.state || {}).list ? listed() : [], n = `${(cols().find(c => c[0] === view.k) || [])[1]}の順`;
  if (!L.some(q => q.id === id)) { L = T(p.club).players; n = `${esc(T(p.club).short)}の選手`; }
  const i = L.findIndex(q => q.id === id), at = d => L[(i + d + L.length) % L.length]; return L.length > 1 ? { n, i, of: L.length, prev: at(-1), next: at(1) } : null;
}
const stepBar = a => `<button data-step="prev" aria-label="前の選手、${esc(a.prev.name)}">← ${esc(a.prev.name)}</button><p>${a.n}<b class="num">${a.i + 1} / ${a.of}</b></p><button data-step="next" aria-label="次の選手、${esc(a.next.name)}">${esc(a.next.name)} →</button>`;
const here = () => decodeURIComponent(location.hash.slice(1));
// 矢印で移った分は、ブラウザの「戻る」に積まない
function step(d) { const [k, id] = here().split('/'), a = k === 'p' && around(id); if (!a) return; window.history.replaceState(window.history.state, '', `#p/${a[d].id}`); show().then(() => { const b = $(`[data-step="${d}"]`); if (b) b.focus({ preventScroll: true }); }); }
function players() {
  const C = cols(), L = listed();
  const sel = (k, n, O) => `<label>${n}<select data-sel="${k}">${O.map(([v, t]) => `<option value="${v}" ${String(view[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return `<section><h2>リーグの全選手</h2><div class="seg" role="group" aria-label="見る数字"><button data-view="sk" aria-pressed="${view.m === 'sk'}">能力</button><button data-view="st" aria-pressed="${view.m === 'st'}">このシリーズの成績</button></div><div class="filters">${sel('team', 'チーム', [['', '全チーム'], ...LG.teams.map(t => [t.id, esc(t.short)])])}${sel('role', `${played()}のポジション`, [['', '全員'], ...RO.map(r => [r, r])])}</div><p class="soft" style="margin:8px 0">${L.length}人。見出しを押すと、その順に並び替えます。${view.m === 'st' ? since() : ''}</p>${view.m === 'sk' ? about() : ''}
  <div class="scroll"><table class="list"><thead><tr><th>選手</th>${C.map(([k, n]) => `<th ${k === view.k ? 'aria-sort="descending"' : ''}><button class="sort" data-sort="${k}">${n}${k === view.k ? '▼' : ''}</button></th>`).join('')}</tr></thead><tbody>${L.map(p => `<tr${p.hurt ? ' class="ht"' : ''}><td><div class="who">${face(p, mark(p))}<div>${nm(p.id)}${flag(p)}${aid(p)}<br><span class="soft">${chip(p.club)}${esc(T(p.club).short)}</span></div></div></td>${C.map(([k]) => `<td class="num${k === view.k ? ' on' : ''}">${val(p, k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
const about = () => `<details><summary>身長とジャンプの見方</summary><p>身長とジャンプを合わせた高さが高いと、スパイクとブロックで有利です。レシーブ・サーブ・トスには関係ありません。サーブが65以上でジャンプが60以上の選手は、ジャンプサーブも打ちます。ほかの技は、手引きにまとめています。</p><p>どの能力が大事かは、ポジションで違います。</p></details>`;
// 個性のバッジの絵。名前は engine/engine.js の TRAIT と同じ
const TI = {
  勝負強い: '<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.300-.8z"/>', // 星
  あがり症: '<path d="M12 3c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11z"/>', // 汗
  スロースターター: '<path d="M3 19h4c6 0 8-5 8-14M10.500 9.500L15 5l4.500 4.500"/>', // あとから上がる矢印
  気分屋: '<path d="M2 12c2.500-9 7.500-9 10 0s7.500 9 10 0"/>', // 波
  ムードメーカー: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', // 太陽
  鉄人: '<path d="M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z"/>', // 盾
  サーブ職人: '<circle cx="12" cy="12" r="9"/><path d="M12 12c0-4 2-7 5-8.500M12 12c3.500 2 7 2 9 .5M12 12c-3.500 2-5.500 5-5 8.500"/>', // ボール
  速攻の名手: '<path d="M13.500 2.500L5 13.500h5.500l-1 8L19 10h-6z"/>', // 稲妻
  後衛の大砲: '<path d="M4 20.500h16M12 16V4M6.500 9.500L12 4l5.500 5.500"/>', // 線の後ろから上へ
  読みの達人: '<path d="M2 12s3.700-6.500 10-6.500S22 12 22 12s-3.700 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', // 目
  粘り強い: '<path d="M12 12c-2-3-4-4.500-6-4.500a4.500 4.500 0 0 0 0 9c2 0 4-1.500 6-4.500s4-4.500 6-4.500a4.500 4.500 0 0 1 0 9c-2 0-4-1.500-6-4.500z"/>', // 切れない輪
  司令塔: '<path d="M4 19.500h16M4.500 15.500L3 6l5 4 4-6 4 6 5-4-1.500 9.500z"/>' // 冠
};
// 説明は data-tip に入れ、マウスを乗せる・押す・キーボードで選ぶと、吹き出しで出す
const badges = L => `<div class="ko"><h3>個性</h3>${L.length ? `<ul>${L.map(t => `<li><button data-tip="${esc(I.trait[t] || '')}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${TI[t] || ''}</svg></i>${esc(t)}</button></li>`).join('')}</ul>` : '<p class="soft">まだありません</p>'}</div>`;
async function player(id) {
  const P = await load(`players/${id}.json`), p = ALL.get(id), ev = P.ev.slice(-60).reverse(), row = e => `<li><small class="soft">${turn(nth(e[0]))}</small>${esc(e[2])}</li>`, rows = L => `<ul class="time">${L.map(row).join('')}</ul>`;
  const steps = `<section><h2>これまでの歩み</h2>${ev.length ? rows(ev.slice(0, 5)) + (ev.length > 5 ? `<details><summary>もっと見る（あと${ev.length - 5}件）</summary>${rows(ev.slice(5))}</details>` : '') : '<p>まだ出来事はありません。</p>'}</section>`, back = '<div><button data-go="players">← 選手一覧</button></div>';
  if (!p) return `${back}<section><h2 style="font-size:28px">${esc(P.name)}</h2><p>今はリーグを離れています。</p></section>${steps}`;
  // グラフの幅。スマホは画面いっぱい、中くらいの画面は2つを横に並べ、広い画面は絵・名前と同じ段に置く（style.css の .hero と合わせる）
  const w = innerWidth, W = w < 600 ? w - 32 : (w - 56) / 2, wide = w >= 1100;
  return `${back}<section class="hero">${poster(p)}<div><h2>${esc(p.name)}${flag(p)}${aid(p)}</h2><p class="soft in">${tm(p.club)}　<span class="nb">${p.h}cm</span></p>${badges(p.tr)}${p.hurt ? `<div class="hd">${hurtBox(p)}${p.hurt.of ? `全治${p.hurt.of}日　` : ''}<b>あと${p.hurt.left}日</b></div>` : ''}
  ${mvps(p.id).length ? `<p class="mt">${mvps(p.id).map(l => `第${l.s}シリーズ`).join('・')} MVP</p>` : ''}</div>${wide ? energy(p, P.log, 300, 112) + wavy(p, 330, 136) : energy(p, P.log, W, 112) + wavy(p, W, 102)}</section>
  <div class="cols eq"><div>${abilities(p)}</div><div>${p.c ? `<section><h2>通算の成績</h2><dl class="facts">${ST.map(([, n], i) => `<div><dt>${n}</dt><dd class="num">${p.c[i]}</dd></div>`).join('')}</dl></section>` : ''}${steps}</div></div>`;
}

/* ---------- リーグ ---------- */
const canWatch = d => (I.rp || []).includes(d.d), watchBtn = (d, i) => canWatch(d) ? `<a class="btn" href="watch.html#${d.d}-${i}">観戦する</a>` : '', watched = id => store.get('watched', []).includes(id);
const tops = (g, i) => `<div><h3>${esc(T(i ? g.b : g.a).short)}</h3><ul>${g.st[i].slice(0, 3).map(x => `<li>${nm(x[0]) || '退団した選手'}　<span class="soft">${[x[1] && `${x[1]}得点`, x[3] && `ブロック${x[3]}`, x[5] && `好守${x[5]}`, x[6] > 5 && `アシスト${x[6]}`].filter(Boolean).join('、')}</span></li>`).join('')}</ul></div>`, watchRow = (d, i) => canWatch(d) ? `<div class="watch">${watchBtn(d, i)}${watched(`${d.d}-${i}`) ? '<span class="soft">観戦済み</span>' : ''}</div>` : '', setText = (g, m) => g.sets.map(x => (m ? [x[1], x[0]] : x).join('–')).join('、');
const gameRow = (g, gi, d) => { const w = g.won[0] > g.won[1]; return `<li><div class="game"><span class="${w ? 'won' : ''}">${tm(g.a)}</span><span class="num">${g.won.join('–')}</span><span class="${w ? '' : 'won'}">${tm(g.b)}</span></div><p class="soft" style="text-align:center">${setText(g)}</p>${watchRow(d, gi)}<details><summary>活躍した選手</summary><div class="two">${tops(g, 0)}${tops(g, 1)}</div></details></li>`; };
// 一番の試合の記事と、ほかの試合。d.paper(src/paper.js)のない日は、結果だけを出す
const quote = ([b, t, x]) => `${(q => q ? cface(q) : '')(LG.teams.find(q => q.short === t))}<p>「${esc(x)}」<small>${esc(t)}・${esc(b)}監督</small></p>`;
function article(d) {
  const p = d.paper, g = d.games[p.g], w = g && (p.m ? [g.won[1], g.won[0]] : g.won), v = p.voice;
  return `<article class="head"><h2>${esc(p.big)}</h2><p class="sub">${esc(p.sub)}</p>${g ? `<div class="score"><span>${esc(T(p.id).short)}</span><span class="num"><span class="w">${w[0]}</span> – ${w[1]}<small>${setText(g, p.m)}</small></span><span>${esc(T(p.foe).short)}</span></div>${watchRow(d, p.g)}` : ''}<div class="lead">${p.lead.map(t => `<p>${link(t)}</p>`).join('')}</div>
  <div class="talk">${v ? `<div>${face([...ALL.values()].find(x => x.name === v.p))}<p>「${esc(v.t)}」<small>${esc(T(p.id).short)}・${esc(v.p)}選手の日記から</small></p></div>` : ''}${p.say.map(x => `<div>${quote(x)}</div>`).join('')}</div></article>
  ${p.games.length ? `<section><h2>ほかの${p.games.length}試合</h2><ul class="rows">${p.games.map(z => { const g = d.games[z.g], w = z.m ? [g.won[1], g.won[0]] : g.won; return `<li><div class="game"><span class="won">${tm(z.id)}</span><span class="num">${w.join('–')}</span><span>${tm(z.foe)}</span></div><p class="soft" style="text-align:center">${setText(g, z.m)}</p><h3 class="gh">${esc(z.head)}</h3><p>${z.text.map(link).join('')}</p>${watchRow(d, z.g)}<details><summary>監督の話と、活躍した選手</summary><div class="talk">${z.say.map(x => `<div>${quote(x)}</div>`).join('')}</div><div class="two">${tops(g, z.m)}${tops(g, 1 - z.m)}</div></details></li>`; }).join('')}</ul></section>` : ''}`;
}
const plain = d => `<article class="head"><h2>${esc(d.lg.head)}</h2><div class="lead">${d.lg.lead.map(t => `<p>${link(t)}</p>`).join('')}</div></article>${d.games.length ? `<section><h2>今日の${d.games.length}試合</h2><ul class="rows">${d.games.map((g, i) => gameRow(g, i, d)).join('')}</ul></section>` : ''}`;
// 選手の話題: 絶好調、目覚めた特性、新しい個性、けが
function topics(d) {
  const p = d.paper || {}, hot = p.hot || [], brief = p.brief || [], wake = d.wake || [], gift = d.gift || [], box = (n, h) => `<h3>${n}</h3>${h}`, list = L => `<ul class="rows">${L.map(t => `<li>${t}</li>`).join('')}</ul>`;
  const L = [hot.length && box('絶好調だった選手', `<ul class="wake">${hot.map(x => { const q = ALL.get(x.p); return `<li>${face(q, 0)}<div>${nm(x.p) || esc(x.name)}<small>${esc(T(x.club).short)}${q && q.role ? `、${q.role}` : ''}</small>${x.st ? `<small>${esc(x.st)}</small>` : ''}</div></li>`; }).join('')}</ul>`), wake.length && box('目覚めた特性', wakeRows(wake)), gift.length && box('新しい個性', giftRows(gift)), brief.length && box('短信', list(brief.map(t => `<p>${link(t)}</p>`)))].filter(Boolean);
  return L.length ? `<section class="topics"><h2>選手の話題</h2>${L.join('')}</section>` : '';
}
// MVP。I.leagues の mvp: { p: 番号, c: チーム, role: 一番多く就いたポジション, n: 先発した試合, rk: 同じポジションの中の順位, of: 比べた人数, st: シリーズの成績(ST の順) }
const mvps = id => I.leagues.filter(l => l.mvp && l.mvp.p === id);
const mvpBox = l => {
  const m = l && l.mvp, p = m && ALL.get(m.p); if (!p) return ''; const n = k => m.st[ST.findIndex(x => x[0] === k)], v = [n('pt') && `${n('pt')}得点`, n('bk') > 9 && `ブロック${n('bk')}`, n('ace') > 9 && `エース${n('ace')}`, m.role === 'S' && `アシスト${n('as')}`, /^(L|OH)$/.test(m.role) && `好守${n('dg')}`].filter(Boolean).join('、');
  return `<section class="mvp">${poster(p)}<div><p class="mt">第${l.s}シリーズ MVP</p><h2>${nm(p.id)}</h2><p class="soft">${esc(T(m.c).short)}　<span class="nb">主に${m.role}で、${m.n}試合に先発</span></p><p>${v}</p><p class="mw">リーグの${FN[m.role]}${m.of}人の中で${m.rk === 1 ? '、一番の活躍だった。' : `${m.rk}番目。優勝チームでは一番目立った。`}</p></div></section>`;
};
async function league() {
  const d = await latest(), fin = d.fin, idOf = n => LG.teams.findIndex(t => t.name === n), P = [...ALL.values()].filter(p => p.st), rank = k => P.slice().sort((a, b) => val(b, k) - val(a, k)).filter(p => val(p, k)).slice(0, 3).map(p => [p.id, p.name, p.club, val(p, k)]);
  // fin: シリーズの最後の日。順位と成績は最終のものを、明日の対戦は次のシリーズの1試合目を出す
  const R = P.length ? [['pt', '得点'], ['bk', 'ブロック'], ['ace', 'サービスエース'], ['dg', '好守'], ['as', 'アシスト']].map(([k, n]) => [n, rank(k)]) : [];
  return `${dayHead(d)}
  <div class="cols"><div>${d.paper ? article(d) : plain(d)}${fin ? mvpBox(I.leagues.find(l => l.s === d.s)) : ''}
  <section><h2>${fin ? `第${d.s}シリーズの最終順位` : '順位表'}</h2><table><thead><tr><th>順位</th><th class="l">チーム</th><th>勝</th><th>敗</th><th>セット差</th></tr></thead><tbody>${d.table.map((t, i) => `<tr><td class="num">${i + 1}</td><td class="l wrap"><button class="name" data-go="t/${idOf(t.name)}">${chip(idOf(t.name))}${esc(t.name)}</button></td><td class="num">${t.w}</td><td class="num">${t.l}</td><td class="num">${t.s > 0 ? '+' : t.s < 0 ? '−' : ''}${Math.abs(t.s)}</td></tr>`).join('')}</tbody></table></section></div>
  <div><section><h2>明日の対戦${fin ? `<small>第${d.s + 1}シリーズの開幕戦</small>` : ''}</h2><ul class="rows">${LG.next.map(([a, b]) => `<li><div class="game"><span>${tm(a)}</span><span></span><span>${tm(b)}</span></div>${fin ? '' : `<p class="soft" style="text-align:center">${T(a).rank}位（${T(a).w}勝${T(a).l}敗）と${T(b).rank}位（${T(b).w}勝${T(b).l}敗）</p>`}</li>`).join('')}</ul></section>
  <section><h2>個人ランキング${fin ? `<small>第${d.s}シリーズの最終</small>` : ''}</h2>${R.length ? `<div class="ranks">${R.map(([n, L]) => `<div><h3>${n}</h3><ol>${L.map((x, i) => `<li class="${i ? '' : 'first'}"><span class="num">${i + 1}</span><span>${i ? '' : face(ALL.get(x[0]))}${nm(x[0]) || esc(x[1])}　<span class="soft">${esc(T(x[2]).short)}</span></span><span class="num">${x[3]}</span></li>`).join('')}</ol></div>`).join('')}</div>` : '<p>個人成績は、次の試合から集計が始まります。</p>'}${fin ? '' : `<p class="soft">${since()}</p>`}<button data-stats="1" style="margin-top:10px">全選手を見る</button></section>
  ${topics(d)}
  <section><h2>これまでの優勝</h2>${I.leagues.some(l => l.champ) ? `<table><thead><tr><th class="l">チーム</th><th>優勝</th></tr></thead><tbody>${LG.teams.map(t => [t, cups(t.name)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<tr><td class="l wrap">${chip(t.id)}${esc(t.name)}</td><td class="num">${n}回</td></tr>`).join('')}</tbody></table><ul class="rows" style="margin-top:14px">${I.leagues.filter(l => l.champ).slice(-12).reverse().map(l => `<li><p>第${l.s}シリーズ　<b>${esc(l.champ)}</b></p>${l.mvp && ALL.get(l.mvp.p) ? `<div class="who mvr">${face(ALL.get(l.mvp.p))}<div><small>MVP</small><br>${nm(l.mvp.p)}　<span class="soft">${l.mvp.role}</span></div></div>` : ''}</li>`).join('')}</ul>` : '<p>最初のシリーズが終わると、優勝チームがここに並びます。</p>'}</section></div></div>`;
}

/* ---------- 切り替え ---------- */
const TAB = [['', 'リーグ'], ['teams', 'チーム'], ['players', '選手'], ['guide', '手引き']];
// ブラウザのタイトルに出すページの名前。k と a は、アドレスの # の後ろを / で分けたもの
const titled = (k, a) => ({ t: () => T(a).name, s: () => `${T(a).name}の試合`, p: () => ALL.get(a).name, team: () => '選手' }[k] || (() => (TAB.find(([id]) => id === k) || TAB[0])[1]))();
async function show(keep) {
  const was = location.hash, [k, a] = here().split('/'), tab = { d: '', g: '', p: 'players', t: 'teams', s: 'teams' }[k] ?? (k || ''); tip.hidden = true;
  $('#nav').innerHTML = TAB.map(([id, n]) => `<button data-go="${id}" ${id === tab ? 'aria-current="page"' : ''}>${n}</button>`).join('');
  let h, name = 'Bervolia'; try { name = `${titled(k, a)} | Bervolia`; h = await ({ s: () => teamDay(a), teams, t: () => teamPage(a), players, team: players, p: () => player(a), guide: () => GUIDE.page({ FN, LG, I, face, nm, esc, ALL }) }[k] || (() => league()))(); } catch (e) { h = '<p>この記録は見つかりませんでした。上の「リーグ」から、最新のページに戻れます。</p>'; }
  if (was !== location.hash) return; // 読み込みの間に、ほかのページへ移っていた
  document.title = name; const near = k === 'p' && around(a); $('#step').hidden = !near; $('#step').innerHTML = near ? stepBar(near) : ''; document.documentElement.style.setProperty('--nav', $('#nav').offsetHeight + 'px');
  $('#main').innerHTML = h; if (!keep) scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.art) return openArt(ALL.get(s.art)); if (s.boss) return openBoss(T(+s.boss)); if (s.close) return big.close(); if (s.jump) return $('#' + s.jump).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (s.step) step(s.step); else if (s.go !== undefined) { if (location.hash.slice(1) === s.go) show(); else { const list = /^p\//.test(s.go) && here() === 'players' && !!b.closest('.list'); location.hash = s.go; if (list) window.history.replaceState({ list }, ''); } }
  else if (s.view || s.sort || s.stats) { if (s.view) view.m = s.view; if (s.sort) view.k = s.sort; if (s.stats) Object.assign(view, { m: 'st', k: 'pt', team: '', role: '' }); store.set('view', view); if (s.stats) { location.hash = 'players'; return; } show(true).then(() => { const q = s.sort ? $(`[data-sort="${s.sort}"]`) : $(`[data-view="${s.view}"]`); if (q) q.focus(); }); }
});
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.sel; if (!k) return; view[k] = e.target.value; store.set('view', view); show(true).then(() => $(`[data-sel="${k}"]`).focus()); });
big.addEventListener('click', e => { if (e.target === big) big.close(); }); // 絵の外を押したとき
addEventListener('keydown', e => { const d = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key]; if (d && !$('#step').hidden && !big.open && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.target.closest('input,select,textarea,.scroll')) { e.preventDefault(); step(d); } });
addEventListener('hashchange', () => { big.close(); show(); });
Promise.all([load('index.json'), load('league.json')]).then(([x, y]) => { I = x; LG = y; LG.teams.forEach(t => t.players.forEach(p => ALL.set(p.id, { ...p, club: t.id }))); if (view.team !== '' && !LG.teams[view.team]) view.team = ''; return show(); }).catch(() => { $('#main').innerHTML = '<p>データを読み込めませんでした。少し待ってから、ページを開き直してください。</p>'; });
// 左下に版を出す。開発のページはアイコンの色も変える。手元では版がないので dev
fetch('version.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { v: 'dev' }).catch(() => ({ v: 'dev' })).then(({ v }) => { $('#ver').textContent = v; if (/dev/.test(v)) { const l = $('link[rel=icon]'); l.href = l.getAttribute('href').replace('%230c6f73', '%23b8431a'); } });
