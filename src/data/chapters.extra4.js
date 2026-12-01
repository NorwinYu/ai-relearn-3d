/** 补强：Agent 训练、GraphRAG、部署灰度 */

export const EXTRA4_CHAPTERS = [
  {
    id: 'agenttrain',
    track: 'C',
    num: 'C5',
    title: 'Agent 训练：PRM、Tool RL 与 RLVR',
    kicker: '2024–2026 · agent training',
    sub: '从“会编排”到“会自己变强”',
    scene: 'agenttrain',
    status: 'ready',
    intuition:
      '推理时编排解决“怎么用模型”，训练解决“怎么让模型更会做”。agent 训练的难点是<em>credit assignment</em>：一条轨迹十几步，哪一步该奖、哪一步该罚。',
    numbers: [
      { v: '步级', l: 'PRM 打分粒度' },
      { v: 'G=8', l: 'GRPO 组采样' },
      { v: 'pass@1', l: '常用指标' },
      { v: '可验证', l: 'RLVR 奖励' },
    ],
    mechanism: [
      'SFT on trajectories：先用成功轨迹教格式与工具调用；数据来自人工、强模型或回放。',
      'PRM（过程奖励模型）：对每一步打分，而不是只给最终答案；解决稀疏奖励与错误步骤定位。',
      'RLVR（可验证奖励）：数学/代码/工具执行有对错，直接用规则或单测当奖励，省掉奖励模型。',
      'Tool RL：把工具调用放进环境，按“是否调对工具/参数/结果”给奖励；要防模型学会刷工具。',
      '拒绝采样 + 过滤：采样多条轨迹，只保留通过验证的做 SFT；简单但有效，成本是采样。',
      '奖励黑客：模型会钻规则空子（硬编码答案、跳过测试）；要 held-out 验证 + 人工抽检。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '推理时框架改善模型能力的利用，训练改变模型本身的行为分布；两者互补。有足够的高质量领域轨迹、稳定验证器和回归集时，SFT + 拒绝采样才可能比继续调整 prompt 更划算。',
    },
    code: {
      label: 'PRM 打分 + GRPO',
      src: `trajs = rollout(policy, prompts, G=8)      # 每题 8 条
rewards = [prm.score(t) for t in trajs]    # 步级 -> 轨迹分
adv = (rewards - mean(rewards)) / std(rewards)
loss = -sum(adv_i * logp(traj_i))          # 组内相对优势
# RLVR: reward = unit_test_pass(traj) or math_check(answer)`,
    },
    papers: [
      { t: 'Let’s Verify Step by Step (PRM)', y: 2023, url: 'https://arxiv.org/abs/2305.20050' },
      { t: 'DeepSeek-R1: Incentivizing Reasoning via RL', y: 2025, url: 'https://arxiv.org/abs/2501.12948' },
      { t: 'ToolRL: Reward is All Tool Learning Needs', y: 2025, url: 'https://arxiv.org/abs/2504.13958' },
    ],
    quiz: [
      {
        q: 'PRM 相对 ORM 的核心区别？',
        options: ['参数更少', '对每一步打分，而不只对最终答案打分', '不需要数据', '只能用于代码'],
        answer: 1,
        why: 'PRM 给过程奖励，能定位哪一步错；ORM 只有最终结果，奖励稀疏、难归因。',
      },
    ],
    deep: [
      { q: '为什么 agent 的 credit assignment 更难？', a: '轨迹长、工具结果随机、动作空间大；最终成败可能由第 3 步的一个错误参数导致，只看结果无法定位。' },
      { q: 'RLVR 适合什么任务？', a: '有确定判分器的任务：数学、代码单测、SQL 执行、工具调用结果校验；开放写作仍需奖励模型或人工。' },
      { q: '怎么防奖励黑客？', a: 'held-out 测试、规则与人工抽检、限制工具权限、监控“异常高通过率”的样本。' },
    ],
    compare: {
      title: 'Agent 训练方法',
      cols: ['方法', '信号', '成本', '适合'],
      rows: [
        ['SFT 轨迹', '示范', '低', '教格式'],
        ['拒绝采样', '通过/失败', '中', '有验证器'],
        ['PRM + RL', '步级奖励', '高', '多步推理'],
        ['RLVR', '规则/单测', '中', '数学/代码/工具'],
      ],
    },
    calc: {
      q: '每题采样 8 条、每题 2k token，1 万题一轮要多少 token？',
      formula: `8 × 2,000 × 10,000 = 1.6e8 条轨迹生成 token
= 1.6 亿 output token/轮（不含各条轨迹的 prompt 输入）
若按示例输出价 $2/M ≈ $320/轮
实际账单 = 输入 + 输出 + 验证器 + 训练`,
      answer: 'rollout 生成主要按输出 token 计费，不能套输入单价；先把验证器与过滤做对，再谈 RL。',
    },
  },

  {
    id: 'graphrag',
    track: 'C',
    num: 'C19',
    title: 'GraphRAG：当向量检索不够用',
    kicker: '2024–2026 · graph & multimodal RAG',
    sub: '从“找相似片段”到“找关系与全局”',
    scene: 'graphrag',
    status: 'ready',
    intuition:
      '向量 RAG 擅长“这段话和问题像”，不擅长<em>跨文档关系</em>与<em>全局总结</em>。GraphRAG 先把实体/关系抽成图，再在图上做局部或社区级检索。',
    numbers: [
      { v: '实体+关系', l: '图的基本单元' },
      { v: '社区层级', l: 'Leiden 分层' },
      { v: 'local/global', l: '两种查询' },
      { v: '多模态', l: '图/表/OCR' },
    ],
    mechanism: [
      '建图：从文档抽实体与关系（LLM 抽取 + 规则校验），实体做消歧，边带来源与置信度。',
      '社区：用 Leiden 做分层社区发现，给每个社区生成摘要；全局问题先读社区摘要，再下钻。',
      'Local search：从问题里的实体出发，沿 1–2 跳邻居取子图 + 原文片段，适合“谁和谁什么关系”。',
      'Global search：用社区摘要做 map-reduce 汇总，适合“这批文档的主要风险是什么”这类全局问题。',
      '多模态 RAG：表格按行列切块、图片用 VLM 转描述或直接多模态 embedding；引用要回到原图/原表。',
      '代价：建图与摘要贵、更新难；不是所有场景都值得，先问“问题是否跨文档/要全局”。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 做尽调/风控/代码库问答时，关系比相似度重要；GraphRAG 让“实体—关系—社区”成为可检索对象。',
    },
    code: {
      label: '建图与两种查询',
      src: `entities, relations = llm_extract(docs)
G = build_graph(entities, relations)      # 节点/边 + 来源
communities = leiden(G, resolution=1.0)  # 分层社区
summaries = {c: llm_summarize(c) for c in communities}

# local: 从问题实体出发取 2-hop 子图
sub = nx.ego_graph(G, seed_entity, radius=2)
# global: map-reduce over community summaries`,
    },
    papers: [
      { t: 'From Local to Global: A Graph RAG Approach to Query-Focused Summarization', y: 2024, url: 'https://arxiv.org/abs/2404.16130' },
      { t: 'RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval', y: 2024, url: 'https://arxiv.org/abs/2401.18059' },
    ],
    quiz: [
      {
        q: '什么类型的问题最适合 GraphRAG？',
        options: ['单段事实问答', '跨文档实体关系与全局总结', '简单翻译', '代码补全'],
        answer: 1,
        why: '向量检索擅长相似片段；关系型/全局型问题需要实体图与社区摘要。',
      },
    ],
    deep: [
      { q: 'GraphRAG 什么时候不值得？', a: '问题集中在单文档、实体少、更新频繁时；建图与摘要成本高，维护也贵。' },
      { q: '实体消歧怎么做？', a: '别名表 + embedding 聚类 + LLM 判定；同名不同实体要拆开，否则图会“串味”。' },
      { q: '多模态 RAG 怎么切？', a: '表格按行/列切并保留表头；图片用 VLM 生成描述 + 原图引用；检索时文本与图像向量分别召回再融合。' },
    ],
    compare: {
      title: 'RAG 形态对比',
      cols: ['形态', '强项', '弱项', '适合'],
      rows: [
        ['向量 RAG', '相似片段、便宜', '关系/全局弱', 'FAQ/文档问答'],
        ['GraphRAG', '关系、全局', '建图贵、更新难', '尽调/风控'],
        ['多模态 RAG', '图/表', '解析复杂', '财报/论文'],
        ['Agentic RAG', '多步检索', '延迟高', '复杂问题'],
      ],
    },
    calc: {
      q: '100 万文档建图，实体抽取按每篇 2k token 算，成本多少？',
      formula: `1e6 × 2,000 = 2e9 token
按 $0.5/M ≈ $1,000
再加社区摘要（约 10% 文档量）≈ $100
一次全量建图 ≈ $1,100`,
      answer: '建图是一次性大成本；更新要增量，否则每次全量重建不现实。',
    },
  },

  {
    id: 'deploy',
    track: 'C',
    num: 'C26',
    title: '部署与灰度：K8s、探针与回滚',
    kicker: '2024–2026 · deployment',
    sub: '上线不是 docker run',
    scene: 'deploy',
    status: 'ready',
    intuition:
      '模型/agent 上线要控三件事：<em>流量怎么切、健康怎么判、出错怎么退</em>。滚动更新、探针、灰度与回滚，是生产的基本盘。',
    numbers: [
      { v: '5%→50%', l: '灰度分批' },
      { v: 'readiness', l: '就绪探针' },
      { v: 'P99', l: '延迟门槛' },
      { v: '1 键', l: '回滚' },
    ],
    mechanism: [
      '容器化：镜像固定依赖与模型版本；配置走环境变量/ConfigMap，密钥走 Secret。',
      '探针：liveness 判死（重启）、readiness 判就绪（摘流量）；模型加载慢，startupProbe 要给足时间。',
      '滚动更新：maxSurge/maxUnavailable 控制节奏；新 Pod readiness 通过才接流量。',
      '灰度：按 5%→25%→50%→100% 放量，每档看错误率/P99/业务指标，设自动回滚阈值。',
      '回滚：镜像与配置都要版本化；回滚要先于修复，别在生产上“边改边修”。',
      '容量：HPA 按 CPU/队列长度扩；模型服务要按并发与 token/s 扩，不是只看 CPU。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 版本包含 prompt、工具 schema、模型三部分，任何一项变更都要灰度；prompt 回滚比代码回滚更常见。',
    },
    code: {
      label: 'K8s 探针与灰度',
      src: `readinessProbe:
  httpGet: {path: /healthz, port: 8000}
  initialDelaySeconds: 20
livenessProbe:
  httpGet: {path: /livez, port: 8000}
startupProbe:
  failureThreshold: 30
# 灰度：两个 Deployment + Gateway / Ingress / 服务网格配置 5/95 权重
# 普通 Service 不提供精确的 5/95 权重路由
# 指标超阈值 -> 切回旧版本；镜像回滚可用 kubectl rollout undo`,
    },
    papers: [
      { t: 'Google SRE Workbook: Canarying Releases', y: 2018, url: 'https://sre.google/workbook/canarying-releases/' },
    ],
    quiz: [
      {
        q: 'readiness 和 liveness 的区别？',
        options: ['没有区别', 'readiness 决定是否接流量，liveness 决定是否重启', 'liveness 更快', 'readiness 只管 CPU'],
        answer: 1,
        why: 'readiness 失败会摘流量但不重启；liveness 失败会重启容器。',
      },
    ],
    deep: [
      { q: '模型加载慢，探针怎么配？', a: '用 startupProbe 给足启动时间（如 5 分钟），readiness 在模型 warmup 后才通过；否则会被误杀。' },
      { q: '灰度看哪些指标？', a: '错误率、P99、超时率、token/s、业务转化；每档设阈值与观察窗口，异常自动回滚。' },
      { q: 'prompt 变更怎么发布？', a: 'prompt 当配置版本化，走同一套灰度；保留上一版可一键切回。' },
    ],
    compare: {
      title: '发布策略',
      cols: ['策略', '风险', '回滚', '适合'],
      rows: [
        ['滚动更新', '中', '快', '无状态服务'],
        ['蓝绿', '低', '最快', '大版本'],
        ['灰度/金丝雀', '最低', '快', '模型/prompt'],
        ['A/B', '低', '中', '效果对比'],
      ],
    },
    calc: {
      q: '单实例 8 并发、峰值 100 并发，滚动更新时 maxUnavailable=25%，最少几个实例？',
      formula: `需要实例 = ceil(100 / 8) = 13
maxUnavailable 25% → 更新时至少 10 个可用
13 个实例可承受 10 个在线（并发 80）
→ 峰值会过载，需 17 个实例或调低 maxUnavailable`,
      answer: '滚动更新要按“更新期间的最小容量”算实例，不是按稳态。',
    },
  },
];
