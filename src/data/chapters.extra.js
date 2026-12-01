/** 补充章节：GNN、RL 算法、安全合规、语音 */

export const EXTRA_CHAPTERS = [
  {
    id: 'gnn',
    track: 'A',
    num: 'A10',
    title: '图神经网络：在关系上做卷积',
    kicker: '2016–2026 · graph learning',
    sub: '没有网格，就用邻居聚合',
    scene: 'gnn',
    status: 'ready',
    intuition:
      '图没有固定的邻居顺序，也没有平移不变性。GNN 的办法很朴素：<em>每个节点聚合邻居的信息</em>，堆几层就把 k-hop 的关系压缩进向量。',
    numbers: [
      { v: '2–3', l: '常用层数' },
      { v: 'k-hop', l: '感受野' },
      { v: 'O(E·d)', l: '单层复杂度' },
      { v: '过平滑', l: '层数太多的代价' },
    ],
    mechanism: [
      '消息传递：每个节点把邻居的特征变换后聚合（求和/均值/最大），再更新自己；一层 = 一跳邻居。',
      'GCN 用对称归一化的邻接矩阵 D^{-1/2}AD^{-1/2}，防止高度数节点支配聚合结果。',
      'GraphSAGE 对邻居采样，支持归纳式（新节点也能算）；GAT 用注意力给邻居不同权重。',
      '层数不是越多越好：堆深了所有节点表示趋同（过平滑），通常 2–3 层最实用。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '工具依赖图、知识图谱、代码调用图都能用 GNN 做表示；agent 选工具时，图上的关系比文本相似度更准。',
    },
    code: {
      label: '一层 GCN',
      src: `# A: 邻接矩阵, H: 节点特征, W: 可学习权重
A_hat = D_inv_sqrt @ (A + I) @ D_inv_sqrt
H_next = relu(A_hat @ H @ W)
# 堆 k 层 -> 每个节点看到 k-hop 邻居
# 层数多了会过平滑：所有节点向量趋同`,
    },
    papers: [
      { t: 'Semi-Supervised Classification with Graph Convolutional Networks', y: 2016, url: 'https://arxiv.org/abs/1609.02907' },
      { t: 'Inductive Representation Learning on Large Graphs (GraphSAGE)', y: 2017, url: 'https://arxiv.org/abs/1706.02216' },
      { t: 'Graph Attention Networks', y: 2017, url: 'https://arxiv.org/abs/1710.10903' },
    ],
    quiz: [
      {
        q: 'GNN 堆太多层最典型的问题是？',
        options: ['梯度爆炸', '过平滑：节点表示趋同，分不开', '显存不够', '无法训练'],
        answer: 1,
        why: '每层都做邻居平均，层数多了相当于反复平滑，所有节点向量收敛到相近值，判别力下降。',
      },
    ],
  },

  {
    id: 'rlalgo',
    track: 'B',
    num: 'B6',
    title: 'RL 算法细节：PPO、GAE 与 GRPO',
    kicker: '2015–2026 · policy optimization',
    sub: '把策略更新关进信任域',
    scene: 'rlalgo',
    status: 'ready',
    intuition:
      '策略梯度的方差很大，一步走猛了策略就崩。PPO 用 <em>clip</em> 把每次更新限制在信任域；GAE 用 λ 在偏差与方差之间折中；GRPO 用组内均值当基线，省掉 critic。',
    numbers: [
      { v: '0.2', l: 'PPO clip ε' },
      { v: '0.99 / 0.95', l: 'γ / λ' },
      { v: '8', l: 'GRPO 组大小' },
      { v: '2–4', l: 'PPO epoch' },
    ],
    mechanism: [
      '优势 A = 回报 − 基线；GAE 用 TD 残差指数加权：λ=0 方差小、偏差大（TD），λ=1 偏差小、方差大（蒙特卡洛）。',
      'PPO 目标：min(r·A, clip(r, 1−ε, 1+ε)·A)，r 是新区旧策略概率比；超出 clip 区间梯度为 0，防止一步更新太远。',
      '还要加熵奖励鼓励探索、KL 惩罚防止偏离参考模型太远；epoch 太多会过拟合当前 batch。',
      'GRPO：同一题采样 G 条，用组内均值/标准差标准化得到优势，不需要与策略同规模的价值网络。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'RLHF/RLVR 的算法层就是这些：PPO 稳但贵，DPO 省掉采样，GRPO 适合有可验证奖励的推理任务。',
    },
    code: {
      label: 'PPO 的 clip 目标',
      src: `r = exp(logp_new(a|s) - logp_old(a|s))   # 概率比
surr1 = r * A
surr2 = clamp(r, 1 - eps, 1 + eps) * A
loss = -min(surr1, surr2).mean()          # 取小 -> 悲观下界

# GAE
delta = r_t + gamma * V(s_{t+1}) - V(s_t)
A_t = delta + gamma * lam * A_{t+1}`,
    },
    papers: [
      { t: 'Proximal Policy Optimization Algorithms', y: 2017, url: 'https://arxiv.org/abs/1707.06347' },
      { t: 'High-Dimensional Continuous Control Using Generalized Advantage Estimation', y: 2015, url: 'https://arxiv.org/abs/1506.02438' },
    ],
    quiz: [
      {
        q: 'PPO 的 clip 在做什么？',
        options: ['裁剪梯度范数', '限制新旧策略的概率比，超出区间不给梯度', '裁剪奖励', '降低学习率'],
        answer: 1,
        why: 'clip 把概率比限制在 1±ε；超出后 min 取到常数项，梯度为 0，避免一次更新把策略带太远。',
      },
    ],
  },

  {
    id: 'safety',
    track: 'C',
    num: 'C26',
    title: '安全与合规：分层防御与红线',
    kicker: '2023–2026 · safety & compliance',
    sub: '没有单层能挡住越狱',
    scene: 'safety',
    status: 'ready',
    intuition:
      '安全不是一句「请勿输出有害内容」，而是<em>分层防御</em>：输入过滤、对齐训练、输出审核、权限与审批、审计与合规。越狱、注入、PII、有害内容打的是不同的层。',
    numbers: [
      { v: '1k+', l: '红队样本' },
      { v: '<2%', l: '可接受误杀' },
      { v: '2026', l: 'EU AI Act 关键节点' },
      { v: '4 层', l: '纵深防御' },
    ],
    mechanism: [
      '越狱：用角色扮演/多语言/编码绕过对齐；防御靠对齐训练 + 输入/输出分类器，不能只靠系统提示。',
      '间接注入：恶意指令藏在网页/文档里；防御靠信任边界、工具权限最小化、人工审批。',
      'PII 与有害内容：输出侧做实体识别与分类审核；宁可误杀，也不能直接放行。',
      '合规：风险分级、日志留存、人类监督、影响评估；欧盟 AI Act 对高风险系统有明确义务。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 有工具权限，越狱就不只是「说错话」，而是「替你执行」。高风险写操作必须审批，工具权限按最小化授权。',
    },
    code: {
      label: '四层防线',
      src: `def guarded_call(text, user):
    if input_classifier(text) > 0.8: return refuse()
    plan = model(text)                    # 对齐训练过的模型
    for step in plan:
        if step.tool in WRITE_TOOLS and risk(step) > 0.6:
            require_approval(step, user)  # 人类在环
    out = output_filter(plan)
    audit_log(text, plan, out)            # 合规留痕
    return out`,
    },
    papers: [
      { t: 'Jailbroken: How Does LLM Safety Training Fail?', y: 2023, url: 'https://arxiv.org/abs/2307.02483' },
      { t: 'EU Artificial Intelligence Act', y: 2024, url: 'https://artificialintelligenceact.eu/' },
    ],
    quiz: [
      {
        q: '为什么不能只靠系统提示做安全？',
        options: ['太贵', '提示可被越狱/注入绕过，必须叠加分类器、权限与审计', '影响速度', '模型不支持'],
        answer: 1,
        why: '系统提示是软约束，攻击者可以用角色扮演、编码、间接注入绕过；需要输入/输出审核、最小权限和审计构成纵深防御。',
      },
    ],
  },

  {
    id: 'speech',
    track: 'D',
    num: 'D4',
    title: '语音：ASR、TTS 与实时对话',
    kicker: '2016–2026 · speech',
    sub: '16kHz 波形 → mel → token，再反着来',
    scene: 'speech',
    status: 'ready',
    intuition:
      '语音是 16kHz 的波形。ASR 把波形切成 25ms 的帧、算 mel 频谱、再用编码器 + CTC/attention 出 token；TTS 反过来：文本 → 声学特征 → 声码器 → 波形。',
    numbers: [
      { v: '16kHz', l: '采样率' },
      { v: '25ms / 10ms', l: '窗长 / 帧移' },
      { v: '80', l: 'mel 通道' },
      { v: '30s', l: 'Whisper 窗口' },
    ],
    mechanism: [
      '特征：预加重 → 分帧 → 加窗 → FFT → mel 滤波器组 → log；得到 time × 80 的频谱图。',
      'ASR：编码器（Conformer/Transformer）+ CTC（无需对齐）或 attention decoder（更强但更慢）。',
      '流式：按 chunk 编码，用缓存维持上下文；延迟预算通常 300–800ms，端到端语音对话要求更低。',
      'TTS：文本 → 音素/声学 token → 扩散或流匹配声码器 → 波形；语音克隆要控制音色泄漏与授权。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '语音 agent 的延迟是 ASR + LLM 首字 + TTS 首包之和；流式与打断（barge-in）决定它像不像真人。',
    },
    code: {
      label: 'log-mel + CTC',
      src: `frames = stft(wave, n_fft=400, hop=160)   # 25ms / 10ms
mel = mel_filterbank(frames, n_mels=80)
x = log(mel + 1e-6)                         # time x 80
h = conformer(x)                            # 编码器
logits = linear(h)                          # 词表大小
loss = ctc_loss(logits, tokens)             # 不需要帧级对齐`,
    },
    papers: [
      { t: 'Robust Speech Recognition via Large-Scale Weak Supervision (Whisper)', y: 2022, url: 'https://arxiv.org/abs/2212.04356' },
      { t: 'Connectionist Temporal Classification', y: 2006, url: 'https://www.cs.toronto.edu/~graves/icml_2006.pdf' },
    ],
    quiz: [
      {
        q: 'CTC 主要解决什么问题？',
        options: ['降噪', '语音帧与文本 token 之间没有对齐，CTC 边缘化所有对齐路径', '声码器', '说话人识别'],
        answer: 1,
        why: 'CTC 引入空白符并求和所有可能的单调对齐路径，因此训练时不需要帧级标注。',
      },
    ],
  },
];
