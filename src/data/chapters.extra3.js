/** 面试补强：评测统计、长任务队列、多智能体辩论 */

export const EXTRA3_CHAPTERS = [
  {
    id: 'evalstats',
    track: 'C',
    num: 'C26',
    title: '评测统计：分数差多少才算真差',
    kicker: '2024–2026 · eval statistics',
    sub: '置信区间、显著性、样本量与 A/B',
    scene: 'evalstats',
    status: 'ready',
    intuition:
      '两个模型 72% vs 75%，未必有差别：<em>样本越少，置信区间越宽</em>。评测的第一课不是跑分，而是判断“这个差是不是噪声”。',
    numbers: [
      { v: '±1.96σ', l: '95% 置信区间' },
      { v: 'n≥384', l: '±5% 误差所需样本' },
      { v: 'p<0.05', l: '常用显著性阈值' },
      { v: '50–200', l: '自建集起步规模' },
    ],
    mechanism: [
      '比例指标的置信区间：p ± 1.96·√(p(1−p)/n)；n=100 时 ±9%，n=1000 时 ±3%。',
      '显著性检验：两比例 z 检验或 bootstrap；只看“分数高”不看区间，等于把噪声当提升。',
      '样本量：想检测 +3% 的提升，每组至少要几百到几千条，取决于基线比例与检验功效。',
      '在线 A/B：分流要随机、指标要预先定义、跑够时长；不能中途看到显著就停（peeking problem）。先查 SRM（分流比例是否偏），再用 CUPED 借实验前指标降方差。',
      'LLM-as-judge：评委有位置/长度偏好，要先做校准（与人工一致率），再用于大规模评测。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 评测的方差更大（轨迹长、工具随机），单次跑分不可信；应在同一批 case 上重复运行，按 case 做配对比较或 bootstrap，报告置信区间与失败分布。三次只能作为粗略调试，不能默认支撑稳定的统计结论。',
    },
    code: {
      label: '两比例检验',
      src: `p1, n1 = 0.72, 500
p2, n2 = 0.75, 500
p = (p1*n1 + p2*n2) / (n1 + n2)
se = sqrt(p*(1-p)*(1/n1 + 1/n2))
z = (p2 - p1) / se
p_value = 2 * (1 - norm.cdf(abs(z)))
# p_value < 0.05 才说"显著"`,
    },
    papers: [
      { t: 'Statistical Significance in NLP Evaluation', y: 2020, url: 'https://arxiv.org/abs/2004.06524' },
      { t: 'Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena', y: 2023, url: 'https://arxiv.org/abs/2306.05685' },
    ],
    quiz: [
      {
        q: '100 条样本、准确率 72%，95% 置信区间大约多少？',
        options: ['±1%', '±3%', '±9%', '±20%'],
        answer: 2,
        why: '1.96·√(0.72×0.28/100) ≈ 8.8%，所以 ±9%；样本少时分数差几个点很可能是噪声。',
      },
    ],
    deep: [
      { q: '为什么不能“看到显著就停”？', a: '反复检验会放大假阳性（peeking problem）；要预先定样本量与时长，或用序贯检验校正。' },
      { q: 'bootstrap 怎么用？', a: '对评测样本有放回重采样 1000 次，算指标分布，取 2.5%/97.5% 分位为置信区间；不依赖正态假设。' },
      { q: 'judge 校准怎么做？', a: '抽 100–200 条人工标注，算 judge 与人的一致率（Cohen’s kappa）；一致率低就先修 prompt/换评委，别直接大规模用。' },
    ],
    compare: {
      title: '评测方法怎么选',
      cols: ['方法', '优点', '缺点', '场景'],
      rows: [
        ['离线集', '便宜、可复现', '会饱和/污染', '回归测试'],
        ['LLM-judge', '可扩展', '有偏、要校准', '开放生成'],
        ['人工评测', '金标准', '贵、慢', '关键版本'],
        ['在线 A/B', '真实', '周期长', '上线决策'],
      ],
    },
    calc: {
      q: '想检测 72%→75% 的差异（α=0.05, 功效 80%），每组要多少样本？',
      formula: `n ≈ 2 × (1.96 + 0.84)² × p(1−p) / Δ²
p ≈ 0.735, Δ = 0.03
n ≈ 2 × 7.84 × 0.195 / 0.0009
≈ 3,400 / 组`,
      answer: '3 个点的提升要每组三千多条；几十条的“提升”没有统计意义。',
    },
  },

  {
    id: 'tasks',
    track: 'C',
    num: 'C24',
    title: '长任务与队列：超时、重试与死信',
    kicker: '2024–2026 · async tasks',
    sub: 'agent 不是请求，是长任务',
    scene: 'tasks',
    status: 'ready',
    intuition:
      'agent 一次任务可能跑几分钟：<em>不能占着 HTTP 连接</em>。要入队、给超时、失败重试、超过上限进死信，再把结果推回客户端。',
    numbers: [
      { v: '30min', l: '任务 TTL' },
      { v: '3 次', l: '最大重试' },
      { v: '指数退避', l: '1s→2s→4s' },
      { v: '死信队列', l: '人工兜底' },
    ],
    mechanism: [
      '提交：接口只做入队，返回 task_id；客户端轮询或 SSE/WebSocket 拿进度，不阻塞连接。',
      '执行：worker 拉任务、跑 agent 循环；心跳续租，防止 worker 挂了任务永远“运行中”。',
      '检查点：按已完成步骤持久化状态、产物引用、工具版本、幂等键与副作用台账；恢复时先对账实际副作用，再从最近有效点继续，不是整条任务盲跑。',
      '补偿：Saga 式补偿是新的业务动作，不等于撤销历史；退款、取消预留等补偿也要幂等、可重试、可审计，失败仍需人工兜底。',
      '超时：单步超时 + 整任务超时；超时先取消子调用，再决定重试还是失败。',
      '重试：只重试可恢复错误（429/5xx/超时）；指数退避 + 抖动；写操作必须幂等。',
      '死信：超过最大重试进 DLQ，告警 + 人工处理；人工重放前也要先对账，不能批量重复产生副作用。',
      '控制流外化：把「循环 / 分支 / 暂停」建模成节点与条件边，检查点与中断就变成运行时能力，而不是每个项目各写一遍的胶水（见编排运行时一章）。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的工具调用是副作用源：恢复的关键不是记住“执行到哪一行”，而是知道哪些业务动作已生效、哪些仍不确定，并能续跑或补偿。',
    },
    code: {
      label: '检查点 + 副作用对账 + 补偿（伪代码）',
      src: `for step in plan:
    cp = checkpoints.get(task.id, step.id)
    if cp?.committed: continue
    # 上次可能在“已执行、未记结果”时崩溃，先按幂等键查真实状态
    actual = reconcile(step, cp?.idempotency_key)
    if actual.unknown: return needs_human(task.id, step.id)
    result = actual.result or execute_step(step, idempotency_key=new_key(step))
    atomically_commit(checkpoint=result, side_effect=result.ledger_entry)
except Retryable:
    queue.retry(task, backoff=with_jitter(2**task.retry))
# 无法续跑时执行独立补偿工作流；补偿失败也进告警与人工队列`,
    },
    papers: [
      { t: 'Google SRE: Handling Overload', y: 2016, url: 'https://sre.google/sre-book/handling-overload/' },
    ],
    quiz: [
      {
        q: '长任务为什么要入队而不是直接返回？',
        options: ['省钱', '避免占住连接、支持重试与水平扩展', '提高模型质量', '减少 token'],
        answer: 1,
        why: '长任务直接跑会占连接、超时、无法重试；入队后可以异步执行、重试、扩 worker、查状态。',
      },
      {
        q: 'worker 在“退款已执行、检查点尚未写入”时崩溃，恢复后第一步是什么？',
        options: ['立刻重新退款', '按幂等键对账下游真实状态，确认后再更新检查点或补偿', '删除任务', '从第一个步骤全部重跑'],
        answer: 1,
        why: '故障窗口里副作用可能已经生效；必须先对账，否则重试会重复退款。只有确认未执行时才可安全续跑。',
      },
    ],
    deep: [
      { q: '心跳和租约解决什么？', a: 'worker 崩溃时任务会永远“运行中”；租约到期后任务被重新投递，避免丢任务或重复执行（配合幂等）。' },
      { q: '重试为什么必须配幂等？', a: '超时可能是“已执行但响应丢了”；不幂等就会重复下单/重复扣款。' },
      { q: '死信队列之后做什么？', a: '告警并按幂等键、副作用台账和下游状态先对账；修复后选择续跑或补偿。不能未经对账就批量重放写操作，同时要统计死信原因，反推模型、工具或恢复流程的问题。' },
    ],
    compare: {
      title: '同步 / 异步 / 流式',
      cols: ['模式', '延迟', '复杂度', '适合'],
      rows: [
        ['同步 HTTP', '低', '低', '短任务'],
        ['异步任务', '中', '中', '分钟级'],
        ['SSE 流式', '首字低', '中', '对话'],
        ['WebSocket', '低', '高', '双向交互'],
      ],
    },
    calc: {
      q: '单任务平均 3 分钟、峰值 50 并发，需要多少 worker？',
      formula: `并发 = QPS × 时长
若峰值 1 任务/秒 × 180s = 180 并发
单 worker 跑 4 并发 → 45 个 worker
留 1.5 倍余量 → 68 个`,
      answer: '先用 Little 定律由到达率 × 平均时长得到并发，再除以单 worker 并发数并留余量；不能只看 QPS，也不能漏掉单 worker 并发能力。',
    },
  },

  {
    id: 'debate',
    track: 'C',
    num: 'C13',
    title: '辩论与仲裁：多智能体意见不一致怎么办',
    kicker: '2023–2026 · multi-agent debate',
    sub: '分工之后，下一步是冲突',
    scene: 'debate',
    status: 'ready',
    intuition:
      '多 agent 不是“各干各的”就完了：同一个问题会有不同结论。<em>辩论</em>让它们互相质疑，<em>仲裁</em>给一个可执行的裁决，否则永远收不了口。',
    numbers: [
      { v: '2–3 轮', l: '常见辩论轮数' },
      { v: '3 角色', l: '正方/反方/裁判' },
      { v: '1 票', l: '裁判终裁' },
      { v: '7×', l: '本章两轮示例成本' },
    ],
    mechanism: [
      '角色：正方给方案、反方找漏洞、裁判按预设标准打分；角色 prompt 必须互斥，否则会互相附和。',
      '轮次：每轮只允许“回应对方最强论点”，不允许重复；2–3 轮后强制收敛。',
      '仲裁：裁判要有明确 rubric（正确性/成本/风险），输出“采纳谁 + 理由 + 未解决项”。',
      '无裁判时：投票或置信度加权，但容易出现“都同意但都错”；关键任务必须有终裁。',
      '终止：轮数上限、观点收敛（相似度）、或裁判判定；没有终止条件的辩论会烧钱。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '多 agent 写代码/审方案时，辩论可能抓出单 agent 的盲点；但 token 成本随角色数、轮数与裁判调用倍增。本章两轮三角色示例约为单 agent 的 7 倍，应先证明收益，再用于高价值决策。',
    },
    code: {
      label: '两轮辩论 + 裁判',
      src: `for r in range(2):
    pro = pro_agent.argue(topic, rebut=con.last)
    con = con_agent.argue(topic, rebut=pro.last)
verdict = judge.score([pro, con], rubric=["correct", "cost", "risk"])
return verdict.winner, verdict.reason`,
    },
    papers: [
      { t: 'Improving Factuality and Reasoning via Multiagent Debate', y: 2023, url: 'https://arxiv.org/abs/2305.14325' },
      { t: 'ChatEval: Towards Better LLM-based Evaluators through Multi-Agent Debate', y: 2023, url: 'https://arxiv.org/abs/2308.07201' },
    ],
    quiz: [
      {
        q: '多智能体辩论最需要预设什么？',
        options: ['更多 agent', '终止条件与仲裁标准', '更长的 prompt', '更高的温度'],
        answer: 1,
        why: '没有终止条件和裁决标准，agent 会互相附和或无限争论；轮数上限 + rubric 才能收敛。',
      },
    ],
    deep: [
      { q: '辩论为什么会“互相附和”？', a: '模型倾向与上下文一致；角色 prompt 不互斥、或裁判过早表态，都会让后发言者迎合前者。' },
      { q: '裁判怎么避免偏见？', a: '盲评（不看是谁说的）、随机顺序、rubric 打分而不是“选一个”；关键任务再加人工抽检。' },
      { q: '什么时候不该辩论？', a: '事实型问题（查一下就知道）、低风险任务、成本敏感场景；辩论适合开放方案与高风险决策。' },
    ],
    compare: {
      title: '冲突解决方式',
      cols: ['方式', '成本', '效果', '风险'],
      rows: [
        ['投票', '低', '中', '一起错'],
        ['置信度加权', '低', '中', '过度自信'],
        ['辩论 + 裁判', '高', '高', '裁判偏见'],
        ['人工仲裁', '最高', '最高', '慢'],
      ],
    },
    calc: {
      q: '3 个 agent、2 轮辩论、每次 2k token，成本是单 agent 的几倍？',
      formula: `单 agent：1 次 × 2k = 2k
辩论：3 agent × 2 轮 × 2k = 12k
裁判：1 × 2k = 2k
合计 14k → 7 倍`,
      answer: '辩论的成本是单 agent 的 5–8 倍；只在高风险决策上用。',
    },
  },
];
