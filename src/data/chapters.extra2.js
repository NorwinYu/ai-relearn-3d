/** 模型侧补全：VLM、数据工程、长上下文 */

export const EXTRA2_CHAPTERS = [
  {
    id: 'vlm',
    track: 'B',
    num: 'B12',
    title: '多模态理解：VLM 怎么“看”图',
    kicker: '2023–2026 · vision-language',
    sub: '图像切成 token，投影进语言模型',
    scene: 'vlm',
    status: 'ready',
    intuition:
      'VLM 的核心不是“再造一个模型”，而是<em>把图像变成 token</em>：ViT 编码 patch，projector 把维度对齐到 LLM，再和文本 token 拼在一起做自回归。',
    numbers: [
      { v: '576', l: '336px 图像 token 数' },
      { v: '14×14', l: 'ViT patch 大小' },
      { v: '2–4 层', l: 'MLP projector' },
      { v: '64–256', l: 'Q-Former 查询 token' },
    ],
    mechanism: [
      '视觉编码：图像切 14×14 patch → ViT → 每 patch 一个向量；336×336 得到 576 个 patch token。',
      'Projector：linear / 2–4 层 MLP 把视觉维度映射到 LLM 的 d；Q-Former 用固定数量 query 压缩成 64–256 个 token。',
      '融合：图像 token 与文本 token 拼成一条序列，喂给 decoder-only LLM；也有 cross-attention 的融合方式（Flamingo）。',
      '高分辨率：文档/图表要切片（tiling）+ 位置编码插值，否则小字看不清；代价是 token 数翻几倍。',
      'Grounding：让模型输出框/点坐标，需要专门的检测头或坐标 token；纯生成容易“说得出、指不准”。',
      '视频理解：按帧采样 + 时序编码，或把多帧拼成一张图；token 数随时长线性涨，先做关键帧筛选。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'CUA 的截图理解、文档问答、图表读取都靠 VLM；token 数直接决定每步成本，所以要做切片与压缩。',
    },
    code: {
      label: '图像 token 是怎么拼进去的',
      src: `patches = split(image, 14)           # 576 个 patch
z = vit(patches)                       # [576, d_vit]
v = projector(z)                       # [576, d_llm]
tokens = concat([text_tokens, v])      # 拼成一条序列
logits = llm(tokens)                   # 自回归解码
# Q-Former: q = cross_attn(queries, z) -> 固定 64 个 token`,
    },
    papers: [
      { t: 'Visual Instruction Tuning (LLaVA)', y: 2023, url: 'https://arxiv.org/abs/2304.08485' },
      { t: 'Qwen-VL: A Versatile Vision-Language Model', y: 2023, url: 'https://arxiv.org/abs/2308.12966' },
      { t: 'Flamingo: a Visual Language Model for Few-Shot Learning', y: 2022, url: 'https://arxiv.org/abs/2204.14198' },
    ],
    quiz: [
      {
        q: '336×336 图像、14×14 patch，图像 token 数是多少？',
        options: ['256', '576', '1024', '64'],
        answer: 1,
        why: '(336/14)² = 24² = 576；分辨率翻倍，token 数变 4 倍。',
      },
    ],
    deep: [
      { q: 'Q-Former 和 MLP projector 怎么选？', a: 'MLP 简单、保留全部 patch，效果好但 token 多；Q-Former 用固定 query 压缩，token 少、适合多图/视频，但会丢细节。' },
      { q: '为什么文档 OCR 要切片？', a: '小字在 336px 下每字符不到 2px，ViT 看不清；切成多块高分辨率子图再拼 token，才能读清表格与脚注。' },
      { q: 'VLM 的幻觉为什么难查？', a: '模型会“看图说话”编细节；要靠 grounding 评测（框/点是否落在物体上）和引用回原图，不能只看文本流畅度。' },
    ],
    compare: {
      title: 'VLM 方案对比',
      cols: ['方案', '视觉编码', '融合', 'token 数', '适合'],
      rows: [
        ['LLaVA', 'CLIP ViT', 'MLP 拼接', '576+', '通用图文'],
        ['Qwen-VL', 'ViT + 切片', 'MLP/Resampler', '可调', '文档/中文'],
        ['Flamingo', 'ViT', 'cross-attn', '少', '多图/视频'],
        ['Q-Former', 'ViT', 'query 压缩', '64–256', '长视频/多图'],
      ],
    },
    calc: {
      q: '一张 336px 图 + 500 字问题，大概多少 token？',
      formula: `图像：576 token
文本：500 字 / 1.5 ≈ 333 token
合计 ≈ 909 token
若切片成 4 块高分辨率：576×4 + 333 ≈ 2,637 token`,
      answer: '切片能把小字读清，但 token 直接翻 4 倍；文档场景要按页做取舍。',
    },
  },

  {
    id: 'dataeng',
    track: 'D',
    num: 'D12',
    title: '预训练数据工程：去重、过滤与配比',
    kicker: '2020–2026 · data pipeline',
    sub: '数据决定上限，清洗决定下限',
    scene: 'dataeng',
    status: 'ready',
    intuition:
      '预训练数据不是“爬下来就训”：<em>去重、质量过滤、配比、合成</em>四步决定同样的算力能换多少能力；污染检测决定评测可不可信。',
    numbers: [
      { v: '10–30%', l: '去重可删比例' },
      { v: '1T+', l: '常见 token 量' },
      { v: '50/30/20', l: '代码/网页/书 配比' },
      { v: '1–5%', l: '合成数据占比' },
    ],
    mechanism: [
      '抽取与语言识别：从网页/PDF/代码里抽正文，去掉导航与模板；语言识别决定多语言配比。',
      '质量过滤：困惑度、分类器打分、规则（长度/符号比/重复率）；阈值越高越干净，但会丢长尾。',
      '去重：精确哈希 + MinHash 近邻；重复样本让模型“背题”，还会放大评测污染。',
      '配比：代码/网页/书/论文按比例混合，代码比例高通常提升推理；配比要靠小模型消融，不是拍脑袋。',
      '合成数据：强模型生成 + 规则/弱模型过滤 + 人工抽检；能补长尾，但会放大自身偏差。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的轨迹数据同样要清洗：失败轨迹、重复工具调用、泄露的 PII 都要过滤，否则微调后只会更会犯错。',
    },
    code: {
      label: 'MinHash 去重 + 配比',
      src: `for doc in corpus:
    if exact_hash(doc) in seen: continue
    sig = minhash(doc, k=128)
    if lsh_query(sig) > 0.8: continue   # 近重复
    if quality_score(doc) < 0.6: continue
    seen.add(exact_hash(doc)); kept.append(doc)

mix = sample(kept, {"code": 0.5, "web": 0.3, "book": 0.2})`,
    },
    papers: [
      { t: 'Deduplicating Training Data Makes Language Models Better', y: 2021, url: 'https://arxiv.org/abs/2107.06499' },
      { t: 'The FineWeb Datasets: Decanting the Web for the Finest Text Data', y: 2024, url: 'https://arxiv.org/abs/2406.17557' },
    ],
    quiz: [
      {
        q: '去重为什么能提升效果？',
        options: ['减少显存', '减少记忆重复样本、降低污染，让模型泛化', '加快 tokenizer', '提升词表'],
        answer: 1,
        why: '重复样本让模型记住而不是泛化，还会放大评测集泄漏；去重后同样算力见到更多不同内容。',
      },
    ],
    deep: [
      { q: '质量过滤的阈值怎么定？', a: '用小模型在验证集上做消融：阈值太高会丢长尾与低资源语言，太低会引入噪声；按下游任务而不是“干净度”选。' },
      { q: '合成数据什么时候有用？', a: '补长尾格式、指令多样性、难例；但要用强模型生成 + 过滤 + 人工抽检，比例控制在 1–5%，否则模型会学自己的偏差。' },
      { q: '污染检测怎么做？', a: '对评测题做 n-gram/embedding 近邻搜索训练集；命中就剔除或换题，报告里注明 held-out 集与截止日期。' },
    ],
    compare: {
      title: '清洗手段的取舍',
      cols: ['手段', '收益', '代价', '建议'],
      rows: [
        ['精确去重', '删重复、便宜', '漏近重复', '必做'],
        ['MinHash', '抓近重复', '参数敏感', '10–30% 删除'],
        ['困惑度过滤', '去乱码', '丢长尾', '阈值小步调'],
        ['分类器过滤', '去低质', '有偏', '人工抽检'],
        ['合成数据', '补长尾', '放大偏差', '≤5%'],
      ],
    },
    calc: {
      q: '10T 原始 token，去重 25%、过滤 30%，剩多少？',
      formula: `10T × (1−0.25) × (1−0.30)
= 10T × 0.75 × 0.70
= 5.25T token
按 20 token/参数 → 约 260B 参数模型训一遍`,
      answer: '清洗会砍掉近一半数据；配比与重复训练（epoch）要一起算进 token 预算。',
    },
  },

  {
    id: 'longctx',
    track: 'B',
    num: 'B13',
    title: '长上下文：RoPE 外推、RingAttention 与 KV 压缩',
    kicker: '2023–2026 · long context',
    sub: '把 4k 拉到 1M，靠三件事',
    scene: 'longctx',
    status: 'ready',
    intuition:
      '长上下文的瓶颈不是“能不能塞”，而是<em>注意力 O(n²)、KV cache 线性涨、位置外推会失真</em>。三条线：RoPE 外推、序列并行、KV 压缩。',
    numbers: [
      { v: '4k→1M', l: '上下文跨度' },
      { v: 'O(n²)', l: '全注意力' },
      { v: 'Ring', l: '序列并行' },
      { v: '4–8×', l: 'KV 压缩' },
    ],
    mechanism: [
      'RoPE 外推：NTK-aware 改基数、YaRN 分段插值、位置插值（PI）；目标是在更长位置上也保持相对距离。',
      '序列并行：RingAttention 把序列切块放到多卡，KV 块沿环传递，显存从 O(n²) 降到 O(n/卡数)。',
      'KV 压缩：GQA/MQA、KV 量化（fp8/int8）、稀疏/滑窗、H2O 类淘汰；长上下文先爆的是缓存不是权重。',
      'lost-in-the-middle：模型对开头/结尾更敏感，中间信息利用率低；要靠重排、分段摘要、检索式长上下文。',
      '评测：RULER、LongBench、needle-in-a-haystack；只看“能塞 1M”不算，要看 1M 下的检索与推理准确率。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '代码库/长文档 agent 要么上长上下文（贵），要么做检索+分段（便宜）；1M 上下文的 KV cache 可能比模型权重还大。',
    },
    code: {
      label: 'RoPE 基数缩放与 RingAttention',
      src: `# YaRN / NTK：把 RoPE 基数按长度放大
base = 10000 * (scale ** (dim / (dim - 2)))
freq = 1.0 / (base ** (arange(0, dim, 2) / dim))

# RingAttention：序列切块，KV 沿环传
for step in range(world_size):
    kv = recv_from_prev()
    out += attn(q_local, kv)
    send_to_next(kv)`,
    },
    papers: [
      { t: 'RoFormer: Enhanced Transformer with Rotary Position Embedding', y: 2021, url: 'https://arxiv.org/abs/2104.09864' },
      { t: 'YaRN: Efficient Context Window Extension of Large Language Models', y: 2023, url: 'https://arxiv.org/abs/2309.00071' },
      { t: 'Ring Attention with Blockwise Transformers for Near-Infinite Context', y: 2023, url: 'https://arxiv.org/abs/2310.01889' },
    ],
    quiz: [
      {
        q: '长上下文最直接的成本瓶颈是？',
        options: ['权重显存', 'KV cache 随长度线性增长', '词表大小', 'batch 大小'],
        answer: 1,
        why: '权重固定，KV cache 随 batch×长度×层数×头数线性涨；1M 上下文常常先爆缓存。',
      },
    ],
    deep: [
      { q: '为什么 RoPE 外推会失真？', a: '训练只见过有限位置的相位分布，超出后高频维度旋转过快、注意力无法区分远近；NTK/YaRN 通过改基数或插值把频率拉回训练分布。' },
      { q: 'RingAttention 的代价是什么？', a: 'KV 块要在卡间环形传递，通信量与卡数、序列长度成正比；计算能掩盖部分通信，但跨节点带宽会成为瓶颈。' },
      { q: '1M 上下文的 KV cache 有多大？', a: '7B/32 层/32 头/128 维、fp16：2×32×32×128×1M×2B ≈ 512GB；GQA 8 头降到 128GB，仍需要多卡或压缩。' },
    ],
    compare: {
      title: '长上下文的三条路线',
      cols: ['路线', '做法', '收益', '代价'],
      rows: [
        ['RoPE 外推', 'NTK/YaRN/PI', '不改结构', '远距离精度下降'],
        ['序列并行', 'Ring/环传递', '显存线性分摊', '通信瓶颈'],
        ['KV 压缩', 'GQA/量化/淘汰', '缓存降 4–8×', '细节召回下降'],
        ['检索式', '分段+召回', '便宜', '跨段推理弱'],
      ],
    },
    calc: {
      q: '7B、32 层、32 头、128 维、1M 上下文，KV cache 多大？',
      formula: `2 × L × H × d × T × bytes
= 2 × 32 × 32 × 128 × 1e6 × 2
≈ 512 GB
GQA（8 个 KV 头）→ 128 GB
fp8 → 64 GB`,
      answer: '1M 上下文单条就要几百 GB；GQA + fp8 才能压到可服务范围。',
    },
  },
];
