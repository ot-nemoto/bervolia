// 1日1枚の紙面を組む。data.json は1日1件、teams.json は8チーム
{
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), WD = '日月火水木金土';
let DAY = [], T = [], at = 0;
const tate = s => esc(s).replace(/\d+/g, n => `<b>${n}</b>`), turn = (L, m) => m ? [L[1], L[0]] : L;
const sets = (g, m) => g.sets.map(s => turn(s, m).join('–')).join('、');
const quote = ([b, t, s]) => `<p class="q"><b>${esc(t)}・${esc(b)}監督</b><br>「${esc(s)}」</p>`;
function game(z, g) {
  const w = turn(g.won, z.m);
  return `<article><div class="line goth"><span class="win">${esc(T[z.id].short)}</span><span class="num"><span class="win">${w[0]}</span>–${w[1]}</span><span>${esc(T[z.foe].short)}</span></div><p class="set">${sets(g, z.m)}</p><h3>${esc(z.head)}</h3><p class="t">${z.text.map(esc).join('')}</p>${z.say.map(quote).join('')}</article>`;
}
function sheet(d) {
  const p = d.paper, dt = new Date(d.d + 'T00:00:00'), g = d.games[p.g], w = g && turn(g.won, p.m), rev = d.kind === 'review';
  return `<div class="top"><div>
    <h2 class="big"><span>${esc(p.big)}</span></h2><p class="sub goth">${esc(p.sub)}</p>
    <div class="hero">${p.photo ? `<figure><img src="${d.d}.jpg" alt="${esc(p.photo.cap)}"><figcaption>${esc(p.photo.cap)}</figcaption></figure>` : `<div>${table(d)}</div>`}<p class="kick v">${tate(p.kick)}</p></div>
    ${g ? `<div class="score goth"><span class="win">${esc(T[p.id].short)}</span><span class="num"><span class="win">${w[0]}</span>–${w[1]}</span><span>${esc(T[p.foe].short)}</span><small>${sets(g, p.m)}</small></div>` : ''}
  </div><header class="mast"><h1>女子バレー日報</h1><p><span class="num">${dt.getMonth() + 1}/${dt.getDate()}</span>（${WD[dt.getDay()]}）<br>第${d.no}号</p></header></div>
  <div class="main"><div class="text">${p.lead.map(t => `<p>${esc(t)}</p>`).join('')}</div><aside class="box"><h2>${rev ? '優勝監督の話' : '敗れた監督の話'}</h2>${p.say.map(([b, t, s]) => `<blockquote>「${esc(s)}」</blockquote><p>${esc(t)}・${esc(b)}監督</p>`).join('')}${p.voice ? `<blockquote>「${esc(p.voice.t)}」</blockquote><p>${esc(T[p.id].short)}・${esc(p.voice.p)}選手の日記から</p>` : ''}</aside></div>
  ${p.games.length ? `<section class="band"><h2>${esc(d.rkn)} 第${d.w}節、ほかの3試合</h2><div class="games">${p.games.map(z => game(z, d.games[z.g])).join('')}</div></section>` : ''}
  <section class="band"><h2>個人成績ランキング（第${d.s}期${rev ? '最終' : `、第${d.w}節まで`}）</h2><div class="ranks">${p.tops.map(k => `<div><h3>${esc(k.n)}</h3><ol>${k.L.map((x, i) => `<li><span class="num">${1 + k.L.filter(y => y[3] > x[3]).length}</span><span>${esc(x[1])}<small>${esc(T[x[2]].short)}</small></span><span class="num">${x[3]}</span></li>`).join('')}</ol></div>`).join('')}</div></section>
  <section class="band foot">${rev ? '' : `<div><h2>順位表</h2>${table(d)}</div>`}<div><h2>短信</h2>${p.brief.length ? `<ul>${p.brief.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>移籍やけがの知らせはありません。</p>'}</div><div><h2>あすの試合</h2>${p.next.length ? `<ul>${p.next.map(([a, b]) => `<li>${esc(T[a].name)}<br>対 ${esc(T[b].name)}</li>`).join('')}</ul>` : '<p>期の総括と、伝説チームとの特別試合が行われます。</p>'}</div></section>`;
}
const table = d => `<table><thead><tr><th>順</th><th>チーム</th><th>勝</th><th>敗</th><th>セット差</th></tr></thead><tbody>${d.table.map((t, i) => `<tr><td class="num">${i + 1}</td><td>${esc(t.n)}</td><td class="num">${t.w}</td><td class="num">${t.l}</td><td class="num">${t.s > 0 ? '+' : t.s < 0 ? '−' : ''}${Math.abs(t.s)}</td></tr>`).join('')}</tbody></table>`;
// 大見出しは、文字数に関わらず横幅いっぱいに広げる
function fit() { const b = $('.big'), s = b && b.firstElementChild; if (!s) return; const cs = getComputedStyle(b), W = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); b.style.fontSize = '100px'; b.style.fontSize = Math.min(W < 600 ? 92 : 190, Math.floor(100 * W / s.getBoundingClientRect().width)) + 'px'; }
function show(i, f) {
  at = i; const d = DAY[i]; $('#sheet').innerHTML = sheet(d);
  $('#nav').innerHTML = `<button id="prev" ${i ? '' : 'disabled'}>前の日</button><span>${+d.d.slice(5, 7)}月${+d.d.slice(8)}日の紙面</span><button id="next" ${i < DAY.length - 1 ? '' : 'disabled'}>次の日</button>`; fit(); if (f) { const b = $('#' + f); if (b && !b.disabled) b.focus(); }
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(at + (b.id === 'prev' ? -1 : 1), b.id); });
addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit);
Promise.all(['data.json', 'teams.json'].map(f => fetch(f).then(r => r.json()))).then(([a, b]) => { DAY = a; T = b; show(DAY.length - 1); if (document.fonts) document.fonts.load('100px "Dela Gothic One"', '大見出し').then(fit); }).catch(() => { $('#sheet').innerHTML = '<p style="padding:24px">紙面を読み込めませんでした。ページを開き直してください。</p>'; });
}
