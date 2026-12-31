// 答题明细：每次答题一条，用来算“隔 7 天还记不记得”和“照提示补课了没有”。只有纯计算，不碰页面和存储。
const Answers=(()=>{const MAX=2000,WAIT=7;
  // 按日历天算：复习在零点到期，按 24 小时算会把“第 7 天早上来复习”漏掉
  const gap=(a,b)=>{const d=t=>{const x=new Date(t);return Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/864e5};return d(b)-d(a)};
  const last=(L,n)=>L.findLast(a=>a.lesson===n);
  // kind：probe 摸底，drill 自己练习，review 已学会后再考，retry 答错后重考，learn 其余
  const make=(L,{time,lesson,quiz,level=1,right,probe=false,drill=false,known=false,hint=null})=>{const p=L.findLast(a=>a.lesson===lesson&&a.kind!=="probe"&&a.kind!=="drill"),l=last(L,lesson);
    return{time,lesson,quiz,level,right,kind:probe?"probe":drill?"drill":known?"review":p&&p.right!=="right"?"retry":"learn",hint,
      // 上次答错时给过提示：这次作答之前，提示的那一课答对了才算照做
      followed:l?.hint?L.some(a=>a.lesson===l.hint&&a.time>=l.time&&a.right==="right"):null}};
  const add=(L,x)=>{const a=make(L,x);L.push(a);if(L.length>MAX)L.splice(0,L.length-MAX);return a};
  // 主指标：上一次答对，隔满 7 天，用另一道题再答。due(课) 为真且一直没回来答的算 missed
  const recall=(L,now,due)=>{const prev={};let asked=0,right=0,missed=0;
    for(const a of L){const p=prev[a.lesson],lv=a.level||1;
      // 进阶题不要求掌握，不计入；但做过就算又接触了一次，间隔要重新算
      if(lv===3){if(p)prev[a.lesson]={...p,time:a.time};continue}
      // 只和不更难的题比：上次只答对基础题，这次考应用题，答错说明不了忘记
      if(lv<=(p?.level||1)&&p?.right==="right"&&p.quiz!==a.quiz&&gap(p.time,a.time)>=WAIT){asked++;if(a.right==="right")right++}prev[a.lesson]=a}
    for(const n in prev)if(prev[n].right==="right"&&gap(prev[n].time,now)>=WAIT&&due(n))missed++;
    return{asked,right,missed}};
  const hints=L=>{const t=L.filter(a=>a.followed!=null),f=t.filter(a=>a.followed);return{shown:L.filter(a=>a.hint).length,retried:t.length,followed:f.length,right:f.filter(a=>a.right==="right").length}};
  return{add,recall,hints,gap}})();
