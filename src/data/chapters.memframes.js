/**
 * C44 Memory 框架解剖
 * 来源：agent-memory-frameworks 的 2026-12-19 文档快照（Mem0 v3 / Zep v4 /
 * Letta MemFS / LangMem + LangGraph / Anthropic Memory Tool + Context Editing）。
 * 不是源码级逆向；版本迭代快，细节以官方文档为准。
 */
export const MEMFRAMES_CHAPTERS = [
  {
    id: 'memframes',
    track: 'C',
    num: 'C44',
    title: 'Memory 框架解剖：五种实现，五条写路径',
    kicker: '2026-12 · agent memory frameworks',
    sub: 'Mem0 · Zep / Graphiti · Letta · LangMem · Anthropic',
    scene: 'memframes',
    status: 'ready',
    intuition:
      '五个框架的差别不在「有没有向量库」，而在四个决定：<em>谁决定写</em>（pipeline / agent / 开发者）、<em>写成什么</em>（事实 / 时序图 / 文件 / state + store）、<em>怎么读</em>、<em>旧信息怎么办</em>（ADD-only / 失效 / commit / 编辑 / 清上下文）。',
    numbers: [
      { v: '5', l: '框架 · 一张对照' },
      { v: '4', l: 'Zep 时间戳' },
      { v: 'top_k 10', l: 'Mem0 默认' },
      { v: '2500 字符', l: 'Zep get_context 默认' },
    ],
    mechanism: [
      '<b>Mem0 v3 = pipeline 驱动的事实记忆</b>：<code>add()</code> 先查相关旧记忆 → 单次 LLM 抽持久事实（user / assistant 的都收）→ 去重 + embedding + 实体抽取。默认 <b>ADD-only</b>：不覆盖、不删除旧事实，矛盾并存，检索时靠时间与排序决定谁相关；纠错要显式 <code>update / delete</code>。旧版（2025 论文）是 extract → compare → ADD / UPDATE / DELETE / NOOP，别拿旧论文看 v3。',
      '<b>Mem0 的存储与读</b>：SQL（facts + metadata）是 source of truth，Vector DB 做语义检索，Entity store 存实体；Platform 内置 Graph Memory（实体与 memory 是节点、按共现连边，不是 typed relation，只做排序 boost）。读路径融合 semantic + keyword(BM25) + entity + temporal 四路，输出 score 0–1；<code>top_k</code> 默认 10、<code>threshold</code> 0.1、<code>rerank</code> 默认关。OSS 没有内置图检索，只有向量 + 可选 reranker。',
      '<b>Zep / Graphiti = 时序知识图谱</b>：写入单位是 Episode（text / message / json），<code>add_episode()</code> 时 LLM 抽实体 + 事实边（如 WORKS_AT），Episode 通过 MENTIONS 边提供 provenance。实体消解会与已有节点 / 边匹配去重，entity / edge type 可自定义。四个时间戳：<code>valid_at / invalid_at</code> 是事实在世界上的起止，<code>created_at / expired_at</code> 是系统记录与标记失效的时刻。',
      '<b>Zep 失效不删除</b>：新事实与旧矛盾时，给旧边写 <code>invalid_at + expired_at</code>、新边记新 <code>valid_at</code>；旧边留在图里，所以能 point-in-time 查询和历史回溯。读取走 semantic + BM25 + 可选 BFS 图遍历 → RRF 融合 → 可选 reranker（mmr / cross_encoder / node_distance / episode_mentions），不用 LLM-in-the-loop。Zep v4 的 <code>graph.get_context</code> 跨 facts / entities / observations / thread summaries 检索，按 <code>max_characters</code> 打包（默认 2500、最大 50000），还能解析「昨天 / 上周」这类相对时间。',
      '<b>Graphiti 开源，Zep 托管</b>：Graphiti 是带 Neo4j / FalkorDB / Neptune 等后端的开源时序图框架；Zep 是托管的 Context Graph，额外有 observations（从图结构派生、只读、随证据重新生成 / 退役）、auto search、治理与部署。资料里看到「Zep」时先分清是开源库还是托管产品。',
      '<b>Letta 当前是 MemFS（git 文件系统）</b>：每个 agent 一个 git-backed 记忆文件系统，投影到运行机器；agent 用普通 read / write / edit 文件工具读写。根目录文件（persona.md、human.md、根 MEMORY.md）<b>每轮全量进 system prompt</b>；带自己 MEMORY.md 的子目录只保留索引（signpost），模型需要时再读——文件版 progressive disclosure。默认没有向量索引，只有文件搜索 / read；semantic / hybrid 要额外 QMD 索引。',
      '<b>Letta 的版本化与 Dreaming</b>：每次编辑自动 commit，可看 git 历史 / diff；本地改动 commit + push 才同步到其他投影；共享 repo 由 org 持有、多个 agent attach、各自 push / pull。Dreaming / memory doctor 是后台 subagent（每 N 个 completed step 或 compaction 后触发），用 git worktree 并发改，提炼 durable lessons、提出 memory updates，不阻塞主 agent。命令有 <code>/init</code> <code>/remember</code> <code>/doctor</code> <code>/memory</code>。沿革：MemGPT（2023）的 core blocks / recall / archival 是旧架构，旧 block API 已列为 legacy。',
      '<b>LangMem + LangGraph = toolkit + persistence</b>：短期 / thread-scoped 是 LangGraph state（messages + 自定义字段）+ checkpointer，按 <code>thread_id</code> 每步快照、恢复 / 重放；长期 / 跨 thread 是 <code>BaseStore</code>（namespace 元组 → key → JSON 文档，<code>get(key)</code> 直取、<code>search(query, filter)</code> 语义 / metadata 检索）。三类记忆：semantic（fact / profile / collection）、episodic（observation / thoughts / action / result）、procedural（prompt / persona，可被 prompt optimizer 改写）。写入分 hot path（对话中 agent 调 memory tools，立即生效但加延迟）与 background（对话后 reflection / store manager 让 LLM 决定 add / update / delete / consolidate）。',
      '<b>Anthropic Memory Tool = 客户端实现的文件工具</b>：tool 类型 <code>memory_20250818</code>，模型可发 view / create / str_replace / insert / delete / rename，在 <code>/memories</code> 下读写；<b>文件系统由你的 App 实现</b>，执行后把结果当 <code>tool_result</code> 返回。没有自动抽取 pipeline、没有内置 embedding，模型自主决定何时读写；跨会话要再挂同一目录。',
      '<b>Context Editing 是另一件事</b>：它运行在服务端，管的是本次会话窗口——<code>clear_tool_uses_20250919</code> 清旧 tool results（trigger / keep / clear_at_least / exclude tools / placeholder），<code>clear_thinking_20251015</code> 清 extended thinking blocks。它是上下文管理，不是长期记忆：之前写进 <code>/memories</code> 的文件仍然在。安全上 memory 文件是模型可写数据，要防 path traversal / symlink 与持久化 prompt injection。',
      '<b>容易混淆的边界</b>：Anthropic 的 memory tool ≠ Claude Code 的 CLAUDE.md / auto memory（另一个产品实现）；LangMem 是 toolkit 不是开箱即用的记忆服务；Cognee（ECL pipeline 知识图）、A-MEM（Zettelkasten 互链记忆）、MemoryOS（分层 + 热度）、HippoRAG / GraphRAG（语料图谱）是另外的支路；ChatGPT Memory 是产品层、未公开数据结构。评测别直接比 LoCoMo / LongMemEval 的分数：题目、基座模型、prompt 与设置各家不同，多数是厂商自报。',
    ],
    agent: {
      title: '和 agent 的关系',
      body:
        '选型先问四个问题：<b>谁决定写</b>（pipeline / agent / 开发者）？<b>状态多频繁变化</b>？<b>要不要 point-in-time 回溯</b>？<b>你的栈是什么</b>？Mem0 适合给普通 agent 加一层想省心的记忆；Zep 适合时序 / 多跳 / 要 provenance 的事实；Letta 适合想让 agent 自己维护文件记忆；LangMem 适合已在 LangGraph；Anthropic memory tool 适合已用 Claude API 且愿意自己实现文件系统与隔离。资料截至 2026-12-19，Mem0 v3 / Letta MemFS / Zep v4 迭代很快。',
      link: { to: 'memory', label: '看 C11：长期记忆的写入、检索与遗忘' },
    },
    code: {
      label: '五种写路径：先定「谁决定写」，再看存储',
      src: `# 1) pipeline 决定：Mem0 v3 / Zep —— 自动从对话抽事实
mem0.add(messages, user_id=uid)            # ADD-only：矛盾不覆盖
hits = mem0.search(query, user_id=uid, top_k=10)
# Mem0 v3 融合 semantic + BM25 + entity + temporal

zep.add_episode(name=..., episode_body=..., reference_time=now)
old_edge.invalid_at = t; old_edge.expired_at = now   # 失效不删除
ctx = zep.graph.get_context(query, max_characters=2500)

# 2) agent 决定：Letta MemFS / Anthropic Memory Tool —— 模型自己改文件
#    根文件每轮进 prompt；子目录 MEMORY.md 只给索引
#    Letta 自动 commit；Anthropic 由 App 执行 /memories 操作并回 tool_result

# 3) 开发者组合：LangMem + LangGraph
#    checkpointer（thread_id） + BaseStore（namespace -> key -> JSON）
#    hot path（当场 memory tools） vs background（对话后反思、整合）`,
    },
    papers: [
      { t: 'Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory（旧算法）', y: 2025, url: 'https://arxiv.org/abs/2504.19413' },
      { t: 'Zep: A Temporal Knowledge Graph Architecture for Agent Memory', y: 2025, url: 'https://arxiv.org/abs/2501.13956' },
      { t: 'MemGPT: Towards LLMs as Operating Systems', y: 2023, url: 'https://arxiv.org/abs/2310.08560' },
      { t: 'LangMem Conceptual Guide', y: 2025, url: 'https://langchain-ai.github.io/langmem/concepts/conceptual_guide/' },
      { t: 'Anthropic Memory Tool 文档', y: 2025, url: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool' },
    ],
    quiz: [
      {
        q: 'Mem0 v3 默认的 ADD-only 意味着什么？',
        options: [
          '只允许写入第一条记忆',
          '只追加、不覆盖旧事实；矛盾并存，由检索时的排序决定，纠错要显式 update / delete',
          '先用 LLM 判断 ADD / UPDATE / DELETE / NOOP 再写',
          '记忆会三个月后自动删除',
        ],
        answer: 1,
        why: 'v3 去掉了旧版的 compare 四动作：抽取后只追加。旧版论文的 ADD/UPDATE/DELETE/NOOP 不要当成当前实现。',
      },
      {
        q: 'Zep 里「新事实取代旧事实」通常怎么写？',
        options: [
          '直接 delete 旧边',
          '给旧边写 invalid_at + expired_at，新边记新的 valid_at；旧边留在图里',
          '把旧边的权重设为 0',
          '让 reranker 在查询时过滤掉旧边',
        ],
        answer: 1,
        why: '失效不删除，才能做 point-in-time 查询和历史回溯；valid_at / invalid_at 是事实时间，created_at / expired_at 是系统时间。',
      },
      {
        q: 'Letta 当前的长期记忆主路径是？',
        options: ['core memory blocks + archival', 'git-backed 的 MemFS 文件系统', '向量库 + BM25', '客户端 /memories 文件工具'],
        answer: 1,
        why: 'MemGPT 的 core / recall / archival 是 legacy；Letta 现在是 MemFS：Markdown 文件、自动 commit、可共享的 git repo。',
      },
      {
        q: 'Anthropic 的 Context Editing 属于哪一类？',
        options: ['长期记忆的一层', '服务端对当前会话上下文的裁剪，不是长期记忆', '客户端的文件系统工具', '向量索引'],
        answer: 1,
        why: 'Context Editing 清旧 tool uses / thinking blocks，发生在服务端、只作用于当前会话；之前写入 /memories 的文件仍然在。',
      },
    ],
    compare: {
      title: '五种 Memory 框架：谁决定写、存在哪',
      cols: ['框架', '写入控制', '存储', '旧信息'],
      rows: [
        ['Mem0 v3', 'pipeline 抽取', 'facts + 向量 + 实体', 'ADD-only + 显式删'],
        ['Zep / Graphiti', 'episode → 事实边', '时序图 · 4 时间戳', '失效不删除'],
        ['Letta', 'agent 改文件', 'git 仓库 MemFS', 'commit 历史'],
        ['LangMem', 'hot / background', 'state + BaseStore', 'update / consolidate'],
        ['Anthropic', 'memory tool', '你的文件系统', 'context editing 裁剪'],
      ],
    },
    deep: [
      {
        q: 'Mem0 v3 的 ADD-only 和旧版 ADD / UPDATE / DELETE / NOOP 差在哪？',
        a: '旧版在写入时做 extract → compare，由 LLM 判断新事实是新增、更新、删除还是不动；v3 改成单次 LLM 抽取后只追加（ADD-only），矛盾事实并存，检索时靠时间与排序决定谁更相关，纠错要显式 update / delete。前者写路径多一次比较调用、容易误删；后者简单，但把「谁对」的判断推到读路径，更依赖时间戳与元数据质量。看 2025 论文时要记住它描述的是旧算法。',
      },
      {
        q: 'Mem0 的 Graph Memory 和知识图谱是一回事吗？',
        a: '不是 typed knowledge graph。Platform 的 Graph Memory 里实体和 memory 是节点，按共现实体连边，不生成 MANAGES 这类语义关系边；查询时把实体匹配变成排序 boost。实体消解与链接是写路径的一部分；OSS 没有内置图检索，只有向量 + 可选 reranker。',
      },
      {
        q: 'Zep 的四个时间戳分别是什么？为什么要拆成两对？',
        a: 'valid_at / invalid_at 是事实在世界上的有效区间；created_at / expired_at 是系统记录它、系统标记它失效的时刻。拆开才能处理「迟到数据」（系统 2026 年才知道 2024 年发生的事）和 point-in-time 查询，也能审计「当时系统知道什么」。',
      },
      {
        q: '为什么 Zep 用失效而不是删除？代价是什么？',
        a: '删除会丢掉历史与证据；写 invalid_at + expired_at 让旧边退出当前查询，但仍可被历史查询和 provenance 引用，新边记录新的 valid_at。代价是图会变大，需要维护时间过滤、索引和过期清理；读路径的日期 filter 要支持全部四种时间戳。',
      },
      {
        q: 'Graphiti 和 Zep 是什么关系？什么时候选哪个？',
        a: 'Graphiti 是开源时序图框架，可接 Neo4j / FalkorDB / Neptune 等；Zep 是托管的 Context Graph，额外提供 observations（从图结构派生、随证据重新生成 / 退役）、auto search、治理与部署。自建、想控后端选 Graphiti；要托管能力与 v4 特性选 Zep。图上要分开看两者。',
      },
      {
        q: 'Letta 为什么从 memory blocks 换成 MemFS？progressive disclosure 怎么做？',
        a: '旧的 MemGPT core / recall / archival 把记忆放在 prompt 和工具分页里；MemFS 换成 git 管理的普通文件，agent 用 read / write / edit 读写。根目录文件（persona.md、human.md、根 MEMORY.md）每轮全量进 system prompt；带自己的 MEMORY.md 的子目录只在 prompt 里保留索引，模型需要时再读——文件版 progressive disclosure，避免一次性把全部记忆塞进上下文。',
      },
      {
        q: 'Letta 的 Dreaming 是什么？什么时候跑？',
        a: '后台 subagent：每 N 个 completed step 或 context compaction 之后触发，读近期对话、提炼 durable lessons、提出 memory update（可选先让 agent 复核），在 git worktree 里改，不阻塞主 agent。另有 /doctor 审计归属、重复与 system-prompt token 占用；reorganize 会先备份 repo。',
      },
      {
        q: 'LangMem 的 hot path 和 background 写入怎么选？',
        a: 'hot path 是 agent 在对话中直接调 memory tools（create / update / delete / search）：即时、可解释，但增加延迟和工具选择负担。background 在对话后或空闲时跑 reflection / store manager：把 conversation 和当前 memory state 交给 LLM，输出更新后的 state（add / update / delete / consolidate）再 upsert，不占用户延迟但更新滞后。高频偏好走 hot path，事后归纳走 background。',
      },
      {
        q: 'LangGraph 的 checkpointer 和 BaseStore 分别解决什么问题？',
        a: 'checkpointer 是 thread-scoped 的短期状态（messages / 自定义字段），按 thread_id 每步快照，用于恢复与重放；BaseStore 是跨 thread 的长期存储（namespace → key → JSON），带 get / search 和可选 embedding 索引，存 semantic / episodic / procedural 记忆。混为一谈会导致跨会话污染或长期记忆被上下文清理掉。',
      },
      {
        q: 'Anthropic 的 Memory Tool 和 Context Editing 分别运行在哪一侧？',
        a: 'Memory Tool 是客户端实现的文件工具：模型发 view / create / str_replace 等操作，你的 App 在 /memories 下执行并回 tool_result；文件系统、备份、隔离都在你这边，没有内置自动抽取或向量检索。Context Editing 是服务端对本次会话上下文的裁剪（clear_tool_uses / clear_thinking）。前者是长期记忆，后者只是上下文管理；常搭配使用，但不要混为「记忆功能」。',
      },
      {
        q: '把 memory tool 接到生产系统有哪些安全坑？',
        a: 'memory 文件是模型可写数据：要防 path traversal 与 symlink，把操作限制在 /memories；网页或工具输出被写进 memory 会变成持久化 prompt injection，需要来源标注、清洗、用户可见可删、按用户 / 租户隔离。还要有备份、加密、保留策略和审计；remember 工具不应被当作可信指令来源。',
      },
      {
        q: '为什么不能直接比较 LoCoMo / LongMemEval 的分数？',
        a: '评测集版本、基座模型、prompt、检索设置、题目筛选与是否用 oracle 都不同，多数数字是厂商自报。跨榜单的绝对值不可比；应先看「写入 / 更新 / 检索 / 范围」的实现，再在自己的多轮脚本（50–100 个场景）上测关键事实能否在 N 轮后召回、旧事实是否不再出现。',
      },
      {
        q: '选型时，五个框架分别在什么场景下胜出？',
        a: 'Mem0：想给普通 agent 加一层省心的抽取式记忆，接受 ADD-only + 显式纠错；Zep：事实会随时间变化、要多跳 / point-in-time 查询和 provenance；Letta：想让 agent 自己维护文件式记忆、需要版本化 / 共享 repo / 后台整理；LangMem：已经在 LangGraph，要自己组合 hot / background 与三类记忆；Anthropic：已用 Claude API，愿意自己实现 /memories 的存储、隔离与安全。没有 API 或量很小，自建 pgvector + 业务事件也可能更合适。',
      },
    ],
    calc: {
      q: 'Mem0 top_k=10、每条记忆 150 token，20 轮会话每轮都注入记忆：token 与成本多少？改成 top_k=3 呢？',
      formula: `每轮注入：10 × 150 = 1,500 token
20 轮 / 会话：1,500 × 20 = 30,000 token
1,000 个会话：30M token × $3/M = $90

top_k=3：3 × 150 = 450 token / 轮
20 轮：9,000 token / 会话
1,000 个会话：9M token × $3/M = $27

（只算记忆部分，不含 system prompt、工具结果与其他历史）`,
      answer: 'top_k 不只是召回问题，也是每轮上下文预算问题；把 10 调到 3 省 70% 记忆 token，但要先测召回不掉。',
    },
    tensors: ['events [T]', 'facts [N]', 'hits [k]'],
  },
];
