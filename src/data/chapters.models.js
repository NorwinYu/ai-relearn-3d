/** 模型与部署：MoE 深入、本地跑 LLM、模型全景（2026-11 更新） */

export const MODEL_CHAPTERS = [
  {
    id: 'moedeep',
    track: 'B',
    num: 'B11',
    title: 'MoE 深入：路由、共享专家与专家并行',
    kicker: '2021–2026 · mixture of experts',
    sub: '总参数 1.6T，每 token 只算 49B',
    scene: 'moedeep',
    status: 'ready',
    intuition:
      'MoE 把 FFN 拆成很多专家，每个 token 只走 top-k 个。<em>总参数决定容量，激活参数决定成本</em>；2026 的旗舰几乎全是 MoE：DeepSeek-V4-Pro 1.6T/49B、Kimi K3.1 2.8T、Qwen3.8-Max 2.4T。',
    numbers: [
      { v: '1.6T/49B', l: 'DeepSeek-V4-Pro' },
      { v: '2.8T', l: 'Kimi K3 总参数' },
      { v: '13B', l: 'V4-Flash 激活' },
      { v: 'top-2', l: '常用激活' },
    ],
    mechanism: [
      '路由：给每个 token 打分，取 top-k 专家，按 softmax 权重加权求和；k 越大质量越好、算力越高。',
      '细粒度专家：把 FFN 切得更小更多，组合空间更大；DeepSeek-V4 用 token-wise 压缩 + DSA 稀疏注意力配合 MoE。',
      '共享专家：所有 token 都走 1–2 个专家，承担通用知识，减少路由波动；其余专家做特化。',
      '负载均衡：加辅助损失或容量因子，防止少数专家被挤爆、其余闲置；训练和推理都要监控专家利用率。',
      '专家并行（EP）：专家分散到不同卡，token 需要 all-to-all 通信；EP 越大显存越省，通信越贵。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'MoE 模型的推理成本看激活参数，不是总参数；但显存要装下所有专家。本地部署时"参数大但激活小"的模型更划算。',
    },
    code: {
      label: 'Top-k 路由 + 辅助损失',
      src: `logits = router(x)                 # [tokens, E]
w, idx = logits.topk(k=2, dim=-1)  # 选 2 个专家
w = softmax(w, dim=-1)
out = sum(w_i * expert[idx_i](x))
# 负载均衡：让专家使用率接近均匀
aux = E * (usage.mean() * usage).sum()   # 越小越均匀
loss = task_loss + 0.01 * aux`,
    },
    papers: [
      { t: 'Switch Transformers: Scaling to Trillion Parameter Models', y: 2021, url: 'https://arxiv.org/abs/2101.03961' },
      { t: 'DeepSeekMoE: Towards Ultimate Expert Specialization', y: 2024, url: 'https://arxiv.org/abs/2401.06066' },
      { t: 'DeepSeek-V4 Technical Report', y: 2026, url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro' },
    ],
    quiz: [
      {
        q: 'MoE 推理时显存主要由什么决定？',
        options: ['激活参数', '总参数（所有专家都要常驻）', '上下文长度', '路由网络'],
        answer: 1,
        why: '路由是动态的，每个专家都可能被用到，所以权重必须全部加载；激活参数只决定每 token 的计算量。',
      },
    ],
  },

  {
    id: 'locallm',
    track: 'B',
    num: 'B12',
    title: '本地跑 LLM：Ollama、llama.cpp 与量化',
    kicker: '2023–2026 · local inference',
    sub: '先算显存，再选量化，最后才是模型',
    scene: 'locallm',
    status: 'ready',
    intuition:
      '本地跑模型只有三个变量：<em>参数量、量化位宽、上下文长度</em>。权重 + KV cache 装得下，才有 tokens/s 可谈；装不下就得 offload，速度断崖。',
    numbers: [
      { v: 'Q4_K_M', l: '最常用量化' },
      { v: '0.6 B/参数', l: 'Q4 权重占用' },
      { v: '27B→16GB', l: 'Qwen3.8-27B Q4' },
      { v: '748B', l: 'Maya 可跑的 MoE' },
    ],
    mechanism: [
      '工具链：Ollama / LM Studio 开箱即用；llama.cpp 最灵活；vLLM 适合多并发服务。',
      '量化：GGUF 的 Q4_K_M 是质量/体积的甜点；Q5/Q6 更准但更慢更大；Q2/Q3 明显掉点，只适合极端受限。',
      '大模型上小卡：Maya 系列（GLM-5.3-Flash 的 GGUF 量化）用专家 offload，把 MoE 专家放内存、只把当前专家搬进 24GB 显存；代价是 tokens/s 下降。',
      '本地项目：Strata（Niko1221/Strata）是 App + Terminal + 引擎，GUI 友好、自动选卡；Project Maya（mw00/project-maya）是引擎 + 服务端 + 面板 + OpenAI/Anthropic 兼容 API + 量化工具，主打大 MoE：GLM-5.3-Flash 321B、DeepSeek-V4.1-Flash 748B、MiniMax-M3.1-Flash 428B，支持 1–16 张卡。',
      '速度看内存带宽：tokens/s ≈ 带宽 / 每 token 读取的权重大小；Apple Silicon 统一内存带宽高，M 系列跑得动。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '本地 agent 常用 7B–32B 的 Q4 模型：够用的工具调用能力 + 低延迟 + 零 API 成本；复杂任务再路由到云端大模型。',
    },
    code: {
      label: '三条常用命令',
      src: `# Ollama：一条命令拉起
ollama run qwen3.8:27b

# llama.cpp：指定量化与 GPU 层数
./llama-cli -m qwen3.8-27b-q4_k_m.gguf -ngl 99 -c 8192

# vLLM：多并发服务
vllm serve Qwen/Qwen3.8-27B --max-model-len 32768

# Strata：本地应用 / Terminal，自动选卡与引擎
strata launch --model qwen3.8-flash-next --bits 4

# Project Maya：引擎 + 服务端 + 面板，兼容 OpenAI / Anthropic API
maya serve --model deepseek-v4.1-flash --gpus 0,1,2,3

# Maya 的 24G 卡档（GLM-5.3-Flash 321B 量化）：专家 offload
llama-cli -m Maya-S24.gguf --n-cpu-moe 24 -ngl 99`,
    },
    papers: [
      { t: 'llama.cpp（GGUF / 量化实现）', y: 2023, url: 'https://github.com/ggml-org/llama.cpp' },
      { t: 'GPTQ: Accurate Post-Training Quantization for GPT', y: 2022, url: 'https://arxiv.org/abs/2210.17323' },
    ],
    quiz: [
      {
        q: '7B 模型 Q4 量化，权重约占多少？',
        options: ['1.5 GB', '4.5 GB', '14 GB', '28 GB'],
        answer: 1,
        why: 'Q4 每参数约 0.5–0.6 字节，7B × 0.6 ≈ 4.2–4.5GB；再加 KV cache 与运行时开销。',
      },
    ],
  },

  {
    id: 'landscape',
    track: 'B',
    num: 'B13',
    title: '模型全景：2026 主流模型与参数',
    kicker: '2026 · model landscape',
    sub: '总参数、激活参数、上下文、许可证',
    scene: 'landscape',
    status: 'ready',
    intuition:
      '2026 年底的旗舰已经进入「万亿参数 + 百万上下文」：DeepSeek-V4-Pro 1.6T/49B、Kimi K3.1 2.8T、Qwen3.8-Max 2.4T、Step 5 600B/27B。<em>总参数决定容量，激活参数决定成本</em>。',
    numbers: [
      { v: '1.6T/49B', l: 'DeepSeek-V4-Pro' },
      { v: '2.8T', l: 'Kimi K3.1' },
      { v: '600B/27B', l: 'Step 5（开源）' },
      { v: '1M', l: '旗舰默认上下文' },
    ],
    mechanism: [
      '开源旗舰：DeepSeek-V4-Pro（1.6T/49B）/ V4.1-Flash（748B 级 MoE）、Kimi K3.1（2.8T，原生视觉）、Qwen3.8-Max（2.4T）/ Flash-Next、GLM-5.3-Flash（321B）、MiniMax-M3.1-Flash（428B）、Step 5（600B/27B，1M，开放权重）。',
      '闭源旗舰：GPT-5.6 Sol、Claude Fable 5.1 / Opus 5.5、Gemini 3.5 Flash、Grok 4.7——上下文 1M 起，按 token 计费，不能本地部署。',
      'MoE 成默认：旗舰总参数 0.6T–2.8T，激活 13B–50B；推理成本看激活，显存看总参数。',
      '版本节奏：DeepSeek 已到 V4.1-Flash（2026-09/10）、Kimi K3.1 Pro、Qwen3.8 全线开源（Max/27B/Flash-Next），选型要按"小版本"对能力与价格。',
      '本地化：GLM-5.3-Flash 有 Maya 的 GGUF 量化（S24 94.7GB / 24G 卡），Qwen3.8-Flash-Next 有 1–4bit；闭源只能走 API。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 选模型要按子任务拆：规划用强模型、工具调用用便宜模型、分类用本地小模型；不要一个模型打天下。',
    },
    code: {
      label: '按轴比较，而不是按榜单',
      src: `候选 = [
  ("DeepSeek-V4-Pro",   1600, 49, 1_000_000, "open"),
  ("DeepSeek-V4.1-Flash", 748, "--", 1_000_000, "open"),
  ("Kimi-K3.1",         2800, 50, 1_000_000, "open"),
  ("Qwen3.8-Max",       2400, "--", 1_000_000, "open"),
  ("GLM-5.3-Flash",      321, "--",   128_000, "open"),
  ("Step-5",             600, 27, 1_000_000, "open"),
  ("GPT-5.6",             "--", "--", 1_000_000, "closed"),
  ("Claude-Fable-5.1",    "--", "--", 1_000_000, "closed"),
  ("Gemini-3.5-Flash",    "--", "--", 1_000_000, "closed"),
]
# 先过滤许可证/上下文，再比激活参数与价格`,
    },
    papers: [
      { t: 'DeepSeek-V4.1-Flash Release', y: 2026, url: 'https://api-docs.deepseek.com/news/news261017' },
      { t: 'Kimi K3.1 Pro', y: 2026, url: 'https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart' },
      { t: 'Qwen3.8 全面开源', y: 2026, url: 'https://developer.aliyun.com/article/1777043' },
      { t: 'GPT-5.6 Sol（Artificial Analysis）', y: 2026, url: 'https://artificialanalysis.ai/models/comparisons/step-5-vs-gpt-5-6-sol' },
    ],
    quiz: [
      {
        q: '看 MoE 模型的"成本"，最该看哪个数？',
        options: ['总参数', '激活参数', '层数', '词表大小'],
        answer: 1,
        why: '每个 token 只算激活的那部分专家；总参数决定显存与容量，激活参数决定单 token 计算成本。',
      },
    ],
  },

  {
    id: 'engines',
    track: 'B',
    num: 'B14',
    title: '推理引擎：vLLM 与 SGLang 的细节',
    kicker: '2023–2026 · inference engines',
    sub: '调度与显存管理，才是引擎的核心',
    scene: 'engines',
    status: 'ready',
    intuition:
      'vLLM 和 SGLang 跑的是同一批模型，差别在<em>怎么管 KV cache、怎么排 batch、怎么复用前缀</em>：vLLM 用 PagedAttention + 连续批处理，SGLang 用 RadixAttention + 前端 DSL。',
    numbers: [
      { v: '16', l: 'KV block 大小' },
      { v: '2–5×', l: '连续批处理吞吐' },
      { v: 'Radix', l: 'SGLang 前缀树' },
      { v: 'FSM', l: '结构化输出' },
    ],
    mechanism: [
      'vLLM：KV cache 切成固定大小 block（默认 16 token），block table 做逻辑→物理映射；按需分配、可共享，内部碎片从 60%+ 降到 <4%。',
      '连续批处理：以 iteration 为粒度调度，请求完成即退出、新请求随时插入；chunked prefill 把长 prompt 切块与 decode 混跑，避免一个长请求卡住所有人。',
      '前缀缓存：对 block 内容做哈希，相同前缀（系统提示、few-shot）直接复用 KV；vLLM 按 block 命中，SGLang 用 RadixAttention 把前缀组织成树。',
      'SGLang 的 RadixAttention：所有请求共享一棵前缀树，命中路径上的 token 跳过 prefill；LRU 淘汰叶子；配合前端 DSL（gen/select/fork）表达多轮与分支。',
      'SGLang 的压缩 FSM：把 JSON Schema/正则编译成状态机，解码时只允许合法 token，并能 jump-forward 跳过固定片段；agent 的工具调用因此更稳。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 多轮对话的系统提示固定、工具 schema 固定：前缀缓存决定 TTFT，FSM 决定 JSON 合不合法。选引擎就是在选这两件事的实现。',
    },
    code: {
      label: '两种起法',
      src: `# vLLM：PagedAttention + 连续批处理
vllm serve Qwen/Qwen3.8-27B --max-model-len 32768 \
  --enable-prefix-caching --tensor-parallel-size 2

# SGLang：RadixAttention + 前端 DSL
python -m sglang.launch_server --model-path Qwen/Qwen3.8-27B \
  --tp 2 --enable-radix-cache

# 结构化输出（SGLang）
# response_format={"type":"json_schema","json_schema":{...}}`,
    },
    papers: [
      { t: 'Efficient Memory Management for LLM Serving with PagedAttention (vLLM)', y: 2023, url: 'https://arxiv.org/abs/2309.06180' },
      { t: 'SGLang: Efficient Execution of Structured Language Model Programs', y: 2023, url: 'https://arxiv.org/abs/2312.07104' },
      { t: 'Orca: A Distributed Serving System for Transformer-Based Generative Models', y: 2022, url: 'https://www.usenix.org/conference/osdi22/presentation/yu' },
    ],
    quiz: [
      {
        q: 'PagedAttention 主要解决什么问题？',
        options: ['降低模型参数', 'KV cache 的碎片与按需分配', '加快单条请求', '替代注意力'],
        answer: 1,
        why: '把 KV cache 切成固定 block、用 block table 映射，按需分配并可共享，消除预留整段上下文造成的浪费。',
      },
    ],
    deep: [
      { q: 'PagedAttention 和连续分配的本质区别？', a: '连续分配要按最大长度预留，短请求浪费、长请求不够；分页按 block 分配，物理上可以不连续，block table 负责映射，还能让相同前缀共享同一批 block（copy-on-write）。' },
      { q: 'RadixAttention 怎么淘汰？', a: '前缀树按 LRU 淘汰叶子节点：最久没被命中的分支先释放；热门系统提示会一直留在树上，冷门对话的前缀逐步被回收。' },
      { q: 'chunked prefill 的代价是什么？', a: '长 prompt 被切块后，每块都要读写一次 KV，调度更复杂；块太小会增加调度开销，块太大又会让 decode 等待，需要按负载调。' },
    ],
    compare: {
      title: 'vLLM / SGLang / TensorRT-LLM / llama.cpp',
      cols: ['引擎', '前缀复用', '结构化输出', '多卡', '适合'],
      rows: [
        ['vLLM', 'block 哈希', 'guided decoding', 'TP/PP/EP', '通用服务'],
        ['SGLang', 'Radix 树', '压缩 FSM（强）', 'TP/DP', 'agent/多轮/JSON'],
        ['TensorRT-LLM', '有限', '有限', '强（NVIDIA）', '极致性能'],
        ['llama.cpp', '有限', 'grammar', '弱', '本地/边缘'],
      ],
    },
    calc: {
      q: '2k token 的系统提示被 100 万次请求复用，前缀缓存能省多少 prefill？',
      formula: `省下 token = 2000 × 1_000_000 = 2e9
按 $0.5/M input 计 ≈ $1000
若 prefill 占单次延迟 60%，命中后 TTFT 近似降到 40%`,
      answer: '前缀缓存对"固定系统提示 + 多轮"的 agent 场景收益最大；命中率取决于提示是否逐字节一致。',
    },
  },

  {
    id: 'localprojects',
    track: 'B',
    num: 'B15',
    title: '本地项目：Strata 与 Project Maya',
    kicker: '2026 · local AI projects',
    sub: '一个做桌面体验，一个做私有化服务',
    scene: 'localprojects',
    status: 'ready',
    intuition:
      '同样是本地跑大模型，<em>Strata 是桌面应用</em>（App + Terminal + 引擎，重体验），<em>Project Maya 是私有化推理服务器</em>（引擎 + 服务端 + 面板 + 兼容 API，重多卡）。',
    numbers: [
      { v: '0.2.11', l: 'Strata 版本' },
      { v: '94.7GB', l: 'Maya-S24 量化' },
      { v: '748B', l: 'Maya 可跑 MoE' },
      { v: '1–16', l: 'Maya 支持卡数' },
    ],
    mechanism: [
      'Strata：App + Terminal + 引擎三件套，一键装引擎、自动选卡、GUI 会话；覆盖 NVIDIA / AMD / Intel / Apple，支持 Qwen3.8-Flash-Next 1–4bit 与 DeepSeek V4.1-Flash。',
      'Project Maya：引擎 + 服务端 + 面板 + 量化工具；对外是 OpenAI / Anthropic 兼容 API，对内管多卡调度与专家放置。',
      'Maya 主打大 MoE：GLM-5.3-Flash 321B、DeepSeek-V4.1-Flash-1017 748B、MiniMax-M3.1-Flash 428B；支持 1–16 张 NVIDIA/AMD 卡，Linux/Windows，MIT。',
      '共同底座：GGUF 量化（1–4bit）、专家 offload（专家放内存/SSD，按需搬进显存）、KV 管理、连续批处理。',
      '选型：个人桌面/单机 → Strata；团队私有化、多卡、要兼容 API → Maya；公网高并发 → vLLM / SGLang。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '私有化 agent 的数据不出内网；Maya 的 OpenAI 兼容 API 可以几乎无改造地替换云端 endpoint。',
    },
    code: {
      label: '两种启动方式',
      src: `# Strata：桌面应用 / CLI
strata launch --model qwen3.8-flash-next --bits 4

# Project Maya：服务端 + 兼容 API
maya serve --model deepseek-v4.1-flash --gpus 0,1,2,3

# 客户端：沿用 OpenAI SDK
curl http://localhost:8000/v1/chat/completions \
  -H "Authorization: Bearer $KEY" \
  -d '{"model":"deepseek-v4.1-flash","messages":[...]}'`,
    },
    papers: [
      { t: 'mw00/project-maya（引擎 / 服务端 / 面板 / 量化）', y: 2026, url: 'https://github.com/mw00/project-maya' },
      { t: 'Niko1221/Strata（App / Terminal / 引擎）', y: 2026, url: 'https://github.com/Niko1221/Strata' },
      { t: 'Maya GGUF（GLM-5.3-Flash 量化档）', y: 2026, url: 'https://huggingface.co/peasantsmith/GLM-5.3-Flash-Maya-GGUF' },
    ],
    quiz: [
      {
        q: 'Strata 和 Project Maya 的主要区别？',
        options: ['模型不同', 'Strata 重桌面体验，Maya 重服务端与多卡', 'Maya 不能本地跑', 'Strata 不支持量化'],
        answer: 1,
        why: '两者都是本地推理项目；Strata 是 App+Terminal+引擎，Maya 是引擎+服务端+面板+兼容 API，面向多卡私有化。',
      },
    ],
    deep: [
      { q: '24GB 卡怎么跑 321B 的 Maya-S24？', a: 'S24 是 94.7GB 的 1–4bit 量化：attention/共享专家/当前 top-k 专家进显存，其余专家留在内存或 SSD；每 token 按路由搬专家，命中率决定速度。' },
      { q: '为什么不直接用 vLLM 跑这些模型？', a: 'vLLM 假设模型能整体放进显存；321B/748B 需要专家 offload 与 1–16 卡的非均匀放置，Maya 这类项目就是为这种场景做的调度与量化。' },
      { q: '替换云端 API 要改什么？', a: 'Maya 兼容 OpenAI/Anthropic 协议，客户端改 base_url 与 model 名即可；注意上下文长度、工具调用 schema 与流式格式的差异要回归测试。' },
    ],
    compare: {
      title: 'Strata / Maya / vLLM / Ollama',
      cols: ['项目', '形态', '强项', '适合'],
      rows: [
        ['Strata', 'App + Terminal + 引擎', '桌面体验、自动选卡、多厂商', '个人/单机'],
        ['Project Maya', '引擎 + 服务端 + 面板', '大 MoE、1–16 卡、兼容 API', '团队私有化'],
        ['vLLM', '服务端', '高并发、PagedAttention', '公网生产'],
        ['Ollama', 'CLI + 服务', '开箱即用', '快速试用'],
      ],
    },
    calc: {
      q: '本地跑 748B（4bit）大概要多少显存？',
      formula: `权重 ≈ 748e9 × 0.55 B ≈ 411 GB
KV cache（4k, batch 1）≈ 10–20 GB
运行时/碎片 ≈ 20 GB
合计 ≈ 440 GB → 至少 6 张 80G，或靠专家 offload 降速`,
      answer: '量化后仍要几百 GB；单卡 24G 只能靠 offload 跑 321B 级别，748B 建议多卡或换小模型。',
    },
  },
];
