// 1日を進める。W: 保存する世界の状態 { G, coach, pol, ... }。戻り値: その日の記事のデータ
const { VB, C } = require('./game.js'), { seed, next: next1 } = require('./random.js'), A = require('./manager.js'), W8 = require('./writer.js'), L8 = require('./league.js'), RL = require('./roles.js'), CL = require('./clubs.js'), PP = require('./paper.js'), PE = require('./people.js'), TK = require('./tokusei.js'), CD = require('./choushi.js'), SR = require('./series.js'), SM = require('./stamina.js');
const r1 = v => Math.round(v * 10) / 10, word = s => C.word(s).replace(/(\d+)週間/g, '$1日間').replace(/今週/g, '今日').replace(/来週/g, '明日').replace(/毎週/g, '毎日').replace(/週に/g, '日に').replace(/「試合準備」で忘れずに先発に入れましょう。/, '');
// 誕生日(MM-DD)。選手の番号から決まり、変わらない
const birthday = pid => { let h = 7; for (const c of pid + '誕生') h = (h * 33 + c.charCodeAt(0)) >>> 0; return new Date(Date.UTC(2027, 0, 1 + (Math.imul(h, 2654435761) >>> 0) % 365)).toISOString().slice(5, 10); };
// 監督への信頼。1周ごとに、その時点の順位と、目標に届いているかで動く。15以下でシリーズを終えると退任
const OUT = 15, judge = (co, rank, ok) => { co.trust = Math.max(0, Math.min(100, co.trust + [8, 6, 2, 0, -3, -4, -7, -9][rank - 1] + (ok ? 2 : -2))); };
const lapStart = W => { W.meta = { bought: 0, scouted: false }; };

function create(name) { // 新しい世界
  C.E = true; seed(`${name}:はじまり`); const G = C.fresh('endless'); PE.mix(G, name); const W = { sta: 1, sr: 1, mix: { d: '', m: [] }, bg: 1, v: 1, seed: name, no: 0, last: '', seq: 0, G, coach: null, pol: null, polLog: [], coaches: [], prev: [], streak: 0, leagues: [], people: {} };
  ids(W); L8.ensure(W); W.coach = A.hire(1); G.co = W.coach.type; W.pol = A.makePolicy(G, W.coach, []); lapStart(W); return W;
}
// 汐見に来た選手へ通し番号を付ける。移籍しても番号は変わらない
function ids(W) { const add = []; for (const p of W.G.squad) { if (!p.pid) p.pid = 'p' + String(++W.seq).padStart(3, '0'); if (!W.people[p.pid]) { W.people[p.pid] = { name: p.name, role: p.role, from: W.no || 1 }; add.push(p); } } return add; }
const rankOf = G => G.rounds.length ? C.table(G).findIndex(t => t.id === 0) + 1 : 0;
const next = G => { const i = C.foeId(G), F = VB.FOES[i], B = C.BOSS[i]; return { i, name: F.name, short: F.short, boss: B.name, style: B.n, about: B.d, w: G.mi + 1, ovr: r1(G.teams[i].p.slice(0, 7).reduce((a, p) => a + C.ovr(p), 0) / 7) }; };
const table = G => C.table(G).map(t => ({ name: t.name, w: t.w, l: t.l, s: t.s, me: t.id === 0 }));

function run(W, date) {
  const G = W.G; C.E = true; if (W.last && date <= W.last) throw Error(`${date} はもう終わっています`); seed(`${W.seed}:${date}`); TK.migrate(W, A); SR.migrate(W, A); SM.migrate(W); CD.start(W, date); W.no++; W.last = date;
  L8.ensure(W); const was = L8.where(G), seen = new Map(), day = G.phase === 'season' ? review(W, date) : match(W, date, seen); ids(W); L8.ensure(W); L8.moves(W, was, day); SM.rest(G, L8.rosters(G).flat()); day.paper = PP.make(W, day, seen); return day;
}

/* ---------- 試合の日 ---------- */
function match(W, date, seen) { // seen: 試合に出た時点の名前(試合の後の補強でいなくなった選手も、紙面に書けるように)
  const G = W.G, co = W.coach, pol = W.pol, decide = [], note = {}, tell = (pid, k, t) => { (note[pid] = note[pid] || []).push({ k, t: word(t) }); };
  const old = new Set(G.squad.map(p => p.pid)), news = (G.news || []).slice(); G.news = []; news.filter(t => /復帰しました|伝授を終えて/.test(t)).forEach(t => { const p = G.squad.find(p => t.startsWith(p.name)); if (p) tell(p.pid, 'back', t); });
  const wake = TK.draw(G, tell), push = L => L.filter(Boolean).forEach(d => decide.push(d));
  // 出来事は毎日は起きない。誕生日は決まった日に来る
  if (G.ev && G.ev.id !== 'captain') { const b = G.squad.find(p => birthday(p.pid) === date.slice(5)); if (b) G.ev = { id: 'birthday', a: b.n, b: 0, res: '' }; else if (next1() < .45) G.ev = null; } else if (!G.ev) { const b = G.squad.find(p => birthday(p.pid) === date.slice(5)); if (b) G.ev = { id: 'birthday', a: b.n, b: 0, res: '' }; }
  push([A.answer(G, co)]); push(A.market(G, co, pol, W.meta)); const came = ids(W);
  came.forEach(p => tell(p.pid, 'join', `汐見に入団。${A.RN[p.role]}、${p.h}cm。`)); for (const d of decide) if (d.add) { const p = came.find(p => p.name === d.add); d.who = [...(d.who || []), ...(p ? [p.pid] : [])]; delete d.add; }
  push(A.teach(G));
  news.push(...G.news); push(A.lineup(G, W.prev, W.rested = W.rested || [])); G.teams.forEach((_, i) => C.tidy(G, i)); CD.note(W, L8.rosters(G).flat()); SM.note(W, date, L8.rosters(G).flat());
  const opp = next(G), before = rankOf(G), s = G.season, w = G.mi + 1; G.M = C.newMatch(G); const M = A.play(G, co, pol), win = VB.winner(M) === 0;
  const line = G.line.map(n => C.by(G, n)); W.prev = line.map(p => p.pid);
  const stats = M.t[0].p.filter(p => Object.keys(p.st).length).map(p => ({ p: C.by(G, p.n).pid, name: p.name, role: p.role, pt: p.st.pt || 0, kl: p.st.kl || 0, bk: p.st.bk || 0, ace: p.st.ace || 0, dg: p.st.dg || 0, as: p.st.as || 0, v: r1(C.worth(p.st)) })).sort((a, b) => b.v - a.v);
  const flow = M.sets.map((_, i) => M.log.filter(l => l.n === i + 1).map(l => l.w).join('')), sets = M.sets.map(x => x.slice()), won = M.won.slice();
  const live = M.sets.map((_, i) => M.log.filter(l => l.n === i + 1).slice(-4).map(l => ({ s: l.s.slice(), w: l.w, t: word(l.say) })));
  const foe = M.t[1].p.map(p => ({ name: p.name, role: p.role, pt: p.st.pt || 0 })).sort((a, b) => b.pt - a.pt)[0];
  const hurtBefore = new Set(G.squad.filter(p => p.out).map(p => p.pid)); C.after(G);
  const { was: ranks0, now: ranks1, ...lg } = L8.playAll(W, M, note), folk = L8.world(G), runs = [0, 1, 2, 3, 4, 5, 6, 7].map(i => L8.streak(G, i)); // ほかの3試合も実際に計算し、簡易計算の結果と置き換える
  for (const [id, x] of folk) seen.set(id, x.p.name);
  RL.settle(W, tell); const tb = table(G), rank = tb.findIndex(t => t.me) + 1; const streak = W.streak = win ? Math.max(0, W.streak || 0) + 1 : Math.min(0, W.streak || 0) - 1;
  const best = stats[0]; tell(best.p, 'best', `${opp.short}戦でチーム一の活躍（${best.pt}得点${best.dg ? `、好守${best.dg}` : ''}）。`);
  G.squad.forEach(p => { if (p.out && p.out.k === 'hurt' && !hurtBefore.has(p.pid)) tell(p.pid, 'hurt', `${opp.short}戦で負傷。`); }); (G.wake || []).forEach(([n, t]) => { const p = G.squad.find(p => p.name === n); if (p) tell(p.pid, 'grow', `個性「${VB.TRAIT[t][0]}」に目覚める。`); });
  (G.tied || []).forEach(([a, b]) => [a, b].forEach((n, i) => { const p = G.squad.find(p => p.name === n); if (p) tell(p.pid, 'tie', `${i ? a : b}との連係が「抜群」に。`); }));
  (G.feat || []).forEach(t => { const p = G.squad.find(p => t.startsWith(p.name)); if (p) tell(p.pid, 'feat', t); });
  for (const d of decide) if (d.who) { const k = { start: 'start', teach: 'teach', event: 'event' }[d.k]; if (!k) continue; if (d.k === 'event' && d.id === 'captain') { tell(d.who[0], 'cap', 'キャプテンに就任。'); continue; } d.who.forEach((pid, i) => tell(pid, d.k === 'start' && i ? 'bench' : d.k === 'teach' && !i ? 'event' : k, d.k === 'start' && i ? `${opp.short}戦は控えに回る。` : `${d.h}。`)); }
  const extra = [...(G.feat || []), ...(G.hurt || []), ...(G.wake || []).map(([n, t]) => `${n}が個性「${VB.TRAIT[t][0]}」に目覚めました。`), ...(G.tied || []).map(([a, b]) => `${a}と${b}の連係が「抜群」になりました。`)];
  C.nextWeek(G); const E = G.phase === 'season' ? G.end : null, lap = G.lapped, name = C.series(G); delete G.lapped; let turns = []; if (E) extra.push(...E.join.map(n => `${n}が下部組織から昇格しました。`)); ids(W).forEach(p => tell(p.pid, 'join', '下部組織から昇格。'));
  // 1周の終わり。各チームの補強のあと、監督が転向を考える
  if (lap) { judge(co, lap.rank, lap.rank <= pol.goal); lapStart(W); extra.push(...lap.moves); ids(W); L8.ensure(W); turns = turned(W, RL.review(W, { like: A.roleLike(co, pol), fresh: false }), tell, decide); }
  const art = W8.article({ used: W.words = W.words || {}, no: W.no, win, sets, won, flow, opp: opp.short, best, ace: stats.slice().sort((a, b) => b.pt - a.pt)[0], streak, rankBefore: before || rank, rank, w, rkn: name });
  if (lg.champ) art.lead.push(L8.crown(s, lg.champ)); if (lap) art.lead.push(`これで総当たりの${w / 7}周目が終了。汐見は${lap.rank}位で折り返し、次の周に入る。`); if (E) art.lead.push(`これで第${s}シリーズの全${w}試合が終了。汐見は${E.rank}位だった。`); art.head = CL.title(lg.champ, 0, win, art.head);
  // チームごとの日報
  const nx = E ? [] : L8.pairs(G), side = (id, x) => x[0] === id ? x[1] : x[1] === id ? x[0] : null, clubs = CL.match(W, { ...lg, was: ranks0, now: ranks1, note, no: W.no, w, rkn: name, streak: i => runs[i], next: i => nx.reduce((a, x) => a === null ? side(i, x) : a, null), name: id => (folk.get(id) || { p: {} }).p.name, role: id => (folk.get(id) || { p: {} }).p.role, club: i => [...folk].filter(([, x]) => x.club === i).map(([id]) => id) });
  const dia = diaries(W, note, win, line); Object.assign(clubs[0], { head: art.head, diary: dia });
  return { d: date, no: W.no, kind: 'match', clubs, was: ranks0, runs, s, w, rkn: name, theme: C.theme(G)[0], turns, head: art.head, lead: art.lead, opp, win, sets, won, flow, live, best, foe, stats, rank, streak, table: tb,
    coach: { name: co.name, n: A.TYPE[co.type].n, say: W8.coachSays(co.type, win, W.words, W.no) }, pol: { n: pol.n, goalText: pol.goalText }, decide: decide.map(tidy), diary: dia, wake, news: [...news, ...extra].map(word), note, next: E ? null : next(G), ...lg };
}
const tidy = d => ({ k: d.k, h: word(d.h), t: word(d.t || ''), why: word(d.why || ''), who: d.who || [] });
// 日記は1日3人まで。出来事のあった選手を優先し、足りなければ先発から
const ORDER = ['join', 'cap', 'hurt', 'back', 'grow', 'best', 'teach', 'start', 'tie', 'bench'];
function diaries(W, note, win, line) {
  const name = pid => (W.G.squad.find(p => p.pid === pid) || {}).name, used = new Set(), L = Object.entries(note).map(([pid, a]) => [pid, ORDER.find(k => a.some(x => x.k === k))]).filter(x => x[1] && name(x[0])).sort((a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]) || a[0].localeCompare(b[0])), out = [];
  const seen = W.diarySeen || {}; for (const [pid, k] of [...L, ...line.slice().sort((a, b) => (seen[a.pid] || 0) - (seen[b.pid] || 0)).map(p => [p.pid, win ? 'win' : 'lose'])]) { const t = W8.diary(k, pid, W.words = W.words || {}, W.no); if (out.length >= 3 || !name(pid) || out.some(x => x.p === pid) || used.has(k) || seen[pid + k] > W.no - 9) continue; used.add(k); out.push({ p: pid, name: name(pid), k, t }); seen[pid] = W.no; seen[pid + k] = W.no; }
  for (const k of Object.keys(seen)) if (seen[k] < W.no - 40) delete seen[k]; W.diarySeen = seen; return out;
}

// 転向の知らせ。汐見の分は監督の決断として、ほかのチームの分はリーグの話題として伝える
function turned(W, turns, tell, decide) {
  ids(W); for (const t of turns) { const x = `${RL.RN[t.from]}から${RL.RN[t.to]}へ転向`; tell(t.p, 'turn', `${x}。`); if (!t.club) decide.push({ k: 'turn', h: `${t.name}を${x}`, t: t.back ? '前にも経験のある役割なので、すぐに慣れそうだ。' : '慣れるまでは、力を出しきれない日が続く。', why: t.why, who: [t.p] }); } return turns;
}

/* ---------- シリーズの総括の日 ---------- */
function review(W, date) {
  const G = W.G, co = W.coach, pol = W.pol, E = G.end, s = G.season, note = {}, tell = (pid, k, t) => { (note[pid] = note[pid] || []).push({ k, t: word(t) }); }, decide = [], news = [], wake = TK.draw(G, tell);
  const pid = n => (G.squad.find(p => p.name === n) || {}).pid, ok = E.rank <= pol.goal; pol.ok = ok; pol.rank = E.rank;
  if (E.mvp && pid(E.mvp[0])) tell(pid(E.mvp[0]), 'best', `第${s}シリーズのチームMVP（${E.mvp[1]}得点）。`); (E.named || []).forEach(n => { news.push(`${n}が現役のまま殿堂入りしました。`); if (pid(n)) tell(pid(n), 'feat', '殿堂入り。'); });
  // 伝説チームとの特別試合
  CD.note(W, L8.rosters(G).flat()); SM.note(W, date, L8.rosters(G).flat()); const lg = C.legs(G)[0]; C.legStart(G, 0, (C.legHelpers(G)[0] || { i: -1 }).i); const M = A.play(G, co, pol), lw = VB.winner(M) === 0, leg = { n: lg.n, win: lw, sets: M.sets.map(x => x.slice()), won: M.won.slice() }; C.after(G); SM.spend(W, M, L8.world(G)); news.push(...(G.feat || [])); C.nextWeek(G);
  // 信頼と、監督の進退
  const was = co.trust, h = G.hist[G.hist.length - 1], lost = h.n - h.w; judge(co, E.rank, ok); const out = co.trust <= OUT; W.polLog.push({ ...pol, coach: co.name });
  W.leagues.push({ s, rank: E.rank, w: h.w, l: lost, pol: pol.n, ok, coach: co.name, mvp: E.mvp ? E.mvp[0] : '', d: date });
  const say = W8.REVIEW[E.rank === 1 ? 'champ' : E.rank === 8 ? 'last' : ok ? 'ok' : 'ng']; let fresh = null; const tb = table(G), tb0 = C.table(G); W.leagues[W.leagues.length - 1].champ = tb[0].name;
  if (out) { W.coaches.push({ name: co.name, type: co.type, n: A.TYPE[co.type].n, from: co.from, to: s }); W.coach = fresh = A.hire(s + 1, co.type); G.co = fresh.type; }
  C.newSeason(G); lapStart(W); W.pol = A.makePolicy(G, W.coach, out ? [] : W.polLog.filter(p => p.coach === W.coach.name)); const np = W.pol;
  if (fresh) decide.push({ k: 'coach', h: `${fresh.name}が新監督に就任`, t: `${A.TYPE[fresh.type].n}の監督。${A.TYPE[fresh.type].d}。`, why: `${co.name}監督は、信頼を取り戻せずチームを去った` });
  decide.push({ k: 'policy', h: `第${G.season}シリーズの方針は「${np.n}」`, t: `${np.d}。目標は${np.goalText}。`, why: np.why });
  ids(W); L8.ensure(W); const turns = turned(W, RL.review(W, { like: A.roleLike(W.coach, np), fresh: !!fresh }), tell, decide);
  const lead = [`第${s}シリーズが終わった。汐見は${E.rank}位、${h.w}勝${lost}敗。目標の「${pol.goalText}」は${ok ? '達成' : '未達成'}となった。`, `監督が掲げた方針は「${pol.n}」。${ok ? 'その狙いは結果に結びついたと言えるだろう。' : '狙いどおりには進まなかった。'}`, `この日は特別試合も行われ、「${lg.n}」に${leg.won.join('対')}で${lw ? '勝利した' : '敗れた'}。`], clubs = CL.review(W, { table: tb0, s, turns, rn: RL.RN }); if (E.mvp) lead.push(`期間を通じてチームを引っ張った${E.mvp[0]}が、チームMVPに選ばれた。`);
  const head = fresh ? `${co.name}監督が退任、後任は${fresh.name}` : E.rank === 1 ? `第${s}シリーズを制す、次は「${np.n}」` : `第${s}シリーズは${E.rank}位で終了、次は「${np.n}」`;
  Object.assign(clubs[0], { head, lead });
  return { d: date, no: W.no, kind: 'review', clubs, turns, s, w: 0, rkn: `第${s}シリーズ`, head, lead, leg, win: null, rank: E.rank, ok, coach: { name: co.name, n: A.TYPE[co.type].n, say, trust: [was, co.trust] }, pol: { n: pol.n, goalText: pol.goalText }, decide: decide.map(tidy), diary: diaries(W, note, lw, G.line.map(n => C.by(G, n))), wake, news: [...news, ...(E.moves || []), ...(G.news || [])].map(word), note, next: next(G), table: tb, games: [], lg: L8.closing(tb, s) };
}
module.exports = { create, run, birthday, next, table };
