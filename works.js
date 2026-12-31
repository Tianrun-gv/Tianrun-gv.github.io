/* 作品的演示链接和论文列表都在这里改。
   video：视频文件路径或网址（如 B 站）；demo：能打开试用的网址；paper：论文网址。
   留空就不显示，填上后对应作品下面会自动出现按钮。 */
const LINKS = {
  yuezheng: { name: '阅证', video: '', demo: 'demo/yuezheng/index.html', go: '打开试用' },
  lanting: { name: '兰亭趣', video: '', demo: 'demo/lanting/practice.html', go: '打开试用' },
  scout: { name: '研究资源助手', video: '', demo: 'demo/scout/index.html' },
  zhijing: { name: '知径', video: '', demo: 'demo/zhijing/index.html', go: '打开试用' },
  respiration: { name: '植物呼吸作用 AR 实验', video: 'assets/video/respiration.mp4', demo: '' },
  optics: { name: '光的折射与色散 AR 实验', video: '', demo: '' },
  machines: { name: '简单机械 AR 探究资源', video: '', paper: '' },
  combustion: { name: '燃烧的条件 AR 实验', video: '', demo: '' },
};

/* 复现改进版的占位。做好后填上：
   code、demo：网址；result：一句测试结果，写清数据和对比对象。没填的显示“待补”。
   现在先藏起来了。做好以后，把下面两行前面的 // 去掉再填。 */
const REDO = {
  // neusoft: { code: '', demo: '', result: '' },
  // scg: { code: '', demo: '', result: '' },
};

/* first：第一作者（含共同第一）；award：有奖项或提名；state：发表状态，有变化时改这里 */
const PAPERS = [
  { year: 2026, title: 'Designing Tablet-Based Augmented Reality Resources to Support Mobile and Authentic Inquiry in Primary Science: A Design Case Study on Simple Machines', at: 'ICCE 2026', state: '已录用', role: '第一作者', first: true, award: '最佳学生论文提名', url: '' },
  { year: 2026, title: 'Beyond Total Scores: Differential Patterns of AR-Supported Project-Based and Lecture-Based Learning across Cognitive Levels in Foreign Language Learning', at: 'ISET 2026', state: '已录用', role: '第一作者', first: true, award: 'Excellent Paper Award', url: '' },
  { year: 2026, title: 'Does Knowing Concepts Ensure Clear Explanations? Assessing Scientific Explanations in an AR-Supported Combustion Classroom', at: 'STEM 2026 & SFEE-5', state: '已列入会议议程', role: '第一作者', first: true, award: '', url: '' },
  { year: 2026, title: 'From Visualization to Collaborative Inquiry: A Comparative Study of Markerless Augmented Reality Support of Scientific Self-Efficacy and Collaboration in Chemistry Learning', at: 'Journal of Chemical Education, 103(12), 7473–7482', state: '已发表', role: '第二作者', first: false, award: '', url: 'https://doi.org/10.1021/acs.jchemed.6c00929' },
  { year: 2026, title: '增强现实（AR）技术在中学化学探究实验教学中的应用——以《空气的组成》教学为例', at: '教育与装备研究，2026(10)，1–5', state: '已发表', role: '第二作者', first: false, award: '', url: '' },
  { year: 2026, title: 'The Effects of the POE Teaching Method in AR Environments on Geography Learning Outcomes for Students with Different Field Cognitive Styles', at: 'ITHET 2026', state: '已发表', role: '第三作者', first: false, award: '', url: 'https://doi.org/10.1109/ithet69978.2026.11584997' },
  // 在审的两篇只写研究主题：期刊可能匿名评审，录用后再换成正式题目
  { year: 2026, title: 'AR 科学探究中的多层级即时反馈研究', at: 'Interactive Learning Environments', state: '在审', role: '第一作者', first: true, award: '', url: '' },
  { year: 2026, title: 'AR 探究学习中的协作脚本设计与评价', at: 'Journal of Research on Technology in Education', state: '在审，已按审稿意见修回', role: '第三作者', first: false, award: '', url: '' },
  { year: 2024, title: 'Vegetable Pricing and Replenishment Strategy Based on Multivariate Polynomial Regression and SARIMA Model', at: 'MMADP 2024', state: '已发表', role: '共同第一作者（署名第一）', first: true, award: '', url: '' },
  { year: 2023, title: 'Lp Norm-Based Local Means k-Nearest Neighbor Classification with Feature Reduction', at: 'ICIPCA 2023', state: '已发表', role: '共同第一作者（署名第三）', first: true, award: '', url: '' },
];

/* “问问我的简历”检索的资料。t：原文；s：出处；h：点击跳到哪里；k：别人可能会用的说法，只帮助查找，不显示 */
const NOTES = [
  { t: '兰亭趣里的 AI 会先判断学生是在背诗、求助还是感到为难，再选择合适的提示。31 个测试任务各运行 3 遍，3 遍都完成的有 29 个。', s: '兰亭趣', h: '#lanting', k: 'agent 智能体 项目 工具调用 大模型 LLM 评测 产品设计' },
  { t: '研究资源助手由六个 Agent 协作完成：理解需求，分别查找论文、量表和数据集，核对来源，最后整理成清单。八个功能做成了 MCP 工具。', s: '研究资源助手', h: '#scout', k: 'agent 智能体 项目 多智能体 multi-agent MCP 工具 幻觉 大模型 LLM' },
  { t: '阅证用 40 篇由 AI 撰写的作文做对比测试，在 16 次偏题中识别出 14 次；在 135 篇真实学生作文上，打分的相关性只有 0.16，所以分数只作为草稿。', s: '阅证', h: '#yuezheng', k: '效果 评测 评估 测试 benchmark 指标 标准 可靠 上线' },
  { t: '阅证里复核偏题的 Agent 在 128 次测试中判断正确 106 次，但仍会漏掉 11.5% 的偏题作文，没有达到事先定的标准，所以只请它列出相关原句，由老师判断。', s: '阅证', h: '#yuezheng', k: 'agent 智能体 评测 badcase 错误分析 取舍 失败 人机协同' },
  { t: '兰亭趣的大创版本使用 LlamaIndex 接入知识库，结合微调后的 InternLM2.5-7B 生成学习反馈。我担任项目负责人，复述评分和情绪识别由队友完成。', s: '兰亭趣', h: '#lanting', k: 'RAG 项目 检索增强 知识库 大模型 LLM 向量' },
  { t: '在小学实习时授课 19 节，并开发了 3 款 AR 软件，用在五年级科学课“光”单元。', s: '小学科学教育实习', h: '#teach', k: '教学 一线 教师 老师 小学 课堂 上课 教育 用户 访谈 AR Unity' },
  { t: '在上海建工实习时，用 LangChain 和 ChatGLM-6B 搭建消防方案检查系统，根据上传的资料辅助检查方案是否完整。', s: '上海建工实习', h: '#scg', k: 'RAG 项目 检索增强 大模型 LLM 实习经历 企业 落地 工作经验' },
  { t: '整理并修订 442 条训练数据，微调 ERNIE-Speed-8K，让模型以 JSON 格式输出评分、依据和修改建议。', s: '本科毕业设计', h: '#layers', k: '微调 训练 大模型 LLM 提示词 prompt 结构化输出 数据标注' },
  { t: '本科毕业设计是作文自动评价系统，我独立完成了前端、后端、数据库和模型微调，使用了 Vue 3、Element Plus、Spring Boot、MyBatis-Plus 和 MySQL。', s: '本科毕业设计', h: '#layers', k: '全栈 开发 写代码 编程 技术栈 java javascript 独立 毕业设计' },
  { t: '担任国家级大创项目“兰亭趣”的负责人，带领 5 人团队完成项目，良好结项。', s: '兰亭趣', h: '#lanting', k: '团队合作 带团队 管理 领导力 协作 负责人 沟通 项目管理' },
  { t: '知径有 90 节课和 413 道题。系统先用最多 8 道题了解学习者的基础，再安排学习顺序，并提供复习提醒和学习记录。', s: '知径，可试用', h: '#zhijing', k: '产品 作品 demo 试用 推荐 学习路径 产品设计' },
  { t: '在东软医疗实习时，设计了三级异步加载方案，让数据读取和模型训练同时进行；还用 PyQt6 和 MongoDB 开发了影像归档工具。', s: '东软医疗实习', h: '#neusoft', k: '实习经历 python 性能 优化 工作经验 企业 开发 医疗' },
  { t: '简单机械 AR 应用在小学课堂试用了三周。根据课堂观察和访谈的反馈，修改了任务单和操作提示。', s: 'ICCE 2026 论文', h: '#methods', k: '访谈 用户研究 用户调研 需求 反馈 迭代 可用性' },
  { t: '技术接受度量表收回 31 份有效问卷，信度为 0.912；ISET 论文使用了自我效能感量表，并加入一道注意力检查题。', s: '研究方法', h: '#methods', k: '量表 问卷 用户研究 用户调研 调查 信效度 克隆巴赫' },
  { t: '分析了 PISA 2012 公开日志中 16,763 名学生的数据。预测能力没有达到事先定的标准，因此调整了研究方向。', s: 'PISA 数据分析', h: '#pisa', k: '数据分析 统计 python 实验 建模 指标 失败' },
  { t: '在 4 项校级课题中承担软件开发工作，使用 Unity 和 C# 参与开发了 13 个 AR 案例，其中一部分已经在课堂中使用。植物呼吸作用实验获得全国一等奖。', s: 'AR 教育应用', h: '#ar', k: 'AR VR 增强现实 游戏 三维 3D 交互 unity 软著' },
  { t: '北京师范大学硕士在读，综合排名 1/50，GPA 3.8/4.0。本科毕业于上海师范大学计算机专业，综合成绩排名 2/127。', s: '成绩', h: '#grades', k: '学历 学校 成绩 绩点 排名 专业 教育背景 课程 毕业院校' },
  { t: '电话 13688006859，邮箱 TianrunYu@mail.bnu.edu.cn。', s: '联系方式', h: '#contact', k: '电话 手机 号码 邮箱 邮件 微信 怎么联系 联系方式' },
  { t: '2027 年 6 月毕业，正在寻找 AI 产品经理（开发方向）的实习和全职机会。', s: '联系方式', h: '#contact', k: '求职 岗位 到岗 什么时候 毕业时间 意向 应届 职位' },
  { t: '获得全国仿真创新应用大赛研究生组全国一等奖，本科和硕士国家奖学金，小米奖学金（学院唯一），ISET 2026 Excellent Paper Award，ICCE 2026 最佳学生论文提名。', s: '奖状', h: '#honor', k: '获奖 奖项 比赛 竞赛 荣誉 奖学金 证书' },
  { t: '论文 8 篇：5 篇已发表，2 篇已录用，1 篇已列入会议议程，其中 5 篇是第一作者或共同第一作者。另有 2 篇在审，分别是第一作者和第三作者。', s: '论文', h: '#papers', k: '论文 发表 在审 在投 投稿 科研 学术 期刊 会议 研究成果' },
];
