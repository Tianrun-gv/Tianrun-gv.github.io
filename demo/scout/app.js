"use strict";
/* 单页网页。地址：#/ 首页，#/runs 查过的问题，#/run/编号/list/资料编号，#/run/编号/map，#/run/编号/figures/图编号，#/figures/图编号，#/review/编号 */
const $ = s => document.querySelector(s);
const KINDS = {paper: "论文", scale: "量表", dataset: "数据集"};
const FIGS = {compare: "对比图", overview: "方法总览图", study: "研究设计图", model: "变量关系图"};
const FIGHELP = {compare: "现有做法和本研究并排", overview: "整体流程，放大关键一步", study: "分组、过程和测量", model: "自变量、中介、因变量"};
const FIGART = {
  compare: '<rect class="a" x="4" y="8" width="42" height="44" rx="5"/><rect class="b" x="54" y="8" width="42" height="44" rx="5"/>',
  overview: '<rect class="a" x="4" y="8" width="18" height="14" rx="3"/><rect class="b" x="41" y="8" width="18" height="14" rx="3"/><rect class="a" x="78" y="8" width="18" height="14" rx="3"/><path class="c" d="M22 15h19M59 15h19M41 22 8 34M59 22l33 12"/><rect class="b" x="4" y="34" width="92" height="18" rx="4"/>',
  study: '<rect class="a" x="4" y="22" width="18" height="16" rx="3"/><rect class="b" x="36" y="8" width="30" height="16" rx="3"/><rect class="a" x="36" y="36" width="30" height="16" rx="3"/><rect class="a" x="80" y="22" width="16" height="16" rx="3"/><path class="c" d="M22 30l14-14M22 30l14 14M66 16l14 14M66 44l14-14"/>',
  model: '<circle class="b" cx="14" cy="38" r="10"/><circle class="a" cx="50" cy="16" r="10"/><circle class="b" cx="86" cy="38" r="10"/><path class="c" d="M22 32l20-11M58 21l20 11M24 41h52"/>'};
const SAMPLES = ["大学生用生成式 AI 写作时，元认知支架能不能减少对 AI 的依赖"];
const TEAM = [{need: "理解需求"}, {paper: "找论文", scale: "找量表", dataset: "找数据集"}, {verify: "核查真伪"}, {curate: "整理清单"}];
const DRAWING = [{plan: "规划内容"}, {render: "排版画图"}, {critic: "评审挑错"}];
const PAINTING = [{render: "ChatGPT 画图"}, {critic: "核对文字和箭头"}];
const REVIEWING = [{read: "理清要测什么"}, {measure: "测量", compare: "对照和干预", process: "实施过程", claim: "结论"}];
const SLIDES = [{render: "制作 PPT"}];

/* ---- 小工具 ---- */
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.flat().filter(k => k != null && k !== false && k !== "")); return e };
const btn = (cls, onclick, ...kids) => { const b = el("button", cls, ...kids); b.type = "button"; b.onclick = onclick; return b };
const sv = (tag, attrs, text) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e };
const PATHS = {list: "M11 6h10M11 12h10M11 18h10M3 6l1.5 1.5L7.5 4.5M3 12l1.5 1.5 3-3M3 18l1.5 1.5 3-3", plus: "M5 12h14M12 5v14", image: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21", check: "M20 6 9 17l-5-5", alert: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 8v4M12 16h.01",
  open: "M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", down: "M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5", go: "M5 12h14M12 5l7 7-7 7", back: "M19 12H5M12 19l-7-7 7-7"};
const icon = name => { const s = sv("svg", {viewBox: "0 0 24 24", class: "i", "aria-hidden": "true"}); s.append(sv("path", {d: PATHS[name]})); return s };
const link = (cls, href, ...kids) => { const a = el("a", cls, ...kids); a.href = href; return a };
function outside(url, cls, ...kids) { let ok = false; try { ok = ["http:", "https:"].includes(new URL(url).protocol) } catch {} if (!ok) return null; const a = link(cls, url, ...kids); a.target = "_blank"; a.rel = "noopener noreferrer"; return a }
const when = id => `${+id.slice(4, 6)}月${+id.slice(6, 8)}日 ${id.slice(9, 11)}:${id.slice(11, 13)}`;
async function api(path, body, method) {
  let r; try { r = await fetch(path, body || method ? {method: method || "POST", headers: {"Content-Type": "application/json"}, body: body && JSON.stringify(body)} : undefined) } catch { throw Error("服务没有连上") }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(typeof data.detail === "string" ? data.detail : "请写得再具体一点");
  return data }
function say(text, good, ...more) { const m = $("#msg"); m.hidden = !text; m.className = good ? "good" : ""; m.replaceChildren(text || "", ...more); if (text) m.scrollIntoView({block: "nearest"}) }

/* ---- 任务进度 ---- */
let job = null, timer = 0;
function board(title, stages) {
  const box = $("#job"), clock = el("span", "", "0 秒"), log = el("ul", "log"), agents = {}, count = {pass: 0, reject: 0}, start = Date.now(); log.hidden = true;
  const flow = el("div", "flow", stages.map(s => el("div", "stage" + (Object.keys(s).length > 1 ? " many" : ""), Object.entries(s).map(([k, name]) => { const time = el("small"), text = el("p", "", "等待中"), card = el("div", "agent " + (KINDS[k] ? k : ""), el("b", "", name, time), text); agents[k] = {card, time, text, name}; return card }))));
  box.replaceChildren(el("div", "jobtop", el("h2", "", title), clock), flow, log); box.hidden = false;
  clearInterval(timer); timer = setInterval(() => clock.textContent = Math.round((Date.now() - start) / 1000) + " 秒", 1000);
  return e => { const a = agents[e.who]; if (!a) return;
    if (e.who === "verify") { count[e.state]++; a.card.className = "agent working"; a.text.textContent = `通过 ${count.pass} 条，退回 ${count.reject} 条` }
    else { a.card.className = `agent ${KINDS[e.who] ? e.who : ""} ${e.state}`; a.text.textContent = e.text; if (e.who === "curate" && agents.verify) agents.verify.card.className = "agent done" }
    a.time.textContent = e.at + " 秒"; log.hidden = false;
    log.append(el("li", "", el("span", "", e.at + " 秒"), el("span", "", a.name), el("span", "", (e.state === "reject" ? "退回：" : e.state === "pass" ? "通过：" : "") + e.text + (e.state === "reject" && e.why ? `（${e.why}）` : "")))); log.scrollTop = log.scrollHeight } }
function finish(error) { clearInterval(timer); job = null; document.body.classList.remove("busy"); $("#job").hidden = true; if (error) say(error); state() }
async function work(title, stages, path, body, done) {
  if (job) return; job = title; say(""); document.body.classList.add("busy");
  let id; try { id = (await api(path, body)).job } catch (e) { finish(e.message); return }
  const here = location.hash, show = board(title, stages); $("#job").scrollIntoView({block: "center"});
  const es = new EventSource("/api/events/" + id);
  es.onmessage = m => { const e = JSON.parse(m.data); if (e.who !== "end") return show(e); es.close(); if (e.error) return finish("没做成：" + e.error);
    finish(); const to = done(e.result); if (!to) return;
    if (location.hash === here) location.hash === to ? route() : location.hash = to; else say("做好了。", true, link("", to, "去看看")) };
  es.onerror = () => { es.close(); finish("连接断了。做完的结果会出现在“查过的问题”里。") } }

/* ---- 顶部导航 ---- */
async function state() { const m = $("#model"), show = (text, on) => { m.textContent = m.title = text; m.className = on ? "on" : "" }; try { const s = await api("/api/state"); show(s.model, s.ready); if (!s.ready) setTimeout(state, 2000) } catch { show("服务没有连上"); setTimeout(state, 4000) } }
function current() { const p = location.hash.split("/")[1] || "home", on = p === "run" ? "runs" : p; document.querySelectorAll("[data-nav]").forEach(a => a.dataset.nav === on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")) }

/* ---- 封面：每条资料一张，论文是书页和图形，量表是五点选项，数据集是格子。图案由编号和标题算出，每次都一样；黄色那一笔和正文里标原句的荧光笔是同一个颜色 ---- */
const TONES = {paper: ["#2450e6", "#1a3bb8", "#3d74f5"], scale: ["#f4512c", "#dc3f22", "#f77a32"], dataset: ["#008f73", "#0b7364", "#14a583"]};
function dice(text) { let h = 7; for (const c of text) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return n => { h = Math.imul(h ^ h >>> 15, 2246822519) + 1013904223 | 0; return ((h ^ h >>> 13) >>> 0) % n } }
function cover(kind, key, title) {
  const roll = dice(key), s = sv("svg", {viewBox: "0 0 120 120", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true"}), box = el("span", "cover"), put = (tag, o) => s.append(sv(tag, o)), W = "#fff", Y = "#ffe14d"; box.style.background = TONES[kind][roll(3)];
  if (kind === "scale") { const hot = roll(4); for (let r = 0; r < 4; r++) { const on = roll(5); for (let c = 0; c < 5; c++) put("circle", {cx: 26 + c * 17, cy: 22 + r * 25, r: 6.2, fill: c === on ? (r === hot ? Y : W) : "none", stroke: W, "stroke-opacity": c === on ? 0 : .55, "stroke-width": 1.8}) } }
  else if (kind === "dataset") { const hot = roll(36); for (let i = 0; i < 36; i++) put("rect", {x: 10 + i % 6 * 17, y: 10 + (i / 6 | 0) * 17, width: 15, height: 15, rx: 2.5, fill: i === hot ? Y : W, "fill-opacity": i === hot ? 1 : [.1, .22, .4, .7, .95][roll(5)]}) }
  else { const v = roll(4), a = roll(2) ? 120 : 0;
    if (v === 0) { for (let i = 5; i > 0; i--) put("circle", {cx: a, cy: 30, r: i * 19, fill: "none", stroke: W, "stroke-width": 7, "stroke-opacity": .2 + .13 * (5 - i)}); put("circle", {cx: a, cy: 30, r: 11, fill: Y}) }
    if (v === 1) { put("circle", {cx: 46, cy: 52, r: 32, fill: W, "fill-opacity": .9}); put("circle", {cx: 78, cy: 68, r: 32, fill: W, "fill-opacity": .35}); put("circle", {cx: 88, cy: 26, r: 9, fill: Y}) }
    if (v === 2) { const hot = 1 + roll(5); for (let i = 0; i < 7; i++) put("rect", {x: 25, y: 18 + i * 13, width: i === hot ? 68 : 34 + roll(5) * 9, height: 6.5, rx: 3, fill: i === hot ? Y : W, "fill-opacity": i === hot ? 1 : .8}) }
    if (v === 3) { put("path", {d: "M0 120A120 120 0 0 1 120 0V60A60 60 0 0 0 60 120Z", fill: W, "fill-opacity": .85}); put("path", {d: "M60 120A60 60 0 0 1 120 60V120Z", fill: W, "fill-opacity": .3}); put("circle", {cx: 32, cy: 28, r: 11, fill: Y}) } }
  box.append(s); if (title) { box.classList.add("big"); box.append(el("b", "", title)) } return box }
const kindOf = id => ({P: "paper", S: "scale", D: "dataset"})[id[0]];
/* 有的来源把 ü 写成 &#x00FC; */
const plain = s => new DOMParser().parseFromString(s.replace(/</g, "&lt;"), "text/html").documentElement.textContent;
const coverOf = (x, big) => cover(x.kind, x.id + x.title, big && plain(x.title));

/* ---- 查过的问题 ---- */
const tally = kinds => Object.entries(kinds).filter(k => k[1]).map(([k, n]) => el("span", "tally " + k, KINDS[k] + " " + n));
const asked = l => el("ul", "asked", l.map(x => { const deck = [0, 1, 2].flatMap(i => Object.keys(KINDS).filter(k => x.kinds[k] > i).map(k => cover(k, x.id + k + i))).slice(0, 7);
  return el("li", "", link("", "#/run/" + x.id, el("span", "deck", deck), el("b", "", x.question), el("span", "row", tally(x.kinds), x.figures ? el("span", "tally", "插图 " + x.figures) : ""), el("small", "", when(x.id)))) }));
async function runlist() { const mine = turn, l = await api("/api/runs"); if (mine !== turn) return;
  $("#view").replaceChildren(el("header", "title", el("h1", "", "查过的问题")), l.length ? asked(l) : el("p", "none", "还没有记录。", link("", "#/", "去查第一个问题"))) }

/* ---- 首页 ---- */
function thumb(f, to) { const i = el("img"); i.src = SMALL(f); i.alt = ""; i.loading = "lazy"; return link("thumb", to, el("span", "", i), f.title || FIGS[f.kind], el("small", "", FIGS[f.kind] + (f.image ? " · 插画" : "") + " · " + when(f.id))) }
const figurl = f => (f.run ? `#/run/${f.run}/figures/` : "#/figures/") + f.id;
async function home() {
  const q = el("textarea"), form = el("form", "ask"), go = el("button", "btn go", "开始查找", icon("go")), mine = turn; go.dataset.job = "";
  q.maxLength = 500; q.minLength = 6; q.required = true; q.placeholder = "写上研究对象和想测的东西，会找得更准"; q.setAttribute("aria-label", "你想研究什么");
  q.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() } };
  form.append(q, el("div", "row", el("span", "sm dim", "演示：点下面的例子，回放一次真实查找（原用时 245 秒，已加速）"), go));
  form.onsubmit = e => { e.preventDefault(); const text = q.value.trim(); work(text, TEAM, "/api/ask", {question: text}, r => `#/run/${r.id}`) };
  const shelf = el("div", "shelf"), hero = el("section", "hero", el("h1", "", "你想研究什么？"), el("p", "lead", "六个 Agent 分头找论文、量表和数据集，每一条都核对是不是真的存在。"), form, el("div", "tries", SAMPLES.map(t => btn("", () => { q.value = t; form.requestSubmit() }, t))), shelf);
  const box = el("div", "home", hero); $("#view").replaceChildren(box);
  const [runs, all] = await Promise.all([api("/api/runs"), api("/api/figures")]), last = runs.length ? await api("/api/runs/" + runs[0].id) : null; if (mine !== turn) return;
  if (last) { const by = k => last.groups[k] ? last.groups[k].items : [], pile = []; for (let i = 0; i < 9; i++) for (const k in KINDS) if (by(k)[i]) pile.push(by(k)[i]);
    const seven = pile.slice(0, 7); shelf.append(el("p", "", "上次为“", link("", "#/run/" + last.id, last.question.length > 26 ? last.question.slice(0, 26) + "…" : last.question), "”找到的"), el("div", "", seven.map((x, i) => { const a = link("", `#/run/${last.id}/list/${x.id}`, coverOf(x, true)); a.style.setProperty("--drop", Math.abs(i - (seven.length - 1) / 2)); a.setAttribute("aria-label", KINDS[x.kind] + "：" + plain(x.title)); return a }))) }
  const figs = all.slice().sort((a, b) => !!b.image - !!a.image || b.id.localeCompare(a.id)), pick = [];
  for (const f of figs) if (pick.length < 3 && !pick.some(p => p.kind === f.kind && p.run === f.run)) pick.push(f);
  if (runs.length) box.append(el("section", "", el("div", "head", el("h2", "", "最近查过的问题"), link("", "#/runs", `全部 ${runs.length} 个`)), asked(runs.slice(0, 4))));
  if (pick.length) box.append(el("section", "dark", el("div", "", el("div", "head", el("h2", "", "把想法画成论文插图"), link("", "#/figures", `全部 ${figs.length} 张`)), el("div", "wall", pick.map(f => thumb(f, figurl(f)))))));
  box.append(el("section", "callout", el("div", "", el("h2", "", "已经有研究方案了？"), el("p", "", "它会逐项看测量、对照、过程和结论，每条意见都指到你的原句。")), link("btn go", "#/review", "审查方案", icon("go")))) }

/* ---- 资源清单 ---- */
/* 把模型写的 [P2] 变成能点的编号 */
function cited(text, jump) { const p = el("p"); text.split(/(\[[PSD]\d+\])/).forEach(t => { const m = /^\[([PSD]\d+)\]$/.exec(t); p.append(m ? btn("cite " + kindOf(m[1]), () => jump(m[1]), m[1]) : t) }); return p }
/* 在摘要里用荧光笔标出引用的原句 */
function marked(text, quotes) { const p = el("p", "abs"), spots = quotes.map(q => [text.indexOf(q), q.length]).filter(s => s[0] >= 0).sort((a, b) => a[0] - b[0]); let at = 0; for (const [s, n] of spots) { if (s < at) continue; p.append(text.slice(at, s), el("mark", "", text.slice(s, s + n))); at = s + n } p.append(text.slice(at)); return p }
function status(x) { const s = x.check.state; return el("p", "state " + s, icon(s === "ok" ? "check" : "alert"), el("span", "", [s === "ok" ? `真伪已在 ${x.check.via} 核对` : s === "failed" ? "真伪核对没通过" : "没能完全核对", ...x.check.notes].join("；"))) }
const byline = x => [x.authors.slice(0, 3).map(plain).join("，") + (x.authors.length > 3 ? " 等" : ""), x.year, x.venue, x.cites != null && `被引 ${x.cites}`].filter(Boolean).join(" · ");
const wanted = r => [...new Set([...(r.plan.must || []), ...(r.plan.measures || [])])];
/* 一条资料的阅读页 */
function sheet(x, r) { const f = x.facts, quotes = f ? ["items", "reliability", "sample"].map(k => f[k] && f[k].quote).filter(Boolean) : [], open = outside(x.url, "btn go", "打开原文", icon("open")), names = wanted(r), hits = hitsOf(x), d = el("article", "sheet " + x.kind);
  d.append(el("header", "", coverOf(x), el("div", "", el("p", "row", el("span", "cite", KINDS[x.kind] + " " + x.id), !x.passed ? el("span", "tag bad", "已退回") : x.fit === "partly" ? el("span", "tag", "部分相关") : ""), el("h2", "", plain(x.title)), el("p", "dim", byline(x)))), el("div", "row", open || "", status(x)));
  if (x.passed ? x.why : x.fit_reason) d.append(el("section", "", el("h3", "", x.passed ? "和你的问题有什么关系" : "为什么退回"), el("p", "why", x.passed ? x.why : x.fit_reason)));
  if (x.passed && x.fit_reason) d.append(el("p", "sm dim", "核查意见：" + x.fit_reason));
  if (names.length && hits.length) d.append(el("section", "", el("h3", "", "涉及你要的概念"), el("div", "row", names.map(n => el("span", "hit" + (hits.includes(n) ? " yes" : ""), hits.includes(n) ? icon("check") : "", n)))));
  if (f) d.append(el("section", "", el("h3", "", "量表信息" + (f.name ? "：" + f.name : "")), el("dl", "facts", [["题目数", f.items], ["信度", f.reliability], ["检验样本", f.sample]].map(([k, v]) => el("div", "", el("dt", "", k), v ? el("dd", "", v.value) : el("dd", "no", "摘要没写")))), el("p", "sm dim", "使用许可没有查，使用前请联系原作者或出版方。")));
  if (x.kind === "dataset") d.append(el("section", "", el("h3", "", "许可"), el("p", "", (x.license || "没有写明，使用前请确认") + (x.access ? " · " + x.access : ""))));
  if (x.abstract) d.append(el("section", "", el("h3", "", x.kind === "dataset" ? "介绍" : "摘要"), marked(x.abstract, quotes)));
  return d }
const fold = (title, ...kids) => el("details", "", el("summary", "", title), ...kids);
/* 没选中资料时，右边是导读 */
function guide(r, jump) { const d = el("article", "sheet guide");
  if (r.advice) d.append(el("section", "", el("h2", "", "先读哪几条"), cited(r.advice.start, jump)), r.advice.gaps ? el("section", "", el("h2", "", "还缺什么"), cited(r.advice.gaps, jump)) : "", el("p", "sm dim", "这两段由模型根据清单写成，请以原文为准。"));
  d.append(el("section", "", el("h3", "", "怎么找的"), el("div", "found", Object.entries(r.groups).map(([k, g]) => el("div", k, el("p", "", el("b", "", String(g.items.length)), ` 条${KINDS[k]}`), el("p", "sm dim", `从 ${g.seen} 条候选里留下`), g.problem ? el("p", "sm", "中途出错，结果可能不全：" + g.problem) : "", g.errors.length ? el("p", "sm dim", "没连上：" + [...new Set(g.errors.map(e => e.source))].join("、")) : "")))),
    fold("用过的检索词", ...Object.entries(r.groups).map(([k, g]) => el("p", "sm", el("b", "", KINDS[k] + "　"), g.queries.join("；")))),
    el("p", "sm dim", (r.usage ? `用时 ${r.usage.seconds} 秒，调用模型 ${r.usage.calls} 次，${r.usage.tokens} tokens。` : "由接入的助手查找和挑选，真伪由程序核对。") + "不含知网、万方等中文库。")); return d }
function desk(r) { const base = `#/run/${r.id}/list`, all = Object.values(r.groups).flatMap(g => [...g.items, ...g.dropped]), jump = id => { location.hash = base + "/" + id }, rows = {}, pane = el("div", "pane"), list = el("div", "list"), box = el("div", "desk", list, pane);
  const row = x => { const a = rows[x.id] = link("item", base + "/" + x.id, coverOf(x), el("span", "", el("b", "", plain(x.title)), el("small", "", [x.id, x.year, x.venue].filter(Boolean).join(" · ")), x.check.state !== "ok" ? el("small", "note", x.passed ? "没能完全核对" : "没通过核查") : "")); return a };
  const first = rows[""] = link("item intro", base, el("span", "cover", icon("list")), el("span", "", el("b", "", "导读"), el("small", "", "先读哪几条，还缺什么")));
  const parts = Object.entries(r.groups).map(([k, g]) => el("section", k, el("h3", "", KINDS[k]), g.items.length ? [...g.items.filter(x => x.fit !== "partly").map(row), g.items.some(x => x.fit === "partly") ? el("p", "part", "只有部分相关") : "", ...g.items.filter(x => x.fit === "partly").map(row)] : el("p", "none", "没有找到合适的。可以换个说法，或把研究对象写具体些。")));
  const lost = Object.values(r.groups).flatMap(g => g.dropped), count = k => k ? r.groups[k].items.length : all.length - lost.length, back = lost.length ? fold(`核查退回的 ${lost.length} 条`, ...lost.map(row)) : "";
  const pills = ["", ...Object.keys(r.groups)].map(k => btn(k, e => { pills.forEach(b => b.setAttribute("aria-pressed", b === e.currentTarget)); parts.forEach(s => s.hidden = !!k && !s.classList.contains(k)) }, k ? KINDS[k] : "全部", el("small", "", String(count(k))))); pills.forEach((b, i) => b.setAttribute("aria-pressed", !i));
  list.append(el("div", "pills", pills), first, ...parts, back);
  list.onkeydown = e => { if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const l = [...list.querySelectorAll("a.item")].filter(a => a.offsetParent), n = l[l.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1)]; if (n) { e.preventDefault(); n.focus(); location.replace(n.href) } };
  box.run = r.id; box.show = id => { const x = all.find(x => x.id === id); box.classList.toggle("reading", !!x); for (const k in rows) (x ? k === id : !k) ? rows[k].setAttribute("aria-current", "true") : rows[k].removeAttribute("aria-current");
    if (x) { const d = rows[id].closest("details"), s = rows[id].closest("section"); if (d) d.open = true; if (s && s.hidden) pills[0].click(); rows[id].scrollIntoView({block: "nearest"}) }
    pane.replaceChildren(x ? link("btn backto", base, icon("back"), "返回清单") : "", x ? sheet(x, r) : guide(r, jump)); pane.scrollTop = 0; if (x && innerWidth <= 700) scrollTo(0, 0) };
  return box }

/* ---- 关系图：概念是中心，资源靠近它涉及的概念；同时涉及几个概念的落在中间。位置由固定步数的受力模拟算出，每次打开都一样 ---- */
const hitsOf = x => x.hits || (/对得上：([^；。]+)/.exec(x.fit_reason || "") || [, ""])[1].split("、").filter(Boolean);
function cluster(r, room) {
  const names = wanted(r), W = Math.max(330, room - 32), small = W < 620, H = small ? 600 : 560, box = el("div", "map"), tip = el("div", "tip"), pickbox = el("div"); tip.hidden = true;
  const all = Object.values(r.groups).flatMap(g => [...g.items.map(x => ({x, ok: true})), ...g.dropped.map(x => ({x, ok: false}))]);
  const hubs = names.map((n, i) => { const t = -Math.PI / 2 + (names.length % 2 ? 0 : Math.PI / names.length) + i * 2 * Math.PI / names.length, far = names.length > 1; return {n, x: W / 2 + Math.cos(t) * W * (far ? (small ? .32 : .37) : 0), y: H / 2 + Math.sin(t) * H * (far ? .35 : 0), r: (small ? 32 : 42) + 2 * Math.min(6, all.filter(d => hitsOf(d.x).includes(n)).length)} });
  const dots = all.map(({x, ok}, i) => { const to = hubs.filter(h => hitsOf(x).includes(h.n)), t = i * 2.4, cx = to.length ? to.reduce((s, h) => s + h.x, 0) / to.length : W / 2, cy = to.length ? to.reduce((s, h) => s + h.y, 0) / to.length : H / 2, far = to.length ? 70 : H * .46;
    return {x, ok, to, r: ok ? Math.min(24, (small ? 9 : 12) + Math.log10(1 + (x.cites || 0)) * 3.6) : 7, px: cx + Math.cos(t) * far, py: cy + Math.sin(t) * far} });
  for (let k = 0; k < 420; k++) { const c = 1 - k / 420; for (const d of dots) { let fx = 0, fy = 0;
    for (const h of d.to) { const a = h.x - d.px, b = h.y - d.py, l = Math.hypot(a, b) || 1, f = (l - (h.r + 40)) * .045 / d.to.length; fx += a / l * f; fy += b / l * f }
    if (!d.to.length) { const a = d.px - W / 2, b = (d.py - H / 2) * W / H, l = Math.hypot(a, b) || 1, f = (W * .47 - l) * .05; fx += a / l * f; fy += b / l * f }
    for (const h of hubs) { const a = d.px - h.x, b = d.py - h.y, l = Math.hypot(a, b) || 1, m = h.r + d.r + 16; if (l < m) { fx += a / l * (m - l) * .5; fy += b / l * (m - l) * .5 } }
    for (const o of dots) if (o !== d) { const a = d.px - o.px, b = d.py - o.py, l = Math.hypot(a, b) || .1, m = d.r + o.r + (d.ok && o.ok ? (small ? 20 : 44) : 14); if (l < m) { fx += a / l * (m - l) * .35; fy += b / l * (m - l) * .35 } }
    d.px = Math.min(W - 40, Math.max(20, d.px + fx * (.35 + c))); d.py = Math.min(H - 20, Math.max(20, d.py + fy * (.35 + c))) } }
  const g = sv("svg", {viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "资源和概念的关系图", class: "net"}), ties = [];
  for (const d of dots) for (const h of d.to) { const l = sv("line", {x1: d.px, y1: d.py, x2: h.x, y2: h.y, class: "tie", style: `stroke:var(--${d.x.kind})`}); l.d = d; l.h = h; ties.push(l); g.append(l) }
  const heat = (ls, d) => { box.classList.add("hot"); box.querySelectorAll(".near").forEach(e => e.classList.remove("near")); ls.forEach(l => { l.classList.add("near"); l.d.el.classList.add("near") }); if (d) d.el.classList.add("near") }, cool = () => { box.classList.remove("hot"); tip.hidden = true };
  const pick = d => { box.querySelectorAll(".on").forEach(e => e.classList.remove("on")); d.el.classList.add("on"); pickbox.replaceChildren(sheet(d.x, r)) };
  for (const h of hubs) { const e = sv("g", {}), half = Math.ceil(h.n.length / 2), parts = /^[\x00-\x7f]+$/.test(h.n) ? h.n.split(" ") : h.n.length > 5 ? [h.n.slice(0, half), h.n.slice(half)] : [h.n]; e.append(sv("circle", {cx: h.x, cy: h.y, r: h.r, class: "hub"}));
    parts.forEach((p, i) => e.append(sv("text", {x: h.x, y: h.y + 5 + (i - (parts.length - 1) / 2) * 17, class: "hubname"}, p))); e.onmouseenter = () => heat(ties.filter(l => l.h === h)); e.onmouseleave = cool; g.append(e) }
  for (const d of dots) { const e = d.el = sv("g", {class: "dot" + (d.ok ? "" : " out"), tabindex: 0, role: "button", "aria-label": `${KINDS[d.x.kind]} ${d.x.id} ${d.x.title}${d.ok ? "" : "（被退回）"}`});
    e.append(sv("circle", {cx: d.px, cy: d.py, r: d.r + 5, class: "halo"}), sv("circle", {cx: d.px, cy: d.py, r: d.r, class: "c", ...(d.ok ? {style: `fill:var(--${d.x.kind})`, "fill-opacity": d.x.fit === "partly" ? .45 : 1} : {})})); if (d.ok) e.append(sv("text", {x: d.px + d.r + 6, y: d.py + 4}, d.x.id));
    e.onmouseenter = () => { heat(ties.filter(l => l.d === d), d); tip.textContent = `${KINDS[d.x.kind]} ${d.x.id}${d.ok ? "" : " · 被退回"}：${d.x.title}`; tip.hidden = false; const b = e.getBoundingClientRect(), o = box.getBoundingClientRect(); tip.style.left = Math.max(6, Math.min(o.width - 300, b.left - o.left - 60)) + "px"; tip.style.top = b.bottom - o.top + 6 + "px" };
    e.onmouseleave = cool; e.onfocus = () => heat(ties.filter(l => l.d === d), d); e.onblur = cool; e.onclick = () => pick(d); e.onkeydown = k => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); pick(d) } }; g.append(e) }
  const key = el("div", "key"), item = (t, s) => { const i = el("i"); i.style.cssText = s; key.append(el("span", "", i, t)) };
  for (const k in KINDS) if (r.groups[k]) item(KINDS[k], `background:var(--${k})`); if (dots.some(d => d.ok && d.x.fit === "partly")) item("颜色浅的只有部分相关", "background:var(--paper);opacity:.45"); if (dots.some(d => !d.ok)) item("核查退回的", "border:1.5px solid var(--dim)"); key.append(el("span", "", "圆点越大，被引越多。点圆点，下面显示详情。"));
  box.append(key, g, tip); const first = dots.find(d => d.ok); if (first) pick(first); return el("div", "mapwrap", box, pickbox) }

/* ---- 插图 ---- */
function studio(run) { // 画一张新图
  const form = el("form", "studio"), text = el("textarea"), types = el("fieldset", "types", el("legend", "", "画哪种图")), go = el("button", "btn go", "画这张图", icon("go")); go.dataset.job = "";
  Object.keys(FIGS).forEach((k, i) => { const r = el("input"), art = sv("svg", {viewBox: "0 0 100 60", "aria-hidden": "true"}); art.innerHTML = FIGART[k]; r.type = "radio"; r.name = "kind"; r.value = k; r.checked = i === 0; types.append(el("label", "", r, art, el("b", "", FIGS[k]), FIGHELP[k])) });
  text.maxLength = 6000; text.placeholder = run ? "补充说明，可以不写。写得越具体图越好，例如支架长什么样、学生做什么任务、怎么分组" : "把要画的内容写成一段话，可以直接粘贴论文的方法部分，至少 20 个字"; text.setAttribute("aria-label", "要画的内容");
  form.onsubmit = e => { e.preventDefault(); work("正在画" + FIGS[form.kind.value], DRAWING, "/api/draw", {kind: form.kind.value, run, text: text.value}, f => figurl(f)) };
  const mind = el("div"); tastes(mind); form.append(el("h2", "", "画一张新图"), types, text, el("div", "row", go, el("span", "sm dim", run ? "会用上这次的问题和清单" : "只根据这段文字来画")), mind); return form }
async function tastes(box, list) { list = list || await api("/api/taste"); box.replaceChildren(...(list.length ? [fold(`会照顾到你说过的 ${list.length} 条喜好`, ...list.map(x => el("div", "taste", (x.like ? "喜欢：" : "不要：") + x.reason, btn("", async () => tastes(box, await api("/api/taste/" + x.id, null, "DELETE")), "删掉"))))] : [])) }
function line(placeholder, label, max) { const i = el("input"); i.placeholder = placeholder; i.setAttribute("aria-label", label); i.maxLength = max; return i }
function viewer(f) { const art = f.image === true, url = "fig/" + f.id, img = el("img"), panel = f.kind !== "model"; img.src = url + (art ? ".webp" : ".svg"); img.alt = f.caption || FIGS[f.kind];
  const save = (ext, t) => { const a = link("btn", `${url}.${ext}`, icon("down"), t); a.download = `figure-${f.id}.${ext}`; return a }, full = link("btn", img.src, icon("open"), "看大图"); full.target = "_blank";
  const bar = el("div", "bar"), ppt = () => { const a = save("pptx", "下载 PPT（可编辑）"); a.href = `fig/${f.pptx}.pptx`; a.classList.add("go"); return a };
  if (panel) { if (f.pptx) bar.append(ppt()); else { const b = btn("btn go", () => work("正在做可编辑的 PPT", SLIDES, url + "/pptx", {}, () => figurl(f)), "做成可编辑 PPT"); b.dataset.job = ""; b.title = "文字、卡片、箭头都能改，人物是单独的图"; bar.append(b) } }
  if (!art) bar.append(save("svg", "SVG")); bar.append(full); if (panel && !f.pptx) bar.append(el("span", "sm dim", "第一次做 PPT 约两分钟，占用你的 ChatGPT 额度"));
  const bullets = l => el("ul", "dots", l.map(x => el("li", "", x))), notes = el("div", "notes");
  if ((f.caption || "").length) notes.append(el("div", "", el("h3", "", "图注"), el("p", "", f.caption)));
  if ((f.assumed || []).length) notes.append(el("div", "", el("h3", "", "模型替你补的，请确认"), bullets(f.assumed)));
  notes.append(el("div", "", el("h3", "", "评审"), el("p", "", typeof f.note === "string" && f.note ? f.note : f.left.length ? "还有问题没解决，用之前请看一下：" : f.rounds.length > 1 ? `提过意见，已改 ${f.rounds.length - 1} 轮，没有再发现错误。` : "没有发现错误。"), f.left.length ? bullets(f.left) : "",
    f.minor.length ? fold(`小建议 ${f.minor.length} 条`, bullets(f.minor)) : "", f.looked ? "" : el("p", "sm dim", "当前模型不能看图，评审只检查了文字内容。"), panel ? el("p", "sm dim", "图里的对话和内容是示意，不是真实数据。") : ""));
  if (f.refs.length) notes.append(el("div", "", el("h3", "", "图里用到的资源"), el("ul", "", f.refs.map(r => el("li", "sm", el("span", "cite " + kindOf(r.id), r.id), " ", outside(r.url, "", r.title) || r.title)))));
  if (art && f.ref && f.ref.paper) notes.append(el("p", "sm dim", "构图参考：" + f.ref.paper));
  const tools = el("div", "tools"), change = line("例如：把支架换成写前三个问题", "想怎么改这张图", 500), form = el("form", "", el("h3", "", "改这张图"), change), ok = el("button", "btn", "修改"); ok.dataset.job = ""; change.required = true; form.append(el("div", "row", ok));
  form.onsubmit = e => { e.preventDefault(); work("正在修改这张图", art ? PAINTING : DRAWING, art ? "/api/illustrate" : "/api/draw", {figure: f.id, change: change.value}, n => figurl(n)) }; tools.append(form);
  if (!art && panel) { let ref = ""; const picks = el("div", "picks"), hint = el("p", "sm dim", "同样的内容，画成有人物和场景的插图。图的内容会发给 OpenAI，约两分钟，占用你的 ChatGPT 额度。");
    const find = btn("btn", async () => { find.disabled = true; hint.textContent = "正在从 NeurIPS 2025 的方法图里挑构图相近的，大约半分钟…"; picks.replaceChildren(); ref = "";
      try { (await api(url + "/refs")).forEach(x => { const m = el("img"); m.src = "/api/refs/" + x.id; m.alt = x.caption; const b = btn("", () => { ref = ref === x.id ? "" : x.id; [...picks.children].forEach(c => c.setAttribute("aria-pressed", c === b && !!ref)) }, m, x.why); b.title = x.paper; b.setAttribute("aria-pressed", false); m.onerror = () => b.remove(); picks.append(b) }); hint.textContent = "选一张，插画只学它的构图，不照抄内容。再点一次取消。" }
      catch (e) { hint.textContent = e.message || "没有取到参考图" } find.disabled = false }, "先挑参考图");
    const p = btn("btn go", () => work("ChatGPT 正在画插画", PAINTING, "/api/illustrate", {figure: f.id, ref}, n => figurl(n)), "画成插画"); p.dataset.job = ""; tools.append(el("div", "", el("h3", "", "画成插画"), hint, picks, el("div", "row", p, find))); picks.style.margin = "10px 0" }
  const taste = line("例如：字太多", "这张图哪里好或不好", 120), told = el("p", "sm dim"), learn = like => async () => { if (taste.value.trim().length < 2) return taste.focus(); try { await api("/api/taste", {like, reason: taste.value, figure: f.id}); taste.value = ""; told.textContent = "记住了，以后画图会照做。" } catch (e) { told.textContent = e.message } };
  const tf = el("form", "", el("h3", "", "告诉它你的喜好"), taste, el("div", "row", btn("btn", learn(true), "喜欢这点"), btn("btn", learn(false), "以后不要")), told); tf.onsubmit = e => e.preventDefault(); tools.append(tf);
  return el("div", "", el("div", "stagebox", img), bar, el("div", "two", notes, tools)) }
function gallery(figs, run, id) { const base = run ? `#/run/${run}/figures/` : "#/figures/", f = figs.find(x => x.id === id), strip = el("div", "strip"), add = link("new", base + "new", el("span", "", icon("plus")), "画一张新图"); if (!f) add.setAttribute("aria-current", "true"); strip.append(add);
  figs.forEach(x => { const i = el("img"); i.src = SMALL(x); i.alt = ""; i.loading = "lazy"; const a = link("", base + x.id, el("span", "", i), FIGS[x.kind] + (x.image ? " · 插画" : "")); a.title = when(x.id); if (x === f) a.setAttribute("aria-current", "true"); strip.append(a) });
  return el("div", "", figs.length ? strip : "", f ? viewer(f) : studio(run)) }

/* ---- 审查研究方案 ---- */
const EXAMPLE = "研究目的：检验元认知支架能否减少大学生用生成式 AI 写作时对 AI 的依赖。\n60 名大学生随机分成两组。实验组使用带元认知支架的 AI 写作工具，每次查看建议后要填写判断理由；对照组使用同一个工具，没有支架。两组写同一篇 800 字议论文，时间不限。\n系统记录学生向 AI 提问的次数，次数越少，说明依赖越低。用独立样本 t 检验比较两组。如果实验组次数更少，说明支架促进了元认知监控，提高了独立写作能力。";
async function reviewhome() { const mine = turn;
  const text = el("textarea"), form = el("form", "studio"), go = el("button", "btn go", "开始审查", icon("go")), file = el("input"), told = el("p", "sm dim", "演示：请点“填入例子”，再点“开始审查”，会打开一次真实审查的结果。您输入的内容不会发送出去。"); go.dataset.job = ""; told.setAttribute("role", "status");
  text.required = true; text.minLength = 20; text.rows = 13; text.placeholder = "粘贴研究方案或开题报告的研究设计部分：想回答什么、找谁、怎么分组、怎么测、怎么分析"; text.setAttribute("aria-label", "研究方案");
  file.type = "file"; file.accept = ".docx,.pdf,.txt,.md"; file.hidden = true;
  file.onchange = async () => { const f = file.files[0]; if (!f) return; told.textContent = "正在读 " + f.name; try { const r = await fetch("/api/text?ext=" + encodeURIComponent(f.name.split(".").pop()), {method: "POST", body: f}), d = await r.json(); if (!r.ok) throw Error(typeof d.detail === "string" ? d.detail : "没读出来"); text.value = d.text; told.textContent = `读出 ${d.text.length} 字，表格和图片可能不全。请看一眼，可以删掉和研究设计无关的部分。` } catch (e) { told.textContent = e.message } file.value = "" };
  form.onsubmit = e => { e.preventDefault(); work("正在审查研究方案", REVIEWING, "/api/review", {text: text.value}, r => "#/review/" + r.id) };
  form.append(text, el("div", "row", go, btn("btn", () => file.click(), "从文件读取"), btn("btn", () => { text.value = EXAMPLE; text.focus() }, "填入例子"), file), told);
  const l = await api("/api/reviews"); if (mine !== turn) return;
  $("#view").replaceChildren(el("header", "title", el("h1", "", "审查研究方案"), el("p", "", "看测量、对照、过程和结论能不能回答你的研究问题，每条意见都指到原句。")), el("div", "bar"), form,
    l.length ? el("div", "", el("div", "head", el("h2", "", "审查过的方案")), el("ul", "past", l.map(x => el("li", "", link("", "#/review/" + x.id, el("b", "", x.title), el("small", "dim", `${when(x.id)} · ${x.problems} 个问题 · ${x.missing} 处没写到`)))))) : "") }
/* 方案原文，把意见引用的句子标出来 */
function original(text, items) { const box = el("div", "plan"), spots = []; for (const f of items) if (f.quote) { const s = text.indexOf(f.quote); if (s >= 0) spots.push([s, s + f.quote.length]) }
  spots.sort((a, b) => a[0] - b[0]); const joined = []; for (const [s, e] of spots) { const last = joined[joined.length - 1]; if (last && s <= last[1]) last[1] = Math.max(last[1], e); else joined.push([s, e]) }
  let at = 0; for (const [s, e] of joined) { const m = el("mark", "", text.slice(s, e)); m.dataset.from = s; m.dataset.to = e; box.append(text.slice(at, s), m); at = e } box.append(text.slice(at)); return box }
function plainreview(r, bad, miss) { const one = f => `- [${f.level}] ${f.name}\n${f.quote ? `  原句：${f.quote}\n` : ""}  为什么：${f.why}\n  怎么改：${f.fix}\n  可参考：${f.refs.map(x => `${x.who}（${x.year}）${x.url}`).join("；")}`; return `研究问题：${r.design.question}\n\n写了但站不住的\n${bad.map(one).join("\n") || "没有发现"}\n\n还没写到的\n${miss.map(one).join("\n") || "没有发现"}\n` }
async function reviewed(id) { const mine = turn, r = await api("/api/reviews/" + id); if (mine !== turn) return;
  const pickup = s => r.items.filter(f => f.state === s), bad = pickup("problem"), miss = pickup("missing"), fine = pickup("ok"), na = pickup("na"), paper = original(r.text, [...bad, ...miss]), side = el("details", "source", el("summary", "", "方案原文"), paper); side.open = innerWidth > 700;
  const goto = f => { side.open = true; const at = r.text.indexOf(f.quote), m = [...paper.querySelectorAll("mark")].find(m => at >= +m.dataset.from && at < +m.dataset.to); if (!m) return; m.scrollIntoView({block: "center"}); m.classList.add("flash"); setTimeout(() => m.classList.remove("flash"), 1400) };
  const issue = f => el("article", "issue lv" + "低中高".indexOf(f.level), el("h3", "", f.name, el("span", "level", {高: "先解决", 中: "会削弱结论", 低: "看情况"}[f.level])), f.quote ? btn("quote", () => goto(f), f.quote) : "", el("p", "", f.why), el("p", "fix", el("b", "", "怎么改　"), f.fix),
    el("p", "sm dim", "可参考：", f.refs.map((x, i) => [i ? "；" : "", outside(x.url, "", `${x.who}（${x.year}）`)]).flat()), judge(f));
  const judge = f => { const row = el("div", "row judge", el("span", "sm dim", "你觉得呢")), pick = [["right", "说得对"], ["wrong", "不对"]].map(([v, t]) => { const b = btn("btn", async () => { try { const m = await api(`/api/reviews/${id}/mark`, {item: f.id, verdict: b.getAttribute("aria-pressed") === "true" ? "" : v}); show(m[f.id]) } catch (e) { say(e.message) } }, t); b.v = v; return b }), show = now => pick.forEach(b => b.setAttribute("aria-pressed", b.v === now)); show((r.marks || {})[f.id]); row.append(...pick); return row };
  const part = (title, note, l) => el("section", "", el("h2", "", title, el("small", "", String(l.length))), el("p", "sm dim", note), ...(l.length ? l.map(issue) : [el("p", "none", "没有发现")]));
  const o = r.design.outcomes, table = o.length ? el("section", "", el("h2", "", "要看的结果，方案怎么测"), el("div", "scroll", el("table", "", el("thead", "", el("tr", "", el("th", "", "要看的结果"), el("th", "", "方案怎么测"))), el("tbody", "", o.map(x => el("tr", "", el("td", "", x.name), el("td", x.measure ? "" : "lost", x.measure || "没找到对应的测量"))))))) : "";
  const copy = btn("btn", async () => { try { await navigator.clipboard.writeText(plainreview(r, bad, miss)); copy.textContent = "已复制" } catch { copy.textContent = "复制不了，请手动选取" } }, "复制全部意见");
  $("#view").replaceChildren(el("header", "title", el("h1", "", r.design.question || "研究方案审查"), el("p", "", `${bad.length} 处写了但站不住，${miss.length} 处还没写到。`)), el("div", "bar", copy, link("btn", "#/review", "审查另一份")),
    r.cut ? el("p", "none", `方案太长，只审查了前 ${r.text.length} 字。`) : "", r.failed.length ? el("p", "none", "这几项没能审查，不代表没问题：" + r.failed.join("、")) : "",
    el("div", "two review", el("div", "", table, part("写了但站不住的", "照现在的写法做，结论会受影响。", bad), part("还没写到的", "可能你已经想到，只是没写。", miss), fold(`已经处理好的 ${fine.length} 项，不适用的 ${na.length} 项`, el("ul", "past", [...fine, ...na].map(f => el("li", "sm", el("b", "", f.name), "　" + (f.state === "na" ? "不适用：" : "") + f.why)))), el("p", "sm dim", `意见由模型对照固定的检查项写成，可能漏掉或看错，请和导师讨论后再改。用时 ${r.usage.seconds} 秒。`)), side)) }

/* ---- 页面切换 ---- */
let shown = null, turn = 0;
async function runpage(id, tab, sub) { const now = $(".desk"); if (tab === "list" && now && now.run === id) return now.show(sub); const mine = turn, r = await api("/api/runs/" + id); if (mine !== turn) return; const base = "#/run/" + id, count = Object.values(r.groups).reduce((n, g) => n + g.items.length, 0), body = el("div"), figs = r.figures;
  const tabs = el("nav", "tabs", [["list", "资料", count], ["map", "关系图"], ["figures", "插图", figs.length || ""]].map(([k, t, n]) => { const a = link("", base + "/" + k, t, n ? el("small", "", String(n)) : ""); if (k === tab) a.setAttribute("aria-current", "page"); return a })); tabs.setAttribute("aria-label", "这次的结果");
  const h = el("h1", "", r.question); if (r.plan.topic) h.title = "理解为：" + r.plan.topic; $("#view").replaceChildren(el("header", "title run", h, tabs), body);
  if (tab === "map") { const draw = () => body.replaceChildren(cluster(r, body.clientWidth)); draw(); let w = body.clientWidth; new ResizeObserver(() => { if (body.isConnected && Math.abs(body.clientWidth - w) > 40) { w = body.clientWidth; draw() } }).observe(body) }
  else body.append(tab === "figures" ? gallery(figs, id, sub || (figs[0] || {}).id) : desk(r)); if (tab === "list") $(".desk").show(sub) }
async function figpage(id) { const mine = turn, figs = await api("/api/figures"); if (mine !== turn) return;
  if (id) { const alone = figs.filter(f => !f.run); $("#view").replaceChildren(el("header", "title", el("h1", "", "只根据文字画的图")), el("div", "bar"), gallery(alone, "", id)); return }
  $("#view").replaceChildren(el("header", "title row", el("h1", "grow", "画过的图"), link("btn go", "#/figures/new", icon("plus"), "画一张新图")), el("div", "bar"), figs.length ? el("div", "wall", figs.map(f => thumb(f, figurl(f)))) : el("p", "none", "还没有图。可以粘贴一段方法描述，直接画一张。")) }
async function route() { turn++; const [, page, a, b, c] = location.hash.split("/"), same = page === "run" ? page + a : page || "home"; current(); say(""); 
  try { if (page === "run") await runpage(a, b || "list", c); else if (page === "runs") await runlist(); else if (page === "figures") await figpage(a); else if (page === "review") await (a ? reviewed(a) : reviewhome()); else await home() } catch (e) { $("#view").replaceChildren(); say(e.message) }
  if (same !== shown) scrollTo(0, 0); shown = same }
addEventListener("hashchange", route); state(); route();
