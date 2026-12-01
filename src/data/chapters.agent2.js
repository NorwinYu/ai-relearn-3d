/** Track C 第二批：范式、CUA、沙箱、协议、HITL、基准 */

export const AGENT_CHAPTERS_2 = [
  /* ------------------------------------------------------------------ C16 */
  {
    id: 'patterns',
    track: 'C',
    num: 'C16',
    title: 'Agent 不止 RAG：六种结构',
    kicker: '2023–2025 · workflow vs agent',
    sub: '先选结构，再选模型',
    scene: 'patterns',
    status: 'ready',
    intuition:
      'agent 不是只有「RAG + 聊天」。工程上先选<em>结构</em>：固定流水线、路由、并行、编排、评估循环，还是让模型自己决定下一步。结构决定可控性、成本和上限。',
    numbers: [
      { v: '6', l: '常见结构' },
      { v: '3–7', l: '单条链的步骤' },
      { v: 'workflow', l: '可预测、好调试' },
      { v: 'agent', l: '灵活、难调试' },
    ],
    mechanism: [
      'Chaining：步骤固定、每步可验证；最可控，适合报告流水线、ETL。',
      'Routing：先分类再分流；分类器的混淆矩阵决定上限。',
      'Parallel：互不依赖的分支并行，聚合去重或投票；省延迟不省 token。',
      'Orchestrator-Workers：动态拆解给多个 worker；worker 不共享上下文，交接要写清。',
      'Evaluator-Optimizer：生成—评估循环，直到达标；必须有次数上限。',
      'ReAct：由模型自己决定下一步；最灵活，也最需要终止条件与预算。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '绝大多数「agent 项目」其实用 workflow 就能做完，而且更稳。只有当路径无法预先枚举时，才需要 ReAct 这种自主循环——RAG 只是取知识的一种手段，不是 agent 的全部。',
    },
    code: {
      label: '先问三个问题再选结构',
      src: `if 步骤固定 and 每步可验证:      use chaining
elif 任务类型可提前判断:          use routing
elif 子任务互不依赖:              use parallel
elif 子任务数量要运行时决定:      use orchestrator
elif 有明确好坏标准:              use evaluator_optimizer
else:                             use react_loop  # 最后才选
# 不是越自主越好：自主 = 不可预测的步数与成本`,
    },
    papers: [
      { t: 'Building Effective Agents (Anthropic)', y: 2024, url: 'https://www.anthropic.com/research/building-effective-agents' },
      { t: 'ReAct: Synergizing Reasoning and Acting in Language Models', y: 2022, url: 'https://arxiv.org/abs/2210.03629' },
    ],
    quiz: [
      {
        q: '什么情况下应该优先用固定 workflow 而不是自主 agent？',
        options: ['任务越复杂越好', '步骤可以预先枚举且每步可验证', '模型不够强', '想省 prompt'],
        answer: 1,
        why: '可枚举的流程用 workflow 更稳、更便宜、更好调试；自主循环的代价是不可预测的步数与失败模式。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C17 */
  {
    id: 'cua',
    track: 'C',
    num: 'C17',
    title: '浏览器与计算机使用 agent',
    kicker: '2023–2025 · computer use',
    sub: '把网页变成观察 + 动作的循环',
    scene: 'cua',
    status: 'ready',
    intuition:
      'CUA 把屏幕变成<em>动作空间</em>：观察（截图或无障碍树）+ 动作（click / type / scroll）+ 结果验证。它是最通用的接口，也是最贵、最脆的接口。',
    numbers: [
      { v: '10–30', l: '典型步数' },
      { v: '1–2k', l: '每步截图 token' },
      { v: '4', l: '基本动作' },
      { v: '2023/2024', l: 'WebArena / OSWorld' },
    ],
    mechanism: [
      '观察表示：截图带坐标（通用但贵），无障碍树/DOM（省 token、依赖可访问性）。',
      'Grounding：把「搜索框」映射到坐标或元素 id；定位错一步，后面全错。',
      '动作空间：click / type / scroll / read；小动作便于定位失败，但提交订单、发邮件等副作用不能靠浏览器后退来回滚。',
      '验证与恢复：每步后检查页面状态；失败要能刷新、后退、重试，而不是一直点。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '能用 API 就别用浏览器。浏览器 agent 适合「没有 API 的长尾系统」；生产上要配超时、截图压缩、动作白名单和人工接管。坐标换算、grounding 与长任务恢复的工程细节见 <b>C40 / C41</b>。',
    },
    code: {
      label: '一个最小的 CUA 循环',
      src: `obs = screenshot()                      # 或 accessibility_tree()
for step in range(MAX_STEPS):
    action = llm(obs, goal, tools=["click","type","scroll"])
    if action.type == "done":
        break
    obs = execute(action)                 # 返回新截图 + 页面状态
    if not ok(obs):
        obs = recover(obs)                # 后退 / 刷新 / 重试
# 每一步都要记：动作、截图、耗时、token`,
    },
    papers: [
      { t: 'WebArena: A Realistic Web Environment for Building Autonomous Agents', y: 2023, url: 'https://arxiv.org/abs/2307.13854' },
      { t: 'OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks', y: 2024, url: 'https://arxiv.org/abs/2404.07972' },
    ],
    quiz: [
      {
        q: '浏览器 agent 里「无障碍树」相对截图的优势是？',
        options: ['更准的视觉定位', '省 token 且元素带语义角色，但依赖页面可访问性', '不需要模型', '不会被注入'],
        answer: 1,
        why: 'DOM/无障碍树把元素变成结构化文本，省掉大量视觉 token；但页面没做好可访问性时信息会缺失。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C18 */
  {
    id: 'sandbox',
    track: 'C',
    num: 'C18',
    title: '代码执行沙箱：能力与攻击面',
    kicker: '2023–2025 · sandbox',
    sub: '让模型写代码，是放大器也是风险',
    scene: 'sandbox',
    status: 'ready',
    intuition:
      '让模型写代码并执行，是 agent 最强的能力之一，也是最大的<em>攻击面</em>。沙箱要解决的不是「跑不跑得起来」，而是「跑坏了能不能限制住」。',
    numbers: [
      { v: '1 核', l: 'CPU 限制' },
      { v: '512M', l: '内存限制' },
      { v: '30s', l: '超时' },
      { v: '默认断网', l: '网络隔离' },
    ],
    mechanism: [
      '静态检查：危险 import、路径穿越、无限循环；能拦的先拦。',
      '容器隔离：独立文件系统、非 root、只读根目录；gVisor/Firecracker 进一步隔离内核。',
      '资源限制：CPU、内存、超时、进程数；防止一个脚本拖垮宿主机。',
      '产物与回放：文件落到独立目录，结果只回摘要；保留代码与输出便于复现。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '代码解释器是 agent 的「手」。它必须可审计（谁生成的、跑了什么）、可回滚（产物隔离）、可限额（预算与超时），否则一次注入就能读密钥、扫内网。',
    },
    code: {
      label: '一次受限执行',
      src: `docker run --rm \\
  --network none \\
  --cpus 1 --memory 512m \\
  --read-only --tmpfs /tmp:size=64m \\
  --pids-limit 128 \\
  --user 1000:1000 --cap-drop ALL \\
  -v /work/main.py:/work/main.py:ro \\
  -v /work/out:/out:rw \\
  python:3.12 python /work/main.py
# 产物在 /work/out；网络默认关闭
# docker run 没有 --timeout：由宿主运行时在 30s 后终止容器`,
    },
    papers: [
      { t: 'gVisor: Container Security', y: 2018, url: 'https://gvisor.dev/docs/' },
      { t: 'Firecracker: Lightweight Virtualization for Serverless', y: 2020, url: 'https://firecracker-microvm.github.io/' },
    ],
    quiz: [
      {
        q: '代码沙箱里「默认断网」主要防什么？',
        options: ['提高速度', '防止被注入的代码把数据外传或扫描内网', '省内存', '避免依赖冲突'],
        answer: 1,
        why: '出网是数据外泄与横向移动的主要通道；默认关闭，需要时按域名白名单临时开放。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C19 */
  {
    id: 'protocols',
    track: 'C',
    num: 'C19',
    title: '协议层：function calling / MCP / A2A',
    kicker: '2023–2026 · protocols',
    sub: '能力接入的三层插头',
    scene: 'protocols',
    status: 'ready',
    intuition:
      '协议是「能力接入」的标准插头：<em>function calling</em> 解决模型怎么表达调用，<em>MCP</em> 解决工具怎么复用，<em>A2A</em> 解决 agent 之间怎么协作。',
    numbers: [
      { v: '2023', l: 'function calling' },
      { v: '2024', l: 'MCP' },
      { v: '2026', l: 'A2A v1.0' },
      { v: '3 种', l: 'A2A 绑定' },
    ],
    mechanism: [
      'function calling：模型输出结构化调用意图，运行时执行；最底层，所有框架都建在它上面。',
      'MCP：Client ↔ Server，暴露 Tools（函数）、Resources（数据）、Prompts（模板）；stdio 或 Streamable HTTP；远程鉴权、Origin 校验与多租户隔离由宿主实现。',
      'A2A 的对象模型（v1.0）：Agent Card（能力 / 端点 / 鉴权 / 版本）、Task（状态机）、Message（多轮输入）、Artifact（产物）；一个 taskId 串起整次委派。',
      'A2A 的状态机：submitted → working → input-required / auth-required → completed / failed / canceled；中断态不是失败，补充输入或授权后回到 working。',
      '传输与绑定：JSON-RPC / gRPC / REST 三种绑定；长任务用 SSE（SendStreamingMessage / SubscribeToTask）或 webhook push，断线用 GetTask 续传，不要重发「新建任务」。',
      '发现与信任：/.well-known/agent-card.json；v1.0 支持签名 card，跨组织先验签、再按 securitySchemes 走 OAuth2/JWT；配额、审计与来源校验不能省。',
      '选型：function calling → MCP → A2A 逐层升级；能用 API/工具解决，就不要为了「多 agent」而上 A2A。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '自建工具先用 function calling 跑通；要跨项目复用就上 MCP；要多个 agent 分工再上 A2A。协议选错，后面全是胶水代码。',
    },
    code: {
      label: 'A2A v1.0：一次任务（SendMessage → 中断 → 续传）',
      src: `card = http_get("https://peer/.well-known/agent-card.json")
verify_signature(card)                       # v1.0 支持签名 card
assert "billing" in [s["id"] for s in card["skills"]]

# JSON-RPC 绑定；gRPC / REST 是同一套数据模型的其它绑定
task = client.send_message(
    url=card["url"], task_id="t-1",
    message={"role": "user", "parts": [{"text": "退订 4 月账单"}]},
)

while task.state not in {"TASK_STATE_COMPLETED", "TASK_STATE_FAILED"}:
    if task.state == "TASK_STATE_INPUT_REQUIRED":
        task = client.send_message(task_id="t-1",
                 message={"role": "user", "parts": [{"text": "尾号 1234"}]})
    elif task.state == "TASK_STATE_AUTH_REQUIRED":
        task = client.send_message(task_id="t-1", auth=grant_oauth(task.auth))
    else:
        task = client.get_task("t-1")         # 或 subscribe_to_task 走 SSE

artifact = task.artifacts[0]                 # 产物单独传，不是聊天文本`,
    },
    papers: [
      { t: 'Model Context Protocol Specification', y: 2024, url: 'https://modelcontextprotocol.io' },
      { t: 'Agent2Agent (A2A) Protocol', y: 2025, url: 'https://a2a-protocol.org' },
    ],
    quiz: [
      {
        q: 'MCP 的 Server 暴露的三类能力是？',
        options: ['Tools / Resources / Prompts', 'Model / Data / UI', 'Input / Output / Logs', 'Agents / Tasks / Queues'],
        answer: 0,
        why: 'Tools 是可调用函数，Resources 是可读数据，Prompts 是可复用模板；三者覆盖了「做、读、说」三种接入。',
      },
      {
        q: 'A2A 里 task 处于 auth-required，正确的处理是？',
        options: ['当作失败重试', '把它当终态关闭任务', '按 card 的 securitySchemes 拿授权，再用同一 taskId 续传', '新建一个 taskId 重发'],
        answer: 2,
        why: 'auth-required 是中断态不是失败：补齐授权后回到 working；重开 taskId 会丢上下文，也破坏幂等。',
      },
      {
        q: 'A2A 长任务断线后，推荐怎么续传？',
        options: ['重发 SendMessage 新建任务', '用 GetTask / SubscribeToTask 按 taskId 续传', '让用户重新下单', '换一个 agent'],
        answer: 1,
        why: 'taskId 是整个任务的主键；GetTask 拉当前状态、SubscribeToTask 走 SSE 续流，都不应该新建任务。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C20 */
  {
    id: 'hitl',
    track: 'C',
    num: 'C20',
    title: '人机协同：审批、审计与产品化',
    kicker: '2023–2025 · human in the loop',
    sub: '不是所有动作都能自动执行',
    scene: 'hitl',
    status: 'ready',
    intuition:
      '生产里的 agent 不是「全自动」，而是<em>按风险分级</em>：低风险自动执行，高风险让人确认，所有动作留审计。人只处理需要判断的那部分。',
    numbers: [
      { v: '阈值', l: '风险分级' },
      { v: '45s', l: '本章审批等待示例' },
      { v: '100%', l: '高危动作留痕目标' },
      { v: '可回滚', l: '设计目标' },
      { v: '哈希+版本+TTL', l: '审批绑定' },
    ],
    mechanism: [
      '风险分级：按动作类型（读/写/转账/删除）与影响范围打分；规则 + 分类器结合。',
      '审批体验：一次只问一个决定，给出「为什么」「影响谁」「能不能撤销」；支持批量与超时默认拒绝。',
      '审批绑定：审批对象不是一句「允许退款」，而是规范化动作的哈希 + 资源版本 + 有效期；执行前重新校验，参数变化、资源更新或超时都必须重新审批，堵住 TOCTOU。',
      '审计：记录动作快照、策略版本、审批人、审批时间、执行时校验结果与最终副作用；出问题能回溯到具体一步。',
      '产品化：流式输出、超时与取消、多租户与配额、失败降级——这些决定 agent 能不能上线。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '审批不是一次永久授权，而是对一个不可变动作快照的限时授权。阈值决定人看多少动作，绑定与执行时复核决定这次同意是否仍然有效。',
    },
    code: {
      label: '绑定动作快照的审批门（伪代码）',
      src: `snapshot = seal(action)  # canonical_hash + resource_version + expires_at
risk, reason = score_with_reason(snapshot)
if risk >= THRESHOLD:
    decision = ask_human(snapshot, why=reason, undo=can_undo(snapshot))
    if decision.status != "approve":
        audit.log(action=snapshot, approver=decision.by, result=decision.status)
        return "cancelled"
else:
    decision = Decision(status="approve", by="policy:auto")
# 执行端重新算哈希、检查资源版本和 TTL；不一致则拒绝，而非沿用旧审批
result = execute(snapshot, expected_hash=snapshot.hash,
                 expected_version=snapshot.resource_version,
                 idempotency_key=snapshot.key)
audit.log(action=snapshot, approver=decision.by, result=result)`,
    },
    papers: [
      { t: 'Building Effective Agents (human-in-the-loop 部分)', y: 2024, url: 'https://www.anthropic.com/research/building-effective-agents' },
    ],
    deep: [
      {
        q: '什么是审批 TOCTOU，为什么“用户点过同意”还不够？',
        a: 'TOCTOU（time-of-check to time-of-use）指审批时的动作与执行时的动作已经不同。例如审批的是向 A 退款 100 元，等待期间 agent 把收款人改成 B，或订单版本已更新。仅保存 approved=true 会错误放行；必须把审批绑定到规范化动作哈希、资源版本和 TTL，并由执行端原子复核。',
      },
      {
        q: '动作哈希应该包含哪些字段？',
        a: '至少包含工具与版本、规范化参数、目标资源及版本、租户/主体、策略版本和过期时间。规范化要处理键顺序、数字与单位，否则语义相同的 JSON 会得到不同哈希。不要把审批人备注或展示文案混入动作身份，也不要省略会改变副作用的字段。',
      },
      {
        q: '批量审批为什么容易越权？',
        a: '“批准全部”会掩盖动作之间的金额、对象与风险差异，后续新增动作还可能混入原批次。批量审批只能作用于固定动作清单及其哈希集合，任何新增或修改都要重新审批；高风险不可逆动作仍应逐项确认。',
      },
    ],
    compare: {
      title: '审批授权粒度怎么选',
      cols: ['粒度', '绑定对象', '主要风险', '适用'],
      rows: [
        ['单动作', '动作哈希 + 资源版本 + TTL', '等待与人工成本', '转账、删除、外发'],
        ['固定批次', '有序动作哈希集合', '漏看差异、混入新动作', '同资源、同风险的低风险写'],
        ['会话级', '预定义权限范围', '范围过宽、TOCTOU', '只读探索；高危动作仍需单批审批'],
      ],
    },
    quiz: [
      {
        q: '审批阈值调低，最直接的影响是？',
        options: ['更安全但更慢、人工成本更高', '更快但更危险', '不影响', '只影响成本'],
        answer: 0,
        why: '阈值低 = 更多动作进入人工确认：安全性上升，但延迟与人力成本也上升；反之亦然。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C21 */
  {
    id: 'benchmarks',
    track: 'C',
    num: 'C21',
    title: 'Agent 基准：分数该怎么读',
    kicker: '2023–2025 · benchmarks',
    sub: '环境 + 任务 + 评分，缺一不可',
    scene: 'benchmarks',
    status: 'ready',
    intuition:
      '基准测的是「<em>环境 + 任务分布 + 评分器</em>」的组合，分数不能跨基准比较。读榜单先看任务像不像你的场景，再看成本与方差。',
    numbers: [
      { v: 'SWE-bench', l: '% resolved' },
      { v: 'WebArena', l: '任务成功率' },
      { v: 'GAIA', l: '准确率' },
      { v: 'τ-bench', l: 'pass^k' },
    ],
    mechanism: [
      'SWE-bench：真实 GitHub issue 修复；看 verified 子集与训练截止时间，防止见过题。',
      'WebArena：自建站点上的多步任务；页面会变，环境重置与初始状态必须固定。',
      'GAIA：需要搜索/计算/读文件的真实问题；答案抽取规则影响很大。',
      'τ-bench / OSWorld：工具对话与桌面操作；要看 pass^k 的一致性和单任务成本。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '榜单用来选型，不用来验收。验收要用你自己的 50–200 条真实任务，测成功率、平均步数、成本与失败恢复率。',
    },
    code: {
      label: '自建 agent 评测的最小骨架',
      src: `cases = load_jsonl("evals/agent_cases.jsonl")   # 真实任务
for c in cases:
    r = run_agent(c.input)
    ok = judge(r, c.expected)          # 规则 + 人工抽检
    record(ok, r.steps, r.tokens, r.cost, r.recovered)
print(f"success {mean(r.ok):.1%} · steps {mean(r.steps):.1f} · $ {sum(r.cost):.2f}")`,
    },
    papers: [
      { t: 'SWE-bench: Can Language Models Resolve Real-World GitHub Issues?', y: 2023, url: 'https://arxiv.org/abs/2310.06770' },
      { t: 'GAIA: A Benchmark for General AI Assistants', y: 2023, url: 'https://arxiv.org/abs/2311.12983' },
    ],
    quiz: [
      {
        q: '为什么不能直接用 SWE-bench 分数验收自己的 agent？',
        options: ['分数太低', '基准的环境、任务分布与评分器都和你的场景不同', '需要付费', '模型不支持'],
        answer: 1,
        why: '基准是特定环境与任务分布下的平均值；你的用户、工具、数据都不同，必须用自己的回归集验收。',
      },
    ],
  },
];
