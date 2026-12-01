/** 知识补强 IV：MCP/A2A 协议细节、VLM 训练、reranker */
export const DEEP_EXTRA6 = {
  protocols: [
    {
      q: 'MCP 的 initialize 握手具体协商什么？',
      a: '客户端发 protocolVersion、capabilities（roots / sampling / elicitation 等）与 clientInfo；服务端回自己支持的 protocolVersion、capabilities（tools / resources / prompts / logging）与 serverInfo。之后客户端发 notifications/initialized 才进入正常调用。能力没声明的方法不该被调用——这是版本与功能兼容的基础。',
    },
    {
      q: 'MCP 的错误、取消与进度怎么做？',
      a: '协议错误走 JSON-RPC error（-32602 参数非法、-32601 方法不存在，MCP 另有 -32000 段表示资源/工具错误）；工具业务失败应作为 result 里的 isError 返回，而不是协议错误，模型才能读到失败原因。长任务用 progress notification 汇报进度，用 notifications/cancelled 取消，服务端要真的中止执行而不是只回个 ok。',
    },
    {
      q: 'A2A 的 Agent Card、Task、Artifact 分别是什么？',
      a: 'Agent Card 是 /.well-known 下的能力声明：技能、支持的输入输出模态、鉴权方式、是否支持流式/推送；Task 是一次协作的载体，有 submitted / working / input-required / completed / failed / canceled 状态；Artifact 是任务产物（文本、文件、结构化数据）。Agent 之间通过 message + parts 交互，长任务用 SSE 或 webhook 推送状态。',
    },
    {
      q: 'MCP 和 A2A 的边界在哪？',
      a: 'MCP 解决「agent 怎么接工具与数据」（客户端-服务端、工具/资源/prompt），A2A 解决「agent 怎么找另一个 agent 并协作」（能力发现、任务生命周期、产物交换）。一个对内接能力，一个对外做编排；两者可以叠加：A2A 的任务里，agent 用 MCP 调自己的工具。',
    },
    {
      q: '协议升级怎么保持兼容？',
      a: '三件事：initialize 里带版本并取交集、能力用 capabilities 声明而不是靠猜、解析时忽略未知字段。服务端要能同时服务多个版本的客户端；不兼容的破坏性变更走大版本，客户端在握手失败时降级到基础能力（tools/list + call）而不是直接崩。',
    },
  ],

  vlm: [
    {
      q: 'CLIP 式对比学习与 LLaVA 式生成式对齐，本质差别是什么？',
      a: 'CLIP 用图文对做 InfoNCE，把图像与文本映射到同一向量空间，强在检索/零样本分类，但不能生成；LLaVA 式把视觉编码器的 patch 特征经 projector 接进 LLM，用指令数据训练「看图回答」，强在对话与推理。前者是双塔对齐，后者是单塔条件生成；做 VLM 应用通常选后者，做召回/分类选前者。',
    },
    {
      q: '图像分辨率与 token 数怎么权衡？',
      a: 'ViT 的 patch 数随分辨率平方增长：336px、14px patch 约 576 token；AnyRes 切片到 1024px 可能 2000–3000 token。分辨率高，OCR/小字/表格更准，但 prefill 成本和延迟上升。工程上按任务给分辨率：文档用高分辨率+切片，自然图像用中分辨率；对长视频/多图要限制总 token。',
    },
    {
      q: '原生多模态和「外挂视觉编码器」差别在哪？',
      a: '外挂式（LLaVA/Qwen-VL 早期）是冻结或微调 ViT + projector，再接语言模型，训练便宜、复用强；原生多模态（Gemini 一类）从预训练就混合图文/音频/视频 token，跨模态对齐更好、支持任意交错输入，但训练成本高、数据要求高。多数开源方案仍是外挂式，靠数据与 projector 设计追平。',
    },
    {
      q: 'VLM 评测为什么容易虚高？',
      a: '三类原因：基准泄漏（训练集含评测图/题）、题型偏差（caption 式问题靠语言先验就能猜对）、评测指标宽松（包含关键词即算对）。要加对抗集：换图不换题、只给局部裁剪、要求定位框、OCR 小字、以及人工核对的 100–300 条业务集。',
    },
    {
      q: 'VLM 的图文数据怎么配比与清洗？',
      a: '预训练阶段以大规模图文对（caption/alt-text）为主，混入交错文档、OCR、图表与视频帧；指令阶段用 LLaVA/ShareGPT4V 类数据 + 业务数据。清洗重点：重复图、低质 caption、水印/广告、PII、以及「图不对文」；合成数据（用强模型重写 caption/QA）能补长尾，但要防模型自偏好。',
    },
  ],

  rag: [
    {
      q: 'cross-encoder reranker 和 bi-encoder 的本质差别与成本？',
      a: 'bi-encoder 先把 query 与 doc 分别编码成向量，离线建索引、在线一次内积，快但交互浅；cross-encoder 把 query+doc 拼起来过一遍模型，能建模细粒度交互，效果好但每个候选一次前向。所以流程是「bi-encoder/BM25 召回 top-50 → cross-encoder 重排 top-10」，延迟预算决定候选数与模型大小。',
    },
    {
      q: 'reranker 的训练数据从哪来？',
      a: '正样本来自点击/人工标注/合成问答对；负样本用 BM25 与向量召回的 top-k 做 hard negative（比随机负样本有效得多），并可加「同文档其他段」这种难负例。规模通常几万到几十万对即可；用 distillation 把 LLM 的排序能力迁到小 cross-encoder，是常见做法。',
    },
    {
      q: '怎么用 LLM 蒸馏 reranker？',
      a: '让 LLM 对 query-候选列表做 listwise 排序或打相关性分，转成 pair/listwise 软标签训练小模型（如 6 层 cross-encoder）；注意 LLM 的位置偏差（随机打乱候选顺序多次投票）与成本。蒸馏后的小模型在线延迟可降到 10–30ms/10 条，效果接近大模型重排。',
    },
    {
      q: 'ColBERT 晚交互和 cross-encoder 怎么选？',
      a: 'ColBERT 预计算文档 token 向量，在线只算 query token 与文档 token 的 max-sim，兼顾交互与速度，适合大规模候选；cross-encoder 更准但只能对小候选集用。常见组合：ColBERT/双塔召回 top-100 → cross-encoder 精排 top-10；纯 ColBERT 在低延迟场景可单独用。',
    },
    {
      q: 'reranker 的延迟预算怎么控？',
      a: '按 P99 倒推：候选数 × 单条前向时间 + 网络。手段：只重排 top-20/30、模型蒸馏/量化、ONNX/TensorRT、批处理、把 reranker 与召回并行（召回先回一部分就开始重排）、按查询类型跳过（长尾简单查询不重排）。',
    },
  ],
};
