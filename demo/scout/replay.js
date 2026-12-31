'use strict';
/* 网页演示：接口都从 data.js 里的真实存档取。查找过程按当时的先后回放，只是加快。 */
const SMALL = f => `fig/${f.id}${f.image ? '-s.webp' : '.svg'}`;
{
  const { runs, figs, steps, reviews } = SCOUT, sample = Object.keys(reviews)[0], marks = {}, live = Object.keys(runs)[0], SPEED = 14;
  const reply = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } });
  const list = Object.entries(runs).sort().reverse().map(([id, r]) => ({ id, question: r.question, count: Object.values(r.groups).reduce((n, g) => n + g.items.length, 0), kinds: Object.fromEntries(Object.entries(r.groups).map(([k, g]) => [k, g.items.length])), figures: figs.filter(f => f.run === id).length }));
  window.fetch = async (url, o = {}) => {
    const m = /^\/api\/runs\/(.+)$/.exec(url);
    if (url === '/api/state') return reply({ ready: true, model: '网页演示 · 内容来自真实存档', busy: false });
    if (url === '/api/runs') return reply(list);
    if (url === '/api/figures') return reply(figs);
    if (m && runs[m[1]]) return reply({ ...runs[m[1]], id: m[1], figures: figs.filter(f => f.run === m[1]) });
    if (url === '/api/taste' && !o.body) return reply([]);
    if (url === '/api/reviews') return reply(Object.entries(reviews).map(([id, r]) => ({ id, title: r.design.question, problems: r.items.filter(f => f.state === 'problem').length, missing: r.items.filter(f => f.state === 'missing').length })));
    if (url === '/api/reviews/' + sample) return reply({ ...reviews[sample], id: sample, marks });
    if (url === `/api/reviews/${sample}/mark`) { const m = JSON.parse(o.body); marks[m.item] = m.verdict; return reply(marks); }
    if (url === '/api/review' && JSON.parse(o.body).text.trim() === reviews[sample].text.trim()) return reply({ job: 'review' });
    if (url === '/api/ask' && JSON.parse(o.body).question === runs[live].question) return reply({ job: 'replay' });
    return reply({ detail: '这是网页演示，不能现场查找、审查或画图。您可以点页面上的例子，查看一次真实的结果。' }, 503);
  };
  window.EventSource = class {
    constructor(url) {
      if (url.endsWith('/review')) { this.timers = [setTimeout(() => this.onmessage({ data: JSON.stringify({ who: 'end', result: { id: sample } }) }), 1200)]; return; }
      this.timers = steps.map(e => setTimeout(() => this.onmessage({ data: JSON.stringify(e) }), e.at * 1000 / SPEED));
      this.timers.push(setTimeout(() => this.onmessage({ data: JSON.stringify({ who: 'end', result: { id: live } }) }), steps.at(-1).at * 1000 / SPEED + 1200));
    }
    close() { this.timers.forEach(clearTimeout); }
  };
}
