// 学习记录和“学习情况”页。记录只存在浏览器里：按天、按课累加，外加最近 200 条动态和最近 2000 次答题明细。
const Log=(()=>{const KEY="lp_log",blank=()=>({since:Date.now(),days:{},les:{},ev:[],ans:[]});let D=blank(),lesson=()=>null,active=0;
  try{const x=JSON.parse(localStorage[KEY]||"null");if(x&&x.days&&x.les&&x.ev)D={...x,ans:x.ans||[]}}catch{}
  const save=()=>{try{localStorage[KEY]=JSON.stringify(D)}catch{}};
  const day=(d=new Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const add=(k,v=1,id=lesson())=>{const t=D.days[day()]??={h:{}};t[k]=(t[k]||0)+v;if(k==="sec"){const H=new Date().getHours();t.h[H]=(t.h[H]||0)+v}if(id){const l=D.les[id]??={};l[k]=(l[k]||0)+v}};
  const event=(type,id)=>{D.ev.push([Date.now(),type,id]);if(D.ev.length>200)D.ev.splice(0,D.ev.length-200);save()};
  const answer=x=>{Answers.add(D.ans,{time:Date.now(),...x});save()};
  const TICK=5,IDLE=60000;
  function start(cur){lesson=cur;active=Date.now();
    for(const e of["pointermove","pointerdown","keydown","wheel","scroll"])addEventListener(e,()=>active=Date.now(),{passive:true,capture:true});
    addEventListener("click",e=>{if(e.target.closest?.("button,a,summary")){add("click");save()}},true);
    addEventListener("change",e=>{if(e.target.closest?.(".fig")){add("click");add("fig");save()}},true);
    setInterval(()=>{if(document.visibilityState==="visible"&&Date.now()-active<IDLE){add("sec",TICK);save()}},TICK*1000);
    addEventListener("storage",e=>{if(e.key===KEY&&e.newValue)try{{const x=JSON.parse(e.newValue);D={...x,ans:x.ans||[]}}}catch{}})}
  return{start,add,event,answer,day,get data(){return D},clear(){const old=D;D=blank();save();return()=>{D=old;save()}}}})();

function statsPage(x){const{h,by,chapters,legs,ok,has,again,next,open,link,demo,setDemo,toast,rerender,tabs,S,save,dues,startReview}=x;
  const stops=legs.flatMap(l=>l.stops),D=demo?sample(stops):Log.data,isOk=demo?n=>D.done.has(n):ok,isAgain=demo?n=>n===D.again:n=>n in again;
  const date=i=>{const d=new Date;d.setHours(12,0,0,0);d.setDate(d.getDate()-i);return d},span=(a,b)=>Array.from({length:b-a},(_,i)=>D.days[Log.day(date(b-1-i))]||{});
  const sum=(a,k)=>a.reduce((s,d)=>s+(d[k]||0),0),week=span(0,7),prev=span(7,14),had=prev.some(d=>d.sec||d.click);
  const dur=s=>s<60?`${Math.round(s)} 秒`:s<3600?`${Math.round(s/60)} 分钟`:`${(s/3600).toFixed(1)} 小时`;
  const ans=d=>(d.right||0)+(d.wrong||0),answered=week.reduce((s,d)=>s+ans(d),0),pans=prev.reduce((s,d)=>s+ans(d),0),known=stops.filter(isOk).length,sure=demo?known:stops.filter(has).length;
  const card=(cls,title,note,...kids)=>h("section",{className:"card "+cls},title&&h("div",{className:"ch"},h("h2",{},title),note),...kids);
  const cmp=(a,b)=>!had?h("small",{},"近 7 天"):h("small",{},b?`比前 7 天${a===b?"持平":`${a>b?"多":"少"} ${Math.round(Math.abs(a-b)/b*100)}%`}`:"前 7 天没有记录");
  const mini=f=>{const v=week.map(f),m=Math.max(...v,1);return h("div",{className:"mini","aria-hidden":"true"},v.map(y=>h("i",{style:`height:${y?Math.max(8,y/m*100):3}%`})))};
  const kpi=(t,v,sub,m)=>card("kpi",t,null,h("div",{className:"kv"},h("div",{},h("strong",{},v),sub),m));
  const right=sum(week,"right"),rate=answered?Math.round(right/answered*100):null,prate=pans?Math.round(sum(prev,"right")/pans*100):null;

  // 每天的柱状图，可切换指标
  const M={sec:["学习时长",d=>d.sec||0,dur],click:["点击",d=>d.click||0,v=>`${v} 次`],ans:["答题",ans,v=>`${v} 题`]};let mode="sec";
  const chart=h("div",{className:"bars"}),read=h("p",{className:"read1","aria-live":"polite"}),seg=h("div",{className:"seg small"});
  const draw=()=>{const[t,f,fmt]=M[mode],ds=span(0,14),v=ds.map(f),m=Math.max(...v),total=v.reduce((a,b)=>a+b,0);const base=()=>read.textContent=total?`14 天共 ${fmt(total)}，最多的一天 ${fmt(m)}`:"还没有记录，学一课就会出现";base();
    seg.replaceChildren(...Object.entries(M).map(([k,[n]])=>h("button",{"aria-pressed":String(k===mode),onclick:()=>{mode=k;draw()}},n)));
    chart.replaceChildren(...v.map((y,i)=>{const d=date(13-i),lab=`${d.getMonth()+1}/${d.getDate()}`,b=h("div",{className:"bcol"+(i===13?" today":""),tabIndex:0,role:"img","aria-label":`${lab}，${t} ${fmt(y)}`},h("div",{className:"btrack"},h("i",{style:`height:${y?Math.max(2,y/m*100):0}%`})),h("span",{},i===13?"今天":i%2?lab:""));b.onmouseenter=b.onfocus=()=>read.textContent=`${lab}：${fmt(y)}`;b.onmouseleave=b.onblur=base;return b}))};draw();

  // 下一步：先补答错的，再学新的
  const weak=stops.filter(isAgain)[0],go=weak||(demo?stops.find(n=>!isOk(n)):next()),gl=go&&D.les[go]||{};
  const later=stops.filter(n=>!isOk(n)&&n!==go).slice(0,3);
  // 剩余时间：至少有 3 课真实停留记录才估算
  const timed=stops.filter(n=>isOk(n)&&D.les[n]?.sec>=60).map(n=>D.les[n].sec),left=stops.length-known,pace=timed.length>=3&&left?`按你每课约 ${dur(timed.reduce((a,b)=>a+b)/timed.length)}算，剩下 ${left} 课还要约 ${dur(timed.reduce((a,b)=>a+b)/timed.length*left)}`:"";
  const advice=card("advice",weak?"先把这课补上":go?"接着学":"已经学完",null,h("strong",{},go?by[go].name:"换个目标继续"),h("p",{},weak?`答错过${gl.wrong?` ${gl.wrong} 次`:""}${gl.sec?`，已看 ${dur(gl.sec)}`:""}。重看一遍讲解，再做一次题。`:go?by[go].definition:"这条路线的课都已通过或跳过。"),later.length>0&&h("ol",{},later.map(n=>h("li",{},by[n].name))),pace&&h("p",{className:"pace"},pace),h("div",{className:"row"},go&&h("button",{className:"go",onclick:()=>open(go)},weak?"去补这一课":"开始学"),!demo&&dues.length>0&&h("button",{className:"ghost",onclick:startReview},`先复习 ${Math.min(dues.length,5)} 课`)));

  const mastery=card("mast","各章掌握",h("small",{},"含推断和跳过"),h("div",{className:"rows"},legs.map(l=>{const k=l.stops.filter(isOk).length;return h("div",{},h("span",{},chapters[l.chapter]),h("b",{},`${k}/${l.stops.length}`),h("div",{className:"track"},h("i",{style:`width:${k/l.stops.length*100}%`})))})));

  // 时段：近 28 天，星期 × 每 3 小时
  const cell=Array.from({length:7},()=>Array(8).fill(0));for(let i=0;i<28;i++){const d=date(i),t=D.days[Log.day(d)];if(t)for(const H in t.h)cell[(d.getDay()+6)%7][Math.floor(H/3)]+=t.h[H]}
  const cm=Math.max(...cell.flat()),W=["一","二","三","四","五","六","日"];let best=null;cell.forEach((r,i)=>r.forEach((v,j)=>{if(v&&v===cm)best=[i,j]}));
  const heat=card("heat","什么时候学",h("small",{},"近 28 天"),h("div",{className:"hm"},h("span"),...[0,3,6,9,12,15,18,21].map(t=>h("span",{className:"hx"},t)),...cell.flatMap((r,i)=>[h("span",{},W[i]),...r.map((v,j)=>h("i",{title:`周${W[i]} ${j*3}–${j*3+3} 点：${v?dur(v):"没有学习"}`,style:v?`background:color-mix(in srgb,var(--blue) ${Math.round(18+82*v/cm)}%,var(--bg))`:""}))])),h("p",{className:"read1"},best?`周${W[best[0]]} ${best[1]*3}–${best[1]*3+3} 点学得最多`:"还没有记录"));

  // 每课明细
  const cols=[["sec","停留"],["view","打开"],["click","点击"],["wrong","答题"]];let sort="sec",more=false;const table=h("div",{});
  const rows=()=>Object.entries(D.les).filter(([n])=>by[n]).sort((a,b)=>(b[1][sort]||0)-(a[1][sort]||0)||(b[1].sec||0)-(a[1].sec||0));
  const dt=()=>{const r=rows(),top=Math.max(...r.map(([,l])=>l.sec||0),1);table.replaceChildren(r.length?h("table",{},h("thead",{},h("tr",{},h("th",{scope:"col"},"课"),...cols.map(([k,t])=>h("th",{scope:"col","aria-sort":sort===k?"descending":"none"},h("button",{onclick:()=>{sort=k;dt()}},t+(sort===k?" ↓":"")))))),
    h("tbody",{},r.slice(0,more?r.length:7).map(([n,l])=>h("tr",{},h("td",{},link(n)),h("td",{className:"tm"},h("i",{style:`width:${(l.sec||0)/top*100}%`}),h("span",{},dur(l.sec||0))),h("td",{},l.view||0),h("td",{},l.click||0),h("td",{},ans(l)?h("span",{className:l.wrong?"bad":""},`对 ${l.right||0} 错 ${l.wrong||0}`):"未答"))))):h("p",{className:"none"},"打开一课后，这里会列出停留时间、点击次数和答题对错。"),r.length>7&&!more?h("button",{className:"t",onclick:()=>{more=true;dt()}},`显示全部 ${r.length} 课`):"")};dt();
  const detail=card("detail","每课明细",h("small",{},"点表头排序"),table);

  const T={view:"打开了",right:"答对了",wrong:"答错了",skip:"跳过了",probe:"完成摸底"},ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?"刚刚":m<60?`${m} 分钟前`:m<1440?`${Math.floor(m/60)} 小时前`:`${Math.floor(m/1440)} 天前`};
  const feed=card("feed","最近动态",null,D.ev.length?h("ol",{},D.ev.slice(-8).reverse().map(([t,k,n])=>h("li",{className:"e-"+k},h("span",{},T[k],by[n]&&k!=="probe"?h("b",{},by[n].name):""),h("small",{},ago(t))))):h("p",{className:"none"},"还没有动态。"));

  // 主指标：隔满 7 天，换一道题，还答得对吗
  const m=Answers.recall(D.ans,Date.now(),n=>demo||dues.includes(n)),k=Answers.hints(D.ans),fact=(t,v,sub)=>h("div",{},h("h3",{},t),h("strong",{},v),h("small",{},sub));
  const keep=card("keep","隔 7 天还记得吗",!demo&&D.ans.length>0&&h("button",{className:"t",onclick:()=>details()},"导出答题明细"),h("div",{className:"facts"},
    fact("换一道题仍答对",m.asked?`${m.right} / ${m.asked}`:"还没有结果",m.asked?`${Math.round(m.right/m.asked*100)}%，距上次答对至少 7 天`:"答对一课，隔满 7 天再答它的另一道同档题，就会有结果"),
    fact("到期还没复习",m.asked+m.missed?`${m.missed} 课`:"没有",m.missed?"上次答对已过 7 天，不计入答对比例":"到了复习时间会在目录上方提醒"),
    fact("照提示先补课",k.retried?`${k.followed} / ${k.retried}`:"还没有结果",k.followed?`补完再考，答对 ${k.right} 次`:k.shown&&!k.retried?`出现过 ${k.shown} 次提示，还没有重考`:"答错时提示先看哪一课；把它答对，再重考这一课，才算照做")));

  const since=new Date(D.since);
  const file=(r,name)=>{const q=v=>`"${String(v).replaceAll('"','""')}"`,a=h("a",{href:URL.createObjectURL(new Blob(["\ufeff"+r.map(c=>c.map(q).join(",")).join("\r\n")],{type:"text/csv"})),download:`${name}-${Log.day()}.csv`});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  const nm=n=>by[n]?.name||n,details=()=>file([["时间","课","第几题","难度","结果","场合","答错后提示先看","重考前补了提示的课"],...D.ans.map(a=>{const d=new Date(a.time),z=x=>String(x).padStart(2,"0");return[`${Log.day(d)} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`,nm(a.lesson),a.quiz==="g"?"计算题":a.quiz,Practice.LEVEL[a.level||1],{right:"对",wrong:"错",unsure:"我不会"}[a.right],{probe:"摸底",learn:"初学",retry:"重考",review:"复习",drill:"练习"}[a.kind],a.hint?nm(a.hint):"",a.followed==null?"":a.followed?"是":"否"]})],"答题明细");
  const csv=()=>file([["课","停留秒数","打开次数","点击次数","拖动图次数","答对","答错","状态"],...rows().map(([n,l])=>[by[n].name,l.sec||0,l.view||0,l.click||0,l.fig||0,l.right||0,l.wrong||0,has(n)?"已学会":ok(n)?"推断或跳过":"未学会"])],"学习记录");
  const who=h("input",{id:"who",maxLength:20,value:S.name||"",placeholder:"名字或昵称",autocomplete:"off"}),give=()=>{const v=who.value.trim();if(!v){who.focus();toast("先填一个名字，老师才分得清");return}S.name=v;save();const all=Object.values(D.days),o={app:"zhijing",v:1,name:v,les:D.les,done:S.done,maybe:S.maybe,sec:sum(all,"sec"),click:sum(all,"click"),last:D.ev.at(-1)?.[0]||0},a=h("a",{href:URL.createObjectURL(new Blob([JSON.stringify(o)],{type:"application/json"})),download:`知径-${v.replace(/[\\/:*?"<>|]/g,"_")}.json`});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  const hand=!demo&&h("section",{className:"card hand"},h("div",{},h("h2",{},"交给老师"),h("p",{},"文件里有名字、每课的停留、点击、答题对错和完成情况，不含每次答题的明细和内容核对的备注。")),h("div",{className:"row"},h("label",{htmlFor:"who"},"名字"),who,h("button",{className:"ghost",onclick:give},"导出给老师")));
  return h("div",{className:"stats"},h("div",{className:"sh"},h("div",{},h("h1",{},"学习情况"),h("p",{},demo?"":`从 ${since.getMonth()+1} 月 ${since.getDate()} 日开始记录`)),h("div",{className:"row"},tabs,h("button",{className:"ghost",onclick:()=>setDemo(!demo)},demo?"回到我的记录":"看示例数据"),!demo&&h("button",{className:"ghost",onclick:csv},"导出表格"))),
    demo&&h("p",{className:"demo",role:"status"},"这是随机生成的示例数据，不是你的学习记录。"),
    h("div",{className:"grid"},kpi("学习时长",dur(sum(week,"sec")),cmp(sum(week,"sec"),sum(prev,"sec")),mini(d=>d.sec||0)),kpi("点击次数",sum(week,"click").toLocaleString(),cmp(sum(week,"click"),sum(prev,"click")),mini(d=>d.click||0)),
      kpi("答题正确率",rate==null?"还没答题":rate+"%",h("small",{},rate==null?"近 7 天":prate==null?`近 7 天答了 ${answered} 题`:`答了 ${answered} 题，前 7 天 ${prate}%`),mini(ans)),
      kpi("答对通过",`${sure} / ${stops.length}`,h("small",{},known>sure?`另有 ${known-sure} 课是推断或跳过`:`目标：${by[stops.at(-1)].name}`),h("div",{className:"ring",style:`--p:${sure/stops.length*100}%`,"aria-hidden":"true"},h("span",{},Math.round(sure/stops.length*100)+"%"))),
      keep,card("trend","每天学了多少",seg,read,chart),advice,mastery,heat,feed,detail,hand),
    h("p",{className:"foot"},"点击次数只算按钮、链接和图上的滑杆。停留时间在页面可见、且 60 秒内有操作时才计。记录只存在这台设备的浏览器里，不会上传。",!demo&&h("button",{className:"t",onclick:()=>{const back=Log.clear();rerender();toast("学习记录已清空",()=>{back();rerender()})}},"清空记录")))}

// 固定种子的示例数据，页面上会标明
function sample(stops){let s=7;const r=()=>(s=s*16807%2147483647)/2147483647,D={since:Date.now()-20*864e5,days:{},les:{},ev:[],ans:[],done:new Set(stops.slice(0,Math.ceil(stops.length*.6))),again:stops[Math.min(stops.length-1,Math.ceil(stops.length*.6)+1)]};D.done.delete(D.again);
  for(let i=0;i<21;i++){const d=new Date;d.setDate(d.getDate()-i);if(i&&r()<.2)continue;const sec=Math.round((900+r()*2700)*(1.15-i*.025)/5)*5,H=r()<.65?19+Math.floor(r()*4):9+Math.floor(r()*6),w=Math.floor(r()*3);D.days[Log.day(d)]={sec,click:Math.round(sec/14+r()*30),right:4+Math.floor(r()*6),wrong:w,h:{[H]:Math.round(sec*.7),[Math.min(23,H+1)]:Math.round(sec*.3)}}}
  [...D.done,D.again].forEach((n,i)=>{const hard=n===D.again||r()<.2;D.les[n]={sec:Math.round((90+r()*260+(hard?380:0))/5)*5,view:1+Math.floor(r()*3)+(hard?2:0),click:6+Math.floor(r()*22),fig:Math.floor(r()*8),right:n===D.again?0:1,wrong:n===D.again?2:hard?1:0}});
  const l=[...D.done].slice(-3);D.ev=[...l.flatMap((n,i)=>[[Date.now()-(200-i*50)*6e4,"view",n],[Date.now()-(190-i*50)*6e4,"right",n]]),[Date.now()-24*6e4,"view",D.again],[Date.now()-19*6e4,"wrong",D.again]];
  // 前几课：11 天前答对，隔 7 天以上换题再答；中间一课照提示补过
  const day=864e5,put=(lesson,quiz,right,ago,more)=>Answers.add(D.ans,{lesson,quiz,right:right?"right":"wrong",time:Date.now()-ago*day,...more});
  const done=[...D.done],back=done.slice(0,Math.min(9,done.length));back.forEach((n,i)=>put(n,1,true,14-i*.1));
  if(back.length>2){put(back[2],2,false,13,{known:true,hint:back[1]});put(back[1],2,true,12.9,{known:true});put(back[2],1,true,12.8)}
  back.slice(0,7).forEach((n,i)=>{const p=D.ans.findLast(a=>a.lesson===n);put(n,3-p.quiz,i!==4,3-i*.1,{known:true})});return D}
