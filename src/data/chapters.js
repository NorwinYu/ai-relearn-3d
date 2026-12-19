/**
 * 教程内容：章节地图 + 每章讲解。
 * 可视化模块在 src/chapters/ 下按 scene 字段注册。
 */

import { AGENT_CHAPTERS } from './chapters.agent.js';
import { CURRICULUM } from './curriculum.js';
import { DEEP } from './deep.js';
import { TENSORS } from './tensors.js';
import { DEEP_EXTRA } from './deep.extra.js';
import { DEEP_EXTRA2 } from './deep.extra2.js';
import { DEEP_EXTRA3 } from './deep.extra3.js';
import { DEEP_EXTRA4 } from './deep.extra4.js';
import { DEEP_EXTRA5 } from './deep.extra5.js';
import { DEEP_EXTRA6 } from './deep.extra6.js';
import { DEEP_EXTRA7 } from './deep.extra7.js';
import { DEEP_EXTRA8 } from './deep.extra8.js';
import { DEEP_EXTRA9 } from './deep.extra9.js';
import { DEEP_EXTRA10 } from './deep.extra10.js';
import { DEEP_EXTRA11 } from './deep.extra11.js';
import { DEEP_EXTRA12 } from './deep.extra12.js';
import { DEEP_EXTRA13 } from './deep.extra13.js';
import { DEEP_EXTRA14 } from './deep.extra14.js';
import { DEEP_EXTRA15 } from './deep.extra15.js';
import { DEEP_EXTRA16 } from './deep.extra16.js';
import { DERIVE, CALC, COMPARE, INCIDENT } from './lab.js';
import { AGENT_CHAPTERS_2 } from './chapters.agent2.js';
import { AGENT_CHAPTERS_3 } from './chapters.agent3.js';
import { INFRA_CHAPTERS } from './chapters.infra.js';
import { EXTRA_CHAPTERS } from './chapters.extra.js';
import { ML_CHAPTERS } from './chapters.ml.js';
import { MODEL_CHAPTERS } from './chapters.models.js';
import { GEN_CHAPTERS } from './chapters.gen.js';
import { EXTRA2_CHAPTERS } from './chapters.extra2.js';
import { EXTRA3_CHAPTERS } from './chapters.extra3.js';
import { EXTRA4_CHAPTERS } from './chapters.extra4.js';
import { EXTRA5_CHAPTERS } from './chapters.extra5.js';
import { CODING_CHAPTERS } from './chapters.coding.js';
import { ABTEST_CHAPTERS } from './chapters.abtest.js';
import { MMRAG_CHAPTERS } from './chapters.mmrag.js';
import { DECISION_CHAPTERS } from './chapters.decision.js';
import { CUA2_CHAPTERS } from './chapters.cua2.js';
import { CAUSAL_CHAPTERS } from './chapters.causal.js';
import { DISTILL_CHAPTERS } from './chapters.distill.js';
import { ORCH_CHAPTERS } from './chapters.orchestration.js';
import { MEMFRAMES_CHAPTERS } from './chapters.memframes.js';

export const TRACKS = [
  { id: '0', name: '入口', hint: '先看全貌' },
  { id: 'A', name: '轨道 A · 深度学习骨架', hint: '速览' },
  { id: 'B', name: '轨道 B · Transformer 与大模型', hint: '主线' },
  { id: 'C', name: '轨道 C · 推理与 Agent', hint: '落点' },
  { id: 'D', name: '轨道 D · 基建与前沿', hint: '补全' },
  { id: 'E', name: '轨道 E · 经典 ML 与应用', hint: '地基' },
];

const RAW_CHAPTERS = [
  /* ------------------------------------------------------------------ 0 */
  {
    id: 'map',
    track: '0',
    num: '00',
    title: '年表星图',
    kicker: '1958 → 2025 · 历史 + 工程',
    sub: '四视图：历史 / Agent / 基建 / 经典 ML',
    scene: 'yearmap',
    status: 'ready',
    intuition:
      '深度学习史不是一条平滑上升的曲线，而是几次<em>表示方式</em>的更换：手工特征 → 分布式表示 → 序列状态 → 注意力 → 规模 → 对齐 → 推理时算力。看懂每次「为什么必须换」，比记住年份有用。',
    numbers: [
      { v: '22', l: '历史节点' },
      { v: '39', l: 'Agent 章节' },
      { v: '13', l: '基建章节' },
      { v: '1986', l: '反向传播' },
      { v: '2012', l: 'AlexNet' },
      { v: '2017', l: 'Transformer' },
      { v: '2020', l: 'Scaling Law' },
      { v: '2022', l: 'RLHF / ChatGPT' },
      { v: '2025', l: '推理模型 + Agent' },
    ],
    mechanism: [
      '四个视图：历史主线（A/B 按年份）、Agent 工程（C 44 章 15 组）、基建（D 13 章 5 组）、经典 ML 与因果（E 5 章）。',
      '1943–1969：从阈值神经元到感知机。单层线性模型的边界被 XOR 击穿，神经网络第一次入冬。',
      '1986：反向传播让多层网络可训练，「表示」可以由数据自己学出来。',
      '2012：AlexNet 用 GPU + 120 万张图证明——规模本身就是方法。',
      '2013–2014：word2vec 把词变成向量，seq2seq 把句子变成向量，NLP 全面转向连续空间。',
      '2017：Transformer 用 attention 去掉循环，训练可以整句并行，为「堆规模」扫清工程障碍。',
      '2018–2022：预训练 + scaling law + RLHF，能力从「任务专用」变成「通用可对话」。',
      '2023–2025：上下文、工具、推理时算力三件事合流，模型开始<em>做事</em>而不是<em>说话</em>。',
    ],
    agent: {
      title: '为什么先看地图',
      body: '你后面调用的每个 API 都站在这条线上：Transformer 给了并行，scale 给了通用性，RLHF 给了可控性，工具与 MCP 给了外部世界。先有坐标系，细节才不会变成零散名词。',
    },
    code: null,
    papers: [
      { t: 'A Logical Calculus of the Ideas Immanent in Nervous Activity', y: 1943, url: 'https://link.springer.com/article/10.1007/BF02478259' },
      { t: 'Learning representations by back-propagating errors', y: 1986, url: 'https://www.nature.com/articles/323533a0' },
      { t: 'Attention Is All You Need', y: 2017, url: 'https://arxiv.org/abs/1706.03762' },
    ],
    quiz: [
      {
        q: 'Transformer 相对 RNN 最关键的工程收益是什么？',
        options: ['参数量更小', '训练时可整句并行，不依赖时间步递归', '不需要位置信息', '不再需要反向传播'],
        answer: 1,
        why: 'attention 让任意两个位置直接相连，一个矩阵乘法就能算完整句，GPU 利用率从「按时间步串行」变成「按矩阵并行」，这才撑得起后来的规模。',
      },
      {
        q: '2012 年 AlexNet 的突破，最本质的变量是？',
        options: ['新的激活函数', 'GPU 算力 + 大规模标注数据 + 深度网络的组合', '无监督预训练', '更好的优化器'],
        answer: 1,
        why: '算法骨架（CNN + BP）八十年代就有；AlexNet 把它放到 2 块 GTX 580 和 ImageNet 上，证明了「规模 + 深度」这条路。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A1 */
  {
    id: 'perceptron',
    track: 'A',
    num: 'A1',
    title: '感知机与 XOR 的墓志铭',
    kicker: '1958–1969 · 线性可分的天花板',
    sub: '一条直线能切开什么，切不开什么',
    scene: 'perceptron',
    status: 'ready',
    intuition:
      '感知机就是一个<em>线性分类器</em>：用超平面 <code>w·x + b = 0</code> 把空间切成两半。它能自己学，但只能学线性可分的东西——XOR 的四个点，一条直线永远切不开。',
    numbers: [
      { v: '1958', l: 'Rosenblatt 感知机' },
      { v: '1969', l: 'XOR 困境' },
      { v: 'sign(w·x+b)', l: '决策规则' },
      { v: 'η', l: '学习率' },
    ],
    mechanism: [
      '输出 <code>y = sign(w·x + b)</code>；在二维里，决策边界就是一条直线。',
      '学习规则很朴素：遇到分错的点，就把 <code>w</code> 朝正确一侧推一点（<code>w ← w + η·y·x</code>，<code>b ← b + η·y</code>）。这是误分类驱动的在线学习。',
      '线性可分是硬约束：XOR 的 (0,0)(1,1) 属一类、(0,1)(1,0) 属另一类，任何直线都切不开——这就是第一次神经网络寒冬的导火索。',
      '出路不是更强的线性分类器，而是<em>加一层 + 非线性激活</em>：把直线折成任意形状。MLP 由此登场。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '线性层今天仍然无处不在：打分、路由、分类、embedding 投影。而「单层不够就叠一层非线性」的教训，对应到 agent 就是「单次调用不够，就加工具与循环」。',
    },
    code: {
      label: '感知机学习规则',
      src: `w, b = [0.0, 0.0], 0.0
for epoch in range(20):
    for x, y in data:                 # y = +1 / -1
        if y * (w[0]*x[0] + w[1]*x[1] + b) <= 0:
            w[0] += lr * y * x[0]
            w[1] += lr * y * x[1]
            b    += lr * y
# 分错才更新；线性可分时会在有限步内收敛`,
    },
    papers: [
      { t: 'The Perceptron: A Probabilistic Model for Information Storage', y: 1958, url: 'https://psycnet.apa.org/record/1959-09865-001' },
      { t: 'Perceptrons: An Introduction to Computational Geometry', y: 1969, url: 'https://mitpress.mit.edu/9780262631112/perceptrons/' },
    ],
    quiz: [
      {
        q: '为什么单层感知机学不会 XOR？',
        options: ['学习率太小', 'XOR 的两类不是线性可分的，不存在一条直线把四象限按奇偶切开', '数据太少', '没有偏置项'],
        answer: 1,
        why: 'XOR 的正类在对角象限、负类在另一对角象限，任何直线都会把同类的点分到两边——问题不在优化，而在假设空间。',
      },
      {
        q: '感知机的更新规则本质上是？',
        options: ['梯度下降在 0-1 损失上的近似', '随机初始化', '正则化', '核方法'],
        answer: 0,
        why: '误分类驱动：只有分错时才沿负梯度方向推一步，等价于对感知机损失 max(0, −y·w·x) 做随机梯度下降。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A1 */
  {
    id: 'bp',
    track: 'A',
    num: 'A2',
    title: '反向传播与梯度流',
    kicker: '1986 · 信用分配',
    sub: '误差如何沿着计算图倒着走回来',
    scene: 'bp',
    status: 'ready',
    intuition:
      '反向传播不是新算法，就是<em>链式法则</em>在计算图上的一次反向遍历：每个参数拿到的梯度，等于它后面所有路径的局部导数之积。框架帮你做完了这件事，但「信用分配」的直觉要留着。',
    numbers: [
      { v: '1986', l: 'Nature 论文' },
      { v: 'O(1)', l: '每参数梯度成本' },
      { v: '152', l: 'ResNet 层数' },
      { v: '~0.9⁵⁰', l: '50 层后的梯度衰减' },
    ],
    mechanism: [
      '前向：每层算 <code>z = Wx + b</code>，把中间结果缓存下来（反向要用）。',
      '反向：从 loss 出发，<code>dL/dz = dL/da · f′(z)</code>，再 <code>dL/dW = dL/dz · xᵀ</code>；一层只需局部导数。',
      '计算图把「局部规则」和「全局调度」分开：框架只要每个 op 的 backward，拓扑排序负责串起来。',
      '深度是双刃剑：连乘让梯度指数衰减或爆炸。残差连接给梯度开了一条恒等捷径，归一化把每层输入拉回可控范围。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '你不用手推梯度，但 BP 的思维方式每天都在用：一次失败要归因到具体环节（prompt？检索？工具？模型？），靠的是沿执行链回传「误差信号」。这就是 agent 的可观测性。',
    },
    code: {
      label: '最小自动求导（值 + 梯度）',
      src: `class Value:
    def __init__(self, data, parents=(), op=''):
        self.data, self.grad = data, 0.0
        self.parents, self.op = parents, op
        self._backward = lambda: None

    def __mul__(self, other):
        out = Value(self.data * other.data, (self, other), '*')
        def _backward():
            self.grad += other.data * out.grad   # 局部导数 × 上游梯度
            other.grad += self.data * out.grad
        out._backward = _backward
        return out

# 反向：拓扑序倒着调用 _backward()，梯度沿边相乘
def backward(root):
    topo, seen = [], set()
    def build(v):
        if v not in seen:
            seen.add(v)
            for p in v.parents: build(p)
            topo.append(v)
    build(root)
    root.grad = 1.0
    for v in reversed(topo): v._backward()`,
    },
    papers: [
      { t: 'Learning representations by back-propagating errors', y: 1986, url: 'https://www.nature.com/articles/323533a0' },
      { t: 'Deep Residual Learning for Image Recognition', y: 2015, url: 'https://arxiv.org/abs/1512.03385' },
    ],
    quiz: [
      {
        q: '为什么残差连接能缓解梯度消失？',
        options: ['它减少了参数量', '恒等路径让梯度可以不经连乘直接回传', '它替代了归一化', '它让激活函数变成线性'],
        answer: 1,
        why: 'y = x + F(x) 时，dy/dx = 1 + F′(x)，梯度里始终有一条系数为 1 的通道，几十层连乘也不会衰减到 0。',
      },
      {
        q: '反向传播的复杂度相对前向大约是多少？',
        options: ['平方级', '常数倍（约 2 倍）', '指数级', '与层数无关但等于参数量'],
        answer: 1,
        why: '每个 op 的 backward 与前向同阶，整体约 2 倍前向开销——这是它能成为默认训练方式的关键。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A7 */
  {
    id: 'seq2seq',
    track: 'A',
    num: 'A7',
    title: 'seq2seq 与 attention 的诞生',
    kicker: '2014 · 定长瓶颈',
    sub: 'decoder 为什么要回看 encoder',
    scene: 'seq2seq',
    status: 'ready',
    intuition:
      'encoder 把整句压成一个向量，decoder 从它逐词生成。这个<em>定长瓶颈</em>逼出了 attention：让 decoder 每一步都能回看 encoder 的所有位置，而不是只盯着一个向量。',
    numbers: [
      { v: '2014', l: 'seq2seq' },
      { v: '2014', l: 'Bahdanau attention' },
      { v: '1', l: '瓶颈向量' },
      { v: 'T×S', l: '对齐矩阵' },
    ],
    mechanism: [
      'encoder 逐词读入，把最后一个隐藏状态当作 context；decoder 以它为初始状态，逐词生成。',
      '瓶颈：句子越长，单向量越装不下，BLEU 随句长明显下降——「压成一个向量」本身就是信息损失。',
      'Bahdanau attention：decoder 每步对 encoder 所有 <code>h</code> 算权重并加权求和，用「按需取用」替代「全部压进去」。',
      '对齐变成可微的矩阵运算；把「回看」从 encoder 搬到序列内部，就是 self-attention。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'RAG 就是 attention 的外置版：不让模型把一切记在参数里，而是每一步去检索当前需要的那一块。上下文窗口再大，也仍然是那个「定长向量」。',
    },
    code: {
      label: '带 attention 的 decoder 一步',
      src: `# enc: (S, d) encoder 所有时间步
score = torch.bmm(dec_h.unsqueeze(1), enc.transpose(1, 2))  # (1, S)
alpha = softmax(score, dim=-1)          # 对齐权重
ctx   = torch.bmm(alpha, enc)            # 按权重取用
dec_h = rnn(torch.cat([y_prev, ctx], -1), dec_h)
# 对比：没有 attention 时，ctx 是固定的最后一个 h`,
    },
    papers: [
      { t: 'Sequence to Sequence Learning with Neural Networks', y: 2014, url: 'https://arxiv.org/abs/1409.3215' },
      { t: 'Neural Machine Translation by Jointly Learning to Align and Translate', y: 2014, url: 'https://arxiv.org/abs/1409.0473' },
    ],
    quiz: [
      {
        q: 'attention 在 seq2seq 里解决了什么问题？',
        options: ['训练太慢', 'decoder 每一步只能看一个定长向量，长句信息被压丢', '词表太大', '没有位置编码'],
        answer: 1,
        why: '它让每个解码步对 encoder 的所有位置算权重再加权求和，把「压缩成一个向量」换成「按需回看」。',
      },
      {
        q: '从 seq2seq attention 到 self-attention，关键的一步是？',
        options: ['把 RNN 换成 CNN', '让序列自己对自己做 attention，Q/K/V 都来自同一串 token', '去掉 softmax', '加入位置编码'],
        answer: 1,
        why: 'Bahdanau 是「decoder 看 encoder」；Transformer 让每个位置看同一序列的所有位置，于是不再需要循环。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A3 */
  {
    id: 'cnn',
    track: 'A',
    num: 'A3',
    title: 'CNN：把局部性写进结构',
    kicker: '1998–2012 · 权重共享',
    sub: '同一个 3×3 卷积核，扫过整张图',
    scene: 'cnn',
    status: 'ready',
    intuition:
      '图像的先验是「局部模式在任何位置都长得一样」。卷积把这条先验写进结构：<em>同一个卷积核在整张图上滑动</em>，参数被所有位置共享。',
    numbers: [
      { v: '1998', l: 'LeNet-5' },
      { v: '2012', l: 'AlexNet' },
      { v: '3×3', l: '常用核' },
      { v: 'k²', l: '每层参数量' },
    ],
    mechanism: [
      '卷积核 = 可学习的局部模式检测器；权重共享把参数量从 <code>H×W</code> 降到 <code>k×k</code>，同时带来平移等变性。',
      '堆叠产生层级：边缘 → 纹理 → 部件 → 物体；池化或步长把感受野逐层放大。',
      '1×1 卷积做通道混合，BN 稳定分布，残差连接让网络能堆到上百层（ResNet 152）。',
      '代价是局部性假设：到了长文本、长程依赖上，卷积的感受野要靠堆层数硬凑——这正是 attention 的切入点。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '多模态 agent 的视觉前端仍是 CNN / ViT；「局部 + 共享」的思想也活在时序卷积和稀疏注意力里。理解感受野，才能理解为什么模型看不见远处的信息。',
    },
    code: {
      label: '一次卷积（不调库）',
      src: `out = zeros(H - k + 1, W - k + 1)
for i in range(H - k + 1):
    for j in range(W - k + 1):
        patch = img[i:i+k, j:j+k]       # 同一块 3×3 窗口
        out[i, j] = (patch * kernel).sum()
# kernel 只有 k*k 个参数，却被 (H-k+1)*(W-k+1) 个位置复用`,
    },
    papers: [
      { t: 'Gradient-Based Learning Applied to Document Recognition (LeNet)', y: 1998, url: 'http://yann.lecun.com/exdb/publis/pdf/lecun-01a.pdf' },
      { t: 'ImageNet Classification with Deep Convolutional Neural Networks (AlexNet)', y: 2012, url: 'https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html' },
    ],
    quiz: [
      {
        q: '卷积层的参数共享带来什么？',
        options: ['更少的参数量 + 平移等变性', '更快的反向传播', '更高的学习率', '不需要池化'],
        answer: 0,
        why: '同一个核扫过所有位置：参数量只与核大小和通道数有关，且图像平移时特征图跟着平移（等变），池化再把它变成近似不变。',
      },
      {
        q: 'CNN 在长文本上不如 attention 的根本原因是？',
        options: ['参数太多', '局部感受野：要覆盖长距离必须堆很多层，而 attention 一步直达', '不能反向传播', '没有位置编码'],
        answer: 1,
        why: '卷积每层只把感受野扩大 k−1，长程依赖是「层数换距离」；attention 让任意两个位置直接相连，路径长度为 1。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A2 */
  {
    id: 'word2vec',
    track: 'A',
    num: 'A6',
    title: '词向量：语义变成几何',
    kicker: '2013 · 分布式表示',
    sub: 'king − man + woman ≈ queen 是怎么来的',
    scene: 'word2vec',
    status: 'ready',
    intuition:
      '词义 = 空间里可计算的方向。把「谁和谁经常一起出现」压进 300 维向量后，类比关系变成了<em>向量平移</em>。今天 embedding 检索、RAG、记忆库，用的还是这套几何。',
    numbers: [
      { v: '2013', l: 'word2vec' },
      { v: '300', l: '常见维度' },
      { v: '~5', l: '滑动窗口' },
      { v: 'O(V·d)', l: '每步计算量' },
    ],
    mechanism: [
      '滑动窗口造监督信号：中心词预测上下文（skip-gram），或上下文预测中心词（CBOW）。',
      '原始 softmax 要遍历整个词表，太贵；负采样把它变成「正样本 vs 几个噪声词」的二分类。',
      '梯度只更新窗口内词与负样本，所以一个 epoch 里高频词被反复推拉，低频词几乎不动。',
      '类比成立是因为共现统计里存在近似线性的结构：性别、时态、国家-首都这些方向被压成了同一组平移向量。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'RAG 的第一步就是把 query 和文档投进同一个向量空间量距离。你调 embedding 模型时真正要关心的三件事：维度/成本、中英文混排效果、以及「相似 ≠ 相关」带来的召回噪声。',
    },
    code: {
      label: 'skip-gram + 负采样（核心三行）',
      src: `for center, context in windows(corpus, k=5):
    v_c = W_in[center]                    # 中心词向量
    for target in context:
        negs = sample_negatives(V, n=5)    # 噪声词
        # 正样本拉近，负样本推远
        loss = -log(sigmoid(v_c @ W_out[target])) \\
               - sum(log(sigmoid(-v_c @ W_out[n])) for n in negs)
        loss.backward()                    # 只更新这几个词的梯度`,
    },
    papers: [
      { t: 'Efficient Estimation of Word Representations in Vector Space', y: 2013, url: 'https://arxiv.org/abs/1301.3781' },
      { t: 'Distributed Representations of Words and Phrases', y: 2013, url: 'https://arxiv.org/abs/1310.4546' },
    ],
    quiz: [
      {
        q: '负采样为什么能加速训练？',
        options: ['它减少了词表大小', '它把「V 类 softmax」换成「1 个正例 + k 个负例」的二分类', '它让梯度消失', '它去掉了 embedding 层'],
        answer: 1,
        why: '每次更新只碰 k+1 个输出向量，而不是整个词表；k 通常取 5–20，计算量从 O(V) 降到 O(k)。',
      },
      {
        q: '「相似 ≠ 相关」在 RAG 里具体表现为？',
        options: ['向量维度不够', '高频泛化词（如「方法」「问题」）与任何 query 都相似，挤占召回位', 'embedding 模型不支持中文', '余弦相似度算错了'],
        answer: 1,
        why: '纯向量召回偏好语义泛化的文本；工程上要混合 BM25、加 rerank、按文档类型加权，必要时做查询改写。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A3 */
  {
    id: 'rnn',
    track: 'A',
    num: 'A4',
    title: 'RNN 与那条定长瓶颈',
    kicker: '1997–2014 · 序列状态',
    sub: '为什么必须把整句话压进一个向量',
    scene: 'rnn',
    status: 'ready',
    intuition:
      'RNN 把时间折叠进隐藏状态：好写、能处理任意长度，但 encoder 必须把所有信息塞进<em>最后一个 h</em>。这个定长向量就是几何上的漏斗——长句必丢信息，attention 正是为了拆掉它。',
    numbers: [
      { v: '1997', l: 'LSTM' },
      { v: '2014', l: 'seq2seq' },
      { v: '2014', l: 'Bahdanau attention' },
      { v: 'T', l: '串行步数' },
    ],
    mechanism: [
      '<code>h_t = tanh(W·h_{t−1} + U·x_t)</code>：每一步都覆盖同一个状态，信息只能靠「记住」而不是「存放」。',
      'BPTT 沿时间反传，梯度是 Jacobian 的连乘：谱半径 < 1 就消失，> 1 就爆炸。',
      'LSTM 用输入/遗忘/输出门 + 细胞状态，把「记忆」变成加法更新，给梯度一条近似恒等的通路。',
      'seq2seq 用固定维度向量连接 encoder 与 decoder；句子越长，这个向量越是信息瓶颈——于是有了「解码时回看encoder每个位置」的 attention。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '今天的上下文窗口就是那个 h：再大也是定长。区别只是你可以在每一步主动决定往 h 里放什么。所谓「上下文工程」，本质是给这个定长状态做检索、压缩与淘汰。',
    },
    code: {
      label: '一个 LSTM 单元',
      src: `i = sigmoid(W_i @ [h, x] + b_i)   # 输入门：写多少
f = sigmoid(W_f @ [h, x] + b_f)   # 遗忘门：留多少
o = sigmoid(W_o @ [h, x] + b_o)   # 输出门：露多少
g = tanh(W_g @ [h, x] + b_g)      # 候选记忆
c = f * c + i * g                 # 细胞状态：加法，梯度好走
h = o * tanh(c)                   # 隐状态：本步输出`,
    },
    papers: [
      { t: 'Long Short-Term Memory', y: 1997, url: 'https://www.bioinf.jku.at/publications/older/2604.pdf' },
      { t: 'Sequence to Sequence Learning with Neural Networks', y: 2014, url: 'https://arxiv.org/abs/1409.3215' },
      { t: 'Neural Machine Translation by Jointly Learning to Align and Translate', y: 2014, url: 'https://arxiv.org/abs/1409.0473' },
    ],
    quiz: [
      {
        q: 'LSTM 缓解梯度消失的关键设计是？',
        options: ['更多参数', '细胞状态用加法更新，形成近似恒等的梯度通路', '用了 ReLU', '去掉了隐藏层'],
        answer: 1,
        why: 'c_t = f⊙c_{t−1} + i⊙g，遗忘门接近 1 时梯度几乎原样流回，连乘被替换成了「选择性保留」。',
      },
      {
        q: 'Bahdanau attention 解决的具体问题是？',
        options: ['训练太慢', 'decoder 每一步只能看一个定长向量', '词表太大', '没有位置编码'],
        answer: 1,
        why: '它让 decoder 的每一步对 encoder 所有位置算权重再加权求和——把「压缩成一个向量」换成了「按需取用」。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A5 */
  {
    id: 'lstm',
    track: 'A',
    num: 'A5',
    title: 'LSTM：给记忆装上传送带',
    kicker: '1997 · 门控',
    sub: '记住、忘记、输出，都变成可学习的开关',
    scene: 'lstm',
    status: 'ready',
    intuition:
      'RNN 的梯度要沿时间连乘，很快就衰减到 0。LSTM 加了一条<em>细胞状态传送带</em>和三个 sigmoid 门：忘记多少、写入多少、暴露多少，全都由数据学出来。',
    numbers: [
      { v: '1997', l: 'LSTM' },
      { v: '3', l: '门（f / i / o）' },
      { v: '4×', l: '参数量（相对 RNN）' },
      { v: 'T', l: '仍需串行' },
    ],
    mechanism: [
      '遗忘门 <code>f</code>、输入门 <code>i</code>、输出门 <code>o</code> 都是 sigmoid，值域 (0,1)，天然是软开关。',
      '<code>c_t = f ⊙ c_{t−1} + i ⊙ g</code>：细胞状态用<em>加法</em>更新，给梯度一条近似恒等的通路。',
      '<code>h_t = o ⊙ tanh(c_t)</code>：对外只暴露记忆的一部分，其余留给下一步。',
      '门控解决了「记不住」，但没解决「不能并行」：T 步必须依次算——这才是 Transformer 出场的真正原因。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '门控思想今天活在 SSM / Mamba、线性注意力和 agent 的记忆管理里：什么该留、什么该忘、什么该暴露给下一步，永远是核心问题。',
    },
    code: {
      label: '一个 LSTM 单元',
      src: `i = sigmoid(W_i @ [h, x] + b_i)   # 写多少
f = sigmoid(W_f @ [h, x] + b_f)   # 留多少
o = sigmoid(W_o @ [h, x] + b_o)   # 露多少
g = tanh(W_g @ [h, x] + b_g)      # 候选记忆
c = f * c + i * g                 # 加法：梯度好走
h = o * tanh(c)`,
    },
    papers: [
      { t: 'Long Short-Term Memory', y: 1997, url: 'https://www.bioinf.jku.at/publications/older/2604.pdf' },
      { t: 'Learning to Forget: Continual Prediction with LSTM', y: 1999, url: 'https://www.mitpressjournals.org/doi/10.1162/089976600300015015' },
    ],
    quiz: [
      {
        q: 'LSTM 缓解梯度消失的关键是？',
        options: ['更多参数', '细胞状态用加法更新，遗忘门≈1 时梯度近似原样回传', '用了 ReLU', '去掉了隐藏层'],
        answer: 1,
        why: 'c_t = f⊙c_{t−1} + i⊙g 对 c_{t−1} 的偏导就是 f；f 接近 1 时，沿时间的连乘不再是 0.25^T，而是「选择性保留」。',
      },
      {
        q: '为什么 LSTM 仍然输给了 Transformer？',
        options: ['参数更少', '必须按时间步串行计算，GPU 只能吃满一个时间步', '不能处理长文本', '没有 embedding'],
        answer: 1,
        why: 'LSTM 的表达能力并不差，但训练无法并行：t 步依赖 t−1 步。Transformer 一次矩阵乘法算完整句，规模才能堆上去。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A9 */
  {
    id: 'atlas',
    track: 'A',
    num: 'A8',
    title: '架构图鉴：把论文的图读懂',
    kicker: '1998–2020 · 张量形状',
    sub: '模块级 + 算子级：形状、参数量、每一步在算什么',
    scene: 'atlas',
    status: 'ready',
    intuition:
      '论文里的结构图不是装饰：它把<em>数据形状怎么变、参数在哪里、信息走哪条路</em>一次讲清。先看形状，再看算子，最后找旁路——三层读完，图就懂了。',
    numbers: [
      { v: '1998', l: 'LeNet-5' },
      { v: '2015', l: 'ResNet' },
      { v: '2017', l: 'Transformer' },
      { v: '2020', l: 'ViT' },
    ],
    mechanism: [
      '图鉴共 10 张图：LeNet / LeNet·卷积 / ResNet / LSTM / LSTM·门 / Transformer / Attention / FFN / GPT / ViT。带“·”的是<em>算子级</em>放大：例如 Attention 会展开到 Q/K/V 投影、QKᵀ/√d_k、mask、softmax、×V、concat、W_O。',
      '读形状：每个盒子都有 <code>B/T/d/H/W/C</code> 标注。形状对不上，就是实现有 bug；形状变了，就说明这里做了 reshape / 投影。',
      '读算子：卷积、线性、attention 是「混合」操作（跨位置/跨通道交换信息）；归一化、激活、dropout 是「逐元素」操作，不改形状。',
      '找旁路：残差的加、LSTM 的门、attention 的 mask，都是给梯度或信息开的专用通道——它们决定模型能不能训得深、记得久。',
      '数参数：Transformer 里 FFN 约占 2/3；小模型里 embedding 反而占大头。结构图能让你一眼估出显存和 KV cache。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '看模型卡和架构图能直接估成本：KV cache ≈ 2 × 层数 × KV 头数 × d_head × 上下文长度 × 精度字节。图看懂了，选模型、算显存、判断能不能塞长文档就不用猜。',
    },
    code: {
      label: '用 shape 检查一遍你的实现',
      src: `x = torch.randn(B, T, d)
assert x.shape == (B, T, d)
x = attn(x);       assert x.shape == (B, T, d)   # 混合，不改形状
x = ffn(x);        assert x.shape == (B, T, d)   # 4d 是中间层，出口回到 d
logits = head(x);  assert logits.shape == (B, T, V)
# 形状对不上时，先在图上标出「从哪一步开始不对」`,
    },
    papers: [
      { t: 'Gradient-Based Learning Applied to Document Recognition (LeNet)', y: 1998, url: 'http://yann.lecun.com/exdb/publis/pdf/lecun-01a.pdf' },
      { t: 'Deep Residual Learning for Image Recognition', y: 2015, url: 'https://arxiv.org/abs/1512.03385' },
      { t: 'Attention Is All You Need', y: 2017, url: 'https://arxiv.org/abs/1706.03762' },
      { t: 'An Image is Worth 16x16 Words (ViT)', y: 2020, url: 'https://arxiv.org/abs/2010.11929' },
    ],
    quiz: [
      {
        q: '看 Transformer block 的结构图，哪一部分参数最多？',
        options: ['LayerNorm', 'Multi-Head Attention', 'Feed Forward（4d → d）', '残差加法'],
        answer: 2,
        why: 'FFN 两层矩阵是 d×4d + 4d×d = 8d²，而 attention 的四个投影是 4d²；所以 FFN 约占 2/3 参数。',
      },
      {
        q: '结构图里「⊕」这个符号通常表示？',
        options: ['拼接 concat', '逐元素相加（残差）', '矩阵乘法', '归一化'],
        answer: 1,
        why: '⊕ 表示 element-wise add，形状必须完全一致；拼接一般写成 concat 或 [ ; ]，会改变维度。',
      },
    ],
  },

  /* ------------------------------------------------------------------ A9 */
  {
    id: 'optimizer',
    track: 'A',
    num: 'A9',
    title: '训练动力学：优化器与正则化',
    kicker: '1951–2017 · 怎么走到谷底',
    sub: 'SGD、Momentum、Adam 走的是三条不同的路',
    scene: 'optimizer',
    status: 'ready',
    intuition:
      '优化器不是玄学：SGD 沿负梯度走，Momentum 累积速度，Adam 给每个维度单独缩放步长。真正难的是<em>学习率调度</em>与正则化——它们决定模型是收敛、震荡，还是过拟合。',
    numbers: [
      { v: '1951', l: 'SGD' },
      { v: '1964', l: 'Momentum' },
      { v: '2014', l: 'Adam' },
      { v: '0.9 / 0.999', l: 'Adam 的 β₁ / β₂' },
    ],
    mechanism: [
      '梯度下降：<code>x ← x − η∇L</code>。η 太大会震荡甚至发散，太小则在平台区走不动。',
      'Momentum 累积历史梯度 <code>v ← βv − η∇L</code>，像小球滚下山：能冲过小坑，也能在峡谷里加速。',
      'Adam 同时估计一阶矩 m 与二阶矩 v，按维度归一化步长；β₁=0.9、β₂=0.999、ε=1e-8 是默认值。',
      '正则化与稳定：weight decay（AdamW 解耦）、dropout、label smoothing、warmup + cosine 调度、BN/LN。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '微调是 agent 落地最常做的一步：LoRA 常用 1e-4~3e-4，全参微调在 1e-5 量级；warmup 太长学不动，太短会崩。这些超参比模型结构更容易决定成败。',
    },
    code: {
      label: 'AdamW 的一步',
      src: `m = b1*m + (1-b1)*grad              # 一阶矩
v = b2*v + (1-b2)*grad*grad         # 二阶矩
m_hat = m / (1 - b1**t)
v_hat = v / (1 - b2**t)
p -= lr * (m_hat / (sqrt(v_hat) + eps) + wd * p)  # 解耦 weight decay`,
    },
    papers: [
      { t: 'Adam: A Method for Stochastic Optimization', y: 2014, url: 'https://arxiv.org/abs/1412.6980' },
      { t: 'Decoupled Weight Decay Regularization (AdamW)', y: 2017, url: 'https://arxiv.org/abs/1711.05101' },
    ],
    quiz: [
      {
        q: 'Momentum 相比 SGD 多解决了什么？',
        options: ['减少参数量', '累积速度，冲过局部小坑并在一致方向上加速', '自动调学习率', '避免过拟合'],
        answer: 1,
        why: 'v ← βv − η∇L 把历史梯度带进来：方向一致的维度越走越快，来回震荡的维度互相抵消。',
      },
      {
        q: 'AdamW 相对 Adam 的关键改动是？',
        options: ['去掉二阶矩', '把 weight decay 从梯度里解耦出来，直接作用在参数上', '使用更大的学习率', '不再需要 warmup'],
        answer: 1,
        why: 'Adam 把 L2 塞进梯度会和自适应缩放耦合，导致大权重被惩罚得不够；AdamW 直接 p ← p − lr·wd·p，效果更稳。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B5 */
  {
    id: 'rl',
    track: 'B',
    num: 'B5',
    title: 'RL 基础：从奖励到策略',
    kicker: '1992–2025 · 试错学习',
    sub: '不告诉答案，只给奖励',
    scene: 'rl',
    status: 'ready',
    intuition:
      '强化学习不告诉模型「正确答案」，只给一个奖励信号。策略梯度把「这次动作好不好」变成「下次选它的概率该升还是降」——RLHF 就是在这个骨架上换了奖励来源。',
    numbers: [
      { v: '1992', l: 'REINFORCE' },
      { v: '2017', l: 'PPO' },
      { v: '0.2', l: 'PPO clip' },
      { v: '2024', l: 'GRPO' },
    ],
    mechanism: [
      '策略 <code>π(a|s)</code> 输出动作分布；采样动作、执行、拿奖励。',
      'REINFORCE：<code>logit += lr·(R − baseline)·(1[a] − π(a))</code>；baseline 只降方差，不改变期望。',
      'PPO：用 importance ratio 限制每次更新的幅度（clip 0.2），避免一步走太远把策略训崩。',
      'RLHF 把人类偏好训成奖励模型，再用 PPO/DPO 优化策略；GRPO 用组内相对优势替代 critic，省显存。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的试错也可以用 RL 的语言看：工具调用成功/失败就是 reward，重试与换路径就是 exploration。GRPO/DPO 这些方法正在把「agent 的轨迹质量」直接变成训练信号。',
    },
    code: {
      label: 'REINFORCE 的一步',
      src: `logits = policy(state)             # (n_actions,)
p = softmax(logits)
a = sample(p)
r = reward(a)                      # 环境只给标量
baseline = running_mean(r)
for i in range(n_actions):
    logits[i] += lr * (r - baseline) * ((1 if i == a else 0) - p[i])
# 选对了概率上升，选错了下降；幅度由「比平均好多少」决定`,
    },
    papers: [
      { t: 'Proximal Policy Optimization Algorithms', y: 2017, url: 'https://arxiv.org/abs/1707.06347' },
      { t: 'DeepSeekMath: Pushing the Limits of Mathematical Reasoning (GRPO)', y: 2024, url: 'https://arxiv.org/abs/2402.03300' },
    ],
    quiz: [
      {
        q: 'REINFORCE 里的 baseline 有什么用？',
        options: ['提高期望奖励', '降低梯度方差，让训练更稳（不改变期望）', '替代奖励模型', '防止过拟合'],
        answer: 1,
        why: '减去一个与动作无关的常数不改变期望梯度，但能让「好/坏」的相对信号更明显，方差显著下降。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B7 */
  {
    id: 'inference',
    track: 'B',
    num: 'B7',
    title: '推理加速：KV cache 与 GQA',
    kicker: '2019–2023 · 显存带宽',
    sub: '长上下文的成本，主要花在缓存上',
    scene: 'inference',
    status: 'ready',
    intuition:
      '自回归生成时，每生成一个 token 都要把历史 K、V 重新读一遍。推理的瓶颈往往不是算力，而是<em>显存带宽</em>——KV cache 的大小决定了你能开多长的上下文、能并发多少路。',
    numbers: [
      { v: '2·L·H·d·T', l: 'KV cache 元素数' },
      { v: '2019', l: 'MQA' },
      { v: '2023', l: 'GQA' },
      { v: '2022', l: 'FlashAttention' },
    ],
    mechanism: [
      '缓存每层每头的 K、V，避免重复计算；显存 = <code>2 × 层数 × KV 头数 × d_head × 长度 × 精度字节</code>。',
      'MQA：所有 query 共享一组 KV 头，缓存降到 1/H；质量略降，长上下文收益巨大。',
      'GQA：分组共享（如 8 个 query 头共用一个 KV 头），在质量与显存之间折中，成为主流。',
      'FlashAttention 不改变容量，只把 attention 分块计算、减少 HBM 读写，从而提速省显存。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '长上下文 agent 的成本大头是 KV cache 与每轮重读。选 GQA 模型、压缩历史、把检索结果截断，比换更大显存便宜得多；并发数也直接由它决定。',
    },
    code: {
      label: 'KV cache 的形状',
      src: `# 每层每头缓存 K,V
k_cache = torch.zeros(L, B, H_kv, T, d_head)
v_cache = torch.zeros(L, B, H_kv, T, d_head)
# 显存 ≈ 2 * L * H_kv * d_head * T * bytes
# 32 层 / 32 头 / 128 维 / 4k / fp16 ≈ 2 GB`,
    },
    papers: [
      { t: 'Fast Transformer Decoding: One Write-Head is All You Need (MQA)', y: 2019, url: 'https://arxiv.org/abs/1911.02150' },
      { t: 'GQA: Training Generalized Multi-Query Transformer Models', y: 2023, url: 'https://arxiv.org/abs/2305.13245' },
      { t: 'FlashAttention: Fast and Memory-Efficient Exact Attention', y: 2022, url: 'https://arxiv.org/abs/2205.14135' },
    ],
    quiz: [
      {
        q: 'MQA 主要省的是？',
        options: ['参数量', 'KV cache 的显存与读取带宽', '训练时间', '词表大小'],
        answer: 1,
        why: '所有 query 头共享一份 K/V，缓存从 H 份降到 1 份；计算量变化不大，但每步要读的数据少了一个数量级。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B8 */
  {
    id: 'moe',
    track: 'B',
    num: 'B8',
    title: 'MoE：只激活一部分专家',
    kicker: '2021–2023 · 稀疏激活',
    sub: '参数总量很大，计算量几乎不变',
    scene: 'moe',
    status: 'ready',
    intuition:
      'MoE 把一个大 FFN 换成 N 个专家 + 一个路由器：每个 token 只走 top-k 个专家。参数总量变大，但每个 token 的计算量几乎不变——用<em>容量</em>换质量。',
    numbers: [
      { v: '8', l: '专家数（示意）' },
      { v: '2', l: 'top-k' },
      { v: '25%', l: '激活比例' },
      { v: '2021', l: 'Switch Transformer' },
    ],
    mechanism: [
      'router 给每个 token 对每个专家打分，取 top-k，softmax 得到门控权重。',
      '每个专家是一份独立的 FFN；token 只经过被选中的专家，输出按权重相加。',
      '负载均衡是关键：少数专家过载、其余闲置会让训练不稳，需要 aux loss 或 capacity factor。',
      '收益是「同算力下参数更多」；代价是通信、路由抖动、微调更难、显存更大。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '选 MoE 模型时看「激活参数」而不是总参数：它决定延迟与单价；总参数决定显存占用。很多便宜的大模型是 MoE，就是靠这个比例把单次推理成本压下来。',
    },
    code: {
      label: 'top-k 门控',
      src: `scores = router(x)                    # (T, n_experts)
topk = scores.topk(k=2, dim=-1)
w = softmax(topk.values, dim=-1)      # 门控权重
out = sum(w_i * expert_i(x) for i in topk.indices)
# 没被选中的专家不参与计算`,
    },
    papers: [
      { t: 'Switch Transformers: Scaling to Trillion Parameter Models', y: 2021, url: 'https://arxiv.org/abs/2101.03961' },
      { t: 'Mixtral of Experts', y: 2023, url: 'https://arxiv.org/abs/2401.04088' },
    ],
    quiz: [
      {
        q: 'MoE 用 top-2 路由，意味着？',
        options: ['参数量减半', '每个 token 只计算 2 个专家，激活参数约为总量的 2/N', '只训练 2 个专家', '上下文翻倍'],
        answer: 1,
        why: '总参数是 N 份 FFN，但每个 token 只走 2 份，所以 FLOPs 与激活参数按 2/N 计。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B9 */
  {
    id: 'multimodal',
    track: 'B',
    num: 'B9',
    title: '多模态：把图和文放进同一个空间',
    kicker: '2020–2023 · 对比学习',
    sub: 'CLIP、ViT 与「图像 token」',
    scene: 'multimodal',
    status: 'ready',
    intuition:
      '多模态的关键不是「拼一个更大的模型」，而是把图像与文本投到<em>同一个语义空间</em>，让相似度可以比较。CLIP 用对比学习做到了这件事。',
    numbers: [
      { v: '2021', l: 'CLIP' },
      { v: '4 亿', l: '图文对' },
      { v: '2020', l: 'ViT' },
      { v: '16×16', l: 'patch 大小' },
    ],
    mechanism: [
      '图像 encoder（ViT/CNN）与文本 encoder 分别输出向量，做 L2 归一化。',
      '对比损失（InfoNCE）：一个 batch 内 N 个正确配对，对角线拉近、其余推远。',
      '训练完可直接零样本分类：把类别名写成 prompt，取最相似的文本向量。',
      '生成式多模态（LLaVA 等）把图像 patch 投影成 token 接进 LLM 上下文，让语言模型「看见」。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '多模态 agent 的视觉输入本质是「把图变成 token」：分辨率、切块数量直接决定上下文长度与成本。截图给 agent 看之前，先想清楚要不要缩图、要不要只给关键区域。',
    },
    code: {
      label: 'CLIP 的对比损失',
      src: `img = normalize(image_encoder(images))   # (N, d)
txt = normalize(text_encoder(captions))  # (N, d)
logits = img @ txt.T / temperature       # (N, N)
loss = (cross_entropy(logits, arange(N)) +
        cross_entropy(logits.T, arange(N))) / 2
# 对角线是正样本，其余 N²-N 个都是负样本`,
    },
    papers: [
      { t: 'Learning Transferable Visual Models From Natural Language Supervision (CLIP)', y: 2021, url: 'https://arxiv.org/abs/2103.00020' },
      { t: 'An Image is Worth 16x16 Words (ViT)', y: 2020, url: 'https://arxiv.org/abs/2010.11929' },
    ],
    quiz: [
      {
        q: 'CLIP 的对比学习在做什么？',
        options: ['生成图像', '把匹配的图文拉近、不匹配的推远', '压缩图像', '训练分类头'],
        answer: 1,
        why: 'batch 内对角线是正样本对，其余都是负样本；InfoNCE 让正确配对的余弦相似度上升，错误配对下降。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C5 */
  {
    id: 'peft',
    track: 'C',
    num: 'C5',
    title: 'LoRA：只训练一小块增量',
    kicker: '2021–2023 · 参数高效微调',
    sub: '冻结 W，学一个低秩修正',
    scene: 'peft',
    status: 'ready',
    intuition:
      '全参微调要存一整份模型。LoRA 冻结原始权重 W，只学一个低秩增量 <code>ΔW = BA</code>：参数量从 d² 降到 2dr，效果接近全参微调。',
    numbers: [
      { v: '2021', l: 'LoRA' },
      { v: 'r=8~64', l: '常用秩' },
      { v: '2dr', l: '可训练参数' },
      { v: '2023', l: 'QLoRA' },
    ],
    mechanism: [
      'W 冻结；A（r×d）随机初始化，B（d×r）零初始化，保证训练开始时 ΔW=0。',
      '前向：<code>y = Wx + (α/r)·BAx</code>；反向只更新 A、B。',
      '推理时可把 BA 合并回 W，<em>零额外延迟</em>；也可以多套 LoRA 热插拔。',
      'QLoRA：基座 4-bit 量化 + LoRA，单张 48G 卡就能微调 65B 级别模型。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '给 agent 做领域适配（工具调用格式、行业术语、固定输出结构）时，LoRA 是性价比最高的第一步。数据质量比 rank 重要：200 条干净样本常常胜过 5000 条噪声。',
    },
    code: {
      label: 'LoRA 层的前向',
      src: `class LoRALinear(nn.Module):
    def __init__(self, base, r=8, alpha=16):
        self.base = base                  # 冻结
        self.A = nn.Parameter(torch.empty(r, base.in_features))
        nn.init.kaiming_uniform_(self.A, a=5**0.5)
        self.B = nn.Parameter(torch.zeros(base.out_features, r))
        self.scale = alpha / r

    def forward(self, x):
        return self.base(x) + self.scale * (x @ self.A.T @ self.B.T)
# 只有 A、B 需要梯度和优化器状态`,
    },
    papers: [
      { t: 'LoRA: Low-Rank Adaptation of Large Language Models', y: 2021, url: 'https://arxiv.org/abs/2106.09685' },
      { t: 'QLoRA: Efficient Finetuning of Quantized LLMs', y: 2023, url: 'https://arxiv.org/abs/2305.14314' },
    ],
    quiz: [
      {
        q: '为什么 B 要初始化为 0？',
        options: ['省显存', '保证训练开始时 ΔW=0，不破坏预训练模型', '加速收敛', '防止梯度爆炸'],
        answer: 1,
        why: 'A 随机、B 为零，则 BA=0；模型从原始行为出发，再逐渐学出增量，训练更稳。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C6 */
  {
    id: 'evals',
    track: 'C',
    num: 'C6',
    title: '评测、幻觉与引用',
    kicker: '2020–2025 · 怎么知道它行不行',
    sub: '分数高 ≠ 好用',
    scene: 'evals',
    status: 'ready',
    intuition:
      '评测是「用有限的题估计无限的能力」：基准会泄漏、会饱和，分数高不等于在你的任务上好用。真正可靠的评测是<em>你自己任务上的回归集</em>。',
    numbers: [
      { v: '2020', l: 'MMLU' },
      { v: '2021', l: 'HumanEval' },
      { v: 'pass@k', l: '代码评测' },
      { v: '50–200', l: '自建回归集' },
    ],
    mechanism: [
      '基准分层：知识（MMLU）、数学（GSM8K）、代码（HumanEval）、指令遵循（IFEval）、长文（RULER）。',
      '数据泄漏：训练集混入测试题会让分数虚高；看污染检测、私有集、以及「换个问法还对不对」。',
      '幻觉：没有依据的断言。引用/检索把「依据」摆出来，让错误可被发现、可复核。',
      '生产评测：用自己的 50–200 条真实样本做回归，看任务成功率、平均步数、成本，而不是只看榜单。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 的评测要看端到端：任务成功率、平均工具调用次数、失败恢复率、单任务成本。只测单轮回答质量，会高估一个「会调工具但不会收尾」的 agent。',
    },
    code: {
      label: '一个最小回归评测',
      src: `cases = load_jsonl("evals/agent_cases.jsonl")   # 真实任务
for c in cases:
    out = run_agent(c["input"])
    ok = judge(out, c["expected"])       # 规则 + 人工抽检
    record(c["id"], ok, out.steps, out.cost)
print(f"pass rate: {mean(r.ok for r in rows):.1%}")
# 每次改 prompt / 换模型都跑一遍，防止回归`,
    },
    papers: [
      { t: 'Measuring Massive Multitask Language Understanding (MMLU)', y: 2020, url: 'https://arxiv.org/abs/2009.03300' },
      { t: 'Evaluating Large Language Models Trained on Code (HumanEval)', y: 2021, url: 'https://arxiv.org/abs/2107.03374' },
    ],
    quiz: [
      {
        q: '「基准分数很高」最需要警惕的是？',
        options: ['模型太大', '测试集泄漏与基准饱和，分数不代表你的任务', '推理太慢', '上下文太短'],
        answer: 1,
        why: '公开基准可能混入训练数据，且题目难度固定会饱和；只有在你自己的分布上做回归，才能反映真实可用性。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C7 */
  {
    id: 'multiagent',
    track: 'C',
    num: 'C7',
    title: '多智能体：分工与消息协议',
    kicker: '2023–2025 · 协作',
    sub: '不是更多模型，而是更清晰的分工',
    scene: 'multiagent',
    status: 'ready',
    intuition:
      '多智能体不是「堆更多模型」，而是<em>分工 + 消息协议</em>：每个 agent 有自己的上下文、工具与权限，协调者负责拆分与汇总。收益是专精与并行，代价是 token 与延迟成倍。',
    numbers: [
      { v: '2023', l: 'AutoGen' },
      { v: '2024', l: 'MCP' },
      { v: '2–4×', l: 'token 成本' },
      { v: '3', l: '典型角色数' },
    ],
    mechanism: [
      '角色拆分：研究员 / 写手 / 审查员，各自 system prompt 与工具集不同，上下文互不污染。',
      '消息传递：结构化消息（角色、内容、附件、引用），避免纯文本歧义；协议标准化（MCP/A2A）让工具可复用。',
      '编排模式：串行流水线、并行 fan-out、辩论/评审；协调者决定顺序与终止条件。',
      '代价：token 成倍、延迟叠加、误差放大。多数任务单 agent + 好工具更稳，多 agent 只在任务可清晰拆分时划算。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '判断要不要多 agent 的三个问题：任务能否清晰拆分？子任务是否需要不同工具/权限？多花 2–3 倍成本是否值得？三个都「是」再上，否则先加工具。',
    },
    code: {
      label: '一次结构化的交接',
      src: `msg = {
  "from": "researcher",
  "to": "writer",
  "task": "竞品报告 v1",
  "content": findings,          # 结构化，不是一段散文
  "citations": [1, 3, 7],
}
reply = writer.run(msg)         # 每个 agent 只拿到必要上下文
# 协调者负责校验、重试与最终汇总`,
    },
    papers: [
      { t: 'AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation', y: 2023, url: 'https://arxiv.org/abs/2308.08155' },
      { t: 'MetaGPT: Meta Programming for Multi-Agent Collaborative Framework', y: 2023, url: 'https://arxiv.org/abs/2308.00352' },
    ],
    quiz: [
      {
        q: '多智能体最常见的隐性成本是？',
        options: ['显存', 'token 与延迟成倍增加，且误差会沿链路放大', '磁盘', '网络带宽'],
        answer: 1,
        why: '每次交接都要重传上下文并再生成一轮；上游的小错误会被下游当成事实继续加工。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B1 */
  {
    id: 'attention',
    track: 'B',
    num: 'B1',
    title: 'Self-Attention 的几何',
    kicker: '2017 · 可微的软检索',
    sub: '每个 token 都在问：我该看谁？',
    scene: 'attention',
    status: 'ready',
    intuition:
      'Attention 是一次<em>可微的软检索</em>：每个 token 用自己的 query 去和所有 key 比相似度，softmax 得到权重，再把对应的 value 按权重搬回自己身上。没有循环，没有定长瓶颈。',
    numbers: [
      { v: '2017', l: 'Transformer' },
      { v: 'd_model=512', l: '原论文' },
      { v: 'h=8', l: '头数' },
      { v: 'd_k=64', l: '单头维度' },
      { v: 'O(n²d)', l: '复杂度' },
    ],
    mechanism: [
      '<code>Q=XW_Q, K=XW_K, V=XW_V</code>：同一串 token 投影到三个角色空间——我在找什么、我能提供什么、我要被搬运什么。',
      '打分 <code>QKᵀ/√d_k</code>：点积衡量匹配度；除以 √d_k 是防止维度变高后点积方差过大、softmax 直接饱和成 one-hot。',
      'softmax 按<em>行</em>归一化：每个 token 的注意力总和为 1，于是所有位置在竞争同一份注意力预算。',
      '加权求和得到新表示；多头 = 在不同子空间并行做多次再拼接，让「指代」「句法」「局部」可以各占一个头。',
      'causal mask 把未来位置置为 −∞：GPT 类模型一次前向就能并行算出所有位置的预测，训练效率从 O(T) 步降到 O(1)。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '上下文工程就是手动做 attention：你往 prompt 里放什么，模型就 attend 到什么；没放进去的，对它等于不存在。KV cache 则是这套机制在推理时的记忆体——它决定了长对话为什么贵、为什么慢。',
    },
    code: {
      label: 'scaled dot-product attention（含 causal mask）',
      src: `def attention(q, k, v, mask=None, dropout=0.0):
    d_k = q.size(-1)
    scores = q @ k.transpose(-2, -1) / math.sqrt(d_k)   # (B, h, T, T)
    if mask is not None:
        scores = scores.masked_fill(mask == 0, float('-inf'))
    w = softmax(scores, dim=-1)                          # 每行和为 1
    w = dropout(w)
    return w @ v, w                                      # 输出 + 注意力矩阵

# 多头：把 d_model 切成 h 份，各自算，再拼回来
# RoPE / ALiBi 在这里之前对 q,k 做位置变换`,
    },
    papers: [
      { t: 'Attention Is All You Need', y: 2017, url: 'https://arxiv.org/abs/1706.03762' },
      { t: 'BERT: Pre-training of Deep Bidirectional Transformers', y: 2018, url: 'https://arxiv.org/abs/1810.04805' },
      { t: 'Language Models are Few-Shot Learners (GPT-3)', y: 2020, url: 'https://arxiv.org/abs/2005.14165' },
    ],
    quiz: [
      {
        q: '为什么要除以 √d_k？',
        options: ['为了让梯度变大', '点积的方差随 d_k 增长，不缩放会让 softmax 饱和、梯度趋近 0', '为了减少参数量', '为了适配多头'],
        answer: 1,
        why: '假设 q、k 各维独立同分布（均值 0、方差 1），点积方差约为 d_k。数值过大会把 softmax 推到极端，反向梯度几乎消失。',
      },
      {
        q: 'causal mask 的作用是？',
        options: ['减少计算量', '屏蔽未来位置，保证每个位置只依赖自己及之前的信息', '防止过拟合', '让 attention 变成双向'],
        answer: 1,
        why: '训练时整句并行送入，但第 t 个位置不能看到 t+1 之后的内容，否则就是抄答案；mask 用 −∞ 把上三角置零。',
      },
      {
        q: '多头注意力「多」在哪里？',
        options: ['多份不同的输入序列', '把 d_model 切成 h 份，在不同子空间并行算 attention 再拼接', '多次前向传播取平均', '多个模型集成'],
        answer: 1,
        why: '总计算量与单头 d_model 差不多，但每个头可以 specialization（指代、局部、句法），最后 concat + 线性投影融合。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B2 */
  {
    id: 'position',
    track: 'B',
    num: 'B2',
    title: '位置编码：给注意力装时钟',
    kicker: '2017–2021 · RoPE',
    sub: '没有位置，attention 眼里只有一堆词袋',
    scene: 'position',
    status: 'ready',
    intuition:
      'Attention 本身是<em>置换等变</em>的：打乱 token 顺序，输出只是跟着换位。所以位置必须被显式注入——从「加一个绝对位置向量」到「旋转 q/k，让点积只依赖相对距离」，这条演进决定了模型能撑多长的上下文。',
    numbers: [
      { v: '2017', l: '正弦编码' },
      { v: '2021', l: 'RoPE' },
      { v: '2021', l: 'ALiBi' },
      { v: '4k→128k→1M', l: '上下文演进' },
    ],
    mechanism: [
      '绝对位置编码：<code>x_i + p_i</code>，正弦函数给每个位置一个唯一指纹；简单，但外推到训练长度之外会崩。',
      '可学习位置向量：把位置当词表学，效果略好，但完全无法外推。',
      'RoPE：把 q、k 按位置旋转一个角度，点积变成只与<em>相对距离</em>有关的函数——天然适合「距离越远越弱」的先验。',
      '长上下文不是免费的：位置外推差会出现「lost in the middle」——中间段落被系统性忽略；工程上要靠位置插值、NTK 缩放或检索来补。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '把关键约束放在上下文开头或结尾，中间塞细节，是利用位置偏置的实用技巧。做长文档 agent 时，别指望「塞进 1M 窗口」就等于「读过了」——检索 + 引用仍然必要。',
    },
    code: {
      label: 'RoPE 的核心：按位置旋转',
      src: `def rotate_half(x):
    x1, x2 = x[..., ::2], x[..., 1::2]
    return torch.stack((-x2, x1), dim=-1).flatten(-2)

def apply_rope(q, k, pos, theta=10000.0):
    # freq_i = theta ** (-2i/d)，每个维度对有自己的转速
    ang = pos[:, None] * freq[None, :]          # (T, d/2)
    cos, sin = ang.cos().repeat_interleave(2), ang.sin().repeat_interleave(2)
    return q * cos + rotate_half(q) * sin, \\
           k * cos + rotate_half(k) * sin
# q·k 只依赖 (pos_q - pos_k)，这就是「相对位置」`,
    },
    papers: [
      { t: 'RoFormer: Enhanced Transformer with Rotary Position Embedding', y: 2021, url: 'https://arxiv.org/abs/2104.09864' },
      { t: 'Train Short, Test Long: ALiBi', y: 2021, url: 'https://arxiv.org/abs/2108.12409' },
    ],
    quiz: [
      {
        q: 'RoPE 让注意力分数依赖什么？',
        options: ['绝对位置之和', '两个 token 的相对距离', '词频', '序列长度'],
        answer: 1,
        why: '旋转后的 q·k 只含 (pos_q − pos_k) 的三角函数项，绝对位置被消掉，相对距离被保留——这正好匹配语言里「远近」的直觉。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B3 */
  {
    id: 'objectives',
    track: 'B',
    num: 'B3',
    title: '预训练目标：GPT 还是 BERT',
    kicker: '2018–2020 · 目标函数决定天花板',
    sub: '学「下一个词」和学「填空」是两条路',
    scene: 'objectives',
    status: 'ready',
    intuition:
      'GPT 学 <code>P(next | prev)</code>，BERT 学 <code>P(masked | context)</code>。目标函数决定了模型擅长生成还是理解，也决定了它能不能直接当 agent 的大脑——最终 decoder-only 胜出，因为它通用、易扩展、且与 RL 对齐天然兼容。',
    numbers: [
      { v: '2018', l: 'GPT-1 / BERT' },
      { v: '175B', l: 'GPT-3' },
      { v: '15%', l: 'BERT mask 比例' },
      { v: '1', l: '每位置监督信号（AR）' },
    ],
    mechanism: [
      '自回归（AR）：每个位置都提供监督，一句 T 个 token 就有 T 个训练信号；天然支持生成与 in-context learning。',
      '掩码语言模型（MLM）：双向可见，适合理解类任务，但只能填空，不能直接续写；且 [MASK] 在预训练与微调间存在分布差。',
      'T5 把一切任务写成 text-to-text，用 span corruption 统一目标——工程上优雅，但没有解决「生成」这个核心用法。',
      'decoder-only 统一了「理解」与「生成」：prompt 就是任务描述，输出就是续写；SFT/RLHF 也都是在这个接口上做。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'decoder-only + 自回归 = agent 的原生接口：模型天生会「接着说」，工具调用只是被训练成一种特殊的 next token（<code>{"tool": "search", ...}</code>）。理解这点，你就明白为什么 prompt 里写 JSON schema 有效。',
    },
    code: {
      label: '两个目标只差一个 mask',
      src: `# 自回归：只看左边
mask = torch.tril(torch.ones(T, T))
loss = cross_entropy(logits[:, :-1], tokens[:, 1:])

# 掩码语言模型：整句可见，随机挖洞
mask = (torch.rand(T) < 0.15)
loss = cross_entropy(logits[mask], tokens[mask])
# 同样的 Transformer，不同的可见性 -> 不同的能力形状`,
    },
    papers: [
      { t: 'BERT', y: 2018, url: 'https://arxiv.org/abs/1810.04805' },
      { t: 'Language Models are Unsupervised Multitask Learners (GPT-2)', y: 2019, url: 'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf' },
      { t: 'Exploring the Limits of Transfer Learning with T5', y: 2019, url: 'https://arxiv.org/abs/1910.10683' },
    ],
    quiz: [
      {
        q: 'decoder-only 成为主流，最核心的原因是？',
        options: ['参数更少', '统一了理解与生成，且与 SFT/RLHF 的接口天然兼容', '训练不需要数据', '天生支持双向注意力'],
        answer: 1,
        why: '一个「预测下一个 token」的目标就能覆盖对话、代码、工具调用；加上 RLHF 后可直接优化行为，工程链路最短。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B4 */
  {
    id: 'scaling',
    track: 'B',
    num: 'B4',
    title: 'Scaling Law 与涌现',
    kicker: '2020–2022 · 能力是算出来的',
    sub: '在对数坐标里，loss 是一条直线',
    scene: 'scaling',
    status: 'ready',
    intuition:
      'loss 随参数量、数据量、算力呈<em>幂律</em>下降——在对数坐标里就是直线。能力不是被精心设计出来的，而是被规模推过某个阈值后「突然出现」的。这让「要不要堆算力」第一次变成了可预测的工程问题。',
    numbers: [
      { v: '2020', l: 'Kaplan et al.' },
      { v: '2022', l: 'Chinchilla' },
      { v: '~20', l: 'token / 参数' },
      { v: '6ND', l: '训练 FLOPs' },
      { v: '70B/1.4T', l: 'Chinchilla 最优' },
    ],
    mechanism: [
      '幂律：<code>L(N) = (N_c/N)^α</code>，α 约 0.07–0.34；在双对数图上拟合出一条直线，就能外推没训过的规模。',
      'Kaplan 2020：固定算力时优先堆参数；Chinchilla 2022 修正为参数与数据同比增长（约 20 token/参数），同算力下小模型 + 多数据更优。',
      '推理成本改变了最优点：训练是一次性支出，推理是持续支出，所以生产模型往往比 Chinchilla 最优点更小、训练更久。',
      '「涌现」指下游指标在某个规模后跳变；它也可能只是评测指标不连续造成的错觉——这一点至今有争议，但对工程决策足够有用。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '选模型就是在 (能力, 延迟, 价格) 的曲面上选点。Agent 一次任务要调用 5–50 次模型，推理成本被放大一个量级——所以「小模型 + 明确流程 + 好工具」经常打败「大模型 + 一句话」。',
    },
    code: {
      label: '用 Chinchilla 形式估损失',
      src: `# L(N, D) = E + A/N^alpha + B/D^beta
E, A, B = 1.69, 406.4, 410.7
alpha, beta = 0.34, 0.28

def loss(n_params, n_tokens):
    return E + A / n_params**alpha + B / n_tokens**beta

def compute(n_params, n_tokens):     # 训练算力（FLOPs）
    return 6 * n_params * n_tokens

# 固定 C 求最优：N* ∝ C^0.5, D* ∝ C^0.5（近似）
# 实践：D ≈ 20 * N 起步，再按推理预算调小 N`,
    },
    papers: [
      { t: 'Scaling Laws for Neural Language Models', y: 2020, url: 'https://arxiv.org/abs/2001.08361' },
      { t: 'Training Compute-Optimal Large Language Models (Chinchilla)', y: 2022, url: 'https://arxiv.org/abs/2203.15556' },
      { t: 'Emergent Abilities of Large Language Models', y: 2022, url: 'https://arxiv.org/abs/2206.07682' },
    ],
    quiz: [
      {
        q: 'Chinchilla 相对 Kaplan 的核心修正是什么？',
        options: ['参数越多越好', '固定算力下，参数与训练 token 数应同比增长', '不需要数据', '模型越小越好'],
        answer: 1,
        why: 'Kaplan 低估了数据项；Chinchilla 用 70B 参数 + 1.4T token 打败了 280B 的 Gopher，说明「喂饱」比「堆大」更划算。',
      },
      {
        q: '为什么生产环境常偏离 Chinchilla 最优点？',
        options: ['因为 GPU 更快', '推理成本是持续的，小模型 + 更多训练 token 总成本更低', '因为数据不够', '因为 Chinchilla 是错的'],
        answer: 1,
        why: '把训练算力换成推理算力：在给定推理预算下，选更小的 N、训更多的 D，长期成本更低（Llama 系列就是这么干的）。',
      },
      {
        q: '训练一个 N 参数、D token 的模型，前向+反向大约需要？',
        options: ['2ND', '6ND FLOPs', 'N²', 'N + D'],
        answer: 1,
        why: '前向约 2ND（每参数每 token 一次乘加），反向约 4ND，合计 6ND——这是估算算力预算的常用经验公式。',
      },
    ],
  },

  /* ------------------------------------------------------------------ B5 */
  {
    id: 'alignment',
    track: 'B',
    num: 'B6',
    title: '对齐：从会续写到会听话',
    kicker: '2022 · RLHF / DPO',
    sub: '把「好」变成一个可以优化的标量',
    scene: 'alignment',
    status: 'ready',
    intuition:
      '预训练给的是「续写概率」，对齐给的是「按人类偏好行动」。RLHF 把「好」变成一个可优化的奖励分数——这是 ChatGPT 与 GPT-3 的分水岭。',
    numbers: [
      { v: '2022', l: 'InstructGPT' },
      { v: '1.3B > 175B', l: '对齐后的偏好胜率' },
      { v: '2022-11', l: 'ChatGPT' },
      { v: '2023', l: 'DPO' },
    ],
    mechanism: [
      'SFT：用人工示范教格式与语气，模型从「续写器」变成「助手」。',
      '奖励模型（RM）：对同一个 prompt 的两个回答做人类偏好比较，学一个打分函数——比直接写规则稳。',
      'PPO：用 RM 的分数做强化学习，同时加 KL 惩罚防止策略偏离 SFT 模型太远（否则会 reward hacking）。',
      'DPO：数学上把「RM + PPO」化简成对偏好对的分类损失，省掉采样与奖励模型，工程上便宜很多，成为开源模型的主流。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'Agent 的可靠性一半来自对齐：指令遵循、拒答边界、格式稳定（JSON、工具名不能编）。你写的 tool schema、few-shot 示例、输出校验，本质上都是在做「轻量对齐」。',
    },
    code: {
      label: 'DPO 损失：只差一个 log-ratio',
      src: `# pi: 当前策略, ref: 参考策略(SFT), beta: 约束强度
def dpo_loss(pi, ref, chosen, rejected, beta=0.1):
    lp_c = logprob(pi, chosen) - logprob(ref, chosen)
    lp_r = logprob(pi, rejected) - logprob(ref, rejected)
    return -logsigmoid(beta * (lp_c - lp_r))
# 让「好回答」相对参考模型的概率上升，
# 「坏回答」相对下降，不需要奖励模型`,
    },
    papers: [
      { t: 'Training language models to follow instructions with human feedback (InstructGPT)', y: 2022, url: 'https://arxiv.org/abs/2203.02155' },
      { t: 'Direct Preference Optimization', y: 2023, url: 'https://arxiv.org/abs/2305.18290' },
      { t: 'Constitutional AI: Harmlessness from AI Feedback', y: 2022, url: 'https://arxiv.org/abs/2212.08073' },
    ],
    quiz: [
      {
        q: 'RLHF 里的 KL 惩罚是为了？',
        options: ['加快训练', '防止策略为了刷奖励而偏离语言模型太远（reward hacking）', '减少显存', '提升困惑度'],
        answer: 1,
        why: '奖励模型只是人类偏好的近似，过度优化会钻空子输出「高分废话」。KL 项把策略拴在 SFT 模型附近，保留语言能力。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C1 */
  {
    id: 'decoding',
    track: 'C',
    num: 'C1',
    title: '解码：从分布到一句话',
    kicker: '温度 · top-p · 约束',
    sub: '同一个模型，采样策略决定它的性格',
    scene: 'decoding',
    status: 'ready',
    intuition:
      '模型输出的是每个位置上的<em>概率分布</em>，不是句子。temperature / top-k / top-p 是在「多样性」与「可靠性」之间拧旋钮；agent 场景几乎总是往「确定性」那边拧。',
    numbers: [
      { v: 'T=0–2', l: '温度范围' },
      { v: '0.9', l: '常用 top-p' },
      { v: '40', l: '常用 top-k' },
      { v: '0–0.2', l: '工具调用温度' },
    ],
    mechanism: [
      'logits → softmax(T)：T<1 让分布更尖（更保守），T>1 更平（更发散）；T→0 退化为贪心。',
      'top-k：只保留概率最高的 k 个候选；top-p（nucleus）：保留累计概率达到 p 的最小集合，候选数随分布自适应。',
      'beam search 保留多条路径找高概率序列，适合翻译，但对话里容易输出「最安全最平淡」的答案。',
      '结构化输出靠约束解码或重试解析：JSON schema、语法引导（grammar-constrained decoding）比「请输出 JSON」可靠得多。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '工具调用要的是确定性：低温度 + JSON schema + 解析失败重试。把「希望模型别出错」换成「出错也能被发现和纠正」，这是 agent 工程与 demo 的分界线。',
    },
    code: {
      label: 'nucleus sampling',
      src: `def sample(logits, T=1.0, top_p=0.9):
    probs = softmax(logits / T)
    sorted_p, idx = probs.sort(descending=True)
    keep_sorted = sorted_p.cumsum(0) - sorted_p < top_p
    keep = torch.zeros_like(keep_sorted)
    keep[idx] = keep_sorted                 # 从排序顺序映回原始词表顺序
    probs = torch.where(keep, probs, 0)
    return multinomial(probs / probs.sum(), 1)
# T 控制形状，top_p 控制候选集合大小`,
    },
    papers: [
      { t: 'The Curious Case of Neural Text Degeneration (nucleus sampling)', y: 2019, url: 'https://arxiv.org/abs/1904.09751' },
      { t: 'Hierarchical Neural Story Generation', y: 2018, url: 'https://arxiv.org/abs/1805.04833' },
    ],
    quiz: [
      {
        q: 'top-p 相比 top-k 的优势是？',
        options: ['更快', '候选数量随分布形状自适应：尖峰时少取，平坦时多取', '不需要温度', '避免重复'],
        answer: 1,
        why: '固定 k 在分布很尖时会引入垃圾候选，在分布很平时又砍掉合理选项；top-p 用累计概率划边界，自适应。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C2 */
  {
    id: 'reasoning',
    track: 'C',
    num: 'C2',
    title: '推理模型：把算力搬到推理时',
    kicker: '2022–2025 · CoT → R1',
    sub: '多花 token，换准确率',
    scene: 'reasoning',
    status: 'ready',
    intuition:
      'CoT 把一次前向变成一串前向：把难题拆成可验证的小步，多花 token 换准确率。o1 / R1 把这件事<em>训练</em>进了模型，于是「想多久」成了一个可以调的参数。',
    numbers: [
      { v: '2022', l: 'Chain-of-Thought' },
      { v: '2024', l: 'o1' },
      { v: '2025', l: 'DeepSeek-R1' },
      { v: '10–100×', l: '推理 token 开销' },
    ],
    mechanism: [
      '显式中间步骤降低单步难度：模型不必在一次前向里完成多跳推理。',
      'self-consistency：采样多条思维链投票，在部分任务上能随采样数提高准确率，但收益会饱和，成本随采样数增长。',
      'RL 训练的长思维链会自发出现回溯、验算、换思路；代价是延迟与成本，且中间过程不透明。',
      'test-time compute 与训练算力互补而非可随意互换：小模型 + 长思考在部分任务上能逼近更大模型，但不能保证跨任务等效。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '推理模型是 agent 的「规划器」：贵、慢，适合难题拆解与代码修复；日常工具调用用便宜模型 + 明确流程更划算。混合路由（简单任务走小模型）是生产系统的常见做法。',
    },
    code: {
      label: 'self-consistency 的最小实现',
      src: `answers = []
k = 8
for _ in range(k):
    cot = llm(f"{q}\\n请一步步推理，最后一行写：答案=<x>", temperature=0.7)
    answers.append(extract_answer(cot))

# 多数投票：把「推理」变成可并行的采样问题
final = Counter(answers).most_common(1)[0][0]
# 代价：k 倍 token；收益：多跳题的准确率显著上升`,
    },
    papers: [
      { t: 'Chain-of-Thought Prompting Elicits Reasoning in LLMs', y: 2022, url: 'https://arxiv.org/abs/2201.11903' },
      { t: 'Self-Consistency Improves Chain of Thought Reasoning', y: 2022, url: 'https://arxiv.org/abs/2203.11171' },
      { t: 'DeepSeek-R1: Incentivizing Reasoning Capability via RL', y: 2025, url: 'https://arxiv.org/abs/2501.12948' },
    ],
    quiz: [
      {
        q: 'CoT 有效的机制解释，最贴近的是？',
        options: ['模型参数变多了', '把多步计算摊到多个 token 上，每步只需一次简单前向', '它让注意力变稀疏', '它减少了幻觉'],
        answer: 1,
        why: 'Transformer 的深度固定，单次前向能做的串行计算有限；把中间结果写进上下文，等于用序列长度换计算深度。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C3 */
  {
    id: 'agent',
    track: 'C',
    num: 'C3',
    title: 'Agent 循环：ReAct 与工具调用',
    kicker: '2022–2025 · 你的落点',
    sub: '模型是大脑，工具是手脚，上下文是工作记忆',
    scene: 'agent',
    status: 'ready',
    intuition:
      'Agent = LLM 的 <em>while 循环</em>：想一步、调一个工具、看结果、再想。它没有魔法，所有复杂度都在循环的四个边界上：工具定义、结果回填、终止条件、错误恢复。',
    numbers: [
      { v: '2022', l: 'ReAct' },
      { v: '2023', l: 'Function Calling' },
      { v: '2024', l: 'MCP' },
      { v: '5–15', l: '典型步数' },
      { v: '1 次 = 1 轮', l: '上下文增长' },
    ],
    mechanism: [
      'ReAct 交替 Thought / Action / Observation：思考决定下一步动作，动作产生外部事实，事实纠正下一步思考。',
      '工具用 JSON schema 描述（名字、参数、说明），模型只输出「调用意图」，真正执行与鉴权在运行时——这是安全边界。',
      '终止条件必须显式：给出最终答案、达到步数上限、预算耗尽、或需要人类确认。没有终止条件的循环就是烧钱。',
      '失败是常态：参数解析失败要重试，工具报错要换路径，信息不足要澄清。健壮的 agent 把错误当成 Observation 喂回去。',
    ],
    deep: [
      {
        q: '循环真正的退出信号是什么？四类终止条件怎么排优先级？',
        a: '最常用的<b>语义退出</b>是“这一轮模型不再返回 tool_calls”——它意味着模型认为可以作答了。但它只是必要条件、不是充分条件：模型可能过早收敛，也可能空转。所以工程上排三层：① 语义退出（无工具调用 → 取 content）；② <b>硬护栏</b>（步数上限、token/金额预算、单步与整轮超时、外部取消信号）；③ <b>事后判定</b>（结果是否通过校验，不通过就带着错误再问一轮）。硬护栏要在每步<b>之前</b>检查——放到之后，超预算的那一步已经付过钱了。',
      },
      {
        q: '步数耗尽但模型还在调工具，怎么办？',
        a: '直接抛“超过步数”会让上游拿到空结果，看起来像“模型什么都没输出”。更稳的是<b>强制收尾</b>：禁用工具再请求一次（tools=[]），提示里明确“不要再调用工具，直接给最终答案”。注意这一步仍是一次真实调用，要计入预算与超时；若预算已耗尽就不该再发。还要把“这次是被强制收尾的”作为状态返回给上层——<b>降级必须可见</b>，否则报告里会出现“看起来正常、其实是兜底”的结论。',
      },
      {
        q: '为什么只检测“完全相同的工具调用”不够？',
        a: '因为死循环不长一个样子：模型会换关键词再查一次（search("A") → search("A ") → search(" A")）、换一个相邻参数、或者换另一个工具拿同样的信息。按 (name, args) 精确比对的计数器只能挡住最笨的那种。更有效的是<b>进展检测</b>：每步结束后比较“上下文有没有获得新东西”——引用集合是否新增、工具是否返回了新实体、状态字段是否变化。连续 N 步零新增就判定 stalled，先注入一条提示让它基于现有信息作答，再犯才强制结束。',
      },
      {
        q: '超时之后后台还在跑，算 bug 吗？',
        a: '算，但很常见。如果只在响应侧做 Promise.race 超时，异常抛出后那个 run 并不会自动停止：它继续花 token、继续写库，甚至在用户已经重试之后才落库，导致“结果突然变了”。正确做法是给运行传一个 AbortSignal，超时时 abort，让循环内部每一步检查 signal.aborted 并抛出；同时把中断原因（timeout / cancelled / budget）写进状态，不要都归成 failed——不同原因对应完全不同的重试与告警策略。',
      },
    ],
    agent: {
      title: '和 agent 的关系',
      body: '这就是你的日常工作：90% 的工程量在工具定义、错误处理、上下文预算与评估集，而不是 prompt 里那句「你是一个专家」。把循环画出来，你就知道该在哪一层加日志、加断点、加人工确认。',
      link: { to: 'codingagents', label: '看 C36：真实 coding agent 怎么落地' },
    },
    code: {
      label: '最小 ReAct 循环（伪代码）',
      src: `messages = [system_prompt, user_question]
for step in range(MAX_STEPS):
    msg = llm(messages, tools=TOOL_SCHEMAS, temperature=0.1)

    if msg.tool_calls:                       # 模型决定调工具
        messages.append(msg)                  # 先保留含 tool_calls 的 assistant 消息
        for call in msg.tool_calls:
            try:
                result = TOOLS[call.name](**call.args)
            except Exception as e:
                result = f"ERROR: {e}"       # 错误也是一条观察
            messages.append(tool_result(call.id, result))
    else:                                    # 没有工具调用 = 最终答案
        return msg.content

raise BudgetExceeded("超过最大步数，请人工介入")`,
    },
    papers: [
      { t: 'ReAct: Synergizing Reasoning and Acting in Language Models', y: 2022, url: 'https://arxiv.org/abs/2210.03629' },
      { t: 'Toolformer: Language Models Can Teach Themselves to Use Tools', y: 2023, url: 'https://arxiv.org/abs/2302.04761' },
      { t: 'Reflexion: Language Agents with Verbal Reinforcement Learning', y: 2023, url: 'https://arxiv.org/abs/2303.11366' },
    ],
    quiz: [
      {
        q: '工具调用的安全边界应该放在哪？',
        options: ['模型内部', '运行时：模型只产生调用意图，执行、鉴权与沙箱在外部', 'prompt 里', '训练数据里'],
        answer: 1,
        why: '模型可能被注入或幻觉出危险调用；把执行权留给宿主程序，才能做权限校验、参数校验、限流与人工确认。',
      },
      {
        q: '为什么要把工具报错也写回 messages？',
        options: ['省 token', '让模型看到真实反馈，从而换参数或换路径自我修正', '避免重试', '为了日志好看'],
        answer: 1,
        why: '错误是 Observation 的一种；隐藏错误会让模型在同一个坑里重复调用，写回去它才有机会调整策略。',
      },
      {
        q: '上下文在 agent 循环里为什么会爆？',
        options: ['模型会自己写入', '每一轮的思考、工具参数、工具结果都会追加进 messages', '因为温度太高', '因为工具太多'],
        answer: 1,
        why: '一次工具返回可能就是几千 token；十几轮后线性增长。生产系统要做结果截断、摘要、外置记忆与按需检索。',
      },
    ],
  },

  /* ------------------------------------------------------------------ C4 */
  {
    id: 'memory',
    track: 'C',
    num: 'C4',
    title: '长期记忆：写入、检索与遗忘',
    kicker: '2020–2026 · memory systems',
    sub: '窗口之外，记住什么、怎么忘',
    scene: 'memory',
    status: 'ready',
    intuition:
      '记忆不是「把历史全存下来」：要决定<em>写什么、怎么检索、何时淘汰、冲突怎么处理</em>。工作、情景、语义、程序四类记忆策略不同，混在一个向量库里会互相污染。',
    numbers: [
      { v: '4 类', l: '工作 / 情景 / 语义 / 程序' },
      { v: '3 条', l: 'Mem0 / Letta / Zep' },
      { v: 'TTL', l: '过期与合并' },
      { v: '200 GB', l: '10 万人记忆估算' },
    ],
    mechanism: [
      '记忆分四类：工作（当前窗口）、情景（任务轨迹）、语义（抽取的事实与偏好）、程序（技能与流程）。四类的写入时机、淘汰方式、评测指标都不同。',
      '写入：任务结束、用户显式「记住」、检测到稳定偏好时触发；让 LLM 抽成事实，带来源、置信度与时间戳，先做语义去重再入库。',
      '检索：向量 + BM25 + 图扩展，按 user / session / agent 作用域过滤，相关性与新近度加权取 top-k；检索质量决定回忆上限。',
      '冲突：来源（用户显式 > 推断）> 时间（新 > 旧）> 置信度；保留 valid_at 与版本链，冲突时并存并标注，不静默覆盖。',
      '遗忘：TTL、容量上限、同主题合并；删除要软删 + 级联清理索引与缓存。没有淘汰策略，记忆库三个月就成垃圾场。',
      '实现路线（2026-12）：Mem0 v3 抽取式事实库（ADD-only）、Letta 当前是 git-backed MemFS（旧 MemGPT core / recall / archival 已 legacy）、Zep / Graphiti 时序知识图、LangMem + LangGraph 的 toolkit、Anthropic 的客户端文件工具；五种实现的写入 / 存储 / 读取 / 更新对照见 C44。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '记忆质量看三件事：该记的记住、用户改口能更新、无关事实不打扰。评测用多轮脚本回放，检查关键事实在 N 轮后仍可达、旧事实不再被检索；RAG 与 MCP 分别看 C17 / C14。',
      link: { to: 'memframes', label: '看 C44：五种 Memory 框架的实现' },
    },
    code: {
      label: '写入、检索、遗忘',
      src: `fact = extract(user_msg)                     # {text, kind, source, ts}
if dedupe(fact, store) or low_confidence(fact): return
store.upsert(fact, valid_from=now)           # 冲突不覆盖，保留版本链

hits = hybrid_search(query, store, k=20,
                     scope={"user": uid, "session": sid})
ctx  = rerank(query, hits)[:5]               # 相关 + 新近度

if now - fact.ts > TTL: store.soft_delete(fact)
store.merge_similar(threshold=0.9)           # 定期合并同主题
# 删除要级联：向量索引、缓存、摘要里的引用`,
    },
    papers: [
      { t: 'MemGPT: Towards LLMs as Operating Systems', y: 2023, url: 'https://arxiv.org/abs/2310.08560' },
      { t: 'Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory', y: 2025, url: 'https://arxiv.org/abs/2504.19413' },
      { t: 'Zep: A Temporal Knowledge Graph Architecture for Agent Memory', y: 2025, url: 'https://arxiv.org/abs/2501.13956' },
    ],
    quiz: [
      {
        q: '用户改口后 agent 还在用旧偏好，最可能的根因是？',
        options: ['模型太小', '没有写入或冲突失效策略，旧事实一直排在前面', '温度太高', '上下文太长'],
        answer: 1,
        why: '改口需要三件事配合：新事实被写入、旧事实被标记失效（valid_at/until）、检索把新事实排在前面。缺任何一环都会继续用旧偏好。',
      },
      {
        q: 'TTL / 容量淘汰的主要作用是？',
        options: ['加密记忆', '控制记忆规模与时效，避免过期事实干扰', '提升模型能力', '加速推理'],
        answer: 1,
        why: '人的偏好与项目状态会变；没有淘汰，旧事实会和新事实竞争检索位，答案越来越偏。',
      },
    ],
  },
];

export const chapterById = (id) => CHAPTERS.find((c) => c.id === id);
export const chapterIndex = (id) => CHAPTERS.findIndex((c) => c.id === id);

RAW_CHAPTERS.push(...AGENT_CHAPTERS, ...AGENT_CHAPTERS_2, ...AGENT_CHAPTERS_3, ...INFRA_CHAPTERS, ...EXTRA_CHAPTERS, ...ML_CHAPTERS, ...MODEL_CHAPTERS, ...GEN_CHAPTERS, ...EXTRA2_CHAPTERS, ...EXTRA3_CHAPTERS, ...EXTRA4_CHAPTERS, ...EXTRA5_CHAPTERS, ...CODING_CHAPTERS, ...ABTEST_CHAPTERS, ...MMRAG_CHAPTERS, ...DECISION_CHAPTERS, ...CUA2_CHAPTERS, ...CAUSAL_CHAPTERS, ...DISTILL_CHAPTERS, ...ORCH_CHAPTERS, ...MEMFRAMES_CHAPTERS);

/* 深度层：按 id 挂到章节上（追问 / 推导 / 数值题 / 对比 / 复盘） */
const ALL_DEEP = {};
for (const src of [DEEP, DEEP_EXTRA, DEEP_EXTRA2, DEEP_EXTRA3, DEEP_EXTRA4, DEEP_EXTRA5, DEEP_EXTRA6, DEEP_EXTRA7, DEEP_EXTRA8, DEEP_EXTRA9, DEEP_EXTRA10, DEEP_EXTRA11, DEEP_EXTRA12, DEEP_EXTRA13, DEEP_EXTRA14, DEEP_EXTRA15, DEEP_EXTRA16]) {
  for (const k in src) ALL_DEEP[k] = [...(ALL_DEEP[k] || []), ...src[k]];
}
RAW_CHAPTERS.forEach((c) => {
  if (ALL_DEEP[c.id]) c.deep = [...(c.deep || []), ...ALL_DEEP[c.id]];
  if (DERIVE[c.id]) c.derive = DERIVE[c.id];
  if (CALC[c.id]) c.calc = CALC[c.id];
  if (COMPARE[c.id]) c.compare = COMPARE[c.id];
  if (INCIDENT[c.id]) c.incident = INCIDENT[c.id];
  if (TENSORS[c.id]) c.tensors = TENSORS[c.id];
});

/* 编号 / 分组 / 顺序统一由 curriculum.js 推导 */
const byId = new Map(RAW_CHAPTERS.map((c) => [c.id, c]));
const counters = { A: 0, B: 0, C: 0, D: 0, E: 0 };
let order = 0;
CURRICULUM.forEach((track) => {
  track.groups.forEach((group) => {
    group.ids.forEach((id) => {
      const ch = byId.get(id);
      if (!ch) {
        console.warn('[curriculum] missing chapter:', id);
        return;
      }
      counters[track.track] += 1;
      ch.track = track.track;
      ch.num = `${track.track}${counters[track.track]}`;
      ch.group = group.label;
      ch.order = order++;
      byId.delete(id);
    });
  });
});
byId.forEach((ch, id) => {
  if (id === 'map') {
    ch.num = '00';
    ch.order = -1;
    byId.delete(id);
    return;
  }
  console.warn('[curriculum] unplaced chapter:', id);
  ch.order = 1000 + order++;
});

export const CHAPTERS = [...RAW_CHAPTERS].sort((a, b) => a.order - b.order);
