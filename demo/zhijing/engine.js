'use strict';
/* 知径的本地引擎：排路线和摸底推断都在浏览器里算，没有服务器，也不联网。
   算法与 Python 版（core.py、diagnose.py）一致，只有随机数来源不同。 */
window.ENGINE = (() => {
  const SAMPLES = 3000, MAX = 8, SKIP_AT = 0.7;
  const LIKELIHOOD = { right: [0.90, 0.25], wrong: [0.07, 0.35], unsure: [0.03, 0.40] };
  const ids = COURSE.concepts.map(c => c.id), rank = Object.fromEntries(ids.map((n, i) => [n, i]));
  const chapter = Object.fromEntries(COURSE.concepts.map(c => [c.id, c.chapter]));
  const pre = Object.fromEntries(ids.map(n => [n, []]));
  COURSE.edges.forEach(e => pre[e.target].push(e.source));

  function ancestors(n) {
    const seen = new Set(), todo = [...pre[n]];
    while (todo.length) { const x = todo.pop(); if (!seen.has(x)) { seen.add(x); todo.push(...pre[x]); } }
    return seen;
  }
  /* 拓扑排序；没有先后要求时按课程原顺序 */
  function order(set) {
    const left = [...set].sort((a, b) => rank[a] - rank[b]), out = [], done = new Set();
    while (left.length) {
      const i = left.findIndex(n => pre[n].every(p => !set.has(p) || done.has(p)));
      const n = left.splice(i, 1)[0]; done.add(n); out.push(n);
    }
    return out;
  }
  const need = goal => { const s = ancestors(goal); s.add(goal); return s; };

  function route(goal) {
    const legs = [];
    for (const n of order(need(goal))) {
      if (!legs.length || legs.at(-1).chapter !== chapter[n]) legs.push({ chapter: chapter[n], stops: [] });
      legs.at(-1).stops.push(n);
    }
    return legs;
  }

  const cache = {};
  function states(goal) {
    if (cache[goal]) return cache[goal];
    let a = 1; /* mulberry32，固定种子，同样的回答得到同样的下一题 */
    const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const set = need(goal), nodes = ids.filter(n => set.has(n)), at = Object.fromEntries(nodes.map((n, i) => [n, i]));
    const base = Array.from({ length: SAMPLES }, () => 1 - 10 ** (rnd() * 2.5 - 2.5));
    const K = nodes.map(() => new Uint8Array(SAMPLES));
    for (const n of order(set)) for (let s = 0; s < SAMPLES; s++) K[at[n]][s] = rnd() < base[s] && pre[n].every(p => K[at[p]][s]) ? 1 : 0;
    return cache[goal] = { nodes, at, K };
  }

  function diagnose(goal, answers) {
    const { nodes, at, K } = states(goal), w = new Float64Array(SAMPLES).fill(1), N = nodes.length;
    for (const [n, r] of answers) for (let s = 0; s < SAMPLES; s++) w[s] *= LIKELIHOOD[r][K[at[n]][s] ? 0 : 1];
    const sum = w.reduce((x, y) => x + y, 0); for (let s = 0; s < SAMPLES; s++) w[s] /= sum;
    const p = K.map(k => { let t = 0; for (let s = 0; s < SAMPLES; s++) if (k[s]) t += w[s]; return t; });
    const right = answers.filter(x => x[1] === 'right').map(x => x[0]), asked = new Set([goal, ...answers.map(x => x[0])]);
    const rest = new Set(answers.map(x => x[0])), backed = new Set(right.flatMap(n => [...ancestors(n)]));
    const known = [...backed].filter(n => !rest.has(n) && p[at[n]] >= SKIP_AT).sort();
    const left = nodes.map((_, i) => i).filter(i => !asked.has(nodes[i]));
    if (answers.length >= MAX || !left.length || Math.max(...p.map(x => x * (1 - x))) < 0.06) return { next: null, max: MAX, known };
    let best = -Infinity, next = null;
    for (const i of left) {
      const joint = new Float64Array(N);
      for (let j = 0; j < N; j++) { let t = 0; const a = K[i], b = K[j]; for (let s = 0; s < SAMPLES; s++) if (a[s] & b[s]) t += w[s]; joint[j] = t; }
      let gain = 0;
      for (const [yes, no] of Object.values(LIKELIHOOD)) {
        const q = yes * p[i] + no * (1 - p[i]);
        for (let j = 0; j < N; j++) { const x = (yes * joint[j] + no * (p[j] - joint[j])) / q; gain -= q * x * (1 - x); }
      }
      if (gain > best) { best = gain; next = nodes[i]; }
    }
    return { next, max: MAX, known };
  }
  return { route, diagnose };
})();
/* 把原来发给 Python 服务的请求接到这里 */
{
  const real = window.fetch;
  window.fetch = async (u, o) => {
    const q = o && o.body ? JSON.parse(o.body) : {};
    if (u === '/api/course') return new Response(JSON.stringify(COURSE));
    if (u === '/api/route') return new Response(JSON.stringify({ legs: ENGINE.route(q.goal) }));
    if (u === '/api/diagnose') { await new Promise(ok => setTimeout(ok, 30)); return new Response(JSON.stringify(ENGINE.diagnose(q.goal, q.answers))); }
    return real(u, o);
  };
}
