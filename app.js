'use strict';
{
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isFile = u => /\.(mp4|webm|mov)$/i.test(u || '');
const out = (url, text) => `<a class="go" href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;

/* ---------- 作品按钮：没填链接就什么都不显示 ---------- */
document.querySelectorAll('[data-links]').forEach(box => {
  const id = box.dataset.links, w = LINKS[id];
  box.innerHTML = [
    w.demo && out(w.demo, w.go || '打开演示'),
    w.video && (isFile(w.video) ? `<button class="go" type="button" data-play="${id}">观看演示视频</button>` : out(w.video, '观看演示视频')),
    w.paper && out(w.paper, '查看论文'),
  ].filter(Boolean).join('');
  box.hidden = !box.innerHTML;
});

/* ---------- 复现改进版：没填的只在本机显示待补，上线后自动隐藏 ---------- */
const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
document.querySelectorAll('[data-redo]').forEach(box => {
  const r = REDO[box.dataset.redo];
  box.hidden = !r || !local && !(r.code || r.demo || r.result);
  if (box.hidden) return;
  const todo = name => local ? `<span>${name}待补</span>` : '';
  const slot = (name, url) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${name}</a>` : todo(name);
  box.innerHTML = `<b>复现改进版</b>${slot('代码', r.code)}${slot('演示', r.demo)}${r.result ? `<p>${esc(r.result)}</p>` : todo('测试结果')}`;
});

/* ---------- 放大：同一张图从原处飞到新位置 ---------- */
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
async function fly(from, to, change) {
  if (still || !document.startViewTransition || !from || !to) return change();
  to.loading = 'eager'; await Promise.race([to.decode().catch(() => {}), new Promise(ok => setTimeout(ok, 400))]);
  from.style.viewTransitionName = 'fly';
  const t = document.startViewTransition(() => { change(); from.style.viewTransitionName = ''; to.style.viewTransitionName = 'fly'; });
  await t.finished.catch(() => {}); to.style.viewTransitionName = '';
}

/* ---------- 放大镜：鼠标移到截图上看清小字 ---------- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const lens = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'lens' }));
  document.querySelectorAll('.pic .zoom').forEach(b => {
    const img = b.querySelector('img');
    b.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const w = b.offsetWidth, h = b.offsetHeight, k = Math.max(1.7, img.naturalWidth / w), r = lens.offsetWidth / 2;
      if (lens.dataset.src !== img.src) { lens.style.backgroundImage = `url("${img.src}")`; lens.dataset.src = img.src; }
      lens.style.backgroundSize = `${w * k}px ${h * k}px`;
      lens.style.backgroundPosition = `${r - e.offsetX * k}px ${r - e.offsetY * k}px`;
      lens.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      lens.classList.add('on');
    });
    b.addEventListener('pointerleave', () => lens.classList.remove('on'));
    b.addEventListener('click', () => lens.classList.remove('on'));
  });
  addEventListener('scroll', () => lens.classList.remove('on'), { passive: true });
}

/* ---------- 导航：离开首屏后有底色，往下看时收起，往回滚就出来 ---------- */
const nav = $('.nav'), tabs = [...nav.querySelectorAll('a')], lit = [...document.querySelectorAll('.light,.dawn')];
let before = 0;
function steer() {
  const y = scrollY;
  nav.classList.toggle('on', y > innerHeight * .8);
  nav.classList.toggle('away', y > before && y > innerHeight * .8 || nav.classList.contains('away') && y === before);
  nav.classList.toggle('lit', lit.some(s => { const r = s.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; }));
  before = y;
}
addEventListener('scroll', steer, { passive: true }); steer();
const seen = new IntersectionObserver(list => list.forEach(i => {
  if (i.isIntersecting) tabs.forEach(a => a.classList.toggle('at', a.hash === '#' + i.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['top', 'work', 'honor', 'dev', 'ar', 'data', 'path', 'contact'].forEach(id => seen.observe(document.getElementById(id)));

/* ---------- 湖面上的按钮 ---------- */
const { top: dusk, honor: night } = LAKES;
document.querySelectorAll('[data-turn]').forEach(b => b.addEventListener('click', () => LAKES[b.closest('.lake').id].turn(+b.dataset.turn)));
$('.back').addEventListener('click', () => { dusk.show(0); $('#top canvas').focus?.(); });
document.querySelectorAll('#top .more a[href^="#"]').forEach(a => a.addEventListener('click', () => setTimeout(() => dusk.show(0), 700)));
addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,dialog,.guide') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const l = [dusk, night].find(l => { const r = l.box.getBoundingClientRect(); return r.top < innerHeight * .4 && r.bottom > innerHeight * .5; });
  if (!l) return;
  if (e.key === 'ArrowLeft') l.turn(-1); else if (e.key === 'ArrowRight') l.turn(1); else if (e.key === 'Escape') l.show(0);
});

/* 大图随滚动放大。只在快进入画面时启用，三处一起开着会让湖面掉到 30 帧 */
const near = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('near', e.isIntersecting)), { rootMargin: '30% 0px' });
document.querySelectorAll('.main').forEach(m => near.observe(m));

/* ---------- 请您花一分钟了解我 ---------- */
const STOPS = [
  ['#yuezheng', '阅证', '高考作文评阅与写作辅导系统，由我的本科毕业设计重做而成，可以直接打开试用。'],
  ['#lanting', '兰亭趣', '面向中小学生的古诗文学习平台，可以直接打开试用。最初是国家级大创项目，我担任负责人。'],
  ['#scout', '研究资源助手', '六个 Agent 分工查找论文、量表和数据集，这里可以打开演示。'],
  ['#zhijing', '知径', '机器学习与人工智能学习平台，可以直接打开试用。'],
  ['#honor', '获奖情况', '包括全国一等奖、国家奖学金，以及两篇第一作者会议论文的奖项和提名。'],
  ['#dev', '实习与开发', '我曾在小学讲授科学课，也在东软医疗和上海建工实习，参与过数据加载优化和 RAG 应用的开发。'],
  ['#papers', '论文', '共 8 篇，其中 5 篇是第一作者或共同第一作者；另有 2 篇在审。'],
  ['#contact', '联系方式', '感谢您的时间。您可以在这里下载简历，也欢迎打电话或发邮件与我联系。'],
];
const guide = $('#guide');
let stop = 0;
function visit(i) {
  stop = i;
  const [to, name, text] = STOPS[i];
  $('#guide-n').textContent = `${i + 1}/${STOPS.length} ${name}`; $('#guide-t').textContent = text;
  $('#guide-p').disabled = !i; $('#guide-x').disabled = i === STOPS.length - 1;
  dusk.show(0); $(to).scrollIntoView();
  const from = scrollY;  // 有的浏览器会打断平滑滚动，过一会儿还没动就直接跳过去
  setTimeout(() => { if (stop === i && Math.abs(scrollY - from) < 5) $(to).scrollIntoView({ behavior: 'instant' }); }, 500);
}
$('#tour').addEventListener('click', () => { guide.hidden = false; visit(0); $('#guide-x').focus({ preventScroll: true }); });
$('#guide-p').addEventListener('click', () => visit(stop - 1));
$('#guide-x').addEventListener('click', () => visit(stop + 1));
const leave = () => { guide.hidden = true; $('#tour').focus({ preventScroll: true }); };
$('#guide-c').addEventListener('click', leave);
guide.addEventListener('keydown', e => { if (e.key === 'Escape') leave(); if (e.key === 'ArrowRight' && stop < STOPS.length - 1) visit(stop + 1); if (e.key === 'ArrowLeft' && stop) visit(stop - 1); });

/* ---------- 截图放大 ---------- */
const look = $('#look');
let thumb;
const shut = () => fly(thumb && $('#look-i'), thumb, () => look.close());
document.addEventListener('click', e => {
  const b = e.target.closest('.zoom');
  if (!b) return;
  const img = b.querySelector('img');
  $('#look-t').textContent = img.alt; $('#look-i').alt = $('#look-t').textContent;
  $('#look-i').src = img.src; thumb = img; fly(img, $('#look-i'), () => look.showModal());
});
$('#look-x').addEventListener('click', shut);
look.addEventListener('click', e => { if (e.target === look) shut(); });

/* ---------- 推荐信 ---------- */
const letter = $('#letter');
document.querySelectorAll('.letter').forEach(b => b.addEventListener('click', () => {
  const { letter: n, title } = b.dataset;
  $('#letter-t').textContent = title;
  $('#letter-i').replaceChildren(...[1, 2].map(i => Object.assign(new Image(1241, n === 'scg' ? 1755 : 1646), { src: `assets/letter/${n}-${i}.webp`, alt: `${title}，第 ${i} 页` })));
  letter.showModal(); $('#letter-i').scrollTop = 0;
}));
$('#letter-x').addEventListener('click', () => letter.close());
letter.addEventListener('click', e => { if (e.target === letter) letter.close(); });

/* ---------- 播放器 ---------- */
const player = $('#player'), pv = $('#player-v');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]');
  if (!b) return;
  const w = LINKS[b.dataset.play];
  $('#player-t').textContent = w.name;
  pv.src = w.video;
  player.showModal();
  pv.play().catch(() => {});
});
$('#close').addEventListener('click', () => player.close());
player.addEventListener('click', e => { if (e.target === player) player.close(); });
player.addEventListener('close', () => { pv.pause(); pv.removeAttribute('src'); pv.load(); });

/* ---------- 论文 ---------- */
const FILTERS = { all: ['全部', () => true], first: ['第一作者', p => p.first], award: ['获奖与提名', p => p.award] };
function showPapers(k) {
  document.querySelectorAll('#filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  let year;
  $('#paper-list').innerHTML = PAPERS.filter(FILTERS[k][1]).map(p => {
    const y = p.year === year ? '' : year = p.year;
    const en = /^[A-Z]/.test(p.title) ? ' lang="en"' : '';
    return `<li><span class="year">${y}</span><div><h3${en}>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</h3><p>${esc(p.at)}，${esc(p.state)}</p></div><p class="role">${esc(p.role)}${p.award ? `<b>${esc(p.award)}</b>` : ''}</p></li>`;
  }).join('');
}
$('#filter').innerHTML = Object.entries(FILTERS).map(([k, [t, f]]) => `<button type="button" data-k="${k}">${t} ${PAPERS.filter(f).length}</button>`).join('');
$('#filter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showPapers(b.dataset.k); });
showPapers('all');

/* ---------- 问问我的简历：BM25 检索，中文按相邻两字切分 ---------- */
const cut = t => {
  const out = t.toLowerCase().match(/[a-z][a-z0-9.+#]*/g) || [];
  for (const run of t.match(/[\u4e00-\u9fff]+/g) || []) {
    if (run.length === 1) out.push(run);
    for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
  }
  return out;
};
const EMPTY = /你好|你们|我们|是不是|有没有|能不能|会不会|什么样|什么|怎么样|怎么|怎样|哪些|哪个|多少|如何|请问|可以|介绍一下|介绍|一下|自己|[你您我他她它的了吗呢吧啊呀嘛会过有没是在和与能做个用]/g;
const docs = NOTES.map(n => { const w = [...cut(n.t), ...cut(n.s), ...cut(n.k)]; return { n, w, len: w.length }; });
const avg = docs.reduce((s, d) => s + d.len, 0) / docs.length;
function search(q) {
  const words = [...new Set(cut(/什么时候|何时/.test(q) ? q + ' 毕业 时间' : q.replace(EMPTY, ' ')))];
  return docs.map(d => ({ n: d.n, s: words.reduce((s, w) => {
    const same = x => x === w || w.length === 1 && x.includes(w);
    const f = d.w.filter(same).length, df = docs.filter(x => x.w.some(same)).length;
    return f ? s + Math.log(1 + (docs.length - df + .5) / (df + .5)) * f * 2.2 / (f + 1.2 * (.25 + .75 * d.len / avg)) : s;
  }, 0) })).filter(r => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 2);
}
function ask(q) {
  $('#q').value = q;
  $('#hits').innerHTML = search(q).map(({ n }) => `<li>${esc(n.t)}<a href="${n.h}">出处：${esc(n.s)}</a></li>`).join('')
    || '<li>没有找到相关内容。您可以换一个说法，也欢迎发邮件向我了解。<a href="#contact">联系方式</a></li>';
}
$('#tries').innerHTML = ['Agent 项目', '效果评测', 'RAG 项目', '团队合作', '毕业时间'].map(t => `<button type="button">${t}</button>`).join('');
$('#tries').addEventListener('click', e => { if (e.target.closest('button')) ask(e.target.textContent); });
$('#ask').addEventListener('submit', e => { e.preventDefault(); const q = $('#q').value.trim(); if (q) ask(q); else $('#q').focus(); });
ask('Agent 项目');

/* ---------- 试填问卷 ---------- */
$('.quiz ol').addEventListener('click', e => {
  const b = e.target.closest('.pick button');
  if (!b) return;
  const box = b.parentNode;
  box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const on = document.querySelector('[data-item="13"] [aria-pressed=true]');
  $('#reply').textContent = !on ? '已记录，您可以继续填写。'
    : on.textContent === '0' ? '第 13 题填写正确。这道题不计分，用来确认作答者是否认真读题。'
    : '第 13 题应填写 0。这道题不计分，用来确认作答者是否认真读题。';
});

/* ---------- 奖状大图 ---------- */
const certs = [...document.querySelectorAll('.cert')], album = $('#album');
let at = 0;
function turn(i) {
  at = (i + certs.length) % certs.length;
  const c = certs[at], t = c.querySelector('b').textContent + '，' + c.querySelector('b + span').textContent;
  $('#album-t').textContent = t; $('#album-i').src = c.querySelector('img').src; $('#album-i').alt = '奖状：' + t;
  $('#album-n').textContent = `${at + 1} / ${certs.length}`;
}
const hold = i => { turn(i); night.to(i); album.showModal(); }, hang = () => album.close();
certs.forEach((c, i) => {
  c.addEventListener('click', () => hold(i));
  for (const t of ['pointerenter', 'focus']) c.addEventListener(t, () => night.to(i));
});
night.onOpen = hold;
$('#album-x').addEventListener('click', hang);
album.addEventListener('click', e => { if (e.target === album) hang(); const s = e.target.dataset.step; if (s) { turn(at + +s); night.to(at); } });
album.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(at - 1); if (e.key === 'ArrowRight') turn(at + 1); });

/* ---------- 复制邮箱 ---------- */
let timer;
$('#copy').addEventListener('click', async () => {
  const mail = $('.mail').textContent.trim();
  let t = '已复制 ' + mail;
  try { await navigator.clipboard.writeText(mail); } catch { t = '邮箱：' + mail; }
  $('#toast').textContent = t; $('#toast').classList.add('on');
  clearTimeout(timer); timer = setTimeout(() => $('#toast').classList.remove('on'), 2600);
});
}
