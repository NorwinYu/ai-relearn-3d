import * as THREE from 'three';
import { C, makeLabel, disposeObject } from '../core/sketch.js';
import { createBoard } from '../core/board.js';
import { renderLegend } from '../core/ui.js';

/* ------------------------------------------------------------------
   论文式结构图：坐标手工摆，尽量贴近原论文的图
   ------------------------------------------------------------------ */

function lenet(b) {
  const y = 0.55;
  const xs = [-3.0, -2.1, -1.2, -0.3, 0.6, 1.5, 2.65];
  b.box('in', { x: xs[0], y, w: 0.78, h: 1.25, title: '输入', sub: '32×32×1', kind: 'data' });
  b.box('c1', { x: xs[1], y, w: 0.78, h: 1.55, title: 'C1', sub: '5×5 卷积', shape: '6@28×28', kind: 'op' });
  b.box('s2', { x: xs[2], y, w: 0.78, h: 1.2, title: 'S2', sub: '2×2 池化', shape: '6@14×14', kind: 'norm' });
  b.box('c3', { x: xs[3], y, w: 0.78, h: 1.35, title: 'C3', sub: '5×5 卷积', shape: '16@10×10', kind: 'op' });
  b.box('s4', { x: xs[4], y, w: 0.78, h: 1.05, title: 'S4', sub: '2×2 池化', shape: '16@5×5', kind: 'norm' });
  b.box('c5', { x: xs[5], y, w: 0.78, h: 0.8, title: 'C5', sub: '5×5 卷积', shape: '120', kind: 'op' });
  b.box('fc', { x: xs[6], y, w: 0.92, h: 0.8, title: 'F6 → 输出', sub: '全连接', shape: '84 → 10', kind: 'out' });

  b.link('in', 'c1', { label: '5×5' });
  b.link('c1', 's2');
  b.link('s2', 'c3');
  b.link('c3', 's4');
  b.link('s4', 'c5');
  b.link('c5', 'fc');

  b.note(-1.1, -1.15, '同一组 5×5 权重扫过整张图 → 参数从 32×32 降到 25 个，这就是权重共享');
  b.note(-1.1, 1.75, 'LeNet-5 · 1998 · 第一个成功的卷积网络', { className: 'note', size: 12 });
}

function resnet(b) {
  const y = 0.75;
  b.box('x', { x: -3.0, y, w: 0.8, h: 0.62, title: 'x', shape: 'B×56×56×64', kind: 'data' });
  b.box('c1', { x: -1.9, y, w: 0.95, h: 0.62, title: 'Conv 3×3', sub: '64', kind: 'op' });
  b.box('b1', { x: -0.85, y, w: 0.8, h: 0.62, title: 'BN + ReLU', kind: 'norm' });
  b.box('c2', { x: 0.2, y, w: 0.95, h: 0.62, title: 'Conv 3×3', sub: '64', kind: 'op' });
  b.box('b2', { x: 1.25, y, w: 0.7, h: 0.62, title: 'BN', kind: 'norm' });
  b.box('add', { x: 2.2, y, w: 0.52, h: 0.52, title: '⊕', kind: 'add' });
  b.box('out', { x: 3.0, y, w: 0.55, h: 0.62, title: 'ReLU', kind: 'act' });

  b.link('x', 'c1');
  b.link('c1', 'b1');
  b.link('b1', 'c2');
  b.link('c2', 'b2');
  b.link('b2', 'add', { label: 'F(x)' });
  b.link('add', 'out');
  b.skip('x', 'add', { side: 'b', label: 'x（恒等）' });

  b.note(-1.2, -0.55, 'y = F(x) + x：梯度里永远有一条系数为 1 的捷径，所以能堆到 152 层');
  b.note(-1.2, 1.9, 'ResNet 残差块 · 2015', { className: 'note', size: 12 });
  b.frame({ x: 0.05, y: 0.75, w: 4.35, h: 1.35, label: '一个 residual block（通道数不变时）' });
}

function lstmCell(b) {
  const gx = -0.55;
  b.box('x', { x: -3.05, y: 1.25, w: 0.72, h: 0.5, title: 'x_t', kind: 'data' });
  b.box('h', { x: -3.05, y: 0.35, w: 0.72, h: 0.5, title: 'h_{t−1}', kind: 'data' });
  b.box('cat', { x: -2.05, y: 0.8, w: 0.72, h: 0.62, title: '[x, h]', kind: 'data' });
  b.box('f', { x: gx, y: 1.55, w: 0.95, h: 0.42, title: '遗忘门 σ', sub: 'f_t', kind: 'norm' });
  b.box('i', { x: gx, y: 1.02, w: 0.95, h: 0.42, title: '输入门 σ', sub: 'i_t', kind: 'norm' });
  b.box('g', { x: gx, y: 0.49, w: 0.95, h: 0.42, title: '候选 tanh', sub: 'g_t', kind: 'act' });
  b.box('o', { x: gx, y: -0.04, w: 0.95, h: 0.42, title: '输出门 σ', sub: 'o_t', kind: 'norm' });
  b.box('cprev', { x: -3.05, y: -0.75, w: 0.78, h: 0.42, title: 'c_{t−1}', kind: 'data' });
  b.box('cell', { x: 0.75, y: 0.55, w: 0.9, h: 0.7, title: 'c_t', sub: 'f⊙c + i⊙g', kind: 'act' });
  b.box('tanh', { x: 1.85, y: 0.55, w: 0.6, h: 0.52, title: 'tanh', kind: 'act' });
  b.box('out', { x: 2.8, y: 0.55, w: 0.62, h: 0.52, title: 'h_t', sub: 'o⊙tanh', kind: 'out' });
  b.box('cout', { x: 0.75, y: -0.55, w: 0.62, h: 0.42, title: 'c_t', kind: 'out' });

  ['x', 'h'].forEach((k) => b.link(k, 'cat'));
  ['f', 'i', 'g', 'o'].forEach((k) => b.link('cat', k));
  b.link('f', 'cell', { label: '⊙', labelOffset: [-0.12, 0.12] });
  b.link('i', 'cell', { label: '⊙' });
  b.link('g', 'cell', { label: '+' });
  b.link('cprev', 'cell', { fromSide: 'r', toSide: 'l', label: '⊙' });
  b.link('cell', 'tanh');
  b.link('tanh', 'out', { label: '⊙ o' });
  b.link('cell', 'cout', { fromSide: 'b', toSide: 't' });
  b.link('o', 'out', { fromSide: 'r', toSide: 'b', label: 'o_t' });

  b.note(-1.3, -1.55, '加法更新（c_t = f⊙c_{t−1} + i⊙g）让梯度有一条近似恒等的通路；三个 σ 是软开关');
  b.note(-1.3, 2.35, 'LSTM 单元 · 1997', { className: 'note', size: 12 });
}

function transformerBlock(b) {
  const w = 1.7;
  const h = 0.42;
  const list = [
    ['in', 2.15, '输入 x', '', 'T × d', 'data'],
    ['ln1', 1.58, 'LayerNorm', '', '', 'norm'],
    ['mha', 0.98, 'Multi-Head Attention', 'h = 8, d_k = 64', '', 'attn'],
    ['add1', 0.4, '⊕', '', '', 'add'],
    ['ln2', -0.18, 'LayerNorm', '', '', 'norm'],
    ['ffn', -0.78, 'Feed Forward', '4d → d', '', 'op'],
    ['add2', -1.36, '⊕', '', '', 'add'],
    ['out', -1.85, '输出 → 下一层', '', '', 'out'],
  ];
  list.forEach(([id, y, t, s, shape, kind]) => b.box(id, { x: 0, y, w, h, title: t, sub: s, shape, kind, shapeSide: 'right' }));

  for (let i = 0; i < list.length - 1; i++) b.link(list[i][0], list[i + 1][0], { fromSide: 'b', toSide: 't' });
  b.skip('in', 'add1', { side: 'l' });
  b.skip('add1', 'add2', { side: 'l', offset: 0.22 });

  b.note(-2.55, 0.98, 'Q,K,V 都来自同一串 token', { size: 10 });
  b.note(-2.55, 0.72, 'O(n²) 但可整句并行', { size: 10 });
  b.note(-2.55, -0.78, 'FFN 占 2/3 参数', { size: 10 });
  b.note(-2.55, -1.04, '通常 pre-LN', { size: 10 });
  b.note(-2.2, 2.15, 'Transformer Block · 2017', { className: 'note', size: 12 });
  b.frame({ x: 0, y: 0.3, w: 2.45, h: 4.35, label: '× N 层重复' });
}

function gptStack(b) {
  const x = 0;
  const list = [
    ['tok', 2.15, 'tokens', '', 'B × T', 'data'],
    ['emb', 1.62, 'Token + Position Embedding', '', 'T × d', 'op'],
    ['blk', 1.0, 'Transformer Block × N', 'pre-LN, causal', 'T × d', 'attn'],
    ['ln', 0.4, 'Final LayerNorm', '', '', 'norm'],
    ['head', -0.2, 'Linear → logits', 'd × |V|', 'T × |V|', 'op'],
    ['soft', -0.8, 'softmax', '', 'T × |V|', 'act'],
    ['next', -1.4, 'P(next token)', '', '', 'out'],
  ];
  list.forEach(([id, y, t, s, shape, kind]) => b.box(id, { x, y, w: 2.5, h: 0.44, title: t, sub: s, shape, kind, shapeSide: 'right' }));
  for (let i = 0; i < list.length - 1; i++) b.link(list[i][0], list[i + 1][0], { fromSide: 'b', toSide: 't' });
  b.note(-2.9, 1.0, 'causal mask：只能看左边', { size: 10 });
  b.note(-2.9, 0.74, '每层缓存 K,V → KV cache', { size: 10 });
  b.note(-1.2, 2.7, 'GPT 解码器 · 2018–2020', { className: 'note', size: 12 });
  b.frame({ x: 0, y: 1.0, w: 2.95, h: 0.85 });
  b.note(2.35, 1.0, 'N = 12 / 24 / 96 层', { size: 10 });
}

function vit(b) {
  const y = 0.85;
  // 3×3 图像块
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      b.box(`p${i}${j}`, {
        x: -3.45 + j * 0.26, y: y + 0.26 - i * 0.26, w: 0.22, h: 0.22,
        title: '', kind: 'data', color: 0xe4dcc8,
      });
    }
  }
  b.note(-3.35, y + 0.62, 'image 224×224', { size: 9.5 });

  b.box('patch', { x: -2.28, y, w: 0.92, h: 0.9, title: 'Patch', sub: 'embed', shape: '196×768', kind: 'op', titleSize: 11 });
  b.box('pos', { x: -1.45, y, w: 0.62, h: 0.62, title: '+ pos', kind: 'norm' });
  b.box('enc', { x: -0.35, y, w: 1.0, h: 1.0, title: 'Transformer ×12', shape: '197×768', kind: 'attn' });
  b.box('cls', { x: 0.95, y, w: 0.72, h: 0.7, title: 'CLS token', sub: '取 [CLS]', kind: 'data' });
  b.box('mlp', { x: 2.0, y, w: 0.86, h: 0.62, title: 'MLP Head', kind: 'op' });
  b.box('out', { x: 2.95, y, w: 0.55, h: 0.62, title: '类别', kind: 'out' });

  b.link('p00', 'patch', { fromSide: 'r', toSide: 'l' });
  b.link('patch', 'pos');
  b.link('pos', 'enc');
  b.link('enc', 'cls');
  b.link('cls', 'mlp');
  b.link('mlp', 'out');

  b.note(-1.1, -0.7, '把图像切成 16×16 的 patch，当成 token：ViT 让 Transformer 直接吃图像', { size: 10.5 });
  b.note(-1.1, 2.1, 'ViT · 2020', { className: 'note', size: 12 });
}


/* ---------------- 算子级细节图 ---------------- */

function lenetConv(b) {
  const y = 0.9;
  b.box('in', { x: -3.0, y, w: 0.82, h: 0.85, title: '输入', sub: '32×32×1', kind: 'data' });
  b.box('conv', { x: -1.9, y, w: 0.95, h: 0.85, title: 'Conv 5×5', sub: '6 个卷积核', shape: '28×28×6', kind: 'op' });
  b.box('relu', { x: -0.8, y, w: 0.6, h: 0.6, title: 'ReLU', kind: 'act' });
  b.box('pool', { x: 0.35, y, w: 0.9, h: 0.8, title: 'MaxPool', sub: '2×2, stride 2', shape: '14×14×6', kind: 'norm' });

  b.link('in', 'conv', { label: '5×5, s=1' });
  b.link('conv', 'relu');
  b.link('relu', 'pool', { label: '2×2, s=2' });

  b.note(0.0, -0.25, '参数：6 × (5×5×1 + 1) = 156', { size: 10.5 });
  b.note(0.0, -0.6, '计算：28×28×6×25 ≈ 117k 次乘加', { size: 10.5 });
  b.note(0.0, -0.95, '同一组 5×5 权重在 784 个位置复用', { size: 10.5 });
  b.note(0.0, -1.3, '输出通道 6：6 个核各检测一种局部模式', { size: 10.5 });
  b.note(-2.0, 2.0, '一个卷积层内部 · 以 LeNet C1 为例', { className: 'note', size: 12 });
}

function lstmGates(b) {
  b.box('x', { x: -3.1, y: 1.65, w: 0.75, h: 0.42, title: 'x_t', shape: 'd', kind: 'data' });
  b.box('h', { x: -3.1, y: 0.95, w: 0.75, h: 0.42, title: 'h_{t−1}', shape: 'h', kind: 'data' });
  b.box('cat', { x: -2.1, y: 1.3, w: 0.75, h: 0.5, title: '[x; h]', shape: 'd+h', kind: 'data' });

  const gates = [
    ['wf', 1.95, 'W_f', 'σ'],
    ['wi', 1.35, 'W_i', 'σ'],
    ['wg', 0.75, 'W_g', 'tanh'],
    ['wo', 0.15, 'W_o', 'σ'],
  ];
  gates.forEach(([id, y, title, act]) => {
    b.box(id, { x: -0.85, y, w: 1.0, h: 0.4, title, sub: '(d+h) × h', kind: 'op', titleSize: 11, subSize: 9 });
    b.box(`${id}g`, { x: 0.35, y, w: 0.5, h: 0.38, title: act, kind: 'norm', titleSize: 11 });
    b.link(id, `${id}g`);
  });

  b.box('cell', { x: 1.55, y: 0.85, w: 0.95, h: 0.7, title: 'c_t', sub: 'f⊙c + i⊙g', kind: 'act' });
  b.box('cprev', { x: 0.55, y: -0.55, w: 0.75, h: 0.4, title: 'c_{t−1}', kind: 'data' });
  b.box('out', { x: 2.75, y: 0.85, w: 0.7, h: 0.5, title: 'h_t', sub: 'o⊙tanh', kind: 'out' });

  b.link('x', 'cat');
  b.link('h', 'cat');
  gates.forEach(([id]) => b.link('cat', id, { fromSide: 'r', toSide: 'l', label: '' }));
  b.link('wfg', 'cell', { label: '⊙' });
  b.link('wig', 'cell', { label: '⊙' });
  b.link('wgg', 'cell', { label: '+' });
  b.link('cprev', 'cell', { fromSide: 'r', toSide: 'b', label: '⊙ c' });
  b.link('cell', 'out', { label: 'tanh' });

  b.note(-0.6, -1.15, '参数：4 × (d+h) × h ≈ 2.1M（d = h = 512）', { size: 10.5 });
  b.note(-0.6, -1.5, '四个线性层共享同一个输入 [x; h]，只是各自的权重不同', { size: 10.5 });
  b.note(-2.1, 2.3, 'LSTM 门内部 · 一个时间步', { className: 'note', size: 12 });
}

function attnDetail(b) {
  b.box('x', { x: 0, y: 2.15, w: 2.3, h: 0.42, title: '输入 x', kind: 'data' });
  b.box('wq', { x: -1.75, y: 1.45, w: 0.9, h: 0.44, title: 'W_Q', sub: 'd×d', shape: 'T × d', kind: 'op', shapeSide: 'right' });
  b.box('wk', { x: 0, y: 1.45, w: 0.9, h: 0.44, title: 'W_K', sub: 'd×d', shape: 'T × d', kind: 'op', shapeSide: 'right' });
  b.box('wv', { x: 1.75, y: 1.45, w: 0.9, h: 0.44, title: 'W_V', sub: 'd×d', shape: 'T × d', kind: 'op', shapeSide: 'right' });
  b.box('score', { x: -0.9, y: 0.75, w: 1.4, h: 0.55, title: 'QKᵀ / √d_k', sub: 'causal mask → −∞', shape: 'h × T × T', kind: 'attn' });
  b.box('soft', { x: -0.9, y: 0.1, w: 1.1, h: 0.4, title: 'softmax', shape: 'h × T × T', kind: 'act' });
  b.box('mul', { x: 0.8, y: -0.55, w: 1.55, h: 0.5, title: 'softmax · V', sub: '按权重搬运 value', shape: 'h × T × d_k', kind: 'attn' });
  b.box('cat', { x: 0.8, y: -1.15, w: 1.4, h: 0.4, title: 'concat heads', shape: 'T × d', kind: 'norm' });
  b.box('wo', { x: 0.8, y: -1.7, w: 0.9, h: 0.4, title: 'W_O', sub: 'd×d', kind: 'op' });
  b.box('out', { x: 0.8, y: -2.2, w: 1.2, h: 0.38, title: '输出', shape: 'T × d', kind: 'out' });

  b.link('x', 'wq', { fromSide: 'b', toSide: 't' });
  b.link('x', 'wk', { fromSide: 'b', toSide: 't' });
  b.link('x', 'wv', { fromSide: 'b', toSide: 't' });
  b.link('wq', 'score', { fromSide: 'b', toSide: 't', label: 'Q' });
  b.link('wk', 'score', { fromSide: 'b', toSide: 't', label: 'K' });
  b.link('score', 'soft', { fromSide: 'b', toSide: 't' });
  b.link('soft', 'mul', { fromSide: 'b', toSide: 't' });
  b.link('wv', 'mul', { fromSide: 'b', toSide: 'r', label: 'V' });
  ['mul', 'cat', 'wo', 'out'].reduce((prev, cur) => {
    b.link(prev, cur, { fromSide: 'b', toSide: 't' });
    return cur;
  });

  b.note(-2.95, 0.65, 'h 个头并行，每个头 d_k = d/h', { size: 10 });
  b.note(-2.95, 0.35, 'h=8、d=512 时 d_k=64', { size: 10 });
  b.note(2.3, 0.75, 'QKᵀ 的显存 ∝ h·T²', { size: 10 });
  b.note(2.3, 0.45, 'T=4k 时 attention 矩阵很大', { size: 10 });
  b.note(-2.3, 2.15, 'Self-Attention 内部 · 一个头展开', { className: 'note', size: 12 });
}

function ffnDetail(b) {
  b.box('x', { x: 0, y: 2.0, w: 2.2, h: 0.42, title: 'x', shape: 'T × d', kind: 'data' });
  b.box('w1', { x: 0, y: 1.4, w: 1.8, h: 0.42, title: 'W₁ · d → 4d', shape: 'T × 4d', kind: 'op' });
  b.box('gelu', { x: 0, y: 0.85, w: 1.0, h: 0.38, title: 'GELU', kind: 'act' });
  b.box('w2', { x: 0, y: 0.3, w: 1.8, h: 0.42, title: 'W₂ · 4d → d', shape: 'T × d', kind: 'op' });
  b.box('drop', { x: 0, y: -0.25, w: 1.0, h: 0.38, title: 'dropout', kind: 'norm' });
  b.box('add', { x: 0, y: -0.8, w: 0.5, h: 0.5, title: '⊕', kind: 'add' });
  b.box('out', { x: 0, y: -1.35, w: 1.3, h: 0.4, title: '输出', shape: 'T × d', kind: 'out' });

  ['x', 'w1', 'gelu', 'w2', 'drop', 'add', 'out'].reduce((prev, cur) => {
    b.link(prev, cur, { fromSide: 'b', toSide: 't' });
    return cur;
  });
  b.skip('x', 'add', { side: 'l' });

  b.note(1.55, 1.45, '4d = 2048（d=512 时）', { size: 10 });
  b.note(1.55, 1.1, '参数：2 × d × 4d = 8d²', { size: 10 });
  b.note(1.55, 0.75, 'd=512 → 2.1M，占一层参数的 2/3', { size: 10 });
  b.note(1.55, 0.4, 'GELU 比 ReLU 更平滑', { size: 10 });
  b.note(-2.2, 2.15, 'FFN 内部 · 逐位置（position-wise）', { className: 'note', size: 12 });
}

const DIAGRAMS = {
  lenet: { label: 'LeNet', draw: lenet, note: 'CNN 的原始图：卷积 + 池化 + 全连接', chapter: 'cnn', chapterName: 'A4 CNN' },
  lenetConv: { label: 'LeNet 卷积', draw: lenetConv, note: '钻进一个卷积层：5×5 核、通道、参数与计算量', chapter: 'cnn', chapterName: 'A4 CNN' },
  resnet: { label: 'ResNet', draw: resnet, note: '残差块：加法捷径让深层网络可训练', chapter: 'cnn', chapterName: 'A4 CNN' },
  lstm: { label: 'LSTM', draw: lstmCell, note: '三个门 + 细胞状态：论文里最经典的一张循环单元图', chapter: 'lstm', chapterName: 'A6 LSTM' },
  lstmGates: { label: 'LSTM 门', draw: lstmGates, note: '四个线性层 (d+h)×h + 加法更新，逐步拆开', chapter: 'lstm', chapterName: 'A6 LSTM' },
  transformer: { label: 'Transformer', draw: transformerBlock, note: 'Attention Is All You Need 的 encoder/decoder block', chapter: 'attention', chapterName: 'B1 Self-Attention' },
  attnDetail: { label: 'Attention', draw: attnDetail, note: 'Q/K/V → QKᵀ/√d_k → mask → softmax → ×V → concat → W_O', chapter: 'attention', chapterName: 'B1 Self-Attention' },
  ffnDetail: { label: 'FFN', draw: ffnDetail, note: 'd → 4d → d 两层线性 + GELU + 残差', chapter: 'attention', chapterName: 'B1 Self-Attention' },
  gpt: { label: 'GPT', draw: gptStack, note: 'decoder-only 堆叠：从 token 到下一个 token 分布', chapter: 'objectives', chapterName: 'B3 GPT vs BERT' },
  vit: { label: 'ViT', draw: vit, note: '把 16×16 patch 当 token 的视觉 Transformer', chapter: 'multimodal', chapterName: 'B9 多模态' },
};

const SHAPES = {
  lenet: [
    ['输入', '1×1×32×32', ''],
    ['C1 卷积', '6×28×28', '156'],
    ['S2 池化', '6×14×14', '0'],
    ['C3 卷积', '16×10×10', '1.5k'],
    ['S4 池化', '16×5×5', '0'],
    ['C5 卷积', '120', '48k'],
    ['F6 全连接', '84', '10k'],
    ['输出', '10', '1k'],
  ],
  lenetConv: [
    ['输入', '1×1×32×32', ''],
    ['卷积核', '5×5×1', '25'],
    ['输出', '6×28×28', '156 参数'],
    ['乘加', '28×28×6×25', '≈117k MAC'],
  ],
  resnet: [
    ['输入', '1×64×56×56', ''],
    ['conv 3×3', '64→64', '37k'],
    ['conv 3×3', '64→64', '37k'],
    ['shortcut', '逐元素 +', '0'],
    ['输出', '1×64×56×56', ''],
  ],
  lstm: [
    ['输入 x', '[B,T,d]', ''],
    ['4 个门', '[B,4h]', '4(d+h)h'],
    ['细胞状态', '[B,h]', ''],
    ['输出 h', '[B,h]', ''],
  ],
  lstmGates: [
    ['x_t', '[B,d]', ''],
    ['h_{t-1}', '[B,h]', ''],
    ['拼接', '[B,d+h]', ''],
    ['4×线性', '[B,4h]', '4(d+h)h'],
  ],
  transformer: [
    ['输入', '[n,d]', ''],
    ['MHA', '[n,d]', '4d²'],
    ['FFN', '[n,4d]→[n,d]', '8d²'],
    ['残差 + LN', '[n,d]', '4d'],
  ],
  attnDetail: [
    ['Q/K/V', '[n,d]', '3d²'],
    ['scores', '[n,n]', 'n²d'],
    ['softmax', '[n,n]', ''],
    ['×V', '[n,d]', 'n²d'],
    ['concat', '[n,h·d_h]=[n,d]', ''],
    ['W_O', '[n,d]', 'd²'],
  ],
  ffnDetail: [
    ['输入', '[n,d]', ''],
    ['W1', '[d,4d]', '4d²'],
    ['GELU', '[n,4d]', ''],
    ['W2', '[4d,d]', '4d²'],
  ],
  gpt: [
    ['token', '[n]', ''],
    ['embed', '[n,d]', 'V·d'],
    ['N×block', '[n,d]', 'N·12d²'],
    ['logits', '[n,V]', 'd·V'],
  ],
  vit: [
    ['图像', '3×224×224', ''],
    ['patch', '196×768', ''],
    ['+CLS', '197×768', ''],
    ['N×block', '197×768', 'N·12d²'],
    ['输出', '197×768', ''],
  ],
};

export function mount({ stage, controls, legend, onNavigate, view }) {
  stage.setCamera(new THREE.Vector3(0.4, 1.2, 9.4), new THREE.Vector3(0, 0.35, 0));
  const board = createBoard(stage);
  let current = DIAGRAMS[view] ? view : 'transformer';
  const state = { chapter: 'attention', anno: true };

  const caption = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 3.1, 0) });
  stage.root.add(caption);

  const infoEl = document.createElement('div');
  infoEl.className = 'atlas-info';
  stage.renderer.domElement.parentElement.append(infoEl);

  function renderInfo(key) {
    const rows = SHAPES[key] || [];
    infoEl.innerHTML = '<div class="ai-title">形状 / 参数量</div>' + rows.map(([a, b, c]) =>
      `<div class="ai-row"><span>${a}</span><span>${b}</span><span>${c}</span></div>`).join('');
    infoEl.hidden = !state.anno;
  }

  function draw(key) {
    current = key;
    board.clear();
    DIAGRAMS[key].draw(board);
    const d = DIAGRAMS[key];
    caption.userData.el.textContent = `${d.note} · 对应 ${d.chapterName}`;
    controls.text('model', d.label);
    state.chapter = d.chapter;
    renderInfo(key);
    if (goBtn) goBtn.textContent = `去 ${d.chapterName} 的 3D 演示 →`;
  }

  controls.seg('model', {
    label: '模型',
    options: Object.entries(DIAGRAMS).map(([v, o]) => ({ v, label: o.label })),
    value: current,
    onChange: (v) => draw(v),
  });

  controls.toggle('anno', {
    label: '形状标注',
    value: true,
    onChange: (v) => { state.anno = v; renderInfo(current); },
  });
  controls.readout('model', { label: '当前' });

  const goBtn = controls.button({
    label: '去 3D 演示 →',
    solid: true,
    onClick: () => onNavigate(state.chapter),
  });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '运算（卷积 / 线性 / attention）' },
    { color: '#8a6a1f', dot: true, label: '归一化' },
    { color: '#3d7a52', dot: true, label: '激活 / 加法' },
    { color: '#2b2723', label: '形状标注：B=batch, T=长度, d=维度' },
  ]);

  draw(current);

  return () => {
    caption.userData.el.remove();
    infoEl.remove();
    board.dispose();
  };
}

export const meta = { id: 'atlas', label: 'Architecture Atlas' };
