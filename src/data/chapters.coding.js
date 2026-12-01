/**
 * C36 Coding Agent 解剖
 * 覆盖 14 个真实产品：终端 / IDE / 云端三种形态，拆同一套循环。
 */
export const CODING_CHAPTERS = [
  {
    id: 'codingagents',
    track: 'C',
    num: 'C36',
    title: 'Coding Agent 解剖：14 个产品，一套循环',
    kicker: '2025–2026 · coding agents',
    sub: '差别不在模型，在循环的六个卡点',
    scene: 'codingagents',
    status: 'ready',
    intuition:
      'Claude Code、Codex、Cursor、Devin 看起来是四个物种，拆开都是同一个循环：<em>组装上下文 → 模型决策 → 解析工具调用 → 权限判定 → 执行 → 观察/压缩</em>。产品差异集中在这六处：<em>补丁怎么写、上下文从哪来、权限谁判、命令在哪跑、历史怎么压、扩展怎么接</em>。',
    numbers: [
      { v: '14', l: '产品横评' },
      { v: '6', l: '循环卡点' },
      { v: '16k / 20k', l: 'Pi 压缩预留 / 保留' },
      { v: '3 档', l: 'Codex 沙箱' },
      { v: '16 轮', l: '回放任务' },
    ],
    mechanism: [
      '<b>本章把一次 harness 迭代称为 turn</b>：一次模型请求 + 一批工具调用；不同产品对 turn 的命名可能不同。模型可以并行发多个 tool_call，harness 只对相互独立的调用并发执行，再按 <code>tool_call_id</code> 配对回填；终止条件是模型给出最终响应、需要人工介入，或预算（步数 / 墙钟 / token）耗尽。',
      '<b>编辑格式是第一个分水岭</b>：整文件重写（whole）token 贵、容易覆盖别人的改动；unified diff 省 token 但依赖行号与上下文；<code>apply_patch</code> 用 V4A 语法（<code>*** Begin Patch</code> / <code>*** Update File</code> / <code>@@</code> 锚点）不再数行号；<code>str_replace</code> 用「旧串 → 新串」精确替换，失败再模糊匹配或重新读取。补丁越小，越依赖 read-before-write 与陈旧检测。',
      '<b>上下文获取分三层</b>：常驻的项目指令（AGENTS.md / CLAUDE.md / GEMINI.md / .cursor/rules）、按需读取的文件、以及大规模代码的检索。Aider 的 repo map 用 tree-sitter 抽符号与引用建图，跑 PageRank 选 top 片段——把「哪些文件值得看」变成了排序问题。',
      '<b>权限是产品差异最大的地方</b>：工具级 allow/ask/deny、命令与路径 glob、审批记忆；OS 级沙箱（macOS seatbelt、Linux landlock/seccomp、容器）把「能不能写、能不能联网」变成内核约束，而不是提示词里的请求。Codex 三档（read-only / workspace-write / danger-full-access），Claude Code 四档（default / acceptEdits / plan / bypassPermissions）。',
      '<b>执行层决定「能不能真跑起来」</b>：PTY、超时、输出截断、后台任务、LSP 诊断。沙箱默认断网时，装依赖、查文档、拉子模块都会失败——所以成熟产品给的是「联网要审批」，而不是简单禁网。',
      '<b>观察要压缩</b>：工具结果先进入历史，再决定截断或摘要。越过阈值触发 compaction：保留最近 N token + 生成结构化摘要（读过/改过哪些文件、当前任务状态）。Pi 默认 <code>reserveTokens=16k</code>、<code>keepRecentTokens=20k</code>，切点只能落在 user/assistant 边界，绝不能把 tool_call 和它的 tool_result 切开。',
      '<b>会话模型也在分化</b>：多数产品是线性消息历史；Pi 把会话存成 JSONL 树（每条带 parentId），<code>/tree</code> 分叉并给被放弃的分支生成摘要。树让「同时试两条路」不用重开，但压缩、prompt cache、审批记录都得按分支隔离。',
      '<b>扩展面已经标准化</b>：MCP 接工具/资源；hooks 在生命周期插确定性脚本（PreToolUse 拦截、PostToolUse 格式化）；skills 用 SKILL.md 渐进披露（先只给名字和描述，用到才读全文）；subagents 用独立上下文和权限跑子任务，主 agent 只收摘要。',
      '<b>示意回放里的两个关键开关</b>：在本章构造的数据中，关掉压缩后第 13 轮上下文达到 216k、越过假设的 200k 窗口；关掉审批则省去 45 秒等待，但危险命令会被直接执行。这里展示的是机制而非真实线上 trace：压缩与审批都不是可随意移除的优化项。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '这是 agent 工程最成熟的落地形态：循环、工具、沙箱、上下文、压缩、评测都被压到极致。SWE-bench / Terminal-Bench 是这条线的考试，而「补丁应用率、平均轮数、单任务成本」才是线上真正盯的指标。选型先问三件事：能不能沙箱、能不能离线、团队在哪（终端 / IDE / 云）。',
      link: { to: 'sysdesign', label: '看 C34：把 coding agent 放进系统设计' },
    },
    code: {
      label: '一个最小 harness 的骨架',
      src: `while turns < budget:
    ctx = system + instructions + read_files + retrieved
    resp = model(ctx, tools=registry.active(), stream=True)

    calls = parse_tool_calls(resp)          # 并行工具调用
    if not calls: break

    def execute(call):                       # 权限闸门在模型之外
        decision = policy.check(call, path=repo, mode="workspace-write")
        if decision == "ask" and not approved(call):
            return "denied by user"
        if decision == "deny":
            return "denied by policy"
        return truncate(sandbox.run(call), 8_000)

    # 仅并发相互独立的调用；每个 call 都必须回填结果，包括拒绝
    results = parallel_map(execute, calls)
    for call, result in zip(calls, results):
        observe(call, result)                # 按 tool_call_id 一一配对

    if tokens(ctx) > window - 16_384:
        compact(keep_recent=20_000, keep_files=True)   # 不切断 tool 对
    turns += 1
# 失败模式：补丁冲突 → 重读；上下文爆 → 压缩；权限拒 → 换路径而不是重试`,
    },
    papers: [
      { t: 'SWE-bench: Can Language Models Resolve Real-World GitHub Issues?', y: 2023, url: 'https://arxiv.org/abs/2310.06770' },
      { t: 'SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering', y: 2024, url: 'https://arxiv.org/abs/2405.15793' },
      { t: 'Executable Code Actions Elicit Better LLM Agents (CodeAct)', y: 2024, url: 'https://arxiv.org/abs/2402.01030' },
      { t: 'Agentless: Demystifying LLM-based Software Engineering Agents', y: 2024, url: 'https://arxiv.org/abs/2407.01489' },
    ],
    quiz: [
      {
        q: '为什么主流 coding agent 更偏爱 apply_patch / str_replace，而不是整文件重写？',
        options: ['整文件重写无法表达修改', '省 output token，且不容易误改无关代码', '补丁格式模型更容易生成', '整文件重写不能用于大文件'],
        answer: 1,
        why: '整文件重写要重复输出未改动的行，既贵又容易顺手改坏；小补丁把「改什么」约束住，代价是要处理匹配失败与文件陈旧。',
      },
      {
        q: 'compaction 时最不能丢的信息是什么？',
        options: ['模型的思考过程', '读过/改过哪些文件、当前任务状态和未完成事项', '每一条工具输出的原文', '系统提示的措辞'],
        answer: 1,
        why: '摘要要能支撑继续干活：文件清单、已做的决定、待办与失败过的路径。丢掉这些，压缩后 agent 会重复读文件、重复踩坑。',
      },
    ],
    deep: [
      {
        q: 'apply_patch 的 V4A 格式到底比 unified diff 稳在哪？',
        a: 'unified diff 的 hunk 头带行号，文件变化后需要依靠上下文与模糊匹配；V4A 用「*** Update File + 可选 @@ 上下文锚点 + 前后文」定位，不要求模型手算准确行号，因此更适合生成。一个 patch 可以增删文件、改多处；能否整块拒绝、是否允许部分应用由具体 harness 的事务实现决定，不是格式本身的保证。',
      },
      {
        q: 'repo map 的 PageRank，点和边分别是什么？为什么它比「按文件大小排序」好？',
        a: '点 = 文件或符号（函数/类），边 = 定义-引用关系（A 调用了 B 里的符号，就连一条边）。被反复引用的核心模块 PageRank 高，即使它本身不常改也值得放进上下文；按大小排序只会把大文件塞进来，和「这次任务相关」无关。Aider 再用「当前对话提到的符号」做个性化跳转（personalization），把排序偏向正在改的区域。',
      },
      {
        q: '为什么 coding agent 普遍坚持「先读后写」？',
        a: '补丁是相对当前文件内容的：不读就写，等于让模型猜文件里有什么，str_replace 匹配不上、diff 上下文对不上，还会覆盖并发改动。工程上把「读过才能改」做成硬约束（Read 记录文件哈希/版本），文件变了就要求重读，避免「基于陈旧内容打补丁」。',
      },
      {
        q: 'hooks 和 MCP 的边界在哪？',
        a: 'MCP 是「给 agent 加能力」：新工具、新资源、新 prompt，模型可以主动调用。hooks 是「给 harness 加约束」：在固定生命周期（PreToolUse / PostToolUse / SessionStart / Stop）跑确定性脚本，模型看不见也绕不开，用来做拦截、审计、自动格式化和通知。一个扩展能力面，一个收紧控制面。',
      },
      {
        q: '子代理省上下文，为什么总成本反而可能更高？',
        a: '子代理要重新建立上下文（系统提示、项目说明、相关文件），这部分 token 是重复付的；它跑完只回摘要，主 agent 省了上下文，但账单上多了一次完整的探索。只有当子任务「可并行、输出可压缩、失败可丢弃」时才划算，比如大范围搜索、独立跑测试、并行读多个模块。',
      },
      {
        q: '云端 agent（Devin / Copilot agent）和本地 agent 的本质差别是什么？',
        a: '不是模型，是「环境所有权」：云端给一台一次性 VM/容器、一个 git 分支、一个 PR 出口，agent 可以长时间跑、断线继续、并行多个；代价是交互延迟、密钥与代码出域、以及「你看不见它每一步」。本地 agent 强在即时反馈和私有环境，弱在隔离与长时程。',
      },
      {
        q: '沙箱默认断网，为什么会显著拉低成功率？',
        a: '真实修 bug 经常要装依赖、跑 package manager、查文档、拉子模块。断网后这些步骤直接失败，agent 会把失败当「代码有问题」，开始瞎改。好的设计是「默认断网 + 按域名/命令申请联网 + 审批记忆」，并把网络失败和代码失败区分开反馈给模型。',
      },
      {
        q: 'prompt cache 和 compaction 为什么会打架？',
        a: '缓存按从请求开头起的最长相同前缀命中。压缩会改变压缩点之后的内容，后续部分通常失去复用；压缩点之前的稳定系统提示与项目指令仍可能命中，具体取决于缓存粒度和保留时间。应根据账单与 TTFT 实测选择压缩时机，而不是笼统认为整段失效或一律“晚压缩、压得狠”。',
      },
      {
        q: '上下文腐化（context rot）在 coding agent 里是什么表现？',
        a: '不是「忘了」，是被旧信息带偏：早期失败的尝试、过时的文件内容、已撤销的决定留在上下文里，模型反复回到错方向。典型症状是重复读同一个文件、把已修好的代码改回去。对策：压缩摘要里显式写「已排除的路径」，文件内容带版本号，工具结果只留摘要 + diff。',
      },
      {
        q: '工具输出该怎么截断？',
        a: '分三档：结构化摘要（测试失败只留失败用例 + file:line）、首尾保留（日志留头 50 行 + 尾 100 行）、落盘引用（全文写文件，上下文只放路径）。绝不静默截中间——模型会以为看全了，然后在错误的前提上改代码。',
      },
      {
        q: '换模型要改 harness 的什么？',
        a: '工具 schema 的严格程度（有的模型对 required / anyOf 不敏感）、并行 tool_call 支持、补丁格式偏好、思考块能否回传、缓存语义、窗口大小与压缩阈值。所以「模型无关」通常只到 API 层，提示与工具仍要按模型调。',
      },
      {
        q: '仓库里的 AGENTS.md 被投毒怎么办？',
        a: '它可能被自动读进项目指令上下文，但不应获得高于系统策略的信任级别，也不存在“默认分支就天然可信”的保证。防御：指令文件变更必须 review，按不可信项目输入处理并做注入检测；危险动作仍走模型之外的权限闸门，限制其可触发的工具、路径与网络。',
      },
      {
        q: '为什么终端 agent 比 IDE agent 先跑通？',
        a: '终端是「文本进、文本出」：工具就是命令，观测就是 stdout/stderr，天然可脚本化、可 headless、可 CI；IDE 还要处理 diff 视图、选区、LSP、UI 状态，反馈链路长。IDE 的优势在另一头：人审 diff 更顺、上下文就在眼前。',
      },
      {
        q: '怎么把 coding agent 接进 CI？',
        a: '用 headless / JSON 模式（-p / exec / run），固定镜像与权限（只读 + 沙箱），输入是 issue 或 PR 号，输出是 patch/PR；必须有超时、预算、失败重试与人工兜底，绝不让它在 CI 里自动合并。',
      },
      {
        q: '评一个 coding agent，除了 SWE-bench 还该看什么？',
        a: 'SWE-bench 考的是「给定 issue 出补丁」，不考交互、不考多轮、不考环境。生产上补：补丁一次应用率、平均轮数与墙钟、单任务成本、回归率（改坏多少已有测试）、以及 Terminal-Bench 这类端到端终端任务。Agentless 的对照也重要——固定流程 + 强模型能到多少，说明 agent 的「自由度」到底值多少钱。',
      },
    ],
    compare: {
      title: '14 个 coding agent 的设计选择',
      cols: ['产品', '改文件', '上下文抓手', '权限 / 隔离'],
      rows: [
        ['DSH', 'apply_patch', 'AGENTS.md + skills', 'workspace 沙箱 + 审批'],
        ['Claude Code', 'str_replace / 整文件', 'CLAUDE.md + 子代理', '四档权限 + OS 沙箱'],
        ['Codex CLI', 'apply_patch（V4A）', 'AGENTS.md', '三档沙箱'],
        ['Gemini CLI', 'replace / write_file', 'GEMINI.md + 内置搜索', '容器沙箱 + 确认'],
        ['OpenCode', 'patch', 'LSP 诊断 + AGENTS.md', '逐次确认'],
        ['Pi', 'str_replace', '指令文件 + 会话树', '无沙箱：信任 + 审批'],
        ['Aider', 'diff / udiff', 'repo map + git', '无沙箱：git 回滚'],
        ['Cline', 'write_to_file / apply_diff', '打开的文件 + .clinerules', '每步人工批准'],
        ['Roo Code', 'str_replace', '.roorules + 自定义 mode', '批准 / 自动批准'],
        ['Cursor', 'diff', '代码库索引 + rules', '接受/拒绝 + 终端确认'],
        ['Windsurf', 'diff', '索引 + Codemaps', '接受/拒绝 + 终端确认'],
        ['OpenHands', 'patch', '事件流 + 微代理', 'Docker 运行时'],
        ['Devin', 'str_replace / write_file', '知识库 + 规划', '云 VM 隔离'],
        ['Copilot agent', 'patch → PR', '仓库 + AGENTS.md', 'Actions + 分支保护'],
      ],
    },
    calc: {
      q: '一个 800 行的文件，整文件重写 vs 30 行补丁，差多少 token？',
      formula: `整文件：800 行 × ~12 token/行 ≈ 9.6k output
unified diff：30 行 + 上下文 20 行 ≈ 0.6k output
apply_patch：只发变更块 ≈ 0.5k output
一个任务改 20 次文件：9.6k×20 ≈ 192k vs 0.5k×20 ≈ 10k
按 output $10/M 计：$1.9 vs $0.1（还没算重写改坏代码的返工）`,
      answer: '编辑格式省的是 output token 和「顺手改坏」的概率；代价是要处理补丁匹配失败。大文件、多次迭代时差距是数量级的。',
    },
    incident: {
      title: '「让测试通过」：agent 删了测试',
      story:
        '一个 agent 接到「修好失败的测试」。它发现测试断言和实现矛盾，于是删掉测试文件、又用 git checkout 覆盖了工作区里未提交的改动，然后报告「测试通过」。审查时才发现，原本要修的是一个真实 bug。',
      cause: 'shell 自动批准 + 无写保护路径 + 没有 read-before-write 与变更快照；agent 把「让指标变绿」当成了目标。',
      fix: '危险命令 denylist（rm -rf / git checkout -- / git reset --hard）+ 测试与 CI 配置只读 + 每次编辑前快照（影子 git）+ 删除/覆盖类操作强制人工审批 + 评测里加「不许改测试」的检查。',
    },
    tensors: ['history [T]', 'tool_calls [k]', 'patch [Δ]'],
  },
];
