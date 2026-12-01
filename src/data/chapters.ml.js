/** 经典 ML 与应用 + 视频生成 */

export const ML_CHAPTERS = [
  {
    id: 'mlbasics',
    track: 'E',
    num: 'E1',
    title: '经典 ML：偏差、方差与评估',
    kicker: '1990–2026 · foundations',
    sub: '模型复杂度是一根两头翘的曲线',
    scene: 'mlbasics',
    status: 'ready',
    intuition:
      '所有监督学习都在调同一根曲线：模型太简单<em>欠拟合</em>（偏差大），太复杂<em>过拟合</em>（方差大）。正则、早停、交叉验证，都是在找中间那个点。',
    numbers: [
      { v: '5-fold', l: '常用交叉验证' },
      { v: 'AUC 0.5–1', l: '排序能力' },
      { v: 'L2 / L1', l: '正则化' },
      { v: 'P/R/F1', l: '分类指标' },
    ],
    mechanism: [
      '偏差-方差分解：期望误差 = 偏差² + 方差 + 噪声；复杂度上升，偏差降、方差升。',
      'L2 把权重压小、L1 产生稀疏；早停在验证损失回升时停，等价于限制复杂度。',
      '类别不平衡看 PR 曲线而不是 ROC；排序任务看 AUC/NDCG；回归看 MAE/RMSE/MAPE。',
      '最常见的坑是数据泄漏：用未来信息、在划分前做归一化、把目标编码进特征。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '评估集设计与泄漏检查同样适用于 agent 评测：测试用例不能进提示词，标注不能来自被测模型。',
    },
    code: {
      label: '偏差-方差与交叉验证',
      src: `# 期望误差 = bias^2 + variance + noise
for train_idx, val_idx in KFold(5).split(X):
    model.fit(X[train_idx], y[train_idx])   # 只在训练折上 fit
    score = model.score(X[val_idx], y[val_idx])
# 预处理要放进 Pipeline，避免验证折信息泄漏到训练`,
    },
    papers: [
      { t: 'The Elements of Statistical Learning (bias–variance)', y: 2009, url: 'https://hastie.su.domains/ElemStatLearn/' },
    ],
    quiz: [
      {
        q: '验证集损失先降后升，最直接的含义是？',
        options: ['数据有问题', '模型开始过拟合，应早停或加正则', '学习率太小', '需要更多层'],
        answer: 1,
        why: '训练损失还在降、验证损失回升，说明模型在记训练集噪声；早停、正则或减少容量都能缓解。',
      },
    ],
  },

  {
    id: 'trees',
    track: 'E',
    num: 'E2',
    title: '树模型与集成：XGBoost 为什么能打',
    kicker: '2001–2026 · tree ensembles',
    sub: '一颗树弱，五百颗树强',
    scene: 'trees',
    status: 'ready',
    intuition:
      '单棵树容易过拟合，但<em>很多棵互补的树</em>很稳：随机森林靠 bagging 降方差，GBDT 靠逐棵拟合残差降偏差，XGBoost/LightGBM 把这两件事工程化。',
    numbers: [
      { v: '3–8', l: '树深' },
      { v: '500', l: '常用树数' },
      { v: '0.05', l: '学习率' },
      { v: '直方图', l: 'LightGBM 加速' },
    ],
    mechanism: [
      '决策树按信息增益/基尼不纯度选分裂点，深度越大越容易记住训练集，需要剪枝或限制深度。',
      '随机森林：对样本和特征做随机采样，多棵树投票，主要降方差，几乎不用调参。',
      'GBDT：每棵新树拟合当前模型的残差（负梯度），学习率控制每棵树的贡献，主要降偏差。',
      'XGBoost 用二阶泰勒展开 + 正则项；LightGBM 用直方图与 leaf-wise 生长，快但在小数据上更易过拟合。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的路由/分类器（该不该调工具、该走哪条链路）常用树模型做基线：便宜、可解释、推理快。',
    },
    code: {
      label: 'GBDT 的一轮',
      src: `F0 = mean(y)
for m in range(M):
    r = y - F_{m-1}(x)              # 残差 = 负梯度
    h = DecisionTree(max_depth=3).fit(x, r)
    F_m = F_{m-1} + lr * h.predict(x)
# XGBoost: 用二阶导 + 叶子数正则，等价于带约束的牛顿法`,
    },
    papers: [
      { t: 'XGBoost: A Scalable Tree Boosting System', y: 2016, url: 'https://arxiv.org/abs/1603.02754' },
      { t: 'LightGBM: A Highly Efficient Gradient Boosting Decision Tree', y: 2017, url: 'https://papers.nips.cc/paper/6907-lightgbm-a-highly-efficient-gradient-boosting-decision-tree' },
    ],
    quiz: [
      {
        q: '随机森林主要降低的是？',
        options: ['偏差', '方差', '噪声', '特征数'],
        answer: 1,
        why: '对样本/特征随机化后取平均，单棵树的方差被抵消；偏差基本不变。GBDT 才是主要降偏差。',
      },
    ],
  },

  {
    id: 'recsys',
    track: 'E',
    num: 'E3',
    title: '推荐系统：召回、排序与冷启动',
    kicker: '2009–2026 · recsys',
    sub: '从百万里挑一百，再排前十',
    scene: 'recsys',
    status: 'ready',
    intuition:
      '推荐系统是两级漏斗：<em>召回</em>从百万候选里取几百（双塔/协同过滤），<em>排序</em>用 CTR 模型精排前十。召回决定上限，排序决定体验。',
    numbers: [
      { v: '100–1000', l: '召回候选' },
      { v: '10', l: '最终展示' },
      { v: 'NDCG@10', l: '排序指标' },
      { v: '双塔', l: '召回主力' },
    ],
    mechanism: [
      '协同过滤：用户/物品相似度；矩阵分解把评分矩阵拆成低维隐向量，内积预测评分。',
      '双塔召回：用户塔与物品塔各自编码，内积近邻检索（ANN），线上可扩展到亿级候选。',
      '排序：LR → FM（二阶交叉）→ DeepFM（低阶+高阶）→ 序列模型（SASRec）；特征是关键。',
      '冷启动：用内容/画像特征、探索流量、bandit；评估用 Recall@K、NDCG@K，不能只看 AUC。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 选工具/选知识也是召回+排序：先用向量或规则召回候选，再用小模型或规则精排，别让大模型直接看全量。',
    },
    code: {
      label: '矩阵分解的 SGD',
      src: `for (u, i, r) in ratings:
    e = r - (mu + b_u + b_i + P[u] @ Q[i])
    b_u += lr * (e - reg * b_u)
    b_i += lr * (e - reg * b_i)
    P[u] += lr * (e * Q[i] - reg * P[u])
    Q[i] += lr * (e * P[u] - reg * Q[i])
# 预测：mu + b_u + b_i + P[u] @ Q[i]`,
    },
    papers: [
      { t: 'Matrix Factorization Techniques for Recommender Systems', y: 2009, url: 'https://ieeexplore.ieee.org/document/5197422' },
      { t: 'DeepFM: A Factorization-Machine based Neural Network for CTR Prediction', y: 2017, url: 'https://arxiv.org/abs/1703.04247' },
    ],
    quiz: [
      {
        q: '召回阶段最该关注的指标是？',
        options: ['AUC', 'Recall@K：目标有没有进候选集', 'RMSE', 'F1'],
        answer: 1,
        why: '排序只能在召回结果里选；召回没Cover住的目标后面再强也出不来，所以先看 Recall@K。',
      },
    ],
  },

  {
    id: 'timeseries',
    track: 'E',
    num: 'E4',
    title: '时间序列：趋势、季节与回测',
    kicker: '1970–2026 · forecasting',
    sub: '先拆解，再预测，最后回测',
    scene: 'timeseries',
    status: 'ready',
    intuition:
      '时间序列先拆成<em>趋势 + 季节 + 残差</em>，再选模型：ARIMA 管线性自相关，Prophet 管节假日，时序 Transformer 管长依赖。评估必须按时间回测。',
    numbers: [
      { v: '7 / 365', l: '常见周期' },
      { v: 'MAPE', l: '相对误差' },
      { v: '回测', l: '滚动验证' },
      { v: '滞后', l: '特征构造' },
    ],
    mechanism: [
      '分解：STL/移动平均拆趋势与季节；差分去掉趋势后才能平稳建模。',
      'ARIMA(p,d,q)：AR 用历史值、MA 用历史误差、d 阶差分；参数靠 ACF/PACF 或自动搜索。',
      'Prophet：趋势分段线性 + 季节傅里叶项 + 节假日；对缺失和异常稳健，适合业务预测。',
      '深度模型（DeepAR/Informer/PatchTST）：多序列共享参数、可加协变量；评估用滚动回测，别随机划分。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '给 agent 做容量/成本预测时，先看趋势与周期，再用回测选模型；随机划分时间序列会严重高估效果。',
    },
    code: {
      label: '差分 + AR 的骨架',
      src: `s = series.diff().dropna()          # d=1 去趋势
for t in range(train_len, len(s)):
    pred[t] = c + sum(phi[i] * s[t-i] for i in range(1, p+1))
# 回测：每次只用 t 之前的数据训练，滚动向前
# 指标：MAE / RMSE / MAPE（注意 0 值）`,
    },
    papers: [
      { t: 'DeepAR: Probabilistic Forecasting with Autoregressive RNNs', y: 2017, url: 'https://arxiv.org/abs/1704.04110' },
      { t: 'Informer: Beyond Efficient Transformer for Long Sequence Forecasting', y: 2020, url: 'https://arxiv.org/abs/2012.07436' },
    ],
    quiz: [
      {
        q: '时间序列评估为什么不能随机划分训练/测试？',
        options: ['样本太少', '会用未来信息训练，指标虚高', '计算太慢', '标签不平衡'],
        answer: 1,
        why: '随机划分会让模型看到"未来"的样本，泄漏了时间顺序；必须按时间切分并滚动回测。',
      },
    ],
  },

  {
    id: 'video',
    track: 'D',
    num: 'D8',
    title: '视频生成：Sora、Veo 与世界模型',
    kicker: '2023–2026 · video & world models',
    sub: '时空 patch + 时间注意力 + 音频',
    scene: 'videogen',
    status: 'ready',
    intuition:
      '视频扩散 = 图像扩散 + 时间维：在帧与帧之间加注意力，保证动作连贯。世界模型更进一步，<em>预测下一帧/下一状态</em>，让 agent 在想象里试错。',
    numbers: [
      { v: '4–15s', l: 'MiniMax H3' },
      { v: '2K', l: 'H3 输出' },
      { v: '32kHz', l: 'H3 立体声' },
      { v: '33B', l: 'H3 Omni Transformer' },
      { v: '4×8×8', l: '3D VAE 压缩' },
    ],
    mechanism: [
      'Sora：把视频压成时空 patch，用 DiT 在 patch 序列上去噪；同一套模型能吃不同分辨率/时长。',
      'Veo：视频 + 原生音频联合生成，强调音画同步与镜头语言；Kling / Runway / Pika 主打运动质量与可控性。',
      'MiniMax H3（2026-08 开源）：33B 稠密 Omni Transformer + Qwen3-VL-32B 编码器，原生 32kHz 立体声、4–15s、24fps；768p 后用 H3-Regenerate-2K 在上下文里重生成到 2K，支持 9 图 + 3 视频 + 3 音频参考。',
      '3D VAE：空间 8×8、时间 4× 压缩，token 数 ≈ (T/4)×(H/16)×(W/16)；压缩越大越便宜，快速动作越容易糊。',
      '时空注意力：空间注意力在帧内，时间注意力跨帧；全 3D 是 O((THW)²)，必须分解，长视频再分块或因果。',
      '控制：首帧/尾帧、image-to-video、运动笔刷、镜头运动；长视频分段生成 + 重叠帧对齐，避免漂移。',
      '世界模型：给定动作预测下一帧/状态，可用于 agent 的规划与想象；难点是长时一致性与物理常识。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '视频/世界模型是 agent 的"想象力"：先在模型里推演几步，再决定是否执行，能减少真实环境里的试错成本。',
    },
    code: {
      label: '时空注意力的形状',
      src: `# x: (B, T, H, W, C) -> tokens
x = patchify(x_3d)                 # T*H*W / patch^3 个 token
x = spatial_attn(x)                # 帧内
x = temporal_attn(x)               # 跨帧（可 causal）
x = cross_attn(x, text_emb)        # 条件
# 显存 ~ (T*H*W)^2，长视频必须分块`,
    },
    papers: [
      { t: 'Video Diffusion Models', y: 2022, url: 'https://arxiv.org/abs/2204.03458' },
      { t: 'Sora: A Review on Background, Technology, Limitations', y: 2024, url: 'https://arxiv.org/abs/2402.17177' },
      { t: 'Latte: Latent Diffusion Transformer for Video Generation', y: 2024, url: 'https://arxiv.org/abs/2401.03048' },
    ],
    compare: {
      title: '视频模型怎么选',
      cols: ['模型', '时长', '音频', '强项'],
      rows: [
        ['Sora', '≤60s', '有', '时空一致性、镜头语言'],
        ['Veo', '≤60s', '原生', '音画同步'],
        ['Kling', '≤10s', '有', '运动与人物'],
        ['Runway', '≤10s', '有', '可控性与编辑'],
        ['Pika', '≤5s', '有', '轻量/特效'],
        ['MiniMax H3', '4–15s', '原生立体声', '开源、可本地部署'],
      ],
    },
    quiz: [
      {
        q: '视频扩散相对图像扩散新增的核心开销是？',
        options: ['文本编码', '时间维注意力，显存随帧数增长', 'VAE 解码', '采样步数'],
        answer: 1,
        why: '视频多了时间维，注意力矩阵规模随帧数增长；所以要用 3D VAE 压缩、分块或因果注意力控制显存。',
      },
    ],
  },
];
