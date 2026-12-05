/** Track C 第三批：失效模式、后端、后训练、RAG 工程、系统设计、面试表达 */

export const AGENT_CHAPTERS_3 = [
  /* ------------------------------------------------------------------ C22 */
  {
    id: 'failmodes',
    track: 'C',
    num: 'C22',
    title: '失效模式：卡住、跑偏、撑爆',
    kicker: '2024–2026 · guardrails',
    sub: '三层闸门：重复、偏移、水位',
    scene: 'failmodes',
    status: 'ready',
    intuition:
      'agent 的失败通常不是「答错」，而是三种运行时故障：<em>死循环、目标漂移、上下文溢出</em>。每种都要有检测指标 + 触发阈值 + 恢复动作，而不是等它自己停。',
    numbers: [
      { v: '10–15', l: '最大步数' },
      { v: '0.95', l: '动作相似度阈值' },
      { v: '80/90/95%', l: '上下文三档水位' },
      { v: '2–3', l: '重规划上限' },
    ],
    mechanism: [
      '死循环：对最近 3–5 步的 (Thought + Action) 做哈希或 embedding 相似度，连续超阈值就强制跳出。',
      '目标漂移：每 K 步让一个便宜模型比对「当前子目标 vs 原始目标」，低了就回滚到最近检查点。',
      '上下文水位：80% 触发摘要压缩，90% 强制收尾返回已有结果，95% 直接失败并告警。',
      '恢复动作要预设：跳出后让模型总结进展、回滚到检查点、压缩历史、或转人工——而不是同一条路重试。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '生产 agent 的第一版就应该有「最大步数 + 预算 + 失败返回」，happy path 反而是最后才调的。没有失败处理的 agent，只适合 demo。',
    },
    code: {
      label: '一个运行时守卫',
      src: `for step in range(MAX_STEPS):
    if similar(last_actions, k=3) > 0.95:
        return summarize_and_stop("检测到循环")
    if step % 5 == 0 and goal_sim(current, original) < 0.5:
        state = rollback(last_checkpoint)
    if tokens() > 0.8 * WINDOW:
        history = compress(history)
    if tokens() > 0.95 * WINDOW:
        raise BudgetExceeded
    act()`,
    },
    papers: [
      { t: 'Reflexion: Language Agents with Verbal Reinforcement Learning', y: 2023, url: 'https://arxiv.org/abs/2303.11366' },
      { t: 'AgentBench: Evaluating LLMs as Agents', y: 2023, url: 'https://arxiv.org/abs/2308.03688' },
    ],
    quiz: [
      {
        q: '检测死循环最便宜有效的方法是？',
        options: ['让模型自己反省', '对最近几步的 Thought+Action 做哈希/相似度比较', '增加最大步数', '换更大的模型'],
        answer: 1,
        why: '重复的动作序列是可观测的；相似度连续超阈值就跳出，比依赖模型自省可靠得多。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C23 */
  {
    id: 'backend',
    track: 'C',
    num: 'C23',
    title: '后端工程：并发、幂等与流式',
    kicker: '2024–2026 · production',
    sub: 'agent 是长耗时、有副作用的分布式调用',
    scene: 'backend',
    status: 'ready',
    intuition:
      'agent 不是「一个函数」：它长耗时、会重试、有副作用、要并发。<em>幂等、锁、限流、流式、会话存储</em>这些后端基本功，直接决定它能不能上线。',
    numbers: [
      { v: '30min', l: '会话 TTL' },
      { v: '3', l: '重试上限' },
      { v: '200ms', l: 'SSE 首字' },
      { v: '2.9 QPS', l: '1 万 DAU 峰值示例' },
    ],
    mechanism: [
      '无状态服务 + 外部会话存储（Redis）：每个请求带 session_id，横向扩容不丢状态。',
      '幂等键：同一个业务请求只执行一次；重试、并发、超时重发都靠它兜底。',
      '分布式锁：同一订单/同一资源的写操作串行化，避免竞态；锁要带超时与续期。',
      '限流/熔断 + SSE：保护下游；流式输出把首字延迟从数秒降到几百毫秒。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的一次任务可能触发多次写操作。没有幂等键，一次超时重试就可能重复下单；没有锁，并发请求会互相覆盖。这两条是生产事故的高发区。',
    },
    code: {
      label: '幂等写 + 锁',
      src: `key = f"order:{order_id}:{idempotency_key}"
result_key = key + ":result"
if not redis.set(key, "running", nx=True, ex=600):
    # 首个请求可能仍在执行；不能读取不存在的 key 或把 None 当结果
    return wait_for_result(result_key) or "in_progress"
with redis.lock(f"lock:{order_id}", timeout=30, renew=True):
    result = do_write()
redis.set(result_key, result, ex=600)
redis.set(key, "done", ex=600)
return result
# 生产还需唯一约束与崩溃恢复；锁负责竞态，幂等记录负责重复请求`,
    },
    papers: [
      { t: 'Stripe: Idempotent Requests', y: 2024, url: 'https://docs.stripe.com/api/idempotent_requests' },
      { t: 'Google SRE Book: Handling Overload', y: 2016, url: 'https://sre.google/sre-book/handling-overload/' },
    ],
    quiz: [
      {
        q: '有了分布式锁，为什么还需要幂等键？',
        options: ['锁会过期，且不能防重试', '锁只保证同一时刻串行，重复请求仍会各执行一次', '为了省 Redis', '锁不支持并发'],
        answer: 1,
        why: '锁解决并发竞态，幂等键解决重复执行；超时重试、客户端重发都绕不开锁，但幂等键能兜住。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C24 */
  {
    id: 'posttrain',
    track: 'C',
    num: 'C24',
    title: '后训练与量化：SFT → DPO → PPO → GRPO',
    kicker: '2022–2026 · post-training',
    sub: '教格式、教偏好、教推理，再压到能上线',
    scene: 'posttrain',
    status: 'ready',
    intuition:
      'SFT 教格式，DPO/PPO 教偏好，GRPO 用组内相对优势省掉 critic。后训练决定「像不像助手」，<em>量化</em>决定「能不能便宜地上线」。',
    numbers: [
      { v: '万级', l: 'SFT 样本' },
      { v: '万对', l: 'DPO 偏好对' },
      { v: 'FP8', l: '权重存储约减半' },
      { v: 'INT4', l: '理想权重存储约 1/4' },
    ],
    mechanism: [
      'SFT：高质量示范，教格式与任务分布；数据质量 > 数量。',
      'DPO：偏好对直接优化，省掉奖励模型与在线采样；依赖偏好数据的一致性。',
      'PPO：奖励模型 + 在线采样 + KL 约束；可获得有效优化，但实现与调参成本高。',
      'GRPO：同一题采样一组，用组内相对优势替代 critic；适合有可验证奖励的推理任务。',
      '量化：FP8（E4M3/E5M2）是 8 位浮点，靠 scale 把张量映射进可表示范围；相对 INT8 通常有更大动态范围，但精度与校准难度取决于格式、粒度和硬件，H100 起有原生张量核心。',
      'INT8 常使用 scale，非对称量化还需要 zero-point；不能笼统说精度优于 FP8。INT4（AWQ/GPTQ）理想权重存储约 1/4，实际还含 scale 等开销；数学/代码是否明显掉点必须按任务实测。KV cache 也可量化，长上下文下收益更突出。',
      '底层两件事：tokenizer（BPE）决定词表大小与 token 成本；LayerNorm/RMSNorm 稳定训练，pre-LN 让深层更容易训。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '给 agent 做领域适配，顺序通常是：LoRA/SFT 教格式 → 偏好数据修行为 → 必要时再 RL。量化先上 8bit；4bit 要按任务回归，别只看显存。',
    },
    code: {
      label: 'DPO 与 GRPO 的目标',
      src: `# DPO：好回答相对参考模型概率上升，坏回答下降
loss_dpo = -logsigmoid(beta * ((logp_pi(y_w) - logp_ref(y_w))
                             - (logp_pi(y_l) - logp_ref(y_l))))

# GRPO：同一题采样 G 条，用组内标准化当优势
adv_i = (r_i - mean(r)) / (std(r) + eps)
loss_grpo = -sum(adv_i * logp_pi(y_i))   # 不需要 critic`,
    },
    papers: [
      { t: 'Training language models to follow instructions with human feedback', y: 2022, url: 'https://arxiv.org/abs/2203.02155' },
      { t: 'Direct Preference Optimization', y: 2023, url: 'https://arxiv.org/abs/2305.18290' },
      { t: 'DeepSeekMath (GRPO)', y: 2024, url: 'https://arxiv.org/abs/2402.03300' },
      { t: 'AWQ: Activation-aware Weight Quantization', y: 2023, url: 'https://arxiv.org/abs/2306.00978' },
    ],
    quiz: [
      {
        q: 'GRPO 相对 PPO 省掉了什么？',
        options: ['奖励模型', 'critic（价值网络），用组内相对优势代替', '采样', 'KL 约束'],
        answer: 1,
        why: 'GRPO 对同一题采样一组，用组内均值/方差标准化得到优势，省掉与策略同规模的价值网络。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C25 */
  {
    id: 'ragops',
    track: 'C',
    num: 'C25',
    title: 'RAG 工程：解析、切片、索引与增量',
    kicker: '2020–2026 · data engineering',
    sub: '80% 的问题在数据，不在模型',
    scene: 'ragops',
    status: 'ready',
    intuition:
      'RAG 的难点不在「调个向量库」，而在<em>数据工程</em>：PDF 解析、切片粒度、embedding 版本、索引结构、增量更新。这些决定召回上限。',
    numbers: [
      { v: '200–500', l: '切片字数' },
      { v: 'k₁=1.2', l: 'BM25 词频饱和' },
      { v: 'b=0.75', l: 'BM25 长度归一' },
      { v: 'k=60', l: 'RRF 融合常数' },
    ],
    mechanism: [
      '解析：PDF 表格/扫描件要 OCR + 版面还原；解析错，后面全错。表格要连表头一起切，否则 chunk 里只剩一串数字、没有含义。',
      '切片：按语义边界切（标题/段落），200–500 字，重叠 10–20% 防边界断裂。<b>父子块</b>是性价比最高的一招：用小块（200–300 字）建索引参与检索，命中后按 parent_id 取回它所属的大块（整节）送给模型——检索要准、生成要全，两种粒度各管一头。',
      '自包含：每个 chunk 单独看要能读懂。最便宜的做法是<b>注入标题路径</b>（“制度 v3 › 3 差旅标准 › 3.2 住宿标准”），把“该标准”“上述情况”这类指代锚住；贵一点的做法是让模型为每个 chunk 生成一句上下文说明（contextual retrieval）。',
      '去重：重复导入、同一段话出现在多份文档里，都会挤占 top-k。精确去重用内容哈希；近似去重用 MinHash / SimHash（汉明距离低于阈值判重）；跨文档近重复再看向量余弦。',
      'BM25：向量抓语义、BM25 抓专有名词与数字，两路都要。打分是 score = Σ IDF(qᵢ)·f·(k₁+1) / (f + k₁·(1−b+b·|D|/avgdl))：<b>k₁ 控制词频饱和</b>（出现 10 次不比出现 2 次强多少，上界是 k₁+1），<b>b 控制长度归一化</b>（长文档命中同一个词要打折）。IDF 用 +1 变体，避免高频词给负分。它是纯<b>词袋</b>：不懂同义词、不懂词序，所以必须和向量互补。',
      '字段权重（BM25F）：标题命中应比正文命中更重要，常见做法是给 heading 列 10 倍权重，两列分别算分再合并。',
      '中文分词是 BM25 的命门：分词错一个词，“住宿”就永远匹配不到“出差住”。没有 jieba 时可用“单字 + 二元组”索引，对中文意外地稳；编号（ERR-4021、A1234）要让 tokenizer 保留连字符，别被切碎。',
      '索引：HNSW（图，快）、IVF（聚类，省内存）、PQ（压缩，省显存）；百万级要分片。两路融合用 RRF：score = Σ 1/(k+rank)，k 常取 60——只看排名，天然绕开 BM25 与余弦分数量纲不可比的问题。',
      '增量：按内容哈希判断是否重算，只更新变更切片，软删除旧向量，后台合并。',
      '评估：Recall@k、MRR、引用准确率；先看召回，再看生成。',
    ],
    deep: [
      {
        q: 'BM25 的 k₁ 和 b 到底在调什么？',
        a: 'k₁ 控制词频饱和：分子是 f·(k₁+1)，分母是 f + k₁·norm，f 越大增益越小，上界趋近 (k₁+1)。k₁=0 退化成“只看有没有出现”，k₁ 太大就回到 TF-IDF“刷词得高分”的老毛病。b 控制长度归一化：norm = 1−b+b·|D|/avgdl，b=1 完全按长度打折，b=0 不打折。短文本库（FAQ、标题）常用 0.5~0.6；编号、代码类检索可以压到 0.2~0.4，因为此时“命中”本身比长度重要。1.2 / 0.75 是 Lucene 默认值，绝大多数场景不该先调它——<b>先把分词和字段权重做对，收益远大于调 k₁</b>。',
      },
      {
        q: '中文场景里 BM25 为什么会“完全失效”？',
        a: '三件事：① <b>分词</b>——没有空格，分词错一个词就永远匹配不上，“出差住 / 宿费”会把“住宿”切断；② <b>归一化</b>——全角标点、\u3000、软换行不处理，同一句话会变成不同 token 序列；③ <b>编号被切碎</b>——ERR-4021 若被拆成 err / 4021，精确匹配就废了。修法：业务词典 + 二元组兜底、tokenizer 保留 - . _、索引与查询用同一个 analyzer。BM25 的效果问题 90% 出在分词，不在公式。',
      },
      {
        q: 'RRF 为什么比“把两路分数加权相加”更省事？',
        a: 'BM25 分数无上界（0~30+），余弦有界（0~1），直接相加要先归一化，而归一化方式依赖分布，换个数据集就漂。RRF 只用排名：score = Σ 1/(k+rank)，k 常取 60。它对量纲免疫、不需要调权重；代价是丢掉“差距有多大”的信息——第 1 名 0.99 与第 2 名 0.20 被当成相邻。想利用差距，就在融合之后再加一层 cross-encoder 重排。',
      },
      {
        q: '切片粒度为什么不能一刀切？',
        a: '检索与生成对粒度的要求是相反的：块小 → 向量更聚焦、命中更准；块大 → 上下文更全、模型才答得出来。父子块把两者拆开：子块索引、父块喂模型。代价是多存一份原文、命中后多一次查表；收益通常是召回与答案质量同时上升。另一个常被忽略的点是<b>自包含</b>：即使块大小合适，缺了标题路径也会让“该标准”无处指代，向量和 BM25 都抓不到上下文。',
      },
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的检索质量取决于索引质量。上线前先量 Recall@20；如果召回不到，换生成模型没用。',
    },
    code: {
      label: '带重叠的语义切片',
      src: `chunks = []
for section in split_by_heading(doc):
    for i in range(0, len(section), size - overlap):
        chunks.append(section[i:i + size])
# 用内容哈希做增量：
h = sha1(chunk)
if h not in index: index.add(chunk, embedding(chunk))
# 旧版本软删除，后台定期合并段`,
    },
    papers: [
      { t: 'Efficient and Robust ANN Search Using HNSW', y: 2016, url: 'https://arxiv.org/abs/1603.09320' },
      { t: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP', y: 2020, url: 'https://arxiv.org/abs/2005.11401' },
    ],
    quiz: [
      {
        q: '切片重叠的主要作用是？',
        options: ['减少存储', '避免关键信息正好被切在边界上而丢失', '加快 embedding', '提升向量维度'],
        answer: 1,
        why: '重叠让相邻片段共享一部分上下文，边界处的句子不会因为被切断而检索不到。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C26 */
  {
    id: 'sysdesign',
    track: 'C',
    num: 'C26',
    title: '系统设计：客服、知识库、Coding Agent',
    kicker: '2024–2026 · system design',
    sub: '边界、容量、失败路径',
    scene: 'sysdesign',
    status: 'ready',
    intuition:
      '系统设计题考的不是「画满框」，而是<em>边界 + 容量 + 失败路径</em>：QPS 多少、P99 要求、数据一致性、哪一步会挂、挂了怎么办。',
    numbers: [
      { v: '2.9 QPS', l: '1 万 DAU 峰值示例' },
      { v: '4.6GB', l: '300 万切片原始向量' },
      { v: '30min', l: '会话 TTL' },
      { v: '5–30min', l: '单任务时长' },
    ],
    mechanism: [
      '客服 agent：网关 → 会话存储 → agent → 业务工具 → 审批 → 审计；先问一次解决率与 P99。',
      'RAG 知识库：离线（解析→切片→索引）+ 在线（检索→rerank→生成）；容量按文档数×切片数×维度估算。',
      'Coding agent：仓库索引 → 定位 → 沙箱改测 → PR；失败回路与人工评审是必答项。',
      '回答结构：需求澄清 → 容量估算 → 架构图 → 失败路径 → 指标与取舍。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '面试里最容易被追问的是「哪里会挂」：模型超时、工具限流、检索为空、写操作重试。每个都要有降级方案。',
      link: { to: 'codingagents', label: '看 C36：14 个真实产品怎么取舍' },
    },
    code: {
      label: '容量估算（面试白板）',
      src: `# 1 万 DAU，人均 5 次会话，峰值系数 5
mean_qps = 10_000 * 5 / 86_400       # ≈ 0.58 QPS
peak_qps = mean_qps * 5              # ≈ 2.9 QPS
# 每会话 8 轮，每轮 1 次模型调用 → 峰值约 23 次/秒
# 向量：300 万切片 × 768 维 × 2B = 4.6 GB（fp16），索引与副本另计
# 会话：1 万在线会话 × 假设 1 MB/会话 → Redis 约 10 GB；TTL 不决定单条大小`,
    },
    papers: [
      { t: 'WebArena: A Realistic Web Environment for Building Autonomous Agents', y: 2023, url: 'https://arxiv.org/abs/2307.13854' },
    ],
    quiz: [
      {
        q: '系统设计题里最容易被忽略、但面试官最想听的是？',
        options: ['用了哪个向量库', '容量估算与失败路径', '模型参数规模', '前端框架'],
        answer: 1,
        why: '画框谁都会；能算出 QPS/显存/延迟预算，并说清某一步挂了怎么降级，才说明你真的做过。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C27 */
  {
    id: 'interview',
    track: 'C',
    num: 'C27',
    title: '面试表达：讲决策，不讲名词',
    kicker: '2024–2026 · behavioral',
    sub: '面试官打分的是过程，不是技术栈',
    scene: 'interview',
    status: 'ready',
    intuition:
      '面试官记住的不是「你用了 RAG 和 LangChain」，而是「你为什么这么选、怎么衡量、失败怎么复盘」。同样的项目，讲法不同，分数差一倍。',
    numbers: [
      { v: 'STAR', l: '结构' },
      { v: '4 维', l: '决策/指标/复盘/选型' },
      { v: '3 类', l: '行为题：冲突/优先级/失败' },
      { v: '3min', l: '项目主版本' },
    ],
    mechanism: [
      '决策：先讲约束（延迟/成本/团队），再讲候选方案，最后讲为什么选它。',
      '指标：至少一个前后对比数字（失败率、P95、成本），并说明怎么量的。',
      '复盘：讲一次失败（超时/幻觉/注入），以及你加了什么防线。',
      '选型：能说出「什么场景不该用 agent」，比会用什么框架更加分。',
      '行为面：冲突用「先对齐目标，再拆事实/情绪」，优先级用「影响×成本」排序，失败讲「根因+防线」而不是甩锅。',
      '反问：问团队当前最大的技术风险、评估怎么做、上线流程；这比问薪资更能体现你在挑团队。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 项目天然有大量决策点（拆不拆、用不用 RAG、上不上多 agent）。把每个决策的约束和数字讲清楚，就是最好的项目叙事。',
    },
    code: {
      label: '三分钟项目模板',
      src: `1. 背景与约束：日活 1 万、P99 < 5s、预算 $0.02/次
2. 方案与取舍：单 agent → 拆三段（为什么）
3. 关键改动：rerank top10→5，失败率 18%→6%
4. 失败与防线：超时重试导致重复扣款 → 幂等键
5. 结果与反思：一次解决率 62%→78%，下一步做记忆
# 每个数字都要能解释怎么来的`,
    },
    papers: [],
    deep: [
      { q: '被问“你和同事冲突怎么办”怎么答？', a: '先讲目标一致（都在保上线），再讲事实与分歧点，最后讲怎么用数据/小实验收敛；不要讲“我赢了”。' },
      { q: '“多个需求抢资源”怎么答？', a: '按影响×成本排序，给出取舍依据和沟通结果；承认被砍掉的那项，并说明为什么可接受。' },
      { q: '反问该问什么？', a: '问团队当前最大的技术风险、评测/上线流程、这个岗位半年内最重要的产出；避免只问薪资与加班。' },
    ],
    compare: {
      title: '行为面四类题',
      cols: ['题型', '考什么', '回答骨架'],
      rows: [
        ['冲突', '协作与立场', '目标→事实→分歧→收敛'],
        ['优先级', '判断力', '影响×成本→取舍→沟通'],
        ['失败', '复盘能力', '现象→根因→修复→预防'],
        ['影响力', '推动力', '背景→阻力→动作→结果'],
      ],
    },
    quiz: [
      {
        q: '项目介绍里最能加分的部分是？',
        options: ['技术栈列表', '一个具体决策 + 前后对比数字 + 一次失败复盘', '模型参数量', '团队规模'],
        answer: 1,
        why: '面试官通过决策和数字判断你是否真的主导过；失败复盘体现工程成熟度。',
      },
    ],
  },
];
