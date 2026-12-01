/** Track D · 基建与前沿 */

export const INFRA_CHAPTERS = [
  {
    id: 'training',
    track: 'D',
    num: 'D1',
    title: '训练工程：显存、并行与通信',
    kicker: '2020–2026 · distributed training',
    sub: '四块显存决定你能不能开训',
    scene: 'training',
    status: 'ready',
    intuition:
      '训练大模型不是「写个 loss 反传」那么简单：<em>参数、梯度、优化器状态、激活</em>四块显存决定能不能放下一张卡；放不下就得上 ZeRO、张量并行、流水并行，而每一种都在换通信。',
    numbers: [
      { v: '7B', l: 'fp16 权重 14GB' },
      { v: '12B/参数', l: 'Adam 混合精度状态' },
      { v: '80GB', l: 'A100 显存' },
      { v: '8×', l: 'ZeRO-3 分片' },
    ],
    mechanism: [
      '权重 fp16 每参数 2 字节；梯度同尺寸；Adam 还要 fp32 一阶/二阶矩 + master weight，合计约 12 字节/参数。',
      '激活值与 batch × 序列长度 × 层数成正比；梯度检查点（重计算）用算力换显存，通常能省 5–10 倍。',
      'ZeRO-1/2/3 分别切优化器状态、梯度、参数；切得越细，通信越多，但单卡占用越低。',
      '再往上就是张量并行（层内切矩阵）、流水并行（按层切段）、数据并行（复制模型）；通信拓扑决定扩展效率。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '全参微调 7B 至少要 8×80G；LoRA 只训练低秩增量，7B 在单张 24–48G 卡上就能跑。选方案前先按四块显存算一遍，比试错便宜。',
    },
    code: {
      label: '训练显存估算',
      src: `P = 7e9                       # 参数量
w  = P * 2 / 1e9              # 权重 fp16 (GB)
g  = P * 2 / 1e9              # 梯度
opt = P * 12 / 1e9            # Adam fp32 状态 + master
act = batch * seq * hidden * layers * 2 / 1e9 * 10
total = w + g + opt + act
# ZeRO-3：w/g/opt 各切 N 份，激活仍按单卡算`,
    },
    papers: [
      { t: 'ZeRO: Memory Optimizations Toward Training Trillion Parameter Models', y: 2019, url: 'https://arxiv.org/abs/1910.02054' },
      { t: 'Megatron-LM: Training Multi-Billion Parameter Language Models', y: 2019, url: 'https://arxiv.org/abs/1909.08053' },
    ],
    quiz: [
      {
        q: '7B 模型做全参 Adam 微调，优化器状态大约占多少？',
        options: ['14 GB', '28 GB', '84 GB', '7 GB'],
        answer: 2,
        why: 'Adam 混合精度通常要 fp32 一阶矩、二阶矩和 master weight，约 12 字节/参数，7B × 12B ≈ 84GB。',
      },
    ],
  },

  {
    id: 'serving',
    track: 'D',
    num: 'D2',
    title: '推理服务：prefill、decode 与连续批处理',
    kicker: '2022–2026 · inference serving',
    sub: '把 GPU 填满，比换更快的卡更有效',
    scene: 'serving',
    status: 'ready',
    intuition:
      '推理分两段：<em>prefill</em> 一次算完整个 prompt（算力密集），<em>decode</em> 一个一个吐 token（显存带宽密集）。服务端的核心工作是把这两段交错排进同一张卡。',
    numbers: [
      { v: 'TTFT', l: '首 token 延迟' },
      { v: 'TPOT', l: '每 token 延迟' },
      { v: 'PagedAttention', l: 'KV 分页' },
      { v: '2–5×', l: '连续批处理吞吐提升' },
    ],
    mechanism: [
      'prefill 阶段并行处理整段 prompt，决定 TTFT；decode 阶段每步只算一个 token，受 KV cache 读取带宽限制。',
      '连续批处理（continuous batching）：请求完成即退出、新请求随时插入，GPU 不再等最长的那条。',
      'PagedAttention 把 KV cache 切成固定大小的块，按需分配，减少碎片；prefix caching 复用相同系统提示的 KV。',
      'chunked prefill 把长 prompt 切块，与 decode 交错，避免一个长请求卡住所有人；投机解码用小模型草稿换加速。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 多轮调用对 TTFT 极敏感；系统提示固定，prefix cache 命中能省掉大半 prefill。并发上来后，连续批处理决定单位成本。',
    },
    code: {
      label: '一次请求的两段',
      src: `prefill = model(prompt)            # 并行，算 TTFT
kv = prefill.kv_cache
for t in range(max_new_tokens):
    logits = model.decode(last_token, kv)   # 每步一个 token
    last_token = sample(logits)
# 服务端把多个请求的 decode 步拼成一个 batch
# 新请求的 prefill 插在 decode 步之间（chunked prefill）`,
    },
    papers: [
      { t: 'Efficient Memory Management for LLM Serving with PagedAttention (vLLM)', y: 2023, url: 'https://arxiv.org/abs/2309.06180' },
      { t: 'Orca: A Distributed Serving System for Transformer-Based Generative Models', y: 2022, url: 'https://www.usenix.org/conference/osdi22/presentation/yu' },
    ],
    quiz: [
      {
        q: '连续批处理主要解决什么问题？',
        options: ['减少模型参数', '请求长度不一时 GPU 空转、利用率低', '降低显存', '加快单条请求'],
        answer: 1,
        why: '静态 batch 要等最长请求结束；连续批处理让完成的请求退出、新请求插入，把空转填满，吞吐显著上升。',
      },
    ],
  },

  {
    id: 'diffusion',
    track: 'D',
    num: 'D3',
    title: '生成模型：扩散、视频与语音',
    kicker: '2020–2026 · generative models',
    sub: '学的是去噪，不是画图',
    scene: 'diffusion',
    status: 'ready',
    intuition:
      '扩散模型学的是<em>去噪</em>：先把图加噪到纯噪声，再训练网络一步步还原。步数是质量与成本的旋钮；放到潜空间里做，成本再降一个量级。',
    numbers: [
      { v: '1000', l: 'DDPM 训练步' },
      { v: '20–50', l: '推理采样步' },
      { v: '8×', l: '潜空间压缩' },
      { v: '7', l: '常用 CFG' },
    ],
    mechanism: [
      '前向：按 schedule 逐步加高斯噪声，最后接近纯噪声；反向：网络预测噪声，逐步去掉。',
      'Latent Diffusion：先用 VAE 把图压到 1/8 分辨率，在潜空间扩散，再解码回像素，算力大幅下降。',
      'classifier-free guidance：同时算有条件/无条件预测，用 guidance scale 放大条件影响，越大越贴 prompt、越容易过饱和。',
      '视频扩散在时间维上加注意力；语音则常用扩散或流匹配做声码器/TTS，ASR 仍是编码器 + CTC/attention。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '多模态 agent 的「输出端」常接扩散生成图/视频；理解步数与 guidance 的取舍，才能给用户合理的延迟与成本预期。',
    },
    code: {
      label: '反向去噪循环',
      src: `x = randn_like(image)              # 纯噪声
for t in reversed(range(T)):
    eps = model(x, t, cond)        # 预测噪声
    x = scheduler.step(eps, x, t)  # 去掉一点噪声
return x                           # 生成的图
# latent diffusion：x 在 VAE 潜空间，最后 vae.decode(x)`,
    },
    papers: [
      { t: 'Denoising Diffusion Probabilistic Models', y: 2020, url: 'https://arxiv.org/abs/2006.11239' },
      { t: 'High-Resolution Image Synthesis with Latent Diffusion Models', y: 2021, url: 'https://arxiv.org/abs/2112.10752' },
    ],
    quiz: [
      {
        q: 'Latent Diffusion 相对像素扩散省在哪？',
        options: ['步数更少', '在 1/8 分辨率的潜空间扩散，算力按面积下降', '不需要 VAE', '不需要文本条件'],
        answer: 1,
        why: '扩散的计算量与分辨率平方相关；先压缩到潜空间，再解码，能在几乎不损失质量的情况下大幅降低算力。',
      },
    ],
  },

  {
    id: 'frontier',
    track: 'D',
    num: 'D4',
    title: '架构前沿：全注意力之外',
    kicker: '2023–2026 · beyond attention',
    sub: '用状态压缩换 O(n)',
    scene: 'frontier',
    status: 'ready',
    intuition:
      '全注意力是 O(n²) 的全连接；滑窗、线性注意力、SSM（Mamba）都在做同一件事：<em>用有限状态压缩历史</em>，把复杂度降到 O(n)，代价是精确回忆变弱。',
    numbers: [
      { v: 'O(n²)', l: '全注意力' },
      { v: 'O(n)', l: '线性 / SSM' },
      { v: 'w', l: '滑窗大小' },
      { v: '2023', l: 'Mamba' },
    ],
    mechanism: [
      '滑窗注意力：每个 token 只看最近 w 个，复杂度 O(n·w)；长程信息靠堆层或少量全局 token。',
      '线性注意力：把 softmax 换成可结合的特征映射，先算 KᵀV 再乘 Q，复杂度 O(n·d²)。',
      'SSM / Mamba：用可学习的状态转移递推压缩历史，训练可并行、推理 O(1) 状态；对精确检索类任务偏弱。',
      '混合架构常见：大部分层用线性/SSM，少数层保留全注意力，兼顾效率与回忆。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '长上下文 agent 的成本由注意力复杂度和 KV cache 决定。架构选择会直接影响「能不能塞 1M token」以及每步多贵。',
    },
    code: {
      label: '三种混合模式',
      src: `# 全注意力：每个位置看所有位置
attn = softmax(Q @ K.T) @ V          # O(n^2)

# 滑窗：只看最近 w 个
mask = band_mask(n, w)               # O(n*w)

# 线性注意力：先聚合再查询
S = K.T @ V                          # d x d 状态
out = Q @ S                          # O(n*d^2)

# SSM：递推状态
h = A * h + B * x                    # 每步 O(1) 状态`,
    },
    papers: [
      { t: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces', y: 2023, url: 'https://arxiv.org/abs/2312.00752' },
      { t: 'Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention', y: 2020, url: 'https://arxiv.org/abs/2006.16236' },
    ],
    quiz: [
      {
        q: 'SSM/线性注意力相对全注意力的主要取舍是？',
        options: ['参数更少', '复杂度降到 O(n)，但精确回忆长程细节的能力下降', '不能训练', '不支持并行'],
        answer: 1,
        why: '它们把历史压进固定大小的状态，省掉 n² 的交互；代价是需要精确查找某个早期 token 时，信息已被压缩。',
      },
    ],
  },

  {
    id: 'data',
    track: 'D',
    num: 'D5',
    title: '数据与 tokenizer：成本的第一性原理',
    kicker: '2016–2026 · data pipeline',
    sub: '词表决定单价，数据决定上限',
    scene: 'data',
    status: 'ready',
    intuition:
      'tokenizer 决定一句话要花多少 token，也就决定了 API 账单；数据质量与去重决定模型上限。这两件事都不性感，但最影响结果。',
    numbers: [
      { v: '50k–200k', l: '常见词表' },
      { v: '1.5', l: '汉字 / token 约值' },
      { v: '10–30%', l: '去重可删比例' },
      { v: 'BPE', l: '主流算法' },
    ],
    mechanism: [
      'BPE 从字符开始，反复合并最高频的相邻对；词表越大，单句 token 越少，但 embedding 与 softmax 越贵。',
      '中文常见 1–2 字/token，英文约 4 字符/token；同一段话在不同 tokenizer 下成本能差 30%。',
      '数据管线：抽取 → 语言识别 → 质量过滤（困惑度/分类器）→ 去重（MinHash/精确）→ 配比。',
      '合成数据能补长尾，但会放大模型自身的偏差；要用强模型生成 + 弱模型过滤 + 人工抽检。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '算 agent 成本时先数 token：中文按 1.5 字/token 估，英文按 4 字符/token 估；长文档切块后 token 会变多，别只按字数算钱。',
    },
    code: {
      label: 'BPE 的一轮合并',
      src: `vocab = list(set(text))                 # 初始：字符
for step in range(num_merges):
    pairs = Counter(zip(tokens, tokens[1:]))
    a, b = pairs.most_common(1)[0][0]     # 最高频相邻对
    tokens = merge(tokens, a, b)           # 合并成新 token
    vocab.append(a + b)
# 词表越大 -> 序列越短 -> 单 token 越便宜但模型越贵`,
    },
    papers: [
      { t: 'Neural Machine Translation of Rare Words with Subword Units (BPE)', y: 2015, url: 'https://arxiv.org/abs/1508.07909' },
      { t: 'Deduplicating Training Data Makes Language Models Better', y: 2021, url: 'https://arxiv.org/abs/2107.06499' },
    ],
    quiz: [
      {
        q: '词表变大，最直接的变化是？',
        options: ['序列变长', '同样文本的 token 数变少，但 embedding/输出层参数变多', '训练更快', '不需要 BPE'],
        answer: 1,
        why: '更大的词表能合并更长的片段，序列变短；但 embedding 矩阵与 softmax 随词表线性增长。',
      },
    ],
  },

  {
    id: 'ecosystem',
    track: 'D',
    num: 'D6',
    title: '生态与框架：每一层该用什么',
    kicker: '2023–2026 · ecosystem',
    sub: '模型、推理、编排、协议、评测',
    scene: 'ecosystem',
    status: 'ready',
    intuition:
      'AI 工程是分层的：<em>模型 → 推理 → 编排 → 协议 → 评测/观测</em>。每一层都有事实标准，选错层会让后面全是胶水代码。',
    numbers: [
      { v: 'vLLM', l: '推理服务' },
      { v: 'LangGraph', l: '有状态编排' },
      { v: 'MCP', l: '工具协议' },
      { v: 'Langfuse', l: 'trace / 评测' },
    ],
    mechanism: [
      '推理层：vLLM / SGLang / TensorRT-LLM 负责批处理、KV 管理、量化；本地则用 Ollama / llama.cpp。',
      '编排层：LangGraph 用图与检查点做有状态流程；LlamaIndex 偏检索；AutoGen/CrewAI 偏多 agent。',
      '协议层：MCP 接工具与数据，A2A 接 agent 间协作；函数调用是最底层的通用能力。',
      '评测与观测：Langfuse / LangSmith 做 trace 与数据集；自建回归集才是验收标准。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '别重复造轮子：推理交给 vLLM，编排用图框架，工具走 MCP，观测用 trace 平台。你真正要写的是业务工具、评估集与失败处理。',
    },
    code: {
      label: '一个典型技术栈',
      src: `serving  = vLLM(model, tensor_parallel=2)
graph    = LangGraph().add_node("plan", plan).add_node("act", act)
tools    = MCPClient(["weather", "db"])       # 工具协议
observe  = Langfuse()                          # trace + 数据集
evals    = load_jsonl("evals/agent.jsonl")     # 自己的回归集
# 业务代码只写：节点、工具、评估与重试`,
    },
    papers: [
      { t: 'vLLM: Easy, Fast, and Cheap LLM Serving', y: 2023, url: 'https://arxiv.org/abs/2309.06180' },
      { t: 'Model Context Protocol', y: 2024, url: 'https://modelcontextprotocol.io' },
    ],
    quiz: [
      {
        q: '哪一层最应该自建、而不是直接用现成框架？',
        options: ['推理服务', '业务工具与评估集', '协议', '观测平台'],
        answer: 1,
        why: '推理、协议、观测都有成熟方案；业务工具和评估集是你的领域知识，外包不出去。',
      },
    ],
  },
];
