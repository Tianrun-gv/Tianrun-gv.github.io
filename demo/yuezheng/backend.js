/* 阅证网页演示的“后端”。规则从 yuezheng-public 的 Java 和 Python 代码搬来，数据是真实服务录下的（window.YUEZHENG）。
   所有改动只在这个页面的内存里，刷新就恢复。原项目改了规则后，运行 python tools/yuezheng-check.py 会拿真后端逐步比对。 */
const Yuezheng = data => {
  const DB = structuredClone(data), DIMS = ['内容', '表达', '发展等级'], STATES = ['改好了', '改了一些', '没改'], TOP = { 一等: 20, 二等: 15, 三等: 10, 四等: 5 };
  const MESSAGE = '演示模式没有连接模型，这篇也没有录制过，请老师自己打分';
  class Stop extends Error { constructor(status, text, more = {}) { super(text); this.status = status; this.more = more; } }
  const bad = t => { throw new Stop(400, t); }, conflict = t => { throw new Stop(409, t); }, missing = t => { throw new Stop(404, t); };
  const demo = t => { throw new Stop(409, `网页演示里不能${t}。`); };
  const now = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19), copy = x => x === undefined ? null : structuredClone(x);
  const ids = { question: 1, card: 1, photo: 1, share: 1, turn: 1, log: (DB.logs[0]?.id || 0) + 1, assignment: Math.max(...DB.assignments.map(a => a.id)) + 1 };
  let me = null;

  /* ---- 读请求 ---- */
  function text(b, key, limit, name, need) {
    const s = String(b[key] ?? '').replace(/\r\n/g, '\n').trim();
    if (need && !s) bad('还没有填' + name);
    if (s.length > limit) bad(`${name}超过 ${limit} 字`);
    return s;
  }
  const integer = (b, key, low, high, name) => Number.isInteger(b[key]) && b[key] >= low && b[key] <= high ? b[key] : bad(`${name}要在 ${low} 到 ${high} 之间`);
  const pick = (list, b, key, name) => list.includes(b[key]) ? b[key] : bad('请选' + name);
  const personal = t => [['手机号', /(?<!\d)1[3-9]\d{9}(?!\d)/], ['身份证号', /(?<!\d)\d{17}[\dXx](?!\d)/], ['姓名或学号', /(姓名|学号)\s*[:：]/]].filter(x => x[1].test(t)).map(x => x[0]);

  /* ---- 找东西 ---- */
  const student = id => DB.students.find(s => s.id === id), topicOf = a => DB.topics[a.topic_id];
  const assignment = id => DB.assignments.find(a => a.id === id) || missing('没有这次作业');
  const essay = (a, s) => DB.versions.filter(v => v.assignment_id === a && v.student_id === s).sort((x, y) => x.n - y.n);
  const last = (a, s) => essay(a, s).at(-1), version = id => DB.versions.find(v => v.id === id) || missing('没有这篇作文');
  const asked = v => DB.questions.filter(q => q.assignment_id === v.assignment_id && q.student_id === v.student_id);
  const closed = a => !!a.due_at && a.due_at < now(), talk = (a, s) => DB.talks[`${a}-${s}`] ||= { said: 0, times: [], cards: [] };
  const target = v => `${student(v.student_id).name}，《${topicOf(assignment(v.assignment_id)).name}》第 ${v.n} 版`;
  function log(event, who, detail = '', versionId = null, topicId = null) {
    DB.logs.unshift({ id: ids.log++, whoId: me.id, who: me.name, event, clazzId: DB.clazz.id, versionId, topicId, target: who, detail, createdAt: now() });
  }
  const note = (event, v, detail) => log(event, target(v), detail, v.id, assignment(v.assignment_id).topic_id);

  /* ---- 算分（grader/rules.py） ---- */
  const gradeOf = s => s >= 16 ? '一等' : s >= 11 ? '二等' : s >= 6 ? '三等' : '四等';
  function inspect(need, title, body) {
    const n = [...body.replace(/\s/gu, '')].length, named = !!title.trim(), short = Math.max(0, need - n);
    const fragment = !n && !named ? { cap: 0, text: '空白卷，0 分' } : n < 60 ? { cap: 2, text: '只写了标题或一两句话，给 1 到 2 分' }
      : n < 200 ? { cap: 10, text: '不足 200 字，按 10 分以下评分，不再扣字数分' } : n < 400 ? { cap: 20, text: '不足 400 字，按 20 分以下评分，不再扣字数分' } : null;
    return { chars: n, min_chars: need, short_by: short, short_points: fragment ? 0 : Math.floor(short / 50), title_missing: !named, title_points: named ? 0 : 2, typo_points: 0, fragment, dev_capped: null };
  }
  const keyOf = t => `${t.start}-${t.end}`, typosOf = v => [...v.draft.typos.filter(t => !v.review.off_typos.includes(keyOf(t))), ...v.review.more_typos];
  function outcome(v) {
    const { draft, review } = v, scores = {}, waiting = [], doubt = draft.status === 'attention' && !review.accepted;
    for (const d of DIMS) {
      const s = review.items[d]?.score ?? draft.items[d]?.score ?? null;
      if (s === null || doubt && !review.items[d]) waiting.push(d); else scores[d] = s;
    }
    if (waiting.length) return { ready: false, waiting };
    const rules = draft.rules, notes = [], frag = rules.fragment, count = new Set(typosOf(v).map(t => t.wrong + '\0' + t.right)).size;
    const top = TOP[gradeOf(Math.floor((scores.内容 + scores.表达 + 1) / 2))];
    if (scores.发展等级 > top) { notes.push(`发展等级不能高于基础等级，由 ${scores.发展等级} 分调为 ${top} 分`); scores.发展等级 = top; }
    const typo = Math.min(5, count), punct = review.punct, base = DIMS.reduce((n, d) => n + scores[d], 0), deduct = typo + punct + rules.short_points + rules.title_points;
    let final = Math.max(0, (frag ? Math.min(base, frag.cap) : base) - deduct);
    if (frag) { if (frag.cap === 2) final = Math.max(1, final); notes.push(frag.text); }
    const { chars, min_chars, short_by, short_points, title_missing, title_points } = rules;
    return { ready: true, base, deduct, final, notes, scores, grades: Object.fromEntries(DIMS.map(d => [d, gradeOf(scores[d])])),
      deductions: { chars, min_chars, short_by, short_points, title_missing, title_points, typo_count: count, typo_points: typo, punct_points: punct } };
  }
  const only = (x, ...keys) => Object.fromEntries(keys.map(k => [k, x[k] ?? null]));
  /** 学生能看到的内容，逐项列出。 */
  function result(v, o) {
    const { draft, review, recheck } = v, stem = review.show_stem && draft.stem;
    const out = {
      items: Object.fromEntries(DIMS.map(d => [d, { score: o.scores[d], grade: o.grades[d], reason: review.items[d]?.comment ?? draft.items[d]?.reason ?? '', quotes: (draft.items[d]?.quotes || []).map(q => only(q, 'text', 'start', 'end')) }])),
      total: only(o, 'base', 'deduct', 'final', 'notes'), deductions: o.deductions, typos: typosOf(v).map(t => only(t, 'wrong', 'right', 'start', 'end')),
      stem: stem ? { total: stem.total, dims: Object.fromEntries(Object.entries(stem.dims).map(([k, x]) => [k, only(x, 'score', 'reason', 'quote')])) } : null,
      advice: draft.advice.filter((_, i) => !review.off_advice.includes(i)).map(a => only(a, 'problem', 'suggestion', 'quote')), note: review.note,
    };
    const followup = (recheck?.items || []).flatMap((x, i) => recheck.teacher[i] ? [{ problem: x.problem, quote: x.quote, state: recheck.teacher[i], changes: recheck.teacher[i] === '没改' ? [] : x.changes }] : []);
    if (followup.length) out.followup = followup;
    return out;
  }
  const same = (a, b) => a === b || !!a && !!b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k]));
  const fresh = () => ({ items: {}, accepted: false, punct: 0, show_stem: true, note: '', off_typos: [], more_typos: [], off_advice: [] });

  /* ---- 改稿核对（grader/recheck.py）。没有模型时只列出改动，结论留给老师 ---- */
  const cut = t => [...t.matchAll(/[^\s。！？!?][^。！？!?\n]*[。！？!?]*[”’」』）)]*/g)].map(m => [m.index, m.index + m[0].length]);
  /** 和 Python 的 difflib 一样：先找最长的相同段，再分别看它两边。返回不同的段 [i, j, k, m]。 */
  function differ(a, b) {
    const blocks = [], look = [[0, a.length, 0, b.length]];
    while (look.length) {
      const [lo, hi, low, high] = look.pop();
      let bi = lo, bj = low, size = 0, runs = {};
      for (let i = lo; i < hi; i++) {
        const next = {};
        for (let j = low; j < high; j++) if (a[i] === b[j]) {
          const k = next[j] = (runs[j - 1] || 0) + 1;
          if (k > size) [bi, bj, size] = [i - k + 1, j - k + 1, k];
        }
        runs = next;
      }
      if (size) { blocks.push([bi, bj, size]); look.push([lo, bi, low, bj], [bi + size, hi, bj + size, high]); }
    }
    const out = [];
    let i = 0, j = 0;
    for (const [x, y, n] of [...blocks.sort((p, q) => p[0] - q[0] || p[1] - q[1]), [a.length, b.length, 0]]) {
      if (i < x || j < y) out.push([i, x, j, y]);
      [i, j] = [x + n, y + n];
    }
    return out;
  }
  function compare(v) {
    const old = essay(v.assignment_id, v.student_id).filter(x => x.n < v.n && x.pub).at(-1), advice = old?.pub.content.advice;
    if (!advice?.length) return null;
    const none = { text: '', start: -1, end: -1 }, xs = cut(old.text), ys = cut(v.text), words = (t, spans) => spans.map(([s, e]) => t.slice(s, e));
    const side = (t, spans, i, j) => i === j ? { ...none, after: i ? i - 1 : null } : { text: t.slice(spans[i][0], spans[j - 1][1]), start: spans[i][0], end: spans[j - 1][1] };
    const moves = differ(words(old.text, xs), words(v.text, ys)).map(([i, j, k, m]) => [side(old.text, xs, i, j), side(v.text, ys, k, m)]);
    if (old.title.trim() !== v.title.trim()) moves.unshift([{ ...none, text: old.title.trim() }, { ...none, text: v.title.trim() }]);
    const near = advice.map(a => {
      const lo = a.quote ? old.text.indexOf(a.quote) : -1, hi = lo + (a.quote || '').length;
      return lo < 0 ? [] : moves.flatMap(([x, y], i) => {
        if (x.start >= 0) return x.start < hi && lo < x.end ? [i] : [];
        const p = x.after;
        return y.start >= 0 && p != null && (xs[p][1] === hi || p + 1 < xs.length && xs[p + 1][0] === lo || lo <= xs[p][0] && xs[p][0] < hi) ? [i] : [];
      });
    });
    const free = moves.some((_, i) => !near.some(n => n.includes(i))), plain = ({ after, ...x }) => x;
    return { n: old.n, teacher: {}, items: advice.map((a, k) => ({ ...only(a, 'problem', 'suggestion', 'quote'), state: near[k].length || free ? null : '没改', changes: near[k].map(i => ({ before: plain(moves[i][0]), after: plain(moves[i][1]) })) })) };
  }

  /* ---- 老师 ---- */
  const stateOf = v => !v ? 'none' : v.pub ? 'published' : v.status !== 'done' ? v.status : { ready: 'ready', manual: 'waiting' }[v.draft.status] || 'attention';
  const head = a => ({ ...only(a, 'id', 'topic_id', 'due_at', 'timed', 'allow_guide', 'created_at'), topic: topicOf(a).name, clazz_id: DB.clazz.id, clazz: DB.clazz.name });
  const waitingReply = (a, s) => DB.questions.some(q => q.assignment_id === a && q.student_id === s && q.reply === null);
  const byDate = () => [...DB.assignments].sort((x, y) => x.created_at < y.created_at ? 1 : x.created_at > y.created_at ? -1 : y.id - x.id);
  function rows(a) {
    return DB.students.map(s => {
      const v = last(a.id, s.id), o = v?.status === 'done' ? outcome(v) : null;
      return { student_id: s.id, student: s.name, version_id: v?.id ?? null, n: v?.n ?? null, title: v?.title ?? null, state: stateOf(v), asking: waitingReply(a.id, s.id),
        shared: essay(a.id, s.id).some(x => x.share?.status === 'SHARED'), rounds: talk(a.id, s.id).said, care: false, final: v?.pub ? v.pub.content.total.final : o?.ready ? o.final : null };
    });
  }
  function home() {
    return { clazzes: [{ id: DB.clazz.id, name: DB.clazz.name, students: DB.students.map(s => only(s, 'id', 'name')) }], assignments: byDate().map(a => {
      const list = rows(a), counts = {};
      list.forEach(r => counts[r.state] = (counts[r.state] || 0) + 1);
      return { ...head(a), counts, asking: list.filter(r => r.asking).length };
    }) };
  }
  const questionsOf = v => asked(v).map(q => only(q, 'id', 'n', 'about', 'text', 'asked_at', 'reply', 'replied_at')), shareOf = v => v.share ? only(v.share, 'status', 'note') : null;
  function review(v) {
    const m = { ...only(v, 'id', 'n', 'assignment_id', 'student_id', 'title', 'text', 'status', 'message', 'photos', 'recheck'), versions: essay(v.assignment_id, v.student_id).map(x => only(x, 'id', 'n')), student: student(v.student_id).name,
      rounds: talk(v.assignment_id, v.student_id).said, topic: topicOf(assignment(v.assignment_id)), questions: questionsOf(v), share: shareOf(v), steps: v.status === 'done' ? v.steps : [] };
    if (v.status !== 'done') return m;
    const o = outcome(v);
    Object.assign(m, { draft: v.draft, evidence: v.evidence, recorded_at: v.recorded_at, review: v.review, outcome: o });
    if (v.pub) Object.assign(m, { published_at: v.pub.time, changed: !o.ready || !same(result(v, o), v.pub.content) });
    return m;
  }
  function manual(v) {
    Object.assign(v, { status: 'done', message: null, evidence: null, recorded_at: null, review: fresh(),
      draft: { status: 'manual', flags: [], items: {}, typos: [], rules: inspect(topicOf(assignment(v.assignment_id)).min_chars, v.title, v.text), advice: [], stem: null } });
    note('老师自己评', v);
  }
  function typo(v, b) {
    const r = v.review, say = t => `${t.wrong} → ${t.right}`;
    if (b.wrong == null) {
      const i = r.more_typos.findIndex(t => keyOf(t) === b.key), t = v.draft.typos.find(t => keyOf(t) === b.key);
      if (i >= 0) { note('取消错别字', v, say(r.more_typos[i])); r.more_typos.splice(i, 1); return; }
      if (!t) missing('没有这个错别字');
      r.off_typos = r.off_typos.filter(k => k !== b.key);
      if (b.off) r.off_typos.push(b.key);
      return note(b.off ? '取消错别字' : '恢复错别字', v, say(t));
    }
    const wrong = text(b, 'wrong', 10, '错字', true), right = text(b, 'right', 10, '正确写法', true), at = v.text.indexOf(wrong);
    if (at < 0) bad(`作文里没有找到“${wrong}”`);
    if (v.text.indexOf(wrong, at + 1) >= 0) bad(`“${wrong}”在作文里不止一处，请连着前后的字多写几个，好找准是哪一处`);
    if (wrong === right) bad('两种写法一样');
    const start = [...v.text.slice(0, at)].length, t = { wrong, right, quote: wrong, start, end: start + [...wrong].length };
    const near = typosOf(v).find(x => x.start < t.end && t.start < x.end);
    if (near) bad(`和列表里的“${near.wrong}”是同一处，不用重复加`);
    if (r.off_typos.includes(keyOf(t))) r.off_typos = r.off_typos.filter(k => k !== keyOf(t)); else r.more_typos.push(t);
    note('补错别字', v, say(t));
  }
  function item(v, b) {
    const d = pick(DIMS, b, 'item', '要改的项目'), ai = v.draft.items[d], was = ai?.score ?? null;
    if (b.undo) { delete v.review.items[d]; return note('恢复草稿', v, d); }
    const score = integer(b, 'score', 0, 20, '分数'), comment = text(b, 'comment', 500, '评语'), more = text(b, 'note', 200, '说明');
    const reason = was !== null && score !== was ? pick(DB.meta.reasons, b, 'reason', '改分的原因') : null;
    if (reason === '其他' && !more) bad('选“其他”时请写一句说明');
    v.review.items[d] = { score, comment: comment === (ai?.reason ?? '') ? null : comment, reason, note: more };
    note(reason ? '改分' : was === null ? '定分' : '确认分数', v, `${d}${was === null ? '' : `：AI ${was} 分`}，老师 ${score} 分${reason ? '。原因：' + reason : ''}${more ? '，' + more : ''}`);
  }
  function recheck(v, b) {
    const r = v.recheck || missing('没有改稿核对');
    if (b.all) {
      const left = r.items.flatMap((x, i) => x.state && !r.teacher[i] ? [i] : []);
      if (!left.length) conflict('没有还要确认的');
      left.forEach(i => r.teacher[i] = r.items[i].state);
      return note('确认改稿核对', v, `同意 AI 的 ${left.length} 条判断`);
    }
    const i = integer(b, 'index', 0, r.items.length - 1, '建议的序号'), state = pick(STATES, b, 'state', '结论'), was = r.items[i].state || '没有判断';
    r.teacher[i] = state;
    note(state === was ? '确认改稿核对' : '更正改稿核对', v, `${r.items[i].problem}：AI ${was}，老师 ${state}`);
  }
  function publish(v) {
    const o = outcome(v);
    if (!o.ready) conflict('还有没定分的项目：' + o.waiting.join('、'));
    const content = copy(result(v, o));
    if (v.pub && same(content, v.pub.content)) conflict('内容没有变化，不用再发布');
    note(v.pub ? '更新发布' : '发布给学生', v, `总分 ${o.final}`);
    v.pub = { time: now(), content };
  }
  function act(v, action, b, method) {
    if (action === 'reply') {
      const q = asked(v).find(q => q.id === b.question_id) || missing('没有这个问题'), t = text(b, 'reply', 500, '回复', true);
      if (q.reply !== null) conflict('这个问题已经回复过了');
      Object.assign(q, { reply: t, replied_at: now() });
      return note('回复疑问', v, t);
    }
    if (action === 'share') {
      if (method === 'DELETE') {
        if (!v.share || v.share.status === 'DECLINED') missing('没有这条推荐');
        v.share = null;
        return note('撤下佳作', v);
      }
      if (!v.pub) conflict('先把结果发给学生，再推荐');
      if (v.share) conflict(v.share.status === 'DECLINED' ? '学生不想分享这一篇' : '这一篇已经推荐过了');
      const found = personal(v.title + '\n' + v.text);
      if (found.length) conflict(`文中好像有${found.join('、')}，不能分享给全班`);
      v.share = { id: ids.share++, status: 'ASKED', note: text(b, 'note', 200, '推荐理由', true), at: 0 };
      return note('推荐佳作', v, v.share.note);
    }
    if (last(v.assignment_id, v.student_id) !== v) conflict('学生已经交了新的一版，旧版只能看');
    if (action === 'manual' || action === 'grade') {
      if (v.status !== 'waiting') conflict('这篇已经在评，或者评过了');
      return action === 'manual' ? manual(v) : demo('让 AI 重新评');
    }
    if (v.status !== 'done') conflict('评分草稿还没有出来');
    const r = v.review;
    switch (action) {
      case 'item': return item(v, b);
      case 'typo': return typo(v, b);
      case 'recheck': return recheck(v, b);
      case 'publish': return publish(v);
      case 'accept':
        if (v.draft.status !== 'attention' || !DIMS.every(d => v.draft.items[d])) bad('请逐项打分');
        r.accepted = true;
        return note('看过疑点，采用两遍的平均分', v);
      case 'punct':
        r.punct = integer(b, 'points', 0, 5, '标点扣分');
        return note('标点扣分', v, `扣 ${r.punct} 分`);
      case 'advice': {
        const i = integer(b, 'index', 0, Math.max(0, v.draft.advice.length - 1), '建议的序号');
        if (!v.draft.advice.length) missing('没有这条建议');
        r.off_advice = r.off_advice.filter(x => x !== i);
        if (b.off) r.off_advice = [...r.off_advice, i].sort((x, y) => x - y);
        return note(b.off ? '去掉建议' : '恢复建议', v, v.draft.advice[i].problem);
      }
      case 'note': r.note = text(b, 'note', 500, '给学生的话'); return;
      case 'stem': r.show_stem = !!b.show; return;
      case 'reject': {
        const reason = pick(DB.meta.rejects, b, 'reason', '驳回的原因'), more = text(b, 'note', 200, '说明');
        if (v.pub) conflict('已经发布过，不能整篇驳回，可以逐项改');
        if (v.draft.status === 'manual') bad('这篇没有 AI 草稿');
        if (reason === '其他' && !more) bad('选“其他”时请写一句说明');
        note('驳回草稿', v, reason + (more ? '，' + more : ''));
        return manual(v);
      }
      default: missing('没有这个操作');
    }
  }
  const brief = r => ({ scores: Object.fromEntries(DIMS.map(d => [d, r.items[d].score])), final: r.total.final, deductions: r.deductions, typos: r.typos,
    advice: r.advice.map(a => ({ problem: a.problem, quote: /这一句|这几句/.test(a.problem) ? a.quote : '' })) });
  function stats(a) {
    const ai = { same: 0, up: 0, down: 0, reasons: {} }, list = [];
    for (const s of DB.students) {
      const v = essay(a.id, s.id).filter(x => x.pub).at(-1);
      if (!v) continue;
      list.push({ ...brief(v.pub.content), version_id: v.id, student: s.name });
      for (const d of DIMS) {
        if (!v.draft.items[d]) continue;
        const gap = v.pub.content.items[d].score - v.draft.items[d].score, why = v.review.items[d]?.reason;
        ai[gap ? gap > 0 ? 'up' : 'down' : 'same']++;
        if (gap && why) ai.reasons[why] = (ai.reasons[why] || 0) + 1;
      }
    }
    return { rows: list, ai };
  }
  const progress = () => byDate().map(a => {
    const list = DB.students.map(s => [s, essay(a.id, s.id)]);
    return { id: a.id, topic: topicOf(a).name, created_at: a.created_at, total: list.length, missing: list.filter(x => !x[1].length).map(x => x[0].name), handed: list.filter(x => x[1].length).length, published: list.filter(x => x[1].some(v => v.pub)).length };
  });
  function guide(a, s, teacher) {
    const t = talk(a.id, s), lines = DB.guide.slice(0, t.said * 2).map((m, i) => ({ ...m, time: t.times[i >> 1] }));
    return { messages: lines.map(m => teacher ? m : only(m, 'n', 'who', 'kind', 'text', 'ref')), cards: t.cards };
  }
  function assign(b, a) {
    const due = text(b, 'due_at', 30, '截止时间') || null, made = a || { id: 0, created_at: now() };
    if (due && due.padEnd(19, ':00') !== made.due_at && due < now()) bad('截止时间已经过了');
    if (!a) {
      if (!DB.topics[b.topic_id]) bad('请选题目');
      made.topic_id = b.topic_id;
      made.id = ids.assignment++;
      DB.assignments.push(made);
    }
    Object.assign(made, { due_at: due, timed: !!b.timed, allow_guide: !!b.allow_guide && !b.timed });
    log(a ? '修改作业' : '布置作业', `《${topicOf(made).name}》，${DB.clazz.name}`, due ? '截止 ' + due.replace('T', ' ').replace(/^(.{16}):00$/, '$1') : '不限时间', null, made.topic_id);
    return { id: made.id };
  }
  function dropAssignment(a) {
    if ([...DB.versions, ...DB.photos].some(v => v.assignment_id === a.id) || DB.writings.some(w => w.assignment_id === a.id) || DB.students.some(s => talk(a.id, s.id).said || talk(a.id, s.id).cards.length)) conflict('已经有学生在写或者交过了，不能删除');
    DB.assignments = DB.assignments.filter(x => x !== a);
    log('删除作业', `《${topicOf(a).name}》，${DB.clazz.name}`, '', null, a.topic_id);
  }

  /* ---- 学生 ---- */
  const brow = a => ({ ...only(a, 'id', 'due_at', 'timed'), closed: closed(a) }), open = a => only(topicOf(a), 'id', 'name', 'genre', 'min_chars', 'material', 'requirements');
  const writing = a => DB.writings.find(w => w.assignment_id === a.id && w.student_id === me.id);
  const work = a => ({ ...brow(a), guide: a.allow_guide && !a.timed, topic: open(a), questions: last(a.id, me.id) ? questionsOf(last(a.id, me.id)) : [], writing: writing(a) ? only(writing(a), 'title', 'text', 'saved_at') : null,
    versions: essay(a.id, me.id).map(v => ({ ...only(v, 'n', 'title', 'text', 'submitted_at', 'photos'), published_at: v.pub?.time ?? null, result: v.pub?.content ?? null, share: shareOf(v) })) });
  const mine = () => byDate().map(a => {
    const v = last(a.id, me.id), q = DB.questions.filter(q => q.assignment_id === a.id && q.student_id === me.id).at(-1);
    return { ...brow(a), topic: topicOf(a).name, state: v ? v.pub ? 'published' : 'reviewing' : writing(a) ? 'writing' : 'new', final: v?.pub?.content.total.final ?? null, n: v?.n ?? null,
      asked: q ? q.reply === null ? 'waiting' : 'replied' : null, invited: essay(a.id, me.id).some(x => x.share?.status === 'ASKED') };
  });
  function submit(a, b) {
    const before = last(a.id, me.id), title = text(b, 'title', 60, '标题').replace(/\n/g, ' '), body = text(b, 'text', 4000, '正文', true), found = personal(title + '\n' + body);
    if (closed(a) && !before) conflict('这次作业已经截止了，请联系老师');
    if (found.length && !b.confirmed) throw new Stop(422, `文中好像有${found.join('、')}。题目要求不泄露个人信息，建议先删掉`, { personal: found });
    if (before && !before.pub) conflict('上一版老师还在评阅，评完再交');
    if (before && before.title === title && before.text === body) conflict('和上一版一样，还没有修改');
    const v = { id: Math.max(...DB.versions.map(x => x.id)) + 1, n: (before?.n || 0) + 1, assignment_id: a.id, student_id: me.id, title, text: body, submitted_at: now(), status: 'waiting', message: MESSAGE, steps: [], recheck: null, share: null, pub: null,
      photos: DB.photos.filter(p => p.assignment_id === a.id && p.student_id === me.id).map(p => p.id) };
    DB.photos = DB.photos.filter(p => !v.photos.includes(p.id));
    v.recheck = compare(v);
    DB.versions.push(v);
    DB.writings = DB.writings.filter(w => w !== writing(a));
    note('提交作文', v);
    const t = topicOf(a), c = DB.cards[t.id];
    if (c && !t.card) {  // 第一次有人交这道题时，系统会先准备审题卡
      t.card = { ...c, time: now() };
      ids.log++;  // 系统自己的记录，老师看不到，只占一个编号
    }
  }
  function ask(a, b) {
    const v = last(a.id, me.id) || missing('没有这篇作文');
    if (!v.pub) conflict('老师还没有评好，等看到结果再问');
    const about = pick(['内容', '表达', '发展等级', '扣分', '修改建议', '其他'], b, 'about', '想问的是哪一项'), t = text(b, 'text', 300, '疑问', true), before = asked(v).filter(q => q.n === v.n);
    if (before.some(q => q.reply === null)) conflict('上一个问题老师还没有回复，等回复了再问');
    if (before.length >= 5) conflict('这一版已经问了 5 次，请当面找老师聊聊');
    DB.questions.push({ id: ids.question++, assignment_id: a.id, student_id: me.id, n: v.n, about, text: t, asked_at: now(), reply: null, replied_at: null });
    note('提出疑问', v, `${about}：${t}`);
  }
  function decide(a, b) {
    const v = essay(a.id, me.id).find(x => x.n === b.n) || missing('没有这篇作文'), s = v.share || missing('没有这条推荐'), was = s.status;
    Object.assign(s, { status: b.agree ? 'SHARED' : 'DECLINED', at: ids.turn++ });
    note(b.agree ? '同意分享' : was === 'SHARED' ? '收回分享' : '不同意分享', v);
  }
  const showcase = () => DB.versions.filter(v => v.share?.status === 'SHARED').sort((x, y) => y.share.at - x.share.at).map(v => {
    const a = assignment(v.assignment_id), own = v.student_id === me.id, see = !!last(a.id, me.id) || closed(a);
    return { id: v.share.id, topic: topicOf(a).name, open: see, mine: own, ...(!see || own ? { assignment_id: a.id } : {}), ...(see ? { title: v.title, text: v.text, note: v.share.note } : {}) };
  });
  const growth = () => DB.assignments.map(a => [a, essay(a.id, me.id)]).filter(x => x[1].some(v => v.pub)).sort((x, y) => x[1][0].submitted_at < y[1][0].submitted_at ? -1 : 1)
    .map(([a, list]) => ({ id: a.id, topic: topicOf(a).name, versions: list.filter(v => v.pub).map(v => ({ ...brief(v.pub.content), n: v.n, title: v.title, submitted_at: v.submitted_at, note: v.pub.content.note, followup: v.pub.content.followup || [] })) }));
  function myGuide(a) {
    const g = guide(a, me.id), t = talk(a.id, me.id), next = topicOf(a).id === DB.guide_topic ? DB.guide[t.said * 2]?.text : '';
    return { ...g, left: 10 - t.said, suggest: next || '' };
  }
  function talkTo(a, method, path, b) {
    if (!a.allow_guide || a.timed) throw new Stop(403, '老师没有为这次作业开启构思引导');
    const t = talk(a.id, me.id);
    if (path[0] === 'cards') {
      if (method === 'DELETE') t.cards = t.cards.filter(c => c.id !== +path[1]);
      else {
        const s = text(b, 'text', 200, '构思卡', true);
        if (t.cards.length >= 12) conflict('最多记 12 条，先删掉用不上的');
        if (t.cards.some(c => c.text === s)) conflict('已经记过了');
        t.cards.push({ id: ids.card++, text: s });
      }
    } else if (method === 'POST') {
      if (closed(a)) conflict('这次作业已经截止了');
      const said = text(b, 'text', 300, '想说的话', true), found = personal(said);
      if (found.length) bad(`里面好像有${found.join('、')}，请删掉再发`);
      if (t.said >= 10) conflict('这次已经聊了 10 轮，先动笔试试吧');
      if (topicOf(a).id !== DB.guide_topic || said !== DB.guide[t.said * 2]?.text) conflict('演示模式没有连接模型，只能看录好的对话');
      if (!t.said) log('开始构思引导', `《${topicOf(a).name}》`, '', null, a.topic_id);
      t.said++;
      t.times.push(now());
    }
    return myGuide(a);
  }
  function photos(a, method, path, b) {
    const list = () => DB.photos.filter(p => p.assignment_id === a.id && p.student_id === me.id);
    if (method === 'GET') return list().map(p => ({ id: p.id, found: DB.photo }));
    if (method === 'DELETE') { DB.photos = DB.photos.filter(p => p.id !== +path[0]); return {}; }
    if (b.image !== SAMPLE) conflict('演示模式没有连接模型，只能识别示例照片');
    if (list().length >= 6) conflict('一篇最多传 6 页');
    const p = { id: ids.photo++, assignment_id: a.id, student_id: me.id };
    DB.photos.push(p);
    return { id: p.id, found: DB.photo };
  }

  /* ---- 接口 ---- */
  const SAMPLE = 'data:image/jpeg;base64,' + btoa('sample');
  function teacher(method, [what, id, more, extra], b) {
    const get = method === 'GET';
    if (what === 'meta') return DB.meta;
    if (what === 'home') return home();
    if (what === 'logs') return DB.logs.slice(0, 300);
    if (what === 'clazzes') return get ? progress() : demo('换课本');
    if (what === 'topics') return !get ? demo('改题目') : id ? DB.topics[id] || missing('没有这道题') : Object.values(DB.topics).map(t => ({ ...only(t, 'id', 'name', 'genre', 'min_chars', 'material', 'requirements', 'own'), exemplars: t.exemplars.length, card: !!t.card }));
    if (what === 'materials') {
      if (get) return { ...DB.materials, news: DB.materials.news.filter(n => n.status !== 'no') };
      const n = id === 'news' && DB.materials.news.find(n => n.id === +more);
      if (!n) demo('改素材');
      n.status = pick(['used', 'no', 'pending'], b, 'status', '用不用');
      if (n.status === 'used') n.themes = b.themes || [];
      log('审核新闻', n.title, { used: '可以用', no: '不用', pending: '收回' }[n.status]);
      DB.logs[0].clazzId = null;
      return {};
    }
    if (what === 'versions') {
      const v = version(+id);
      if (more) act(v, more, b, method);
      return review(v);
    }
    if (!id) return assign(b);
    const a = assignment(+id);
    if (more === 'stats') return stats(a);
    if (more === 'guide') return { ...guide(a, +extra, true), student: student(+extra).name, topic: topicOf(a).name, clazz_book: DB.book };
    if (more === 'essays') return demo('替学生录入作文');
    return get ? { ...head(a), rows: rows(a) } : method === 'PUT' ? assign(b, a) && {} : dropAssignment(a) || {};
  }
  function learner(method, [what, id, more, ...rest], b) {
    if (what === 'growth') return growth();
    if (what === 'showcase') return showcase();
    if (!id) return mine();
    const a = assignment(+id);
    if (more === 'guide' || more === 'cards') return talkTo(a, method, [more, ...rest], b);
    if (more === 'photos') return photos(a, method, rest, b);
    if (more === 'check') return only(inspect(topicOf(a).min_chars, text(b, 'title', 60, '标题'), text(b, 'text', 4000, '正文')), 'chars', 'min_chars', 'short_by', 'title_missing');
    if (more === 'writing') {
      const w = { assignment_id: a.id, student_id: me.id, title: text(b, 'title', 60, '标题').replace(/\n/g, ' '), text: text(b, 'text', 4000, '正文'), saved_at: now() };
      DB.writings = [...DB.writings.filter(x => x !== writing(a)), w];
      return { saved_at: w.saved_at };
    }
    if (more) ({ submit, questions: ask, share: decide })[more](a, b);
    return work(a);
  }
  function call(method, path, b = {}) {
    const [area, ...rest] = path.split('/').filter(Boolean);
    if (area === 'me') return { me, demo: true };
    if (area === 'demo') return DB.demo;
    if (area === 'demo-login') return me = DB.demo.find(u => u.username === b.username) || missing('没有这个演示身份');
    if (area === 'logout') { me = null; return {}; }
    if (!me) throw new Stop(401, '请先登录');
    if (area === 'teacher') return teacher(method, rest, b);
    if (area === 'student') return learner(method, rest, b);
    if (area === 'admin' && method === 'GET') return DB.admin[rest[0]];
    return demo('改账号和班级');
  }
  return { SAMPLE, call(method, path, body) { try { return [200, copy(call(method, path, body))]; } catch (e) { if (!(e instanceof Stop)) throw e; return [e.status, { error: e.message, ...e.more }]; } } };
};
if (typeof module !== 'undefined') module.exports = Yuezheng;
else {
  const app = Yuezheng(window.YUEZHENG), real = window.fetch;
  window.fetch = async (url, o = {}) => {
    const path = String(url);
    if (path === 'sample-handwriting.jpg') return new Response(new Blob(['sample'], { type: 'image/jpeg' }));
    if (path.startsWith('/api/photos/')) return { blob: () => Promise.reject(Error('演示里的示例照片已经是正的，不用转。')) };
    if (!path.startsWith('/api/')) return real(url, o);
    const slow = /\/(guide|photos)$/.test(path) && o.method === 'POST';  // 录好的回复也停一下，看得出是在等
    await new Promise(r => setTimeout(r, slow ? 900 : 60));
    const [status, data] = app.call(o.method || 'GET', path.slice(4), o.body ? JSON.parse(o.body) : {});
    return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  };
}
