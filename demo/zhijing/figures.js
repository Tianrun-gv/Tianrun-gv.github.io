// 每个图：控件 [名称, 最小, 最大, 步长, 初值] + draw(取值) → [svg 字符串, 一句话]。只拼接本文件里的常量和数字。
const FIG={};{
const f=n=>(Math.round(n*100)/100).toString(),
 L=(a,b,c,d,k="w")=>`<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" class="${k}"/>`,
 D=(x,y,r=5,k="fw")=>`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" class="${k}"/>`,
 T=(x,y,t,k="")=>`<text x="${f(x)}" y="${f(y)}" class="${k}">${t}</text>`,
 R=(x,y,w,h,k="fw")=>`<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0,w))}" height="${f(Math.max(0,h))}" rx="3" class="${k}"/>`,
 P=(ps,k="w")=>`<polyline points="${ps.map(p=>p.map(f)).join(" ")}" class="${k}"/>`,
 arrow=(a,b,c,d,k="w")=>{const t=Math.atan2(d-b,c-a),q=s=>[c-11*Math.cos(t+s),d-11*Math.sin(t+s)];return L(a,b,c,d,k)+P([q(.45),[c,d],q(-.45)],k)},
 curve=(g,x0,x1,X,Y,k,n=90)=>P(Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return[X(x),Y(g(x))]}),k),
 clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sig=z=>1/(1+Math.exp(-z));

FIG.vectors=[[["b 向右",-3,4,1,1],["b 向上",-2,3,1,2]],(x,y)=>{const X=v=>150+v*32,Y=v=>150-v*32;let g="";for(let i=-4;i<=7;i++)g+=L(X(i),22,X(i),225,"d");for(let i=-2;i<=4;i++)g+=L(X(-4),Y(i),X(7),Y(i),"d");
 return[g+arrow(X(0),Y(0),X(3),Y(1))+arrow(X(3),Y(1),X(3+x),Y(1+y))+arrow(X(0),Y(0),X(3+x),Y(1+y),"h")+T(X(3)+8,Y(1)+20,"a")+T(X(3+x)+8,Y(1+y)-6,"a+b"),`a = (3, 1)，b = (${x}, ${y})，首尾相接得到 a + b = (${3+x}, ${1+y})。`]}];
FIG.dot_product=[[["夹角",0,180,5,40]],d=>{const t=d*Math.PI/180,x=190,y=165,v=2*1.5*Math.cos(t),e=[x+110*Math.cos(t),y-110*Math.sin(t)];
 return[arrow(x,y,x+150,y)+arrow(x,y,...e)+L(e[0],e[1],e[0],y,"d")+L(x,y,e[0],y,"h")+T(x+152,y+22,"a")+T(e[0]+8,e[1]-6,"b")+T(20,222,"黄线是 b 在 a 方向上的投影"),`a·b = 2 × 1.5 × cos ${d}° = ${v.toFixed(2)}。${d<90?"方向相近，结果为正。":d===90?"互相垂直，结果为 0。":"方向相反，结果为负。"}`]}];
FIG.gradient=[[["位置",0,350,10,40]],d=>{const t=d*Math.PI/180,X=v=>200+v*62,Y=v=>120-v*62,x=1.5*Math.cos(t),y=1.06*Math.sin(t),gx=2*x,gy=4*y,m=Math.hypot(gx,gy);let g="";for(const r of[.6,1.05,1.5,1.95])g+=`<ellipse cx="200" cy="120" rx="${r*62}" ry="${r*.707*62}" class="${r===1.5?"w":"d"}"/>`;
 return[g+arrow(X(x),Y(y),X(x)+gx/m*60,Y(y)-gy/m*60,"h")+D(X(x),Y(y),6)+D(200,120,4)+T(208,116,"最低点"),`f = x² + 2y²。黄箭头是梯度 (${gx.toFixed(1)}, ${gy.toFixed(1)})，总是和等高线垂直，指向上升最快的方向。`]}];
const gd=(noise)=>[[["学习率",.05,1.1,.05,.1],["走几步",1,12,1,6]],(lr,n)=>{const X=v=>200+v*80,Y=v=>205-v*40;let x=-1.9,ps=[[x,x*x]];for(let i=0;i<n;i++){x-=lr*(2*x+(noise?Math.sin(i*7.3+1)*1.1:0));ps.push([x,x*x])}
 const ok=ps.filter(p=>Math.abs(p[0])<2.25);return[curve(v=>v*v,-2.15,2.15,X,Y,"w")+P(ok.map(p=>[X(p[0]),Y(p[1])]),"h")+ok.map(p=>D(X(p[0]),Y(p[1]),5,"fh")).join("")+T(15,228,"起点在左上，目标是谷底"),noise?lr>1?`步子太大，越走越远：x = ${x.toFixed(2)}。`:lr===1?`步子太大，在两边来回跳，停不下来：x = ${x.toFixed(2)}。`:`每步的方向都带一点误差，但整体仍朝谷底走。现在 x = ${x.toFixed(2)}。`:lr>1?`步子太大，越走越远：x = ${x.toFixed(2)}。`:lr===1?"步子正好让它在两边来回跳，到不了谷底。":lr>.5?`会越过谷底来回摆，但仍在靠近：x = ${x.toFixed(2)}。`:`稳稳靠近谷底：走 ${n} 步后 x = ${x.toFixed(2)}。`]}];
FIG.gradient_descent=gd(0);FIG.stochastic_gradient_descent=gd(1);
FIG.gaussian_distribution=[[["均值 μ",-2,2,.5,0],["标准差 σ",.4,2,.1,1]],(m,s)=>{const X=v=>200+v*38,Y=v=>205-v*180,g=x=>Math.exp(-((x-m)**2)/2/s/s)/s/Math.sqrt(2*Math.PI),ps=[[X(m-s),Y(0)]];for(let i=0;i<=30;i++){const x=m-s+2*s*i/30;ps.push([X(x),Y(g(x))])}ps.push([X(m+s),Y(0)]);
 return[`<polygon points="${ps.map(p=>p.map(f)).join(" ")}" class="fa"/>`+L(10,205,390,205,"ax")+curve(g,-5,5,X,Y,"h",140)+[-4,-2,0,2,4].map(v=>T(X(v),226,v,"m")).join("")+T(X(m),190,"约 68%","m"),`中间浅色区域是均值左右各 1 个标准差：${(m-s).toFixed(1)} 到 ${(m+s).toFixed(1)}。`]}];
FIG.expectation_and_variance=FIG.gaussian_distribution;
FIG.entropy=[[["正面概率",0,1,.05,.5]],p=>{const h=q=>q<=0||q>=1?0:-q*Math.log2(q)-(1-q)*Math.log2(1-q),X=v=>50+v*300,Y=v=>200-v*160;return[L(50,200,350,200,"ax")+curve(h,0,1,X,Y,"w")+L(X(p),200,X(p),Y(h(p)),"d")+D(X(p),Y(h(p)),7,"fh")+T(50,222,"0","m")+T(200,222,"0.5","m")+T(350,222,"1","m")+T(56,34,"熵（比特）"),`正面概率 ${p.toFixed(2)} 时，熵是 ${h(p).toFixed(2)} 比特。${p===.5?"两面一样可能，最难猜。":p===0||p===1?"结果已经确定，不用猜。":""}`]}];
const bayes=[[["患病率 %",1,50,1,1],["误报率 %",0,30,1,9]],(p,q)=>{const s=p*10,tp=Math.round(s*.9),fp=Math.round((1000-s)*q/100),m=Math.max(tp+fp,1),W=360*Math.max(m,60)/Math.max(m,60),a=W*tp/m;return[T(20,40,"1000 人里检测呈阳性的："+(tp+fp)+" 人")+R(20,56,a,70,"fh")+R(20+a,56,W-a,70,"fa")+T(20,155,`黄色：真的患病 ${tp} 人`)+T(20,182,`浅色：误报 ${fp} 人`),`检测能查出 90% 的病人。结果为阳性时，真的患病的概率是 ${tp} / ${tp+fp} = ${Math.round(100*tp/m)}%。`]}];
FIG.bayes_rule=bayes;
FIG.conditional_probability=[[["戴眼镜的人",10,80,5,40],["其中程序员",0,10,1,10]],(b,ab)=>{let g="";for(let i=0;i<100;i++){const x=22+(i%20)*19,y=40+Math.floor(i/20)*30;g+=D(x,y,7,i<ab?"fh":i<b?"fw":"fa")}return[g+T(14,208,"黄：戴眼镜的程序员　白：其他戴眼镜的人"),`只看戴眼镜的 ${b} 人，其中 ${ab} 人是程序员：P(程序员 | 戴眼镜) = ${ab}/${b} = ${(ab/b).toFixed(2)}。`]}];
const pts=[[1,1.6],[2,2.1],[3,3.4],[4,3.2],[5,4.6],[6,4.9],[7,6.1]];
FIG.linear_regression=[[["斜率 w",-.5,1.5,.05,.2],["截距 b",0,4,.1,3]],(w,b)=>{const X=v=>30+v*46,Y=v=>215-v*28,e=pts.reduce((s,p)=>s+(p[1]-w*p[0]-b)**2,0);return[L(30,215,390,215,"ax")+L(30,15,30,215,"ax")+pts.map(p=>L(X(p[0]),Y(p[1]),X(p[0]),Y(w*p[0]+b),"d")).join("")+curve(x=>clamp(w*x+b,-.3,7.2),0,7.7,X,Y,"h")+pts.map(p=>D(X(p[0]),Y(p[1]),6)).join(""),`虚线是误差，平方和 = ${e.toFixed(2)}。${e<.7?"已经很接近最好的直线了。":"试着让它变小，最小约为 0.62。"}`]}];
FIG.loss_function=FIG.linear_regression;FIG.linear_regression_as_maximum_likelihood=FIG.linear_regression;
// 多项式拟合：解正规方程（加极小的惩罚保证稳定）
const tx=Array.from({length:10},(_,i)=>-1+2*i/9),nz=[.18,-.25,.22,.05,-.3,.28,-.1,-.22,.3,-.12],truth=x=>Math.sin(2.6*x)*.8,ty=tx.map((x,i)=>truth(x)+nz[i]),vx=Array.from({length:40},(_,i)=>-.97+1.94*i/39);
function poly(d,lam){const n=d+1,A=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>j<n?tx.reduce((s,x)=>s+x**(i+j),0)+(i===j&&i?lam:0)+(i===j?1e-9:0):tx.reduce((s,x,k)=>s+ty[k]*x**i,0)));
 for(let i=0;i<n;i++){let m=i;for(let r=i;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];for(let r=0;r<n;r++)if(r!==i){const q=A[r][i]/A[i][i];for(let c=i;c<=n;c++)A[r][c]-=q*A[i][c]}}
 const w=A.map((r,i)=>r[n]/r[i]);return x=>w.reduce((s,c,i)=>s+c*x**i,0)}
const fit=(d,lam)=>{const g=poly(d,lam),X=v=>200+v*175,Y=v=>115-v*70,tr=tx.reduce((s,x,i)=>s+(g(x)-ty[i])**2,0)/10,te=vx.reduce((s,x)=>s+(g(x)-truth(x))**2,0)/40+.047;
 return[curve(truth,-1,1,X,Y,"d")+curve(x=>clamp(g(x),-1.65,1.6),-1,1,X,Y,"h",160)+tx.map((x,i)=>D(X(x),Y(ty[i]),6)).join("")+T(20,236,"虚线是真实规律"),tr,te]};
const over=[[["次数",1,9,1,1]],d=>{const[s,a,b]=fit(d,0);return[s,`训练误差 ${a.toFixed(3)}，新数据误差约 ${b.toFixed(3)}。${d<3?"曲线太简单，欠拟合。":d<7?"和真实规律接近。":"曲线开始追着噪声跑，过拟合。"}`]}];
FIG.generalization=FIG.basis_function_expansions=FIG.bias_variance_decomposition=over;
const lam=[[["惩罚力度",0,9,1,0]],k=>{const l=k?10**(k/1.5-4.7):0,[s,a,b]=fit(9,l);return[s,`λ = ${l?+l.toPrecision(1):0}。训练误差 ${a.toFixed(3)}，新数据误差约 ${b.toFixed(3)}。${k<1?"没有惩罚，曲线乱摆。":k>6?"惩罚太重，曲线被压得太平。":""}`]}];
FIG.ridge_regression=FIG.regularization=FIG.weight_decay_neural_networks=lam;
const lg=[[["权重 w",-3,3,.25,1],["偏置 b",-4,4,.5,0]],(w,b)=>{const X=v=>200+v*36,Y=v=>200-v*165,x0=w?-b/w:9;return[L(20,200,380,200,"ax")+L(20,Y(.5),380,Y(.5),"d")+(Math.abs(x0)<5?L(X(x0),30,X(x0),200,"d")+D(X(x0),Y(.5),6):"")+curve(x=>sig(w*x+b),-5,5,X,Y,"h")+T(20,Y(.5)-7,"0.5")+T(20,30,"1")+T(384,222,"x","m"),w?`在 x = ${x0.toFixed(1)} 处概率正好是 0.5，这就是分界点。权重越大，过渡越陡。`:"权重是 0，输入不影响结果，曲线变成平的。"]}];
FIG.logistic_regression=FIG.binary_linear_classifiers=lg;
FIG.multinomial_logistic_regression=[[["猫的分数",-3,5,.5,2],["狗的分数",-3,5,.5,1],["鸟的分数",-3,5,.5,0]],(...z)=>{const e=z.map(Math.exp),s=e[0]+e[1]+e[2];return[["猫","狗","鸟"].map((n,i)=>T(20,62+i*62,n)+R(52,38+i*62,250,36,"fa")+R(52,38+i*62,250*e[i]/s,36,"fh")+T(314,62+i*62,(e[i]/s*100).toFixed(1)+"%")).join(""),"三个概率加起来总是 100%。提高一个分数，其他两个会跟着变小。"]}];
FIG.backpropagation=[[["权重 w",-1,4,.25,.5]],w=>{const x=2,t=4,y=w*x,l=(y-t)**2,dy=2*(y-t),dw=dy*x,b=(X,a,c)=>R(X,72,92,64,"fa")+T(X+46,98,a,"m")+T(X+46,122,c,"m");
 return[b(14,"w",w)+b(154,"y = 2w",f(y))+b(294,"L",f(l))+arrow(108,90,148,90)+arrow(248,90,288,90)+arrow(288,122,248,122,"h")+arrow(148,122,108,122,"h")+T(268,162,"dL/dy = "+f(dy),"m")+T(112,162,"dL/dw = "+f(dw),"m")+T(14,34,"输入 x = 2，目标 t = 4")+T(14,212,"白箭头算预测，黄箭头传梯度"),dw===0?"梯度是 0，损失已经最小，w 不用再动。":`${f(dy)} × 2 = ${f(dw)}。梯度为${dw>0?"正，应该减小":"负，应该增大"} w。`]}];
FIG.chain_rule=[[["x",-2,3,.5,1]],x=>{const b=(X,a,c)=>R(X,62,92,64,"fa")+T(X+46,88,a,"m")+T(X+46,112,c,"m");return[b(14,"x",x)+b(154,"u = 3x",3*x)+b(294,"y = u²",f(9*x*x))+arrow(108,94,148,94)+arrow(248,94,288,94)+T(128,152,"× 3","m")+T(268,152,"× 2u = "+6*x,"m")+T(14,205,"x 每动一点点，变化沿箭头被逐段放大"),`dy/dx = 3 × ${6*x} = ${18*x}`]}];
const words=["小猫","没","过","马路","因为","它","太累"],aff=[[3,.6,.8,.7,.2,2,1.6],[1,3,2.2,.8,.7,.3,.9],[1.8,1.6,3,2.5,.2,.4,.3],[.6,.5,2.4,3,.2,.5,.1],[.5,1.2,.8,.2,3,.9,1.8],[3.4,.2,.4,1,.3,2,1.8],[2,.8,.3,.1,1,2.2,3]];
const att=[[["看哪个词",1,7,1,6]],q=>{const e=aff[q-1].map(Math.exp),s=e.reduce((a,b)=>a+b),X=i=>32+i*56;return[words.map((w,i)=>{const p=e[i]/s;return`<path d="M${X(q-1)},62 C${X(q-1)},120 ${X(i)},110 ${X(i)},168" style="stroke:var(--hot);fill:none;stroke-width:${f(1+p*18)};opacity:${f(.25+p*1.3)}"/>`+T(X(i),192,w,"m")+T(X(i),214,Math.round(p*100)+"%","m")}).join("")+words.map((w,i)=>(i===q-1?R(X(i)-25,34,50,28,"fh"):"")+T(X(i),54,w,i===q-1?"m k":"m")).join(""),`“${words[q-1]}”最关注“${words[e.indexOf(Math.max(...e))]}”。线越粗，权重越大。这里的权重是为讲解设的，不是真实模型的输出。`]}];
FIG.attention=FIG.self_attention=att;
FIG.positional_encoding=[[["位置",0,19,1,3]],p=>{let g="";for(let y=0;y<20;y++)for(let i=0;i<24;i++){const a=y/10000**(2*Math.floor(i/2)/24),v=i%2?Math.cos(a):Math.sin(a);g+=`<rect x="${20+i*15}" y="${12+y*10}" width="14" height="9" style="fill:var(--hot);opacity:${f((v+1)/2*.95+.03)}"/>`}return[g+`<rect x="17" y="${10+p*10}" width="364" height="13" class="w" style="stroke-width:2"/>`+T(20,234,"每行一个位置，每列一维，越亮数值越大"),`第 ${p} 行的明暗花纹就是位置 ${p} 的编码。每一行都不一样，所以能区分先后。`]}];
FIG.k_means=[[["步数",0,6,1,0]],n=>{const A=[[70,70],[95,110],[120,75],[100,55],[135,115],[80,140],[265,140],[290,180],[315,135],[335,175],[285,110],[250,185]];let c=[[60,190],[120,190]],g=[];const as=()=>A.map(p=>+(Math.hypot(p[0]-c[0][0],p[1]-c[0][1])>Math.hypot(p[0]-c[1][0],p[1]-c[1][1])));g=as();for(let s=1;s<=n;s++){if(s%2)g=as();else c=c.map((o,k)=>{const m=A.filter((_,i)=>g[i]===k);return m.length?[0,1].map(d=>m.reduce((t,p)=>t+p[d],0)/m.length):o})}
 const X=(p,k)=>L(p[0]-9,p[1]-9,p[0]+9,p[1]+9,k)+L(p[0]-9,p[1]+9,p[0]+9,p[1]-9,k);return[(n?A.map((p,i)=>L(...p,...c[g[i]],"d")).join(""):"")+A.map((p,i)=>D(...p,7,!n?"fa":g[i]?"fh":"fw")).join("")+X(c[0],"w")+X(c[1],"h")+T(20,232,"叉是两组的中心"),!n?"先随便放两个中心。向右拖，开始聚类。":n%2?"第 "+n+" 步：每个点归到最近的中心。":"第 "+n+" 步：中心移到自己那组点的平均位置。"]}];
// 流程图：一步步点亮
const flow=(boxes)=>[[["步骤",1,boxes.length,1,1]],k=>{const n=boxes.length,cols=n>4?Math.ceil(n/2):n,w=(380-(cols-1)*22)/cols,two=n>4;let s="";boxes.forEach(([t],i)=>{const r=two&&i>=cols?1:0,c=r?cols-1-(i-cols):i,x=10+c*(w+22),y=two?35+r*105:85;const on=i===k-1;s+=R(x,y,w,58,on?"fh":i<k?"fw":"fa")+T(x+w/2,y+35,t,i<k?"m k":"m");
 if(i<n-1)s+=two&&i===cols-1?arrow(x+w/2,y+63,x+w/2,y+100):r?arrow(x-3,y+29,x-19,y+29):arrow(x+w+3,y+29,x+w+19,y+29)});return[s,boxes[k-1][1]]}];
FIG.transformer=flow([["词向量","每个词元先查表变成向量，再加入位置信息。"],["注意力","每个词看其他词，把相关信息拿过来。"],["相加","残差连接：把原来的输入加回去。"],["前馈","每个词单独再加工一次。"],["相加","再加一次残差。到这里是一层，整个结构会重复很多层。图里省略了归一化。"],["预测","最后用 softmax 给出下一个词元的概率。"]]);
FIG.rag=flow([["问题","用户问：我今年有几天年假？"],["检索","把问题变成向量，在公司制度里找最相关的几段。"],["拼接","把找到的段落和问题一起放进提示词。"],["回答","模型依据段落作答，并给出出处。"]]);
FIG.tool_use=flow([["提问","用户问：上海今天要带伞吗？"],["请求","模型输出 get_weather(city=\"上海\")，自己并不执行。"],["执行","外部程序检查参数，调用天气接口，得到“小雨”。"],["回答","结果交回模型，它回答：要带伞。"]]);
FIG.agent=flow([["看情况","任务是修复一个程序错误。模型先读取当前信息。"],["做决定","模型决定下一步：先运行测试。这一步不是事先写死的。"],["用工具","程序执行测试，返回报错内容。"],["看结果","模型看到报错，判断还没完成。"],["再循环","回到第一步：打开文件、修改、再测试。"],["完成","测试通过，或达到次数上限，就停止。"]]);
FIG.seq2seq=flow([["输入","读入：我 爱 你"],["编码","编码器把整句变成一组向量。"],["解码","解码器先输出 I，再根据 I 输出 love，依次往下。"],["输出","得到：I love you"]]);
FIG.alignment=flow([["写回答","同一个问题，让模型写出几种回答。"],["人比较","标注者选出更好的一个。"],["学打分","用这些比较训练奖励模型。"],["再优化","让大模型朝高分方向调整，同时限制它别偏离太远。"]]);
FIG.tokenization=flow([["原文","unbelievable"],["切开","un / believ / able"],["编号","换成词表里的三个编号。"],["向量","每个编号再查表变成向量。"]]);
}
function figure(id){const F=FIG[id];if(!F)return null;const[ctl,draw]=F,box=document.createElement("div");box.className="fig";box.innerHTML='<svg viewBox="0 0 400 240" aria-hidden="true"></svg><p class="out" aria-live="polite"></p>';
 const vals=ctl.map(c=>c[4]),outs=[];const go=()=>{const[s,t]=draw(...vals);box.firstChild.innerHTML=s;box.children[1].textContent=t;outs.forEach((o,i)=>o.textContent=vals[i])};
 ctl.forEach(([n,min,max,step,v],i)=>{const l=document.createElement("label"),s=document.createElement("span"),r=document.createElement("input"),b=document.createElement("b");s.textContent=n;Object.assign(r,{type:"range",min,max,step});r.value=v;r.oninput=()=>{vals[i]=+r.value;go()};outs.push(b);l.append(s,r,b);box.append(l)});go();return box}
