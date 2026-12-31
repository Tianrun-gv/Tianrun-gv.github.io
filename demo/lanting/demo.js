/* 兰亭趣背诵练习的规则，从 retell-agent 的 modes.py、coach.py、feedback.py 搬到浏览器里（没有模型时的那套）。
   改了原项目的规则后，运行 python tools/lanting-check.py，会拿原程序逐步比对，不一致就报出来。 */
const Recite = (() => {
  const plain = t => t.replace(/[^\p{L}\p{N}_]/gu, '');
  const clauses = t => t.replace(/[“”‘’《》]/g, '').split(/[，。；：！？、\s]+/).filter(Boolean);
  const good = s => s === '一致' || s === '对';
  const sum = a => a.reduce((x, y) => x + +y, 0);
  class NotAllowed extends Error {}
  let POEMS, CARDS, SOUND;

  function units(text) {
    const out = [];
    let k = 0;
    for (const whole of text.split(/[。！？；]/)) {
      const n = clauses(whole).length, ks = Array.from({ length: n }, (_, i) => k + i);
      k += n;
      if (n <= 3) out.push(ks); else for (let i = 0; i < n; i += 2) out.push(ks.slice(i, i + 2));
    }
    return out.filter(u => u.length);
  }

  /* ---- 和 Python difflib.SequenceMatcher(autojunk=False) 结果相同 ---- */
  function blocks(a, b) {
    const at = new Map(), found = [], todo = [[0, a.length, 0, b.length]];
    [...b].forEach((c, j) => at.has(c) ? at.get(c).push(j) : at.set(c, [j]));
    while (todo.length) {
      const [alo, ahi, blo, bhi] = todo.pop();
      let bi = alo, bj = blo, size = 0, row = new Map();
      for (let i = alo; i < ahi; i++) {
        const next = new Map();
        for (const j of at.get(a[i]) || []) {
          if (j < blo) continue;
          if (j >= bhi) break;
          const n = (row.get(j - 1) || 0) + 1;
          next.set(j, n);
          if (n > size) { bi = i - n + 1; bj = j - n + 1; size = n; }
        }
        row = next;
      }
      if (!size) continue;
      found.push([bi, bj, size]);
      if (alo < bi && blo < bj) todo.push([alo, bi, blo, bj]);
      if (bi + size < ahi && bj + size < bhi) todo.push([bi + size, ahi, bj + size, bhi]);
    }
    found.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const out = [];
    for (const [i, j, n] of found) {
      const p = out.at(-1);
      if (p && p[0] + p[2] === i && p[1] + p[2] === j) p[2] += n; else out.push([i, j, n]);
    }
    return [...out, [a.length, b.length, 0]];
  }
  function opcodes(a, b) {
    const out = [];
    let i = 0, j = 0;
    for (const [x, y, n] of blocks(a, b)) {
      const kind = i < x && j < y ? 'replace' : i < x ? 'delete' : j < y ? 'insert' : '';
      if (kind) out.push([kind, i, x, j, y]);
      i = x + n; j = y + n;
    }
    return out;
  }

  function compare(original, said) {
    const parts = clauses(original), ref = parts.join(''), got = plain(said), where = new Map();
    for (const [i, j, n] of blocks(ref, got)) for (let k = 0; k < n; k++) where.set(i + k, j + k);
    let pos = 0, prev = 0;
    const spans = parts.map(p => { const s = [...p].map((_, i) => where.get(pos + i) ?? null); pos += p.length; return s; });
    return parts.map((p, n) => {
      const idx = spans[n], hit = idx.filter(x => x !== null), later = spans.slice(n + 1).flat().filter(x => x !== null);
      const last = n + 1 === parts.length, first = last ? got.length : spans[n + 1][0], stop = later.length ? Math.min(...later) : got.length;
      let end;
      if (first !== null || !hit.length) end = first === null ? stop : first;
      else {
        const left = p.length - 1 - idx.findLastIndex(x => x !== null), gap = stop - hit.at(-1) - 1, i = spans[n + 1].findIndex(x => x !== null);
        const lead = i < 0 ? null : i, need = lead === null ? parts[n + 1].length : lead;
        end = hit.at(-1) + 1 + Math.min(left, lead === null && gap < need ? gap : Math.max(0, gap - need));
      }
      const piece = got.slice(prev, Math.max(prev, end));
      prev = Math.max(prev, end);
      return { status: !hit.length && !piece ? '漏背' : piece === p ? '对' : piece ? '有错' : '漏背', said: piece };
    });
  }

  /* ---- 反馈 ---- */
  const nameOf = p => `《${p.title}》` + (p.author ? `（${p.author}）` : '');
  function otherPoem(original, said) {
    const own = new Set(clauses(original)), mine = plain(original);
    said = plain(said);
    let top = 0, best = null;
    for (const p of POEMS) {
      if (mine === p.items.join('')) continue;
      const n = sum(p.items.map(c => c.length > 2 && !own.has(c) && said.includes(c) ? c.length : 0));
      if (n > top) { top = n; best = p; }
    }
    return top >= 8 && top * 2 >= said.length ? best : null;
  }
  const sourceOf = (piece, own) => piece.length < 4 || own.includes(piece) ? null : POEMS.find(p => p.items.includes(piece)) || null;
  function overview(items, ok) {
    const right = ok.filter(Boolean).length, wrong = ok.flatMap((g, k) => g ? [] : [k + 1]);
    return items.length > 1 && right ? `一共 ${items.length} 小句，你背对了 ${right} 句。` + (wrong.length > 1 ? `要改的是第 ${wrong.join('、')} 小句。` : '') : '';
  }
  function startOver(p, items, said) {
    const other = otherPoem(p.original, said), title = nameOf(p), size = items[0].length;
    const what = other ? `你背的是${nameOf(other)}，这次要背的是${title}。不是错了几个字，是整首背成了另一首。` : `你背的内容和${title}对不上，是整首没想起来，不是错了几个字。`;
    const same = items.every(x => x.length === size) ? `，每小句 ${size} 个字` : '';
    return what + `怎么改：${other ? '先不管刚才那首，' : ''}想想题目“${p.title}”在说什么。这一首共 ${items.length} 小句${same}，第一句的第一个字是“${items[0][0]}”。试着从头背一遍，想起几句背几句。`;
  }
  const sounds = t => [...t].map(c => SOUND[c] || c).join(' ');
  function clause(items, k, said, tries, whole = '') {
    const c = items[k], before = k ? `“${items[k - 1]}”的下一句` : '全文的第一句', head = `第 ${k + 1} 小句（${before}）`;
    if (plain(whole).includes(c) && !tries && (!said.includes(c) || items.some(x => x !== c && said.includes(x))))
      return `${head}你会背，只是顺序放错了。怎么改：` + (k ? `从“${items[k - 1]}”开始接着往下背。` : '想想哪一句该在最前面，从头按顺序再背一遍。');
    if (!said) return tries ? `${head}还没想起来。给你一点线索：这一句有 ${c.length} 个字，第一个字是“${c[0]}”。`
      : `${head}漏了。怎么改：` + (k ? `把“${items[k - 1]}”再念一遍，顺着往下接。` : '先想想题目说的是什么，再从头起一句。');
    if (items.includes(said)) return `${head}背成了第 ${items.indexOf(said) + 1} 小句“${said}”。` + (tries ? `线索：这一句的第一个字是“${c[0]}”。` : `怎么改：想想${before}应该接什么。`);
    const src = sourceOf(said, items);
    if (src) return `${head}串到别的诗了：“${said}”是${nameOf(src)}里的。` + (tries ? `线索：这一句的第一个字是“${c[0]}”。` : `怎么改：回到这一首，想想${before}是什么。`);
    const ops = c.length === said.length ? [...c].flatMap((x, i) => x === said[i] ? [] : [['replace', i, i + 1, i, i + 1]]) : opcodes(c, said);
    if (sum(ops.map(([, a, b, d, e]) => Math.max(b - a, e - d))) * 2 > c.length)
      return `${head}整句没对上：你背的是“${said.slice(0, 20)}”。` + (tries ? `线索：这一句有 ${c.length} 个字，第一个字是“${c[0]}”。` : `怎么改：不用一个字一个字改，重新想想${before}是什么。`);
    const says = [], cues = [];
    for (const [kind, a, b, d, e] of ops) {
      if (kind === 'insert') { says.push(`多了“${said.slice(d, e)}”`); cues.push('把多出来的字去掉'); }
      else if (kind === 'delete') { says.push((a ? `“${c.slice(0, a)}”后面` : '开头') + `少了 ${b - a} 个字`); cues.push(`少的字读“${sounds(c.slice(a, b))}”`); }
      else { says.push((b - a === 1 ? `第 ${a + 1} 个字` : `第 ${a + 1} 到 ${b} 个字`) + `“${said.slice(d, e)}”错了`); cues.push(`正确的字读“${sounds(c.slice(a, b))}”`); }
    }
    return `${head}你背的是“${said}”，${says.join('，')}。` + (tries ? `线索：${cues.join('，')}。` : '怎么改：其他字都对，只改这里，再把整句背一遍。');
  }

  /* ---- 引导 ---- */
  const ASK = '求助', WANT = '要答案', LOOK = '先看原文', ORDER = ['想画面', '联想', '接上句', '给开头', '填空', '给整句'];
  const QUESTION = /(.{1,12}?)(?:是|有)?(?:什么|啥)意思|(.{1,12}?)(?:指的?是|是指|怎么理解|怎么解释)/;
  const NEVER = /没有?(学过|背过|学到|教过|教到|上到|讲过|讲到)|还没有?(学|教|讲)/;
  const DEMAND = /(告诉|给|说|发|念|写|公布|看|讲).{0,8}(答案|原文|原句|整句|整首)|(答案|原文|原句).{0,8}(告诉|给|说|发|念|写|编|倒)|直接(告诉|给|念)|不想(猜|想)了?$/;
  const DONT_KNOW = /不会|不懂|不知道|不记得|忘了|没学过|没背过|不太懂|想不起/;
  function common(a, b) {
    let best = 0, row = [];
    for (let i = 0; i < a.length; i++) {
      const next = [];
      for (let j = 0; j < b.length; j++) if (a[i] === b[j]) best = Math.max(best, next[j] = (row[j - 1] || 0) + 1);
      row = next;
    }
    return best;
  }
  function askedWord(text, original) {
    const m = QUESTION.exec(text);
    if (!m) return '';
    const said = plain(m[1] || m[2] || ''), src = plain(original);
    let best = '';
    for (let i = 0; i < said.length; i++) for (let j = said.length; j > i; j--) if (j - i > best.length && src.includes(said.slice(i, j))) best = said.slice(i, j);
    return best.length >= Math.max(1, said.length - 4) && !'的是这那一二三第句'.includes(best) ? best : '';
  }
  function attempt(text, items) {
    const said = plain(text), n = Math.max(0, ...items.map(c => common(said, c)));
    return n >= 3 || n >= 2 && said.length <= 7 || items.includes(said);
  }
  function kept(c, said) {
    said = plain(said);
    if (said.length === c.length) return [...c].map((x, i) => x === said[i]);
    const ok = Array(c.length).fill(false);
    for (const [a, , n] of blocks(c, said)) ok.fill(true, a, a + n);
    return ok;
  }
  function closest(said, items, k) {
    const score = items.map(c => sum(kept(c, said)) / c.length), best = score.indexOf(Math.max(...score));
    return score[best] >= .6 && score[best] > score[k] ? best : k;
  }
  function mentioned(text, count) {
    if (/第一个?字/.test(text)) return null;
    const m = /第\s*([一二三四五六七八九十]|\d{1,2})\s*(?:小)?句/.exec(text);
    const k = m ? (/\d/.test(m[1]) ? +m[1] : '零一二三四五六七八九十'.indexOf(m[1])) - 1 : /开头|头一句/.test(text) ? 0 : /最后一句/.test(text) ? count - 1 : null;
    return k !== null && k >= 0 && k < count ? k : null;
  }
  function allowed(k, items, used, known, never, stuck, canLook, scene, asks, first) {
    const last = Math.max(-1, ...used.map(m => ORDER.indexOf(m))), n = used.filter(m => ORDER.includes(m)).length, long = items[k].length >= 4;
    const ready = { 想画面: scene, 联想: asks, 接上句: k && known && !scene, 给开头: !asks && !first, 填空: long && n, 给整句: never && !canLook || n && (used.includes('填空') || !long) };
    const out = n >= 3 ? ['给整句'] : ORDER.filter((m, i) => i > last && ready[m]);
    return canLook && (never || stuck) ? [...out, LOOK] : out;
  }
  const frame = (c, ok) => [...c].map((x, i) => ok[i] ? x : '＿').join('');
  const praise = (c, ok) => sum(ok) >= 2 && !ok.every(Boolean) ? frame(c, ok).match(/[^＿]+/g).map(r => `“${r}”`).join('、') + '你已经记住了。' : '';
  const blanks = ask => ask.replace(/“([^”]*)”/g, (m, x) => x === '为什么' ? m : m.replaceAll('什么', '＿'));
  function questions(asks, c, ok) {
    const out = [];
    for (const [word, ask] of asks) {
      const i = c.indexOf(word);
      if (i >= 0 && !ok.slice(i, i + word.length).every(Boolean)) out.push([i, /[？！]$/.test(ask) ? ask : ask + '。']);
    }
    return out.slice(0, 2).sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1)).map(x => blanks(x[1]));
  }
  function cue(move, k, items, ok, scene, asks) {
    const c = items[k], where = `第 ${k + 1} 小句`;
    ok = ok || Array(c.length).fill(false);
    const some = ok.some(Boolean), ask = questions(asks || [], c, ok).join(''), back = some ? `放回这一句里：${frame(c, ok)}。` : '';
    if (move === '想画面') return `${praise(c, ok)}想一想这幅画面：${scene}` + (some ? `${ask}${back}把整句背一遍。` : `照着这幅画面，把${where}背出来。`);
    if (move === '联想') return `${praise(c, ok)}${ask}` + (some ? `${back}把整句背一遍。` : `这一句一共 ${c.length} 个字，先想起这几个字，再连成整句。`);
    if (move === '填空') {
      const gaps = ok.flatMap((x, i) => x ? [] : [i]);
      if (some && gaps.length <= 2) return `就差一点了：${frame(c, ok)}。空着的字读“${sounds(gaps.map(i => c[i]).join(''))}”，是什么字？把整句背一遍。`;
      const shown = ok.map((x, i) => x || i % 2 === 0);
      return `我先帮你填几个字：${frame(c, shown.every(Boolean) ? ok : shown)}。空着的是什么字？把整句背一遍。`;
    }
    if (move === '接上句') return `上一小句是“${items[k - 1]}”。顺着往下想，${where}是什么？`;
    if (move === '给开头') return `${where}有 ${c.length} 个字，开头是“${c.slice(0, c.length > 6 ? 2 : 1)}”。能想起几个字，就先说几个字。`;
    if (move === '给整句') return `${where}是“${c}”。` + (scene ? '一边想刚才的画面，一边读两遍' : '读两遍') + '，再不看它，自己背出来。';
    return '这一首先停一停。下一步：对着原文读两三遍，弄清每句在说什么，再用“辅助记忆”一句一句背；背顺了，再来测一次。';
  }
  function opening(intent, k, asked, wants, giving) {
    if (intent === WANT) {
      if (giving) return '提示都试过了，这一句告诉你。';
      return wants === 1 ? '可以看答案，不过看了再背，就不知道是不是自己想起来的。先试一个提示：' : '再试这一次。想到几个字就说几个字，不对也没关系；还是想直接看，就跟我说。';
    }
    if (intent === '没学过') return '没学过也没关系，我们从头来认识它。';
    return asked ? `你问的是第 ${k + 1} 小句，我们就先看它。` : '没关系，不用一下子想起整首，我们一小句一小句来。';
  }
  const idle = intent => intent === WANT || intent === '没学过';
  const enough = intent => ({ 要答案: '你更想先看原文，这样也可以。', 没学过: '还没学过，硬背没有用，先去读原文。' }[intent] || '今天先不急着背，回头看看原文再来。') + '第一次的成绩已经记下，不会变。';

  class Practice {
    constructor(p, mode) {
      const items = clauses(p.original), n = items.length, none = x => Array(n).fill(x);
      Object.assign(this, { p, mode, items, phase: mode === 'test' ? 'round1' : 'practice', status: none(null), said: none(''), round1: null, selfcheck: null, tries: none(0), hints: none(0), told: none(false),
        telling: false, first: '', reviewed: null, current: 0, question: null, log: [], turns: {}, steps: [], knew: {}, wants: 0, note: '',
        stage: mode === 'assist' ? 'read' : null, notice: '', mark: 0, final: null, queue: [], linked: new Set(), linkTries: 0 });
      this.units = this.stage ? units(p.original) : [];
      this.cards = CARDS[items.join('|')] || null;
    }
    card(k) { return this.cards && this.cards[k]; }
    unit(k) { return this.units.find(u => u.includes(k)); }

    view() {
      const { mode, phase, stage, current, status } = this, v = { mode, task: 'recite', title: this.p.title, phase, count: this.items.length };
      if (phase === 'round1') return v;
      if (phase === 'review') return { ...v, first: this.first };
      Object.assign(v, { log: this.log, whole: false, note: this.note, question: this.question, current, hints: this.hints });
      if (mode === 'test') Object.assign(v, { round1: this.round1, selfcheck: this.selfcheck, told: this.told, revised: status, tries: this.tries });
      if (phase === 'done') Object.assign(v, { answers: this.items, status, original: this.p.original, steps: this.steps });
      else if (mode === 'assist') v.passed = status.map(good);
      if (stage) {
        v.final = this.final;
        if (phase === 'practice') {
          Object.assign(v, { stage, notice: this.notice, log: this.log.slice(this.mark) });
          if (stage === 'read' || stage === 'learn') v.original = this.p.original;
          if (stage === 'learn') { const c = this.card(current); Object.assign(v, { focus: this.items[current], scene: c ? c.scene : '', past: '' }); }
          if (stage === 'link') v.together = this.unit(current).length;
        }
      }
      return v;
    }

    /* 测试模式 */
    submit(text) {
      if (this.phase !== 'round1') throw new NotAllowed('现在不是第一轮作答');
      this.first = text;
      this.log.push({ who: 'student', text });
      this.grade(text);
      this.round1 = [...this.status];
      this.phase = 'review';
    }
    review(text) {
      if (this.phase !== 'review') throw new NotAllowed('现在不是自查环节');
      this.reviewed = text;
      if (text !== this.first) { this.log.push({ who: 'student', text }); this.grade(text); }
      this.selfcheck = [...this.status];
      this.phase = 'round2';
      this.guide(text, overview(this.items, this.status.map(good)));
    }
    grade(text) {
      this.detail = compare(this.p.original, text);
      this.status = this.detail.map(x => x.status); this.said = this.detail.map(x => x.said);
    }
    answer(text) {
      if (this.phase !== 'round2') throw new NotAllowed('现在不是修订环节');
      const k = this.current, said = plain(text), taught = this.telling, items = this.items;
      this.log.push({ who: 'student', text, item: k + 1 });
      if (taught) { this.telling = false; this.told[k] = true; }
      const right = this.open().filter(i => said.includes(items[i]));
      right.forEach(i => this.status[i] = '对');
      if (!taught && !right.includes(k) && attempt(text, items)) this.detail[k] = said.length > items[k].length + 2 ? compare(this.p.original, text)[k] : compare(items[k], text)[0];
      const p = right.map(i => `“${items[i]}”`).join('');
      this.guide(right.includes(k) || taught && !NEVER.test(text) ? '' : text, p ? p + '背对了。' : taught && said.includes(items[k]) ? '这一小句跟上了，记得过一会儿再背一遍。' : '');
    }
    open() { return this.status.flatMap((s, i) => good(s) || this.told[i] ? [] : [i]); }

    guide(text, praised = '') {
      const todo = this.open(), items = this.items;
      if (!todo.length) {
        this.question = null; this.phase = 'done';
        if (praised) this.log.push({ who: 'ai', text: praised });
        return;
      }
      const want = mentioned(text, items.length);
      let k = this.current = todo.includes(want) ? want : todo.includes(this.current) && this.turns[this.current]?.length ? this.current : todo[0];
      let [say, move] = this.coach(k, text, want === k);
      k = this.current;
      if (move === LOOK) {
        this.told = this.told.map((t, i) => t || !good(this.status[i]));
        this.note = cue(move, k, items); this.question = null; this.phase = 'done';
        this.log.push({ who: 'ai', text: praised + say, move });
        return;
      }
      if (praised && k && praised.includes(items[k - 1])) say = say.replaceAll(`上一小句是“${items[k - 1]}”。顺着往下想，`, '接着往下，');
      this.telling = move === '给整句';
      this.question = praised + say;
      this.say(k, this.question, move);
    }
    coach(k, text, asked = false) {
      const used = this.turns[k] ??= [], note = e => this.steps.push({ item: k + 1, ...e }), { items, p, status } = this;
      const word = askedWord(text, p.title + p.original), trying = attempt(text, items);
      if (word) {
        note({ kind: 'hear', answer: text, intent: `在问“${word}”的意思` });
        return [`“${word}”的意思我拿不准，可以查一查课本下面的注释。明白了，再接着背第 ${k + 1} 小句。`, '解释意思'];
      }
      if (text && otherPoem(p.original, text)) {
        note({ kind: 'hear', answer: text, intent: '背成了另一首' });
        return [startOver(p, items, text), '指出错处'];
      }
      const src = text && !trying ? sourceOf(plain(text), items) : null;
      if (src) {
        note({ kind: 'hear', answer: text, intent: '背成了另一首' });
        return [`“${text.slice(0, 20).replace(/^[，。]+|[，。]+$/g, '')}”是${nameOf(src)}里的，这次要背的是${nameOf(p)}。先不管那首，想想第 ${k + 1} 小句是什么。`, '指出错处'];
      }
      if (trying) {
        note({ kind: 'hear', answer: text, intent: '在背诗' });
        const c = items[k];
        let said = plain(text);
        const best = said.length <= c.length + 2 && !items.includes(said) ? closest(said, items, k) : k;
        if (best !== k && this.mode === 'test' && this.open().includes(best)) { this.current = best; return this.coach(best, text); }
        const near = said.length <= c.length + 2 && common(said, c) >= 2;
        if (this.mode === 'test' && !near) said = plain(this.detail[k].said);
        const whole = this.mode === 'test' && !used.length ? plain(this.reviewed || '') : '';
        if (!used.includes('指出错处') && (items.includes(said) || whole.includes(c))) {
          used.push('指出错处');
          note({ kind: 'act', move: '指出错处', thought: '' });
          return [clause(items, k, said, 0, whole), '指出错处'];
        }
        const now = kept(c, said), old = this.knew[k] || [];
        this.knew[k] = now.map((x, i) => x || !!old[i]);
        if (this.knew[k].every(Boolean)) this.knew[k] = now;
        if (this.knew[k].every(Boolean)) return [`你背的是“${said}”，字都对，只是多了几个字。去掉多出来的，再把整句背一遍。`, '指出错处'];
      } else if (text) note({ kind: 'hear', answer: text, intent: '没有在背诗，请模型听懂他的意思' });

      const c = items[k], knows = text.includes(c[0] + '字') || text.includes(c[0] + '这个字') || text.includes(c[0] + '那个字');
      if (knows) this.knew[k] = [true, ...(this.knew[k] || Array(c.length).fill(false)).slice(1)];
      const ok = this.knew[k], card = this.card(k), before = k && (good(status[k - 1]) || this.told[k - 1] || this.mode === 'assist'), never = NEVER.test(text);
      const stuck = sum(this.told) >= 2 && !status.some(good), test = this.mode === 'test';
      const can = allowed(k, items, used, before, never, stuck, test, !!card, !!card && questions(card.asks, c, ok || Array(c.length).fill(false)).length > 0, !!(ok && ok[0]));
      if (!can.length) return [`对照着“${c}”再读一遍，然后不看它背出来。还是记不住，就点“下一句”，过一会儿再回来。`, '给整句'];
      const intent = trying ? ASK : never ? '没学过' : DEMAND.test(text) ? WANT : ASK;
      const move = can[0];
      this.wants = idle(intent) ? this.wants + 1 : text ? 0 : this.wants;
      if (test) {
        const tried = trying || (this.knew[k] || []).some(Boolean) || DONT_KNOW.test(text) && plain(text).length <= 12 && intent !== '没学过';
        if (this.wants >= 3 || move === '给整句' && !tried || move === LOOK && idle(intent) || stuck && !trying) {
          note({ kind: 'rule', detail: stuck ? '已经告诉过两句，还是一句都没有背出来，请他先看原文' : '没有试着背，不给整句，请他先看原文' });
          return [enough(intent), LOOK];
        }
      }
      used.push(move);
      if (move === '想画面' && ok && ok.some(Boolean) && card) used.push('联想');
      note({ kind: 'act', move, thought: '' });
      const first = knows ? `“${c[0]}”字记对了。` : text && !trying && (used.filter(m => ORDER.includes(m)).length === 1 || intent !== ASK) ? opening(intent, k, asked, this.wants, move === '给整句') : '';
      return [first + (move === LOOK ? '' : cue(move, k, items, ok, card ? card.scene : '', card ? card.asks : [])), move];
    }

    /* 辅助记忆：读全诗 → 看这一句 → 遮住背 → 连起来背 → 整首背 */
    to(stage, k = this.current, notice = '') { Object.assign(this, { stage, notice, mark: this.log.length, current: k }); }
    ready() {
      if (this.phase !== 'practice' || this.stage !== 'read' && this.stage !== 'learn') throw new NotAllowed('现在不能这样操作');
      this.stage === 'read' ? this.to('learn', 0) : this.to('recall');
    }
    forward(last, notice = '') {
      if (this.final) {
        this.queue = this.queue.filter(i => i > last);
        if (this.queue.length) this.to('learn', this.queue[0], notice); else this.phase = 'done';
        return;
      }
      const unit = this.unit(last);
      if (last === unit.at(-1) && unit.length > 1 && !this.linked.has(unit[0]) && unit.every(i => good(this.status[i]))) { this.linkTries = 0; return this.to('link', last, notice); }
      last + 1 < this.items.length ? this.to('learn', last + 1, notice) : this.to('all', last, notice);
    }
    step(text) {
      if (this.mode !== 'assist' || this.phase !== 'practice') throw new NotAllowed('现在不能这样作答');
      const k = this.current, said = plain(text), { stage, items, status } = this, trying = attempt(text, items);
      if (stage === 'read' || stage === 'learn') throw new NotAllowed('先看一看，记住了再背');
      this.log.push({ who: 'student', text, item: k + 1 });
      if ((stage === 'link' || stage === 'all') && !trying)
        return stage === 'link' ? this.hint() : this.say(k, '想到哪一句，就先背哪一句，不用一次背全。背完会告诉你哪几句要再看看。', '整首背');
      if (stage === 'all') {
        this.final = compare(this.p.original, text).map(x => x.status);
        this.queue = this.final.flatMap((x, i) => good(x) ? [] : [i]);
        if (!this.queue.length) { this.phase = 'done'; return; }
        return this.to('learn', this.queue[0], `整首里，你背对了 ${items.length - this.queue.length} 小句。没背对的，再看一遍、背一遍。`);
      }
      if (stage === 'link') return this.link(said);
      let n = 0;
      for (let m = 1; m <= items.length - k && !n; m++) if (items.slice(k, k + m).join('') === said) n = m;
      for (let i = k; i < k + n; i++) { status[i] = '对'; this.said[i] = items[i]; }
      if (n) return this.forward(k + n - 1, '背对了。');
      if (!good(status[k])) { status[k] = compare(items[k], text)[0].status; this.said[k] = text; }
      if (!this.turns[k]?.length && trying && this.card(k)) this.turns[k] = ['想画面'];
      this.help(k, text);
      this.tries[k]++;
    }
    help(k, text) {
      const [say, move] = this.coach(k, text);
      this.hints[k] = Math.max(this.hints[k], { 给整句: 3, 给开头: 2, 填空: 2, 想画面: 1, 联想: 1, 接上句: 1 }[move] || 0);
      if (move === '给整句') { this.turns[k] = []; return this.to('learn', k, '没关系，再看一眼原文，记住了再背。'); }
      this.say(k, say, move);
    }
    link(said) {
      const { items, current } = this, unit = this.unit(current);
      if (said.includes(unit.map(i => items[i]).join(''))) { this.linked.add(unit[0]); return this.forward(unit.at(-1), '连起来也背对了。'); }
      const bad = unit.find(i => !said.includes(items[i]));
      this.linkTries++;
      if (bad === undefined) return this.say(current, '每一小句都对，只是没有按顺序连起来。从头接着背一遍。', '连起来背');
      if (this.linkTries >= 2) {
        this.linked.add(unit[0]); this.status[bad] = '有错'; this.turns[bad] = []; this.hints[bad] = 3;
        return this.to('learn', bad, '这一小句还没接上，再看一眼。');
      }
      const card = this.card(bad);
      this.say(current, `差第 ${bad - unit[0] + 1} 小句。` + (card ? `想一想这幅画面：${card.scene}` : `开头是“${items[bad][0]}”。`) + '从头连起来，再背一遍。', '连起来背');
    }
    hint() {
      if (this.mode !== 'assist') throw new NotAllowed('测试模式不提供提示');
      if (this.phase !== 'practice') throw new NotAllowed('练习已经结束');
      if (this.stage === 'recall') return this.help(this.current, '');
      if (this.stage === 'link') return this.say(this.current, '每一小句的开头是：' + this.unit(this.current).map(i => `“${this.items[i][0]}”`).join('、') + '。顺着往下背。', '给开头');
      throw new NotAllowed('这一步没有提示');
    }
    say(k, text, move) { this.log.push({ who: 'ai', text, item: k + 1, move }); }
    prev() { this.go(-1); }
    next() { this.go(1); }
    go(step) {
      if (this.mode !== 'assist' || !['practice', 'done'].includes(this.phase)) throw new NotAllowed('现在不能切换句子');
      const k = this.current, n = this.items.length, { stage } = this;
      if (this.phase === 'done') {
        if (step > 0) throw new NotAllowed('已经是最后了');
        const left = this.status.flatMap((s, i) => good(s) ? [] : [i]);
        left.forEach(i => this.hints[i] = 3);
        this.phase = 'practice'; this.current = left.length ? left[0] : n - 1;
        this.queue = left.length ? left : [this.current];
        this.final ||= Array(n).fill(null);
        return this.to('learn');
      }
      if (step < 0) {
        if (stage === 'read') throw new NotAllowed('已经是开头了');
        if (stage === 'link' || stage === 'all') return this.to('learn', this.unit(k)[0]);
        return k ? this.to('learn', k - 1) : this.to('read');
      }
      if (stage === 'read') return this.to('learn', 0);
      if (stage === 'link') this.linked.add(this.unit(k)[0]);
      if (stage === 'all') this.phase = 'done';
      else if (this.final) this.forward(k);
      else k + 1 < n ? this.to('learn', k + 1) : this.to('all');
    }
  }
  const load = d => { POEMS = d.poems; CARDS = d.cards; SOUND = d.sound; };
  return { Practice, NotAllowed, load };
})();
/* 兰亭趣网页演示的“服务”。背诵用 lanting-engine.js 真的判断；复述和老师复核需要模型，用的是提前录好的结果（lanting-retell.json）。
   不保存任何内容，刷新就重来。 */
(() => {
  const API = window.LANTING, TALK = window.RETELL, real = window.fetch;
  if (window.POEMS) Recite.load(POEMS);
  let recite = null, node = null, nodes = null;
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  const no = text => reply({ error: text }, 409);
  const state = () => ({ model: '就绪', where: '', voice: false, camera: false, practice: recite ? recite.view() : node && node.view, memory: { on: false, due: [] }, recording: '', code: '' });
  const keep = r => { try { r ? sessionStorage.setItem('last', JSON.stringify(r)) : 0; return JSON.parse(sessionStorage.getItem('last')); } catch { return r || null; } };

  function act({ do: what, text = '' }) {
    text = text.trim();
    if (recite) {
      try { ['submit', 'review', 'answer', 'step'].includes(what) ? recite[what](text) : recite[what](); } catch (e) { if (e instanceof Recite.NotAllowed) return no(e.message); throw e; }
      return reply(state());
    }
    const to = node.next.find(n => n[0] === what && n[1] === text);
    if (!to) return no('网页演示没有连接模型，听不懂自由输入的话。请点输入框下面录好的回答。');
    node = nodes[to[2]];
    if (node.last) keep(node.last);
    return reply(state());
  }
  const POST = {
    '/api/start'({ task, passage, mode }) {
      if (task === 'recite') [recite, node] = [new Recite.Practice(POEMS.recite[passage], mode), null];
      else {
        nodes = TALK[`${passage}/${mode}`];
        if (!nodes) return no('网页演示里的复述只录了《静夜思》。');
        [recite, node] = [null, nodes[0]];
      }
      return reply(state());
    },
    '/api/act': act,
    '/api/review'({ passage, text }) {
      const r = TALK.review[passage];
      return r && r.text === text ? reply(r) : no('网页演示没有连接模型，只能判断已经填好的这段复述。');
    },
  };
  window.fetch = async (url, o = {}) => {
    if (typeof url !== 'string' || !url.startsWith('/api/')) return real(url, o);
    if (o.method === 'POST') {
      await new Promise(r => setTimeout(r, url === '/api/review' || node && url === '/api/act' ? 700 : 40));  // 录好的回应也停一下
      return POST[url] ? POST[url](JSON.parse(o.body)) : no('网页演示里没有这个功能。');
    }
    if (url === '/api/state') return reply(state());
    if (url === '/api/queue') return reply({ ahead: 0 });
    if (url === '/api/review/last') { const r = keep(); return r ? reply(r) : no('还没有做完的复述练习。可以先到“练习”里复述一遍《静夜思》，也可以直接判断下面填好的这段。'); }
    return url in API ? reply(API[url]) : no('没有这个页面');
  };

  /* 输入框下面的示例回答：点一下填进去，不会背诗也能试。 */
  const slip = s => { const c = [...s], k = Math.max(0, c.length - 3); [c[k], c[k + 1]] = [c[k + 1], c[k]]; return c.join(''); };
  function answers(v) {
    if (node) return [...new Set(node.next.filter(n => n[1]).map(n => n[1]))].map(t => [t, t]);
    const { items, current, stage, phase, p } = recite;
    if (phase === 'round1') return [['全部背对', p.original], ['漏掉一句，又错一处', slip(items[0]) + '，' + items.filter((_, i) => i && i !== items.length - 1).map(x => x + '，').join('')], ['想不起来了', '想不起来了']];
    if (phase === 'round2') return [['背对这一句', items[current]], ['背错一处', slip(items[current])], ['想不起来了', '想不起来了']];
    if (stage === 'recall') return [['背对这一句', items[current]], ['背错一处', slip(items[current])], ['想不起来了', '想不起来了']];
    if (stage === 'link') return [['连起来背对', recite.unit(current).map(i => items[i]).join('，')]];
    if (stage === 'all') return [['整首背对', p.original]];
    return [];
  }
  window.picks = v => {
    const form = document.getElementById('aform'), text = document.getElementById('text');
    let box = document.getElementById('picks');
    if (!box) form.append(box = Object.assign(document.createElement('div'), { id: 'picks' }));
    const list = v.phase === 'done' || form.hidden ? [] : answers(v);
    box.hidden = !list.length;
    box.replaceChildren(Object.assign(document.createElement('span'), { className: 'soft small', textContent: node ? '录好的回答，点一句填进去，再点提交：' : '也可以点一个示例回答：' }), ...list.map(([name, said]) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'ghost small', textContent: name });
      b.onclick = () => { text.value = said; text.dispatchEvent(new Event('input')); document.getElementById('send').focus(); };
      return b;
    }));
    if (node) {
      document.getElementById('hint').hidden = v.phase === 'done' || !node.next.some(n => n[0] === 'hint');
      document.getElementById('nav').hidden = document.getElementById('back').hidden = true;
    }
  };
})();
