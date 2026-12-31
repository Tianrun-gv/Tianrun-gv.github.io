// 班级页：老师导入每个学生导出的学习文件，在本机汇总。不联网、不建账号。
const Class=(()=>{const KEY="lp_class";let L=[];try{const x=JSON.parse(localStorage[KEY]||"[]");if(Array.isArray(x))L=x}catch{}
  const num=v=>Number.isFinite(+v)&&+v>0?Math.min(+v,1e9):0;
  // 文件来自别人，逐项校验后只留下认识的字段
  const clean=(x,ids)=>{if(!x||x.app!=="zhijing"||typeof x.name!=="string"||!x.name.trim()||typeof x.les!=="object"||!x.les)throw Error("不是知径导出的学习文件");
    const les={};for(const n in x.les)if(ids.has(n)&&x.les[n]){const o={};for(const k of["sec","view","click","right","wrong"])o[k]=num(x.les[n][k]);les[n]=o}
    const list=a=>Array.isArray(a)?[...new Set(a.filter(n=>ids.has(n)))]:[];return{name:x.name.trim().slice(0,20),les,done:list(x.done),maybe:list(x.maybe),click:num(x.click),sec:num(x.sec),last:Number.isFinite(x.last)&&x.last>0?Math.min(x.last,Date.now()):0}};
  const save=()=>{localStorage[KEY]=JSON.stringify(L)};
  return{get list(){return L},add(x,ids){const s=clean(x,ids),i=L.findIndex(y=>y.name===s.name);if(i<0)L.push(s);else L[i]=s;save();return i>=0},clear(){const old=L;L=[];save();return()=>{L=old;save()}}}})();

function classPage(x){const{h,by,pre,ups,chapters,legs,demo,setDemo,toast,rerender,tabs,open}=x,stops=legs.flatMap(l=>l.stops),ids=new Set(Object.keys(by)),A=demo?sampleClass(stops,ups):Class.list;
  const pick=h("input",{type:"file",multiple:true,accept:".json,application/json",id:"files",className:"vh",onchange:async e=>{let good=0,over=0;const bad=[];for(const f of e.target.files){try{if(f.size>2e6)throw Error("文件太大");if(Class.add(JSON.parse(await f.text()),ids))over++;good++}catch{bad.push(f.name)}}if(good&&demo)setDemo(false);else rerender();toast(`导入 ${good} 份${over?`，其中 ${over} 份更新了同名学生`:""}${bad.length?`；${bad.length} 份无法识别：${bad.slice(0,2).join("、")}`:""}`)}});
  const head=h("div",{className:"sh"},h("div",{},h("h1",{},"班级情况"),h("p",{},A.length?`${A.length} 名学生，按目标“${by[stops.at(-1)].name}”统计`:"")),h("div",{className:"row"},tabs,h("button",{className:"ghost",onclick:()=>setDemo(!demo)},demo?"回到真实数据":"看示例班级"),h("label",{className:"ghost filebtn",htmlFor:"files"},"导入学习文件"),pick));
  const wrap=(...k)=>h("div",{className:"stats"},head,demo&&h("p",{className:"demo",role:"status"},"这是随机生成的示例班级，不是真实学生。"),...k,h("p",{className:"foot"},"数据只存在这台设备的浏览器里，不会上传。换目标会重新统计。",!demo&&A.length>0&&h("button",{className:"t",onclick:()=>{const back=Class.clear();rerender();toast("班级数据已清空",()=>{back();rerender()})}},"清空班级数据")));
  if(!A.length)return wrap(h("section",{className:"card empty"},h("h2",{},"还没有学生数据"),h("ol",{},h("li",{},"学生在“学习情况”页底部填写名字，点“导出给老师”。"),h("li",{},"把收到的文件一起选中，在这里导入。同名的会更新成最新一份。")),h("label",{className:"go",htmlFor:"files"},"导入学习文件")));
  const pct=v=>Math.round(v*100)+"%",dur=s=>s<3600?`${Math.round(s/60)} 分钟`:`${(s/3600).toFixed(1)} 小时`,avg=a=>a.length?a.reduce((p,c)=>p+c,0)/a.length:0;
  const P=A.map(s=>{let r=0,w=0;for(const n in s.les){r+=s.les[n].right||0;w+=s.les[n].wrong||0}const know=new Set([...s.done,...s.maybe]),prog=stops.filter(n=>know.has(n)).length/stops.length,acc=r+w?r/(r+w):null,idle=s.last?Math.floor((Date.now()-s.last)/864e5):null;
    return{...s,know,prog,acc,ans:r+w,idle,why:acc!=null&&r+w>=5&&acc<.6?"正确率低于 60%":idle!=null&&idle>=7&&prog<1?`${idle} 天没学`:""}});
  // 卡点：答过的人里，有多少人答错过。至少 3 人答过才算
  const E=stops.map(n=>{const t=P.filter(s=>s.les[n]&&(s.les[n].right||s.les[n].wrong)),b=t.filter(s=>s.les[n].wrong).length;return{n,t:t.length,b,r:t.length?b/t.length:0}}).filter(e=>e.t>=3&&e.b),hot=E.filter(e=>e.r>=.4),hs=new Set(hot.map(e=>e.n));
  // 源头：自己是卡点，而它的先修都不是卡点；牵连的卡点越多越先讲
  const roots=hot.filter(e=>![...ups(e.n)].some(p=>p!==e.n&&hs.has(p))).map(e=>({...e,pull:hot.filter(o=>o.n!==e.n&&ups(o.n).has(e.n)).map(o=>o.n)})).sort((a,b)=>b.pull.length-a.pull.length||b.r-a.r),R=roots[0];
  const card=(c,t,note,...k)=>h("section",{className:"card "+c},t&&h("div",{className:"ch"},h("h2",{},t),note&&h("small",{},note)),...k),kpi=(t,v,s)=>card("kpi",t,null,h("div",{className:"kv"},h("div",{},h("strong",{},v),h("small",{},s))));
  const need=P.filter(s=>s.why),accs=P.filter(s=>s.acc!=null);
  const advice=card("advice",R?"下节课先讲":"暂时没有集中的卡点",null,h("strong",{},R?by[R.n].name:"按计划继续"),h("p",{},R?`${R.t} 人答过，${R.b} 人答错过。${R.pull.length?`后面还有 ${R.pull.length} 个卡点要用到它，先讲清它更省力。`:"它的先修大家掌握得还可以，问题就在这一课。"}`:"没有哪一课让四成以上的人答错。"),R&&R.pull.length>0&&h("ol",{className:"pull"},R.pull.slice(0,3).map(n=>h("li",{},by[n].name))),R&&h("button",{className:"go",onclick:()=>open(R.n)},"看这一课"));
  const rank=card("rank","哪里卡住的人最多","答错过的人 / 答过的人",E.length?h("div",{className:"rows"},E.sort((a,b)=>b.r-a.r||b.b-a.b).slice(0,8).map(e=>h("div",{},h("span",{},by[e.n].name,roots.some(r=>r.n===e.n)&&h("em",{},"源头")),h("b",{},`${e.b}/${e.t}`),h("div",{className:"track"},h("i",{style:`width:${e.r*100}%`}))))):h("p",{className:"none"},"每课至少 3 人答过题才会统计。"));
  // 投入与正确率
  const read=h("p",{className:"read1","aria-live":"polite"}),base=()=>read.textContent="每个点是一名学生。红色需要关注，点一下看是谁";base();const mt=Math.max(...accs.map(s=>s.sec),1);
  const plot=card("scatter","学得久，就学得好吗",null,read,h("div",{className:"sc"},h("span",{className:"y1"},"正确率 100%"),h("span",{className:"y0"},"0%"),h("div",{className:"area"},accs.map(s=>{const b=h("button",{className:s.why?"warn":"",style:`left:${s.sec/mt*96+2}%;bottom:${s.acc*94+3}%`,"aria-label":`${s.name}，学了 ${dur(s.sec)}，正确率 ${pct(s.acc)}`});b.onmouseenter=b.onfocus=b.onclick=()=>read.textContent=`${s.name}：学了 ${dur(s.sec)}，正确率 ${pct(s.acc)}${s.why?`，${s.why}`:""}`;b.onmouseleave=b.onblur=base;return b})),h("span",{className:"x0"},"0"),h("span",{className:"x1"},`学习时长 ${dur(mt)}`)));
  const heat=card("cheat","每个人学到哪一章","颜色越深，这一章学会得越多",h("div",{className:"scroll"},h("table",{},h("thead",{},h("tr",{},h("th",{scope:"col"},"学生"),legs.map(l=>h("th",{scope:"col"},chapters[l.chapter].replace("现代深度学习与大模型","大模型"))),h("th",{scope:"col"},"正确率"),h("th",{scope:"col"},"学习时长"),h("th",{scope:"col"},"提醒"))),
    h("tbody",{},P.sort((a,b)=>!!b.why-!!a.why||a.prog-b.prog).map(s=>h("tr",{},h("th",{scope:"row"},s.name),legs.map(l=>{const k=l.stops.filter(n=>s.know.has(n)).length,v=k/l.stops.length;return h("td",{className:"cellv"+(v>.55?" dk":""),style:`background:color-mix(in srgb,var(--blue) ${Math.round(v*100)}%,var(--side))`},`${k}/${l.stops.length}`)}),h("td",{},s.acc==null?"未答":pct(s.acc)),h("td",{},dur(s.sec)),h("td",{className:s.why?"bad":""},s.why||"")))))));
  return wrap(h("div",{className:"grid"},kpi("学生",`${A.length} 人`,`${P.filter(s=>s.idle!=null&&s.idle<7).length} 人近 7 天学过`),kpi("平均进度",pct(avg(P.map(s=>s.prog))),`共 ${stops.length} 课，含推断`),kpi("平均正确率",accs.length?pct(avg(accs.map(s=>s.acc))):"还没答题",`${accs.length} 人答过题`),kpi("需要关注",`${need.length} 人`,"正确率低或一周没学"),plot,advice,rank,heat))}

// 固定种子的示例班级：让“一个先修没学好，后面跟着错”的情况出现
function sampleClass(stops,ups){let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;const kids=n=>stops.filter(m=>m!==n&&ups(m).has(n)).length,root=stops.includes("gradient")?"gradient":stops.slice(0,Math.ceil(stops.length/2)).sort((a,b)=>kids(b)-kids(a))[0];
  return Array.from({length:24},(_,i)=>{const skill=.35+r()*.6,weak=r()<.6,k=Math.max(1,Math.round(stops.length*(.25+r()*.7))),les={},done=[];let sec=0,click=0;
    stops.slice(0,k).forEach(n=>{const p=(1-skill)*.42+(weak&&n===root?.75:weak&&ups(n).has(root)?.38:0),wrong=r()<p?1+(r()<.3):0,t=Math.round(80+r()*240+wrong*150),c=5+Math.floor(r()*18);les[n]={sec:t,view:1+wrong,click:c,right:wrong&&r()<.35?0:1,wrong};if(les[n].right)done.push(n);sec+=t;click+=c});
    return{name:`学生 ${String(i+1).padStart(2,"0")}`,les,done,maybe:[],sec,click,last:Date.now()-Math.floor(r()*r()*14*864e5)}})}
