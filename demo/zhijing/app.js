{
const $=id=>document.getElementById(id),KEY="lp2",NS="http://www.w3.org/2000/svg";
const h=(t,p={},...kids)=>{const e=document.createElement(t);for(const k in p)k in e?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...kids.flat(Infinity).filter(x=>x!=null&&x!==false));return e};
let C,by={},pre={},post={},legs=[],view="learn",sel=null,Q=null,probe=null,ticket=0,timer,undo=null,mapAll=false,mapSel=null,home=false,tocOpen=false,demo=false,seen=null,rv=null,who="me";
// 正在看的课；不在课文页时为 null
const current=()=>legs.length&&view==="learn"&&!home&&!probe&&!rv?sel||next()||null:null;
// base：基础题已过；used：每道题最近一次作答的序号；got：做对过的题；miss：错题本
const fresh=()=>({done:[],maybe:[],again:{},probed:[],n:0,rev:{},base:{},seq:0,used:{},got:{},miss:{}});
let S={goal:"transformer",check:{},...fresh()};
try{S={...S,...JSON.parse(localStorage[KEY]||"{}")}}catch{}
const save=()=>{try{localStorage[KEY]=JSON.stringify(S)}catch{}};
const has=n=>S.done.includes(n),ok=n=>has(n)||S.maybe.includes(n),stops=()=>legs.flatMap(l=>l.stops),name=n=>by[n].name;
// 答错的先放一放：再走两站，或者没有别的可学时，才重新考
const next=()=>{const t=stops().filter(n=>!ok(n));return t.find(n=>!(S.again[n]>S.n))??t[0]};
const reach=(n,m)=>{const seen=new Set([n]),q=[n];while(q.length)for(const x of m(q.pop()))if(!seen.has(x)){seen.add(x);q.push(x)}return seen};
const ups=n=>reach(n,x=>pre[x].map(e=>e.source));
// 默认考哪一档：先基础，过了考应用；应用题答对才算学会。没有题库的课只有基础题
const P=Practice,levelOf=n=>!by[n].bank.length?1:has(n)||S.base[n]?2:1;
const draw=(n,level=levelOf(n),skip)=>P.make(by[n],P.choose(by[n],level,S.used,skip));
// 复习：答对后隔 1、3、7、14、30 天再考；没到期就答对，不推迟也不提前
const GAP=[1,3,7,14,30],later=d=>{const t=new Date;t.setHours(0,0,0,0);t.setDate(t.getDate()+d);return+t};
const schedule=n=>{const r=S.rev[n];if(r&&r.due>Date.now())return;const lv=r?Math.min(r.lv+1,4):0;S.rev[n]={lv,due:later(GAP[lv])}};
const dues=()=>S.done.filter(n=>S.rev[n]&&S.rev[n].due<=Date.now()).sort((a,b)=>S.rev[a].due-S.rev[b].due);
// 记一次作答。res：right | wrong | unsure；mode：learn 课内 | review 复习 | drill 练习，练习不改变学会与否
function record(z,res,mode){const n=z.n,k=`${n}#${z.id}`,right=res==="right",known=has(n),hard=z.level===3,step=right&&z.level===1&&by[n].bank.length>0&&!known;
  S.used[k]=++S.seq;if(right){S.got[k]=1;delete S.miss[k]}else S.miss[k]=Date.now();
  Log.add(right?"right":"wrong",1,n);Log.event(right?"right":"wrong",n);
  if(mode!=="drill"&&step)S.base[n]=1;
  else if(mode!=="drill"&&(right||!hard)){S.n++;S.maybe=S.maybe.filter(x=>x!==n);
    if(right){if(!known)S.done.push(n);S.base[n]=1;delete S.again[n];schedule(n)}else{S.done=S.done.filter(x=>x!==n);S.again[n]=S.n+(mode==="review"?0:2);delete S.rev[n]}}
  save();Log.answer({lesson:n,quiz:z.id,level:z.level,right:res,known,drill:mode==="drill",hint:right||hard||mode!=="learn"?null:suspect(n)?.p??null});return right}
// 答错时沿图往回找：哪个先修最没把握，离得越近越可疑
function suspect(n){const dist={[n]:0},q=[n];let best=null;while(q.length){const x=q.shift();for(const e of pre[x])if(!(e.source in dist)){const p=e.source;dist[p]=dist[x]+1;q.push(p);
    const w=Log.data.les[p]?.wrong||0,[v,why]=!ok(p)?[3+w,w?`你在它上面答错过 ${w} 次，还没补上`:"你还没学过它"]:w?[1.5*Math.min(w,3),`你在它上面答错过 ${w} 次`]:!has(p)?[2,"它是推断或跳过的，没有答过题"]:S.rev[p]?.due<=Date.now()?[1,"它该复习了"]:[0,""],score=v/dist[p];if(score>(best?.score||0))best={p,why,score}}}return best}
const blame=n=>{const s=suspect(n);return s&&h("div",{className:"blame"},h("p",{},"可能卡在前面的",h("b",{},`“${name(s.p)}”`),`：${s.why}。`),h("button",{className:"ghost",onclick:()=>open(s.p)},`先看“${name(s.p)}”`))};
const state=n=>has(n)?"done":ok(n)?"maybe":n===next()?"next":n in S.again?"again":"";
const mark=s=>h("span",{className:"dot","aria-hidden":"true"},{done:"✓",maybe:"✓",again:"!"}[s]||"");
const say={done:"，已学会",maybe:"，推断已会",next:"，下一课",again:"，待重考"};
async function api(u,b){const r=await fetch(u,{method:"POST",body:JSON.stringify(b)}),j=await r.json();if(!r.ok)throw Error(j.error);return j}
const fail=e=>$("main").replaceChildren(h("div",{className:"focus"},h("h1",{},"连不上本地服务"),h("p",{},"请确认 serve.py 还在运行，然后刷新页面。学习进度没有丢。"),h("p",{className:"crumb"},String(e.message||e))));
function toast(t,u){const b=$("toast");b.firstChild.textContent=t;b.lastChild.hidden=!u;if(typeof u==="function")undo=u;b.hidden=false;clearTimeout(timer);timer=setTimeout(()=>b.hidden=true,7000)}
const change=(t,f)=>{undo=JSON.stringify(S);f();save();if(t)toast(t,true)};

async function load(goal,keepHome){const t=++ticket;try{const j=await api("/api/route",{goal});if(t!==ticket)return;S.goal=goal;legs=j.legs;sel=Q=probe=mapSel=rv=null;home=!!keepHome;save();$("goal").value=goal;all()}catch(e){fail(e)}}
function all(top=true){
  const a=stops(),d=a.filter(has).length,m=a.filter(n=>!has(n)&&ok(n)).length,wide=view!=="learn"||home||!!probe||!!rv;
  $("count").textContent=`${d+m} / ${a.length} 课`;$("b1").style.width=d/a.length*100+"%";$("b2").style.width=m/a.length*100+"%";
  for(const v of["learn","practice","map","stats","how"])view===v&&!home?$("v-"+v).setAttribute("aria-current","page"):$("v-"+v).removeAttribute("aria-current");
  $("shell").classList.toggle("wide",wide);if(!wide)toc();
  const main=$("main");main.replaceChildren(...[probe?quizProbe():rv?reviewPage():home?welcome():view==="practice"?practicePage():view==="map"?mapPage():view==="how"?how():view==="stats"?stats():lesson()].flat());
  if(view==="map"&&!home&&!probe&&!rv)net($("net"));if(home&&!probe&&!rv)net($("net"),true);
  const c=current();if(c!==seen){seen=c;if(c){Log.add("view",1,c);Log.event("view",c)}}
  if(top){main.scrollTop=0;if(innerWidth<821)scrollTo(0,0)}}
const open=n=>{sel=n;Q=rv=probe=null;home=false;view="learn";tocOpen=false;all()};
const link=n=>h("button",{className:"t",onclick:()=>open(n)},name(n));
const names=a=>a.flatMap((x,i)=>i?["、",link(x)]:[link(x)]);

function toc(){const cur=sel||next(),box=$("toc"),y=box.scrollTop;box.className="toc"+(tocOpen?" open":"");
  box.replaceChildren(h("button",{className:"menu","aria-expanded":String(tocOpen),onclick:()=>{tocOpen=!tocOpen;toc()}},"课程目录",h("span",{},tocOpen?"收起":"展开")),
    ...(dues().length?[h("button",{className:"due",onclick:startReview},"今天要复习",h("b",{},`${Math.min(dues().length,5)} 课`))]:[]),
    ...legs.map(l=>{const d=l.stops.filter(ok).length;return h("details",{open:l.stops.includes(cur)||l.open===true,ontoggle:e=>l.open=e.target.open},h("summary",{},C.chapters[l.chapter],h("span",{},`${d}/${l.stops.length}`)),
      ...l.stops.map(n=>{const s=state(n),b=h("button",{className:s,onclick:()=>open(n),"aria-label":name(n)+(say[s]||"")},mark(s),name(n));if(n===cur)b.setAttribute("aria-current","true");return b}))}),
    h("button",{className:"probe",onclick:startProbe},"测一测我会哪些"),h("button",{className:"probe",onclick:()=>{change("进度已清空",()=>Object.assign(S,fresh()));sel=Q=null;home=true;all()}},"清空进度"));
  box.scrollTop=y;const c=box.querySelector("[aria-current]");if(c&&innerWidth>820){const r=c.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.top<b.top||r.bottom>b.bottom)box.scrollTop+=r.top-b.top-b.height/3}}

const tabs=()=>h("div",{className:"seg"},[["me","我的"],["class","班级"]].map(([k,t])=>h("button",{"aria-pressed":String(who===k),onclick:()=>{who=k;demo=false;all()}},t)));
const stats=()=>(who==="class"?classPage:statsPage)({S,save,pre,ups,tabs:tabs(),dues:dues(),startReview,h,by,chapters:C.chapters,legs,ok,has,again:S.again,next,open,link,demo,toast,rerender:()=>all(false),setDemo:v=>{demo=v;all()}});

// 首页
const PICKS=["transformer","rag","agent","backpropagation","random_forests","policy_iteration"];
function welcome(){const n=stops().length,going=stops().some(ok);
  return[h("section",{className:"hero home"},h("div",{className:"in"},h("h1",{},"你想学会什么？"),h("p",{className:"def"},"选一个目标，从你不会的地方开始，一课一课学到它。"),
    h("div",{className:"picks"},PICKS.map(g=>h("button",{"aria-pressed":String(g===S.goal),onclick:()=>load(g,true)},h("b",{},name(g)),h("span",{},`${ups(g).size} 课`)))),
    h("div",{className:"row"},n>8&&h("button",{className:going?"ghost":"go",onclick:startProbe},"先测测我会哪些"),h("button",{className:going||n<=8?"go":"ghost",onclick:()=>{home=false;view="learn";all()}},going?`继续学：${next()?name(next()):"已学完"}`:"从第一课开始")),
    h("p",{className:"hint"},n>8?"最多 8 道选择题，会的内容可以跳过。其他目标在右上角选。":"其他目标在右上角选。"))),
    h("div",{className:"mapwrap"},h("div",{className:"maphead"},h("h1",{},`学会“${name(S.goal)}”要走的路`)),h("div",{className:"scroll"},h("div",{className:"net",id:"net"})))]}

// 一道题的画面。st：{a 作答, res 结果}；没答时显示输入，答过显示对错和解析
function card(z,st,done,Head="p"){const kids=[h(Head,{className:Head==="p"?"q":""},z.q)],end=a=>{st.a=a;st.res=a===null?"unsure":P.judge(z,a)?"right":"wrong";done(st.res)};
  if(z.code)kids.push(h("pre",{className:"code"},z.code));
  if(z.kind==="num"){const i=h("input",{id:"num",inputMode:"text",autocomplete:"off",placeholder:"填一个数",value:st.a??"",disabled:!!st.res,"aria-label":"你的答案"}),tip=h("p",{className:"hint2",role:"status"}),go=()=>{if(Number.isNaN(P.number(i.value))){tip.textContent="请填一个数，例如 0.25、1/4 或 25%。";i.focus()}else end(i.value.trim())};
    i.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();e.stopPropagation();go()}};
    kids.push(h("div",{className:"num"+(st.res?st.res==="right"?" ok":" no":"")},i,!st.res&&h("button",{className:"go",onclick:go},"提交")),tip)}
  else{const many=z.kind==="many",picked=st.pick??=[];if(many&&!st.res)kids.push(h("p",{className:"hint2"},"这题有多个正确答案，全部选中再提交。"));
    kids.push(...z.opts.map((o,k)=>{const mine=picked.includes(k),b=h("button",{className:"opt"+(st.res?o.ok?" ok":mine?" no":"":mine?" on":""),disabled:!!st.res,onclick:()=>{if(!many){st.pick=[k];return end([k])}st.pick=mine2(st.pick,k);b.classList.toggle("on");b.setAttribute("aria-pressed",String(st.pick.includes(k)));sub.disabled=!st.pick.length}},h("kbd",{},k+1),h("span",{},o.t,st.res&&!o.ok&&o.why&&h("small",{},o.why)));if(many)b.setAttribute("aria-pressed",String(mine));return b}));
    const sub=h("button",{className:"go",disabled:true,onclick:()=>end(st.pick)},"提交");if(many&&!st.res)kids.push(sub)}
  if(!st.res)kids.push(h("p",{},h("button",{className:"t unsure",onclick:()=>end(null)},"我不会，看解析")));
  return kids}
const mine2=(a,k)=>a.includes(k)?a.filter(x=>x!==k):[...a,k];
const verdict=(z,st,...more)=>h("div",{className:"say"+(st.res==="right"?"":" bad"),role:"status"},h("p",{},h("b",{},st.res==="right"?"答对了。":st.res==="unsure"?"没关系，看看是怎么来的。":"不对。"),z.kind==="num"&&st.res!=="right"&&h("span",{},`答案是 ${String(+z.ans.toFixed(4)).replace("-","−")}。`),...more),z.why&&h("p",{className:"why"},h("b",{},"解析"),z.why));

// 一组题：复习（最多 5 题，会改变学会与否）或练习
function startSet(items,mode,title){if(!items.length)return;rv={items,i:0,right:0,bad:[],mode,title,z:null,st:null};sel=Q=probe=null;home=tocOpen=false;all()}
const startReview=()=>startSet(dues().slice(0,5).map(n=>({n})),"review","复习");
function reviewPage(){const{items,i,mode,title}=rv,rev=mode==="review",quit=()=>{rv=null;view=rev?"learn":"practice";all()};
  if(i>=items.length){const left=dues().length,bad=[...new Set(rv.bad)];return h("div",{className:"focus"},h("h1",{},`${title}完了，答对 ${rv.right} / ${items.length}`),
    h("p",{className:"q"},rev?bad.length?["这几课已放回要学的课：",names(bad),"。"]:"都还记得。下次复习会隔得更久。":bad.length?["没答对的已放进错题本。可以先回去看：",names(bad),"。"]:"全部答对。"),
    h("div",{className:"row"},rev&&left>0&&h("button",{className:"ghost",onclick:startReview},`再复习 ${Math.min(left,5)} 课`),h("button",{className:"go",id:"go",onclick:quit},rev?"继续学新课":"回到练习")))}
  const it=items[i],c=by[it.n],z=rv.z??=(it.id?P.make(c,it.id):draw(it.n)),st=rv.st??={},last=i+1>=items.length;
  return h("div",{className:"focus"},h("div",{className:"steps"},items.map((_,k)=>h("i",{className:k<=i?"on":""}))),h("p",{className:"crumb"},`${title}第 ${i+1} 题，共 ${items.length} 题：${c.name}，${P.LEVEL[z.level]}`),
    card(z,st,res=>{if(record(z,res,mode))rv.right++;else rv.bad.push(it.n);all(false);$("go").focus()},"h1"),
    st.res&&verdict(z,st,rev?h("span",{},st.res==="right"?`${GAP[S.rev[it.n].lv]} 天后再考你。`:"这课会放回要学的课。"):""),
    st.res?h("div",{className:"row"},h("button",{className:"go",id:"go",onclick:()=>{rv.i++;rv.z=rv.st=null;all()}},last?"看结果":"下一题"),!rev&&h("button",{className:"ghost",onclick:()=>open(it.n)},`去看“${c.name}”`)):h("p",{},h("button",{className:"t",onclick:quit},rev?"先不复习":"先不练了")))}

// 练习页：错题本、按范围和难度组卷、每课进度
let scope="mine",lv=0;
const keyOf=k=>{const[n,id]=k.split("#");return by[n]&&{n,id:id==="g"?id:+id}},valid=x=>x&&P.ids(by[x.n]).some(([i])=>i===x.id);
function practicePage(){const mine=stops().filter(ok),pool={mine,route:stops(),all:C.order},miss=Object.entries(S.miss).sort((a,b)=>a[1]-b[1]).map(([k])=>keyOf(k)).filter(valid);if(!mine.length&&scope==="mine")scope="route";
  const qs=pool[scope].flatMap(n=>P.ids(by[n]).filter(([,l])=>!lv||l===lv).map(([id])=>({n,id}))),seg=(o,v,set)=>h("div",{className:"seg"},Object.entries(o).map(([k,t])=>h("button",{"aria-pressed":String(String(v)===k),disabled:k==="mine"&&!mine.length,onclick:()=>{set(k);all(false)}},t)));
  // 没做过的、最久没做的在前；同一课一次最多两道
  const start=()=>{const cnt={},key=x=>S.used[`${x.n}#${x.id}`]||0,q=P.shuffle(qs,Math.random).sort((a,b)=>key(a)-key(b)).filter(x=>(cnt[x.n]=(cnt[x.n]||0)+1)<=2).slice(0,10);startSet(P.shuffle(q,Math.random),"drill","练习")};
  const nums=pool[scope].filter(n=>by[n].bank.length&&P.GEN[n]),total=C.concepts.reduce((a,c)=>a+P.ids(c).length,0);
  const bar=n=>{const ids=P.ids(by[n]),g=ids.filter(([id])=>S.got[`${n}#${id}`]).length;return h("li",{},h("button",{onclick:()=>startSet(ids.map(([id])=>({n,id})),"drill",name(n)),"aria-label":`练习${name(n)}，做对过 ${g} 题，共 ${ids.length} 题`},h("b",{},name(n)),h("span",{className:"track"},h("i",{style:`width:${g/ids.length*100}%`})),h("small",{},`${g}/${ids.length}`)))};
  return h("div",{className:"in drill"},h("div",{className:"sh"},h("div",{},h("h1",{},"练习"),h("p",{},`共 ${total} 道题，其中 ${Object.keys(P.GEN).length} 道每次换数字。练习不会改变你学会了哪些课，答错的会进错题本。`))),
    h("div",{className:"two"},h("section",{className:"card"},h("h2",{},"来一组"),h("div",{className:"ctl"},h("span",{},"范围"),seg({mine:"学过的",route:"整条路线",all:"全部"},scope,k=>scope=k)),h("div",{className:"ctl"},h("span",{},"难度"),seg({0:"不限",1:"基础",2:"应用",3:"进阶"},lv,k=>lv=+k)),
        h("div",{className:"row"},h("button",{className:"go",disabled:!qs.length,onclick:start},qs.length?`开始 ${Math.min(10,new Set(qs.map(x=>x.n)).size*2,qs.length)} 题`:"这个范围没有题"),nums.length>0&&h("button",{className:"ghost",onclick:()=>startSet(P.shuffle(nums,Math.random).slice(0,5).map(n=>({n,id:"g"})),"drill","计算")},"只练计算，每次换数字"))),
      h("section",{className:"card"},h("h2",{},"错题本"),h("strong",{className:"big"},miss.length?`${miss.length} 题`:"空的"),h("p",{},miss.length?"重新做对一次，就会移出去。":"答错或选“我不会”的题会放在这里。"),miss.length>0&&h("button",{className:"go",onclick:()=>startSet(miss.slice(0,10),"drill","错题")},`重做 ${Math.min(miss.length,10)} 题`))),
    h("h2",{className:"by"},"按课练"),legs.map(l=>h("section",{className:"card bych"},h("h3",{},C.chapters[l.chapter]),h("ul",{},l.stops.map(bar)))))}

// 摸底
async function startProbe(){if(probe)return;sel=Q=rv=null;tocOpen=false;probe={a:[],goal:S.goal};all();await step()}
async function step(){const p=probe;try{const j=await api("/api/diagnose",{goal:p.goal,answers:p.a.map(x=>x.slice(0,2))});if(probe!==p)return;
  if(j.next){p.q=j.next;p.z=draw(p.q,by[p.q].bank.length?2:1,id=>id==="g");p.max=j.max;p.busy=false;all();return}
  const before=stops().filter(n=>!ok(n)).length,right=p.a.filter(x=>x[1]==="right").map(x=>x[0]),no=p.a.filter(x=>x[1]!=="right").map(x=>x[0]);
  change("",()=>{S.probed.push(p.goal);S.done=[...new Set([...S.done.filter(n=>!no.includes(n)),...right])];for(const[n,a,z]of p.a){Log.answer({lesson:n,quiz:z.id,level:z.level,right:a,probe:true});S.used[`${n}#${z.id}`]=++S.seq;if(a==="right"){S.got[`${n}#${z.id}`]=1;schedule(n)}else delete S.rev[n]}S.maybe=[...new Set([...S.maybe,...j.known])].filter(n=>!has(n)&&!no.includes(n))});
  Log.event("probe",p.goal);probe=null;home=false;view="learn";all();const now=stops().filter(n=>!ok(n)).length;toast(now<before?`测完了，要学的从 ${before} 课减到 ${now} 课`:"测完了，建议从基础开始",true)}catch(e){probe=null;fail(e)}}
const probeAnswer=a=>{if(!probe||probe.busy)return;probe.busy=true;probe.a.push([probe.q,a,probe.z]);step()};
function quizProbe(){if(!probe.q)return h("p",{className:"wait"},"正在挑第一道题");const z=probe.z,i=probe.a.length;
  return h("div",{className:"focus"},h("div",{className:"steps"},Array.from({length:probe.max},(_,k)=>h("i",{className:k<=i?"on":""}))),h("p",{className:"crumb"},`第 ${i+1} 题，最多 ${probe.max} 题：${name(probe.q)}`),
    card(z,probe.st=probe.st?.z===z?probe.st:{z},probeAnswer,"h1"),
    h("p",{className:"crumb"},"不会就选“我不会”。猜对了，反而会漏掉该学的课。"),h("p",{},h("button",{className:"t",onclick:()=>{probe=null;all()}},"不测了")))}

// 课文
function unlock(n){const on=new Set(stops()),t=post[n].map(e=>e.target).filter(x=>on.has(x)&&!ok(x)).map(x=>({x,lack:pre[x].map(e=>e.source).filter(p=>p!==n&&!ok(p))})).sort((a,b)=>a.lack.length-b.lack.length);return{open:t.filter(o=>!o.lack.length).map(o=>o.x),wait:t.find(o=>o.lack.length)}}
function source(e){const url=e.line&&h("a",{href:`${C.source_url}${e.target}/dependencies.txt?plain=1#L${e.line}`,target:"_blank",rel:"noopener"},`原文第 ${e.line} 行 ↗`);
  const b=e.origin==="ai"?["AI 起草，待复核。"]:e.origin==="bridge"?[`由原文推出，中间隔着：${e.original.split("：")[1]}。`]:e.original?[h("span",{lang:"en"},e.original)," ",url]:["原文只列了先修，没写理由。",url];return h("li",{},`${name(e.source)}：`,...b)}
function lesson(){const nx=next(),n=sel||nx;if(!n)return finished();
  const c=by[n],a=stops(),i=a.indexOf(n),st=state(n),l=c.lesson,fig=figure(n),u=unlock(n),N=c.notes,z=(Q?.n===n?Q:Q={n,z:draw(n),st:{}}).z,st2=Q.st,answer=st2.res,direct=pre[n].filter(e=>e.core),extra=pre[n].filter(e=>!e.core);
  const kick=[C.chapters[c.chapter],i<0?"不在当前路线里":`第 ${i+1} 课，共 ${a.length} 课`].join("，")+({done:"。已学会",maybe:"。推断你已会",again:"。待重考"}[st]||"");
  const acts=ok(n)?h("button",{className:"ghost",onclick:()=>{change("已放回要学的课",()=>{S.done=S.done.filter(x=>x!==n);S.maybe=S.maybe.filter(x=>x!==n)});sel=n;Q=null;all(false)}},"其实还不会"):
    h("button",{className:"ghost",onclick:()=>{change(`已跳过“${c.name}”`,()=>{S.maybe.push(n);delete S.again[n]});Log.event("skip",n);sel=Q=null;all()}},"这课我会，跳过");
  const hero=h("section",{className:"hero"+(fig?"":" plain")},h("div",{className:"in"},h("div",{},h("p",{className:"crumb"},kick),h("h1",{},c.name),h("p",{className:"def"},c.definition),h("p",{className:"formula"},l.formula),h("div",{className:"row",style:"margin-top:20px"},!answer&&h("button",{className:"go",onclick:()=>$("quiz").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})},"直接做题"),acts)),fig));
  const side=h("aside",{className:"side"},
    pre[n].length>0&&h("section",{},h("h2",{},"先要会这些"),h("ul",{},direct.map(e=>h("li",{},ok(e.source)?"✓ ":"",link(e.source),h("br"),h("small",{},e.reason)))),
      extra.length>0&&h("p",{},h("small",{},"也会用到：",names(extra.map(e=>e.source)))),
      h("details",{className:"src"},h("summary",{},"这些关系的依据"),h("ul",{},pre[n].map(source)))),
    !ok(n)&&(u.open.length||u.wait)&&h("section",{},h("h2",{},"学完之后"),h("p",{},u.open.length?["可以开始学",names(u.open)]:["再学会",names(u.wait.lack.slice(0,3)),u.wait.lack.length>3?` 等 ${u.wait.lack.length} 课`:"","，就能学",link(u.wait.x)])),
    (c.book||N)&&h("section",{className:"links"},h("h2",{},"继续看"),h("ul",{},c.book&&h("li",{},h("a",{href:`https://zh.d2l.ai/${c.book}.html`,target:"_blank",rel:"noopener"},"《动手学深度学习》这一节 ↗"),h("small",{},"中文教材，有代码")),N?.links.map(x=>h("li",{},h("a",{href:x.url,target:"_blank",rel:"noopener"},x.title+" ↗"),h("small",{},x.note))))),
    checkCard(n),
    i<0&&h("section",{},h("button",{className:"ghost",onclick:()=>load(n)},"设为学习目标")));
  const right=answer==="right",lvls=P.levels(c),known=has(n),again=(level,skip)=>{const main=$("main"),y=main.scrollTop;Q={n,z:draw(n,level,skip),st:{}};sel=n;all(false);main.scrollTop=y;$("quiz").scrollIntoView({block:"start"})};
  // 下一步：基础过了接应用，学会了可以挑战进阶
  const up=right&&z.level<3&&lvls.includes(z.level+1)?z.level+1:0,must=up===2&&!known;
  const said=right?must?"再做对一道应用题，这一课就通过。":z.level===3?"进阶题也过了。":known?u.open.length?`这一课通过。现在可以学：${u.open.map(name).join("、")}。`:"这一课通过。":"":z.level===3?"进阶题答错不影响通过，已放进错题本。":known?"已放进错题本，不影响这一课的通过。":"先往下学，过两课换一道题再考你。";
  const nextBtn=cls=>h("button",{className:cls,id:cls==="go"?"go":"",onclick:()=>{const same=nx===n;sel=null;Q=null;all();if(same)$("quiz")?.scrollIntoView()}},!nx?"看看结果":nx===n?"再做一次":`下一课：${name(nx)}`);
  const quiz=h("section",{className:"quizband",id:"quiz"},h("div",{className:"quiz"},h("div",{className:"qh"},h("h2",{},known&&!answer?"再考自己一次":"检查一下"),lvls.length>1&&h("div",{className:"seg small"},lvls.map(l=>h("button",{"aria-pressed":String(l===z.level),onclick:()=>again(l)},P.LEVEL[l],P.ids(c).some(([id,k])=>k===l&&S.got[`${n}#${id}`])?" ✓":"")))),
    lvls.length>1&&!answer&&h("p",{className:"hint2"},z.level===1?"先热身。做对应用题，这一课才算通过；有把握可以直接选“应用”。":z.level===2?"做对这道，这一课就通过。":"更难一些，答错不影响通过。"),
    lvls.length===1&&!answer&&h("p",{className:"hint2"},"这一课还没有扩充，目前只有两道基础题。"),
    card(z,st2,res=>{const main=$("main"),y=main.scrollTop;// 通过之后自愿多做的算练习，答错不收回；到期的才算复习
      record(z,res,!known?"learn":S.rev[n]?.due<=Date.now()?"review":"drill");sel=n;all(false);main.scrollTop=y;$("go").focus({preventScroll:true});$("go").scrollIntoView({block:"nearest"})}),
    answer&&verdict(z,st2,said),
    answer&&!right&&z.level<3&&blame(n),
    answer&&h("div",{className:"row"},must?h("button",{className:"go",id:"go",onclick:()=>again(2)},"接着做应用题"):nextBtn("go"),
      up>0&&!must&&h("button",{className:"ghost",onclick:()=>again(up)},up===3?"挑战进阶题":"再做一道应用题"),
      z.kind==="num"&&h("button",{className:"ghost",onclick:()=>{Q={n,z:P.make(c,"g"),st:{}};all(false);$("num").focus()}},"换一组数字再练"),
      !right&&nx!==n&&h("button",{className:"ghost",onclick:()=>{Q=null;all()}},"重看这一课"))));
  const p=a[i-1],q=i<0?null:a[i+1];
  return[hero,h("div",{className:"lesson-bg"},h("div",{className:"in body"},h("article",{className:"read"},h("section",{},h("h2",{},"怎么理解"),h("p",{},l.explain)),h("section",{},h("h2",{},"举个例子"),h("p",{},l.example)),N&&h("section",{},h("h2",{},"完整算一遍"),h("p",{},N.title),h("ol",{className:"calc"},N.steps.map(x=>h("li",{},x)))),h("section",{},h("h2",{},"要注意"),h("p",{},l.pitfall)),
    N&&h("section",{},h("div",{className:"qh"},h("h2",{},"动手跑一遍"),h("button",{className:"t",onclick:e=>copy(N.code,e.target)},"复制代码")),h("pre",{className:"code"},N.code),h("p",{className:"hint2"},"运行结果"),h("pre",{className:"code out"},N.output)),
    N&&h("section",{},h("h2",{},"面试可能这样问"),h("p",{},h("b",{},N.ask)),h("details",{className:"src"},h("summary",{},"先自己说一遍，再看要点"),h("ul",{className:"points"},N.points.map(x=>h("li",{},x)))))),side)),quiz,
    h("div",{className:"in pager"},p&&h("button",{onclick:()=>open(p)},`上一课：${name(p)}`),q&&h("button",{onclick:()=>open(q)},`先看后面：${name(q)}`))]}
async function copy(t,b){try{await navigator.clipboard.writeText(t);b.textContent="已复制"}catch{b.textContent="复制失败，请手动选中"}setTimeout(()=>b.textContent="复制代码",2000)}
// 内容由 AI 起草，让人边学边核对
function checkCard(n){const k=S.check[n],set=v=>{const main=$("main"),y=main.scrollTop;if(v)S.check[n]=v;else delete S.check[n];save();all(false);main.scrollTop=y},note=h("textarea",{id:"note",rows:3,maxLength:300,placeholder:"哪里不对，正确的应该是什么",value:k?.note||""});
  return h("section",{},h("h2",{},"这课内容可靠吗"),k?.ok?h("p",{},"✓ 你已核对过。"):k?h("p",{},`已记下问题：${k.note}`):h("p",{},h("small",{},by[n].ai_review?`由 AI 起草。${by[n].ai_review} 由 AI 验算数字并对照教材复核过课文和两道基础题，还没有人核对。`:"课文由 AI 起草，还没有复核。",by[n].notes?"其余题目和补充资料也由 AI 起草：计算题和代码由程序验算，文字没有人核对。":"")),
    k?h("button",{className:"t",onclick:()=>set(null)},"撤回"):[h("p",{},h("button",{className:"t",onclick:()=>set({ok:true,t:Date.now()})},"对照教材核对过了")),h("details",{className:"src"},h("summary",{},"发现有错"),h("label",{htmlFor:"note",className:"vh"},"问题说明"),note,h("button",{className:"ghost",onclick:()=>{const v=note.value.trim();if(v)set({note:v,t:Date.now()});else note.focus()}},"记下来"))])}
function finished(){const e=post[S.goal].map(x=>x.target);return h("section",{className:"hero home"},h("div",{className:"in"},h("h1",{},`你学完了“${name(S.goal)}”`),h("p",{className:"def"},`${stops().length} 课都已通过或跳过。${e.length?"接下来可以学：":"可以换一个目标继续。"}`),h("div",{className:"row",style:"margin-top:24px"},e.map(x=>h("button",{className:"go",onclick:()=>load(x)},name(x))),h("button",{className:"ghost",onclick:()=>{home=true;all()}},"换个目标"))))}

// 地图：一列一个章节，线从先修连到后续
function mapPage(){const seg=(t,v)=>h("button",{"aria-pressed":String(mapAll===v),onclick:()=>{mapAll=v;mapSel=null;all()}},t);
  return[h("div",{className:"mapwrap grow"},h("div",{className:"maphead"},h("h1",{},mapAll?"全部 90 个概念":`到“${name(S.goal)}”的路线`),h("div",{className:"seg"},seg("我的路线",false),seg("全部知识",true))),h("div",{className:"scroll"},h("div",{className:"net",id:"net"}))),
    h("div",{className:"info",id:"info"})]}
function net(box,still){if(!box)return;const all90=mapAll&&!still,cols=C.chapters.map((_,i)=>({i,ns:(all90?C.order:stops()).filter(n=>by[n].chapter===i)})).filter(c=>c.ns.length);
  const W=Math.max(box.parentNode.clientWidth-8,cols.length*150),cw=W/cols.length,bw=Math.min(cw-34,172),bh=38,most=Math.max(...cols.map(c=>c.ns.length)),free=innerWidth>820&&!still?box.closest("main").clientHeight-190:0,H=Math.max(40+most*48,Math.min(free,40+most*84)),pos={};box.style.cssText=`width:${W}px;height:${H}px`;
  const svg=document.createElementNS(NS,"svg");svg.setAttribute("width",W);svg.setAttribute("height",H);box.replaceChildren(svg);
  cols.forEach((c,k)=>{const x=k*cw+14;box.append(h("h2",{style:`left:${x}px;top:4px`},C.chapters[c.i]==="现代深度学习与大模型"?"大模型":C.chapters[c.i]));
    c.ns.forEach((n,r)=>{const y=40+r*Math.min((H-40)/c.ns.length,(H-40)/most*1.6),s=state(n);pos[n]=[x,y,k];const b=h("button",{className:s+(n===S.goal?" goal":""),style:`left:${x}px;top:${y}px;width:${bw}px;height:${bh}px`,"data-id":n,"aria-label":name(n)+(say[s]||""),onclick:()=>{if(still)open(n);else{mapSel=mapSel===n?null:n;paint(mapSel)}}},mark(s),name(n));
      b.onmouseenter=()=>paint(n);b.onmouseleave=()=>paint(still?null:mapSel);box.append(b)})});
  const E=C.edges.filter(e=>e.core&&pos[e.source]&&pos[e.target]).map(e=>{const[a,b,i]=pos[e.source],[c,d,j]=pos[e.target],y=b+bh/2,z=d+bh/2,p=document.createElementNS(NS,"path");
    p.setAttribute("d",i===j?`M${a},${y}C${a-13-Math.abs(y-z)*.02},${y} ${a-13-Math.abs(y-z)*.02},${z} ${c},${z}`:i<j?`M${a+bw},${y}C${a+bw+(c-a-bw)*.5},${y} ${c-(c-a-bw)*.5},${z} ${c},${z}`:`M${a},${y}C${a-20},${y} ${c+bw+20},${z} ${c+bw},${z}`);svg.append(p);return[e,p]});
  function paint(n){box.classList.toggle("on",!!n);const U=n?ups(n):new Set,Dn=new Set(n?post[n].filter(e=>e.core).map(e=>e.target):[]);
    for(const b of box.querySelectorAll("button")){const id=b.dataset.id;b.classList.toggle("sel",id===n);b.classList.toggle("hi",id!==n&&U.has(id));b.classList.toggle("after",id!==n&&Dn.has(id))}
    for(const[e,p]of E){p.setAttribute("class",U.has(e.target)&&U.has(e.source)?"hi":e.source===n?"after":"")}
    const f=$("info");if(!f||still)return;const m=mapSel;f.replaceChildren(...(m?[h("p",{},h("b",{},name(m)),h("br"),by[m].definition),h("div",{className:"row"},h("button",{className:"go",onclick:()=>open(m)},"学这一课"),m!==S.goal&&h("button",{className:"ghost",onclick:()=>{view="learn";load(m)}},"设为目标"))]:[h("p",{},"点一个概念：蓝色是要先学的，黄色是学完紧接着能用到它的。")]))}
  paint(still?null:mapSel)}

function checked(){const v=Object.entries(S.check).filter(([n])=>by[n]),good=v.filter(([,k])=>k.ok).length,bad=v.filter(([,k])=>k.note);
  return h("section",{},h("h2",{},`你核对过 ${good} / ${C.concepts.length} 课`),h("div",{className:"track"},h("i",{style:`width:${good/C.concepts.length*100}%`})),h("p",{},`课文、例子和题目由 AI 起草，其中 ${C.concepts.filter(c=>c.ai_review).length} 课由 AI 对照教材复核过。学每一课时，可以在右侧标记“核对过”或“有错”。和教材冲突时，以教材为准。`),bad.length>0&&h("details",{className:"src"},h("summary",{},`记下的 ${bad.length} 个问题`),h("ul",{},bad.map(([n,k])=>h("li",{},link(n),`：${k.note}`)))))}
// 数据来源：每个点是一条先修关系，横轴是先学的，纵轴是后学的
const KIND={metacademy:["原文写明","Metacademy 人工编写，能点回原文那一行"],bridge:["由原文推出","中间隔着没收录的概念，补接而来"],ai:["AI 起草","大模型部分，还没有人复核"]};
let kind=null,full=false;
function how(){const E=C.edges,n=C.concepts.length,at=Object.fromEntries(C.order.map((x,i)=>[x,i])),count=o=>E.filter(e=>e.origin===o).length,M=36,Z=4,V=M+n*Z+4;
  const mk=(t,a,x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x)e.textContent=x;return e},xy=e=>[M+at[e.source]*Z+Z/2,M+at[e.target]*Z+Z/2];
  const svg=mk("svg",{viewBox:`0 0 ${V} ${V}`,role:"img","aria-label":`${E.length} 条先修关系的分布图，下方列表有全部内容`}),out=h("p",{className:"pick","aria-live":"polite"}),list=h("div",{className:"rels"}),keys=h("div",{className:"kinds"});
  let k0=0;C.chapters.forEach((c,i)=>{const m=C.concepts.filter(x=>x.chapter===i).length,a=M+k0*Z,w=m*Z;svg.append(mk("rect",{x:a,y:a,width:w,height:w,class:"cell"}));
    const short=["数学","概率","基础","经典","网络","强化","大模型"][i],up=M-(i===5?23:8);svg.append(mk("text",{x:a+w/2,y:up,"text-anchor":"middle"},short),mk("text",{x:up,y:a+w/2,"text-anchor":"middle",transform:`rotate(-90 ${up} ${a+w/2})`},short));k0+=m});
  const guide=mk("path",{class:"guide"}),ring=mk("circle",{r:5,class:"ring"});svg.append(guide);
  const dots=E.map(e=>{const[x,y]=xy(e),d=mk("circle",{cx:x,cy:y,r:2.6,class:"k-"+e.origin});svg.append(d);return[e,d]});svg.append(ring);
  const show=e=>{const[x,y]=xy(e);ring.setAttribute("cx",x);ring.setAttribute("cy",y);guide.setAttribute("d",`M${x},${M}V${y}H${M}`);out.replaceChildren(h("b",{},`${name(e.source)} → ${name(e.target)}`),h("span",{},`${e.reason}。${KIND[e.origin][0]}`))};
  const hit=ev=>{const r=svg.getBoundingClientRect(),x=(ev.clientX-r.left)*V/r.width,y=(ev.clientY-r.top)*V/r.height;let b,m=1e9;for(const e of E){if(kind&&e.origin!==kind)continue;const[a,c]=xy(e),d=(a-x)**2+(c-y)**2;if(d<m){m=d;b=e}}if(b&&m<400)show(b)};
  svg.addEventListener("pointermove",hit);svg.addEventListener("pointerdown",hit);
  const paint=()=>{const rows=E.filter(e=>!kind||e.origin===kind),lim=full?rows.length:10;for(const[e,d]of dots)d.style.opacity=kind&&e.origin!==kind?.13:1;
    keys.replaceChildren(...Object.entries(KIND).map(([o,[t,d]])=>h("button",{"aria-pressed":String(kind===o),onclick:()=>{kind=kind===o?null:o;full=false;paint();keys.querySelectorAll("button")[Object.keys(KIND).indexOf(o)].focus({preventScroll:true})}},h("i",{className:"b-"+o}),h("strong",{},count(o)),h("span",{},h("b",{},t),d))));
    show(rows.find(e=>e.source==="chain_rule"&&e.target==="backpropagation")||rows[0]);
    list.replaceChildren(h("div",{className:"relhead"},h("h2",{},kind?`${KIND[kind][0]}的 ${rows.length} 条关系`:`全部 ${rows.length} 条关系`),kind&&h("button",{className:"t",onclick:()=>{kind=null;full=false;paint()}},"看全部来源")),
      h("ul",{},rows.slice(0,lim).map(e=>h("li",{},h("p",{},link(e.source)," → ",link(e.target)),h("p",{},e.reason),h("p",{className:"from"},h("i",{className:"b-"+e.origin}),e.line?h("a",{href:`${C.source_url}${e.target}/dependencies.txt?plain=1#L${e.line}`,target:"_blank",rel:"noopener"},`原文第 ${e.line} 行 ↗`):KIND[e.origin][0])))),
      rows.length>lim&&h("button",{className:"ghost",onclick:()=>{full=true;paint()}},`显示其余 ${rows.length-lim} 条`))};
  paint();
  const step=(v,t,d)=>h("li",{},h("strong",{},v.toLocaleString()),h("b",{},t),h("span",{},d));
  return[h("section",{className:"hero src-hero"},h("div",{className:"in"},h("div",{},h("h1",{},`${E.length} 条先修关系，${count("metacademy")} 条能查到原文`),h("p",{className:"def"},"图上每个点是一条关系：先学上方的，再学左侧的。点一下看它是什么。"),keys),h("div",{className:"matrix"},svg,out))),
    h("div",{className:"in"},h("ol",{className:"flowline"},step(n*(n-1)/2,"对概念","90 个概念两两组合"),step(E.length,"条先修关系","其中有直接先后关系的"),step(E.filter(e=>e.core).length,"条主干","去掉能推出来的，次序不变")),
      h("div",{className:"notes"},h("section",{},h("h2",{},"路线怎么排"),h("p",{},"找出目标的全部先修，再按先后关系排序。这一步不用大模型，同样的目标总是得到同样的路线。")),checked(),h("section",{},h("h2",{},"出处和隐私"),h("p",{},"先修关系改编自 ",h("a",{href:"https://github.com/metacademy/metacademy-content",target:"_blank",rel:"noopener"},"Metacademy"),"（CC BY-SA 3.0）。学习进度只存在这台设备的浏览器里。"))),list)]}

$("toast").lastChild.onclick=()=>{if(typeof undo==="function"){undo();$("toast").hidden=true;return}S=JSON.parse(undo);save();$("toast").hidden=true;sel=Q=null;home=false;if(legs.length)all()};
$("goal").onchange=e=>load(e.target.value,home);$("brand").onclick=()=>{probe=rv=null;home=true;all()};
for(const v of["learn","practice","map","stats","how"])$("v-"+v).onclick=()=>{probe=rv=null;home=false;view=v;Q=null;all()};
addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName))return;if(/^[1-6]$/.test(e.key)){const b=$("main").querySelectorAll(".opt:not(:disabled)")[e.key-1];if(b){e.preventDefault();b.click()}}});
let w0=innerWidth;addEventListener("resize",()=>{if(innerWidth!==w0){w0=innerWidth;const b=$("net");if(b)net(b,home)}});
fetch("/api/course").then(r=>r.json()).then(c=>{C=c;C.concepts.forEach(x=>{by[x.id]=x;pre[x.id]=[];post[x.id]=[]});C.edges.forEach(e=>{pre[e.target].push(e);post[e.source].push(e)});C.order=C.concepts.map(x=>x.id);
  for(const k of["done","maybe"])S[k]=S[k].filter(n=>by[n]);for(const n in S.again)if(!by[n])delete S.again[n];
  // 旧进度没有复习时间：分批排到之后几天，免得一下子全到期
  S.done.filter(n=>!S.rev[n]).forEach((n,i)=>S.rev[n]={lv:0,due:later(1+Math.floor(i/5))});save();
  [...C.chapters.keys()].reverse().forEach(i=>$("goal").append(h("optgroup",{label:C.chapters[i]},C.concepts.filter(x=>x.chapter===i).reverse().map(x=>h("option",{value:x.id},x.name)))));
  Log.start(current);
  load(by[S.goal]?S.goal:"transformer",!S.done.length&&!S.maybe.length)}).catch(fail);
}
