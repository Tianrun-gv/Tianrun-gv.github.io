// 出题：从题库里挑题、打乱选项、换数字、判分。只有纯计算，不碰页面和存储。
const Practice=(()=>{
  const int=(r,a,b)=>a+Math.floor(r()*(b-a+1)),pick=(r,a)=>a[Math.floor(r()*a.length)],nz=(r,a,b)=>{let x;do x=int(r,a,b);while(!x);return x};
  const n=x=>String(+(+x).toPrecision(6)).replace("-","−"),par=x=>x<0?`(${n(x)})`:n(x),f=(x,d=3)=>n(+x.toFixed(d)),v=a=>`(${a.map(n).join(", ")})`,plus=x=>x<0?` − ${n(-x)}`:` + ${n(x)}`;
  const cost=x=>String(x).replace(/\B(?=(\d{3})+$)/g,",");
  // 每个函数返回：题目 q、答案 ans、允许误差 tol（0 为整数题）、过程 why、用到的数 arg（测试用它独立重算）
  const GEN={
    vectors(r){const m=pick(r,[[3,4],[6,8],[5,12],[8,15]]),s=[pick(r,[-1,1]),pick(r,[-1,1])],a=m.map((x,i)=>x*s[i]);return{q:`向量 a = ${v(a)}，它的长度是多少？`,ans:Math.hypot(...a),why:`√(${par(a[0])}² + ${par(a[1])}²) = √${a[0]**2+a[1]**2} = ${n(Math.hypot(...a))}`,arg:a}},
    dot_product(r){const a=[1,2,3].map(()=>nz(r,-4,5)),b=[1,2,3].map(()=>nz(r,-4,5)),t=a.map((x,i)=>x*b[i]);return{q:`a = ${v(a)}，b = ${v(b)}，a·b 等于多少？`,ans:t[0]+t[1]+t[2],why:`${a.map((x,i)=>`${par(x)}×${par(b[i])}`).join(" + ")} = ${n(t[0])}${plus(t[1])}${plus(t[2])} = ${n(t[0]+t[1]+t[2])}`,arg:[a,b]}},
    matrix_multiplication(r){const M=()=>[[int(r,-3,5),int(r,1,5)],[int(r,1,5),int(r,-3,5)]],A=M(),B=M(),i=int(r,0,1),j=int(r,0,1),s=M=>`[[${M[0].map(n).join(", ")}], [${M[1].map(n).join(", ")}]]`,x=A[i][0]*B[0][j]+A[i][1]*B[1][j];return{q:`A = ${s(A)}，B = ${s(B)}。AB 第 ${i+1} 行第 ${j+1} 列的数是多少？`,ans:x,why:`A 的第 ${i+1} 行点乘 B 的第 ${j+1} 列：${par(A[i][0])}×${par(B[0][j])} + ${par(A[i][1])}×${par(B[1][j])} = ${n(x)}`,arg:[A,B,i,j]}},
    partial_derivatives(r){const a=int(r,2,5),b=int(r,2,6),x=int(r,1,4),y=nz(r,-3,4);return{q:`f(x, y) = ${a}x²y + ${b}x，在 x = ${x}、y = ${n(y)} 处，∂f/∂x 是多少？`,ans:2*a*x*y+b,why:`把 y 当常数，∂f/∂x = ${2*a}xy + ${b} = ${2*a}×${x}×${par(y)} + ${b} = ${n(2*a*x*y+b)}`,arg:[a,b,x,y]}},
    gradient(r){const a=int(r,1,4),b=int(r,1,4),x=nz(r,-3,3),y=nz(r,-3,3),t=pick(r,[.1,.05]),k=x-t*2*a*x;return{q:`f(x, y) = ${a===1?"":a}x² + ${b===1?"":b}y²，从 (${n(x)}, ${n(y)}) 沿负梯度走一步，步长 ${t}。新的 x 是多少？`,ans:k,tol:.005,why:`∂f/∂x = ${2*a}x = ${n(2*a*x)}，新的 x = ${n(x)} − ${t}×${par(2*a*x)} = ${f(k)}。y 不影响 x 这一步。`,arg:[a,b,x,y,t]}},
    chain_rule(r){const a=int(r,2,5),b=nz(r,-4,4),x=int(r,1,3),u=a*x+b;return{q:`y = (${a}x${plus(b)})²，在 x = ${x} 处，dy/dx 是多少？`,ans:2*u*a,why:`里层 u = ${a}×${x}${plus(b)} = ${n(u)}。外层导数 2u = ${n(2*u)}，里层导数 ${a}，相乘得 ${n(2*u*a)}`,arg:[a,b,x]}},
    optimization_problems(r){const L=4*int(r,3,15);return{q:`靠墙围一块矩形地，靠墙的一边不用篱笆，篱笆一共 ${L} 米。最大面积是多少平方米？`,ans:L*L/8,why:`设垂直于墙的边长 x，面积 x(${L} − 2x)，在 x = ${L/4} 时最大：${L/4}×${L/2} = ${L*L/8}`,arg:[L]}},
    probability(r){const a=int(r,3,7),b=int(r,2,6),p=a*(a-1)/((a+b)*(a+b-1));return{q:`袋里有 ${a} 红 ${b} 蓝，不放回地抽两个。两个都是红球的概率是多少？（可以填分数）`,ans:p,tol:.006,why:`${a}/${a+b} × ${a-1}/${a+b-1} ≈ ${f(p)}`,arg:[a,b]}},
    conditional_probability(r){const p=int(r,2,8)*10,a=int(r,1,9)*10,b=int(r,1,9)*10,s=p*a/1e4,t=(100-p)*b/1e4,x=s/(s+t);return{q:`${p}% 的用户来自广告，其中 ${a}% 会注册；其余用户中 ${b}% 会注册。一个已注册的用户来自广告的概率是多少？`,ans:x,tol:.006,why:`广告且注册 ${f(s)}，非广告且注册 ${f(t)}，所以 ${f(s)} / ${f(s+t)} ≈ ${f(x)}`,arg:[p,a,b]}},
    independent_events(r){const p=int(r,1,5)*10,k=int(r,2,4),x=1-(p/100)**k;return{q:`一次调用的失败率是 ${p}%，各次独立，最多试 ${k} 次。最终成功的概率是多少？`,ans:x,tol:.006,why:`全部失败的概率 ${p/100}^${k} = ${f((p/100)**k,5)}，所以 1 − ${f((p/100)**k,5)} = ${f(x,5)}`,arg:[p,k]}},
    random_variables(r){const p=int(r,2,8)/10,k=int(r,1,2),x=3*p**k*(1-p)**(3-k);return{q:`命中率 ${p}，独立地投 3 次，恰好命中 ${k} 次的概率是多少？`,ans:x,tol:.006,why:`有 3 种排法，每种概率 ${p}^${k} × ${n(1-p)}^${3-k} = ${f(x/3,4)}，合计 ${f(x)}`,arg:[p,k]}},
    expectation_and_variance(r){const p=int(r,1,9)/10,a=int(r,2,10),m=p*a,x=p*(1-p)*a*a;return{q:`X 以 ${p} 的概率取 ${a}，其余情况取 0。X 的方差是多少？`,ans:x,tol:.02,why:`期望 ${f(m)}。方差 = ${p}×(${a} − ${f(m)})² + ${n(1-p)}×(0 − ${f(m)})² = ${f(x)}`,arg:[p,a]}},
    gaussian_distribution(r){const m=int(r,10,20)*10,s=int(r,2,8),z=nz(r,-6,6)/2;return{q:`数据服从均值 ${m}、标准差 ${s} 的高斯分布。${n(m+z*s)} 的标准分是多少？（低于均值填负数）`,ans:z,tol:.005,why:`(${n(m+z*s)} − ${m}) / ${s} = ${n(z)}，也就是在均值${z>0?"上":"下"}方 ${n(Math.abs(z))} 个标准差`,arg:[m,s,m+z*s]}},
    entropy(r){const k=int(r,2,6);return{q:`${2**k} 个结果等可能，熵是多少比特？`,ans:k,why:`log₂${2**k} = ${k}`,arg:[2**k]}},
    kl_divergence(r){const q=pick(r,[.5,.25,.125,.0625]);return{q:`真实情况一定是 A，模型给 A 的概率是 ${q}。KL(真实‖模型) 是多少比特？`,ans:-Math.log2(q),why:`1 × log₂(1/${q}) = ${-Math.log2(q)}`,arg:[q]}},
    maximum_likelihood(r){const N=int(r,2,10)*20,k=int(r,1,19)*N/20;return{q:`${N} 次试验里成功 ${k} 次，各次独立。成功率的最大似然估计是多少？`,ans:k/N,tol:.005,why:`${k}/${N} = ${n(k/N)}`,arg:[k,N]}},
    linear_regression(r){const w=int(r,1,4),b=int(r,-3,4),x=[int(r,1,3),int(r,4,6)],e=[nz(r,-3,3),nz(r,-3,3)],y=x.map((t,i)=>w*t+b+e[i]);return{q:`ŷ = ${w===1?"":w}x${b?plus(b):""}，两个样本 (${x[0]}, ${n(y[0])})、(${x[1]}, ${n(y[1])})。误差的平方和是多少？`,ans:e[0]**2+e[1]**2,why:`预测 ${x.map(t=>n(w*t+b)).join(" 和 ")}，误差 ${e.map(n).join(" 和 ")}，平方和 ${e[0]**2+e[1]**2}`,arg:[w,b,x,y]}},
    generalization(r){const k=pick(r,[5,10]),N=int(r,2,20)*100;return{q:`${N} 条数据做 ${k} 折交叉验证，每次训练用多少条？`,ans:N*(k-1)/k,why:`每次留出 ${N/k} 条验证，其余 ${N*(k-1)/k} 条训练`,arg:[N,k]}},
    basis_function_expansions(r){const w=[int(r,-4,4),nz(r,-3,3),nz(r,-3,3)],x=int(r,2,4),y=w[0]+w[1]*x+w[2]*x*x;return{q:`特征是 (1, x, x²)，权重 ${v(w)}，x = ${x} 时的预测值是多少？`,ans:y,why:`${n(w[0])}${plus(w[1]*x)}${plus(w[2]*x*x)} = ${n(y)}`,arg:[w,x]}},
    ridge_regression(r){const w=[nz(r,-4,4),nz(r,-4,4)],e=int(r,2,20),l=pick(r,[.1,.5,2]),s=w[0]**2+w[1]**2,x=e+l*s;return{q:`误差平方和 ${e}，权重 ${v(w)}，λ = ${l}。岭回归的目标值是多少？`,ans:x,tol:.01,why:`${e} + ${l}×(${par(w[0])}² + ${par(w[1])}²) = ${e} + ${l}×${s} = ${f(x)}`,arg:[w,e,l]}},
    gradient_descent(r){const c=nz(r,-5,5),x=int(r,-4,6),t=pick(r,[.1,.2,.25]),g=2*(x-c),y=x-t*g;return{q:`f(x) = (x${plus(-c)})²，从 x = ${n(x)} 出发，学习率 ${t}。走一步后 x 是多少？`,ans:y,tol:.005,why:`梯度 2×(${n(x)}${plus(-c)}) = ${n(g)}，新的 x = ${n(x)} − ${t}×${par(g)} = ${f(y)}`,arg:[c,x,t]}},
    stochastic_gradient_descent(r){const b=pick(r,[32,64,100,200]),k=int(r,20,400),e=int(r,2,5);return{q:`${cost(b*k)} 条数据，批大小 ${b}，训练 ${e} 轮，一共更新多少次？`,ans:k*e,why:`每轮 ${cost(b*k)}/${b} = ${k} 次，${e} 轮共 ${k*e} 次`,arg:[b*k,b,e]}},
    binary_linear_classifiers(r){const w=[nz(r,-3,4),nz(r,-3,4)],b=nz(r,-5,5),x=[int(r,-2,4),int(r,-2,4)],s=w[0]*x[0]+w[1]*x[1]+b;return{q:`w = ${v(w)}，b = ${n(b)}，x = ${v(x)}。线性得分 w·x + b 是多少？`,ans:s,why:`${n(w[0]*x[0])}${plus(w[1]*x[1])}${plus(b)} = ${n(s)}，${s>0?"大于 0，判为正类":"没有大于 0，判为负类"}`,arg:[w,b,x]}},
    logistic_regression(r){const w=nz(r,-2,2),b=int(r,-1,2),x=int(r,-1,2),z=w*x+b,p=1/(1+Math.exp(-z));return{q:`逻辑回归 w = ${n(w)}，b = ${n(b)}，x = ${n(x)}。输出的概率是多少？（保留两位小数）`,ans:p,tol:.006,why:`得分 ${n(w*x)}${plus(b)} = ${n(z)}，σ(${n(z)}) ≈ ${f(p)}`,arg:[w,b,x]}},
    multinomial_logistic_regression(r){const z=[int(r,0,3),int(r,0,3),0],e=z.map(Math.exp),s=e[0]+e[1]+e[2];return{q:`三个类别的分数是 ${v(z)}，第 1 类的 softmax 概率是多少？（保留两位小数）`,ans:e[0]/s,tol:.006,why:`指数是 ${e.map(x=>f(x,2)).join("、")}，总和 ${f(s,2)}，所以 ${f(e[0],2)}/${f(s,2)} ≈ ${f(e[0]/s)}`,arg:z}},
    feed_forward_neural_nets(r){const a=int(r,2,20)*5,b=int(r,1,10)*8,c=int(r,2,10);return{q:`网络输入 ${a} 维，隐藏层 ${b} 个神经元，输出 ${c} 维，每层都有偏置。一共多少个参数？`,ans:a*b+b+b*c+c,why:`第一层 ${a}×${b} + ${b} = ${a*b+b}，第二层 ${b}×${c} + ${c} = ${b*c+c}，合计 ${a*b+b+b*c+c}`,arg:[a,b,c]}},
    backpropagation(r){const w=int(r,1,4),x=nz(r,-3,3),b=int(r,-2,3),t=int(r,-3,6),y=w*x+b,g=2*(y-t)*x;return{q:`y = wx + b，L = (y − t)²。w = ${w}，x = ${n(x)}，b = ${n(b)}，t = ${n(t)}，∂L/∂w 是多少？`,ans:g,why:`y = ${n(y)}，∂L/∂y = 2×(${n(y)} − ${par(t)}) = ${n(2*(y-t))}，再乘 x = ${n(x)}，得 ${n(g)}`,arg:[w,x,b,t]}},
    recurrent_neural_networks(r){const h=int(r,2,16)*8,d=int(r,2,20)*5;return{q:`RNN 单元输入 ${d} 维，隐状态 ${h} 维，含一个偏置向量。有多少个参数？`,ans:h*h+h*d+h,why:`${h}×${h} + ${h}×${d} + ${h} = ${h*h+h*d+h}，和句子长度无关`,arg:[h,d]}},
    markov_decision_process(r){const a=[int(r,0,5),int(r,0,5),int(r,2,12)],g=pick(r,[.5,.8,.9]),x=a[0]+g*a[1]+g*g*a[2];return{q:`奖励依次是 ${a.join("、")}，γ = ${g}。从第一步算，折扣回报是多少？`,ans:x,tol:.01,why:`${a[0]} + ${g}×${a[1]} + ${n(g*g)}×${a[2]} = ${f(x)}`,arg:[a,g]}},
    residual(r){const d=int(r,-4,6)/10||.1,k=int(r,2,4),x=(1+d)**k;return{q:`${k} 个残差层 y = x + F(x)，每层 F 的导数都是 ${n(d)}。总导数是多少？（保留两位小数）`,ans:x,tol:.006,why:`每层 1${plus(d)} = ${n(1+d)}，${k} 层相乘 ≈ ${f(x)}`,arg:[d,k]}},
    language_model(r){const k=int(r,1,5);return{q:`模型给每个正确词元的概率都是 1/${2**k}。困惑度是多少？`,ans:2**k,why:`平均交叉熵 ${k} 比特，2^${k} = ${2**k}，相当于每次在 ${2**k} 个词元里均匀地猜`,arg:[k]}},
    tokenization(r){const a=int(r,2,12)*250,b=int(r,1,6)*100,p=int(r,1,5),q=p*int(r,3,5),N=1000,x=(a*p+b*q)*N/1e6;return{q:`每次请求输入 ${cost(a)} 词元、输出 ${b} 词元。假设每百万词元输入 ${p} 元、输出 ${q} 元，1,000 次请求多少元？`,ans:x,tol:.006,why:`输入 ${a}×1000/10⁶×${p} = ${f(a*p/1000)}，输出 ${b}×1000/10⁶×${q} = ${f(b*q/1000)}，合计 ${f(x)} 元。单价是假设的。`,arg:[a,b,p,q]}},
    word_embedding(r){const V=int(r,2,10),d=pick(r,[128,256,512,768,1024]);return{q:`词表 ${V} 万个词元，每个 ${d} 维。嵌入表有多少万个参数？`,ans:V*d,why:`${V} 万 × ${d} = ${V*d} 万`,arg:[V,d]}},
    seq2seq(r){const a=int(r,6,9)/10,b=int(r,2,5)/10,c=int(r,6,9)/10,x=(1-a)*c;return{q:`第一步 A 的概率 ${a}、B 的概率 ${n(1-a)}；A 之后最高 ${b}，B 之后最高 ${c}。从 B 走，两步的总概率是多少？`,ans:x,tol:.005,why:`${n(1-a)}×${c} = ${f(x)}。从 A 走是 ${f(a*b)}，所以这次${x>a*b?"贪心选 A 反而更差":"贪心选 A 没有吃亏"}`,arg:[a,b,c]}},
    attention(r){const s=[int(r,0,2),int(r,0,2)],V=[int(r,1,9)*10,int(r,1,9)*10],e=s.map(Math.exp),w=e[0]/(e[0]+e[1]),x=w*V[0]+(1-w)*V[1];return{q:`两个键缩放后的分数是 ${s.join(" 和 ")}，对应的值是 ${V.join(" 和 ")}。注意力的输出是多少？（误差 0.5 以内）`,ans:x,tol:.5,why:`softmax 权重 ${f(w)} 和 ${f(1-w)}，加权求和 ${f(w)}×${V[0]} + ${f(1-w)}×${V[1]} ≈ ${f(x,1)}`,arg:[s,V]}},
    self_attention(r){const k=int(r,5,20);return{q:`${k} 个词元，用因果掩码，每个词元能看自己和前面的。一共有多少对“谁看谁”？`,ans:k*(k+1)/2,why:`1 + 2 + … + ${k} = ${k}×${k+1}/2 = ${k*(k+1)/2}`,arg:[k]}},
    positional_encoding(r){const p=int(r,1,20)*10;return{q:`d = 4 的正弦编码，第三维是 sin(pos / 100)。pos = ${p} 时是多少？（角度用弧度，保留两位小数）`,ans:Math.sin(p/100),tol:.006,why:`sin(${p/100}) ≈ ${f(Math.sin(p/100))}`,arg:[p]}},
    transformer(r){const d=pick(r,[128,256,512,1024]),L=int(r,2,12);return{q:`d = ${d}，${L} 层，前馈中间层是 4d，不算偏置、归一化和词表。一共多少个参数？（单位：万，误差 1 以内）`,ans:12*d*d*L/1e4,tol:1,why:`每层注意力 4d²、前馈 8d²，合计 12×${d}² = ${cost(12*d*d)}，乘 ${L} 层 ≈ ${f(12*d*d*L/1e4,1)} 万`,arg:[d,L]}},
    pretraining(r){const p=pick(r,[7,13,34,70]),b=pick(r,[4,8,16]);return{q:`${p*10} 亿参数的模型，每个参数用 ${b} 位保存。权重约占多少 GB？（1 GB 按 10⁹ 字节）`,ans:p*b/8,tol:.05,why:`${b} 位是 ${b/8} 字节，${p}×10⁹ × ${b/8} = ${n(p*b/8)} GB`,arg:[p,b]}},
    finetuning(r){const a=pick(r,[512,1024,2048,4096]),b=pick(r,[512,1024,2048,4096]),k=pick(r,[4,8,16]);return{q:`对 ${a}×${b} 的权重矩阵用秩 ${k} 的 LoRA，要训练多少个参数？`,ans:k*(a+b),why:`两个小矩阵 ${a}×${k} 和 ${k}×${b}：${k}×(${a} + ${b}) = ${cost(k*(a+b))}，占原来的 ${f(k*(a+b)/a/b*100,2)}%`,arg:[a,b,k]}},
    prompting(r){const N=pick(r,[20,25,50]),a=int(r,N*.6,N*.8),k=int(r,1,4);return{q:`${N} 道评测题，提示词 A 对 ${a} 道，B 对 ${a+k} 道。正确率差几个百分点？`,ans:k/N*100,tol:.05,why:`${k}/${N} = ${n(k/N*100)} 个百分点。只差 ${k} 道题，下结论前应该加题`,arg:[N,a,a+k]}},
    alignment(r){const a=int(r,-2,4)/2,b=int(r,-2,4)/2,p=1/(1+Math.exp(b-a));return{q:`奖励模型给回答 A 打 ${n(a)} 分，给 B 打 ${n(b)} 分。按 σ(A − B)，A 更好的概率是多少？（保留两位小数）`,ans:p,tol:.006,why:`分差 ${n(a-b)}，σ(${n(a-b)}) ≈ ${f(p)}`,arg:[a,b]}},
    vector_retrieval(r){const t=int(r,3,9),k=int(r,1,t);return{q:`一共有 ${t} 段相关资料，返回的前 10 条里包含其中 ${k} 段。Recall@10 是多少？（可以填分数）`,ans:k/t,tol:.006,why:`${k}/${t} ≈ ${f(k/t)}。分母是全部相关资料，不是返回的 10 条`,arg:[k,t]}},
    rag(r){const c=pick(r,[8,16,32])*1000,p=int(r,1,4)*500,o=int(r,1,4)*500,s=pick(r,[300,400,500,800]);return{q:`上下文 ${cost(c)} 词元，提示和问题占 ${cost(p)}，留 ${cost(o)} 给回答，每段资料 ${s}。最多放几段？`,ans:Math.floor((c-p-o)/s),why:`(${c} − ${p} − ${o}) / ${s} = ${f((c-p-o)/s,2)}，取整 ${Math.floor((c-p-o)/s)} 段`,arg:[c,p,o,s]}},
    agent(r){const p=pick(r,[80,90,95,98,99]),k=int(r,3,12),x=(p/100)**k;return{q:`每一步成功率 ${p}%，各步独立，出错不能补救。${k} 步全部成功的概率是多少？（保留两位小数）`,ans:x,tol:.006,why:`${p/100}^${k} ≈ ${f(x)}`,arg:[p,k]}}};
  const LEVEL=["","基础","应用","进阶"];
  // 一课有哪些题：[编号, 难度]。1、2 是基础题，3 起是题库，"g" 是换数字的计算题
  const ids=c=>[[1,1],[2,1],...c.bank.map(q=>[q.id,q.level]),...(c.bank.length&&GEN[c.id]?[["g",2]]:[])];
  const levels=c=>c.bank.length?[1,2,3]:[1];
  const shuffle=(a,r)=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=int(r,0,i);[b[i],b[j]]=[b[j],b[i]]}return b};
  // 生成一道可以直接显示的题
  function make(c,id,r=Math.random){const level=ids(c).find(x=>x[0]===id)?.[1];if(!level)return null;const base={n:c.id,id,level};
    if(id==="g")return{...base,kind:"num",tol:0,...GEN[c.id](r)};
    if(id===1||id===2){const z=id===1?c.quiz:c.quiz2;return{...base,kind:"one",q:z.question,why:c.notes?.why[id-1]||"",opts:shuffle([{t:z.answer,ok:true},...z.wrong.map(t=>({t,ok:false}))],r)}}
    const z=c.bank.find(q=>q.id===id);return{...base,kind:z.opts.filter(o=>o.ok).length>1?"many":"one",q:z.q,code:z.code,why:z.why,opts:shuffle(z.opts,r)}}
  // 挑最久没做过的；没做过的按题库次序
  const choose=(c,level,used,skip=()=>false)=>ids(c).filter(([id,l])=>l===level&&!skip(id)).map(([id])=>id).sort((a,b)=>(used[`${c.id}#${a}`]||0)-(used[`${c.id}#${b}`]||0))[0];
  // 认得 1/3、30%、全角数字和各种负号；看不懂返回 NaN
  function number(s){s=String(s).normalize("NFKC").replace(/[−–—]/g,"-").replace(/[\s,]/g,"");const m=s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:\/(\d+\.?\d*|\.\d+))?(%?)$/);return m?m[1]/(m[2]??1)/(m[3]?100:1):NaN}
  const judge=(z,a)=>z.kind==="num"?Math.abs(number(a)-z.ans)<=Math.max(z.tol||0,1e-9):z.opts.every((o,i)=>o.ok===a.includes(i));
  return{GEN,LEVEL,ids,levels,make,choose,number,judge,shuffle}})();
