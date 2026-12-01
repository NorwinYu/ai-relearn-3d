import * as THREE from 'three';
import { C, makeLabel } from '../core/sketch.js';
import { createBoard } from '../core/board.js';
import { renderLegend } from '../core/ui.js';

function support(b) {
  b.box('gw', { x: -2.9, y: 1.3, w: 1.0, h: 0.6, title: '网关', sub: '鉴权 / 限流', kind: 'norm' });
  b.box('sess', { x: -1.6, y: 1.3, w: 1.0, h: 0.6, title: '会话存储', sub: 'Redis', kind: 'data' });
  b.box('agent', { x: -0.25, y: 1.3, w: 1.05, h: 0.6, title: 'Agent', sub: 'ReAct + 记忆', kind: 'attn' });
  b.box('tools', { x: 1.1, y: 1.3, w: 1.0, h: 0.6, title: '业务工具', sub: '订单 / 退款', kind: 'op' });
  b.box('appr', { x: 2.35, y: 1.3, w: 0.95, h: 0.6, title: '审批', sub: '高危动作', kind: 'red' });
  b.box('audit', { x: 3.1, y: 0.3, w: 0.8, h: 0.5, title: '审计', kind: 'data' });
  b.box('kb', { x: -0.25, y: 0.25, w: 1.05, h: 0.5, title: '知识库', sub: 'RAG', kind: 'op' });

  b.link('gw', 'sess');
  b.link('sess', 'agent');
  b.link('agent', 'tools');
  b.link('tools', 'appr');
  b.link('appr', 'audit', { fromSide: 'b', toSide: 't' });
  b.link('kb', 'agent', { fromSide: 't', toSide: 'b', dashed: true });

  b.note(-1.4, 2.15, '客服 agent：会话、工具、审批、审计四件套', { size: 10.5 });
  b.note(-1.4, -0.55, '容量示例：1 万日活 → 峰值约 2.9 QPS；实例数按模型调用与并发另算', { size: 9.5 });
  b.note(-1.4, -0.9, '关键指标：一次解决率、平均步数、P99、单会话成本', { size: 9.5 });
}

function knowledge(b) {
  b.box('up', { x: -2.9, y: 1.3, w: 0.9, h: 0.55, title: '文档接入', kind: 'data' });
  b.box('parse', { x: -1.75, y: 1.3, w: 0.95, h: 0.55, title: '解析', sub: 'PDF / 表格', kind: 'norm' });
  b.box('chunk', { x: -0.55, y: 1.3, w: 0.9, h: 0.55, title: '切片', sub: '重叠', kind: 'op' });
  b.box('emb', { x: 0.6, y: 1.3, w: 0.95, h: 0.55, title: 'Embedding', sub: '批量 + 版本', kind: 'op' });
  b.box('idx', { x: 1.8, y: 1.3, w: 0.9, h: 0.55, title: '向量索引', sub: 'HNSW', kind: 'attn' });
  b.box('q', { x: 2.95, y: 1.3, w: 0.7, h: 0.55, title: '检索', kind: 'norm' });

  ['up', 'parse', 'chunk', 'emb', 'idx', 'q'].reduce((p, c) => { b.link(p, c); return c; });

  b.box('rr', { x: 1.8, y: 0.1, w: 0.9, h: 0.5, title: 'Rerank', sub: 'top20→5', kind: 'norm' });
  b.box('gen', { x: 0.5, y: 0.1, w: 1.0, h: 0.5, title: '生成 + 引用', kind: 'out' });
  b.link('q', 'rr', { fromSide: 'b', toSide: 't' });
  b.link('rr', 'gen');

  b.note(-1.6, 2.15, 'RAG 知识库：离线索引 + 在线检索两段', { size: 10.5 });
  b.note(-1.6, -0.75, '容量：300 万切片 × 768 维 × 2B ≈ 4.6GB，索引与副本另计', { size: 9.5 });
  b.note(-1.6, -1.1, '指标：Recall@20、引用准确率、P95 检索延迟；更新走增量索引', { size: 9.5 });
}

function coding(b) {
  b.box('issue', { x: -2.9, y: 1.3, w: 0.9, h: 0.55, title: 'Issue', kind: 'data' });
  b.box('repo', { x: -1.75, y: 1.3, w: 1.0, h: 0.55, title: '仓库索引', sub: '符号 / 依赖', kind: 'op' });
  b.box('plan', { x: -0.55, y: 1.3, w: 0.9, h: 0.55, title: '定位 + 计划', kind: 'attn' });
  b.box('edit', { x: 0.6, y: 1.3, w: 0.9, h: 0.55, title: '改代码', kind: 'op' });
  b.box('box', { x: 1.75, y: 1.3, w: 0.9, h: 0.55, title: '沙箱', sub: '跑测试', kind: 'norm' });
  b.box('pr', { x: 2.95, y: 1.3, w: 0.7, h: 0.55, title: 'PR', kind: 'out' });

  ['issue', 'repo', 'plan', 'edit', 'box', 'pr'].reduce((p, c) => { b.link(p, c); return c; });

  b.box('test', { x: 1.75, y: 0.1, w: 0.9, h: 0.5, title: '失败 → 回退', kind: 'red' });
  b.link('box', 'test', { fromSide: 'b', toSide: 't', dashed: true });
  b.link('test', 'plan', { fromSide: 'l', toSide: 'b', dashed: true, bow: 0.5 });

  b.note(-1.6, 2.15, 'Coding agent：索引、沙箱、测试回路、人工评审', { size: 10.5 });
  b.note(-1.6, -0.8, '容量：单任务 5–30 分钟、几十次工具调用；沙箱按任务隔离，超时即杀', { size: 9.5 });
  b.note(-1.6, -1.15, '指标：SWE-bench 风格解决率、回归率、单 PR 成本', { size: 9.5 });
}

const SYSTEMS = {
  support: { label: '客服 Agent', draw: support, note: '会话 + 工具 + 审批 + 审计', chapter: 'hitl' },
  knowledge: { label: 'RAG 知识库', draw: knowledge, note: '离线索引 + 在线检索', chapter: 'rag' },
  coding: { label: 'Coding Agent', draw: coding, note: '索引 + 沙箱 + 测试回路', chapter: 'sandbox' },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0.2, 1.3, 9.2), new THREE.Vector3(0, 0.55, 0));
  const board = createBoard(stage);
  let current = 'support';
  const state = { qps: 50, p99: 3, tokens: 2000 };

  const caption = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.7, 0) });
  stage.root.add(caption);
  const calcGroup = new THREE.Group();
  stage.root.add(calcGroup);

  function drawCalc() {
    while (calcGroup.children.length) {
      const c = calcGroup.children[0];
      calcGroup.remove(c);
      disposeObject(c);
    }
    const conc = Math.ceil(state.qps * state.p99);
    const instances = Math.max(1, Math.ceil(conc / 8));
    const tokensDay = state.qps * 86400 * state.tokens;
    const costDay = instances * 0.9 * 24 + (tokensDay / 1e6) * 0.6;
    const lines = [
      `并发 = QPS ${state.qps} × P99 ${state.p99}s = ${conc}`,
      `实例 = ceil(${conc} / 8 并发/实例) = ${instances}`,
      `token/天 = ${(tokensDay / 1e6).toFixed(0)}M · 成本/天 ≈ $${costDay.toFixed(0)}`,
    ];
    lines.forEach((t, i) => {
      const lb = makeLabel(t, { position: new THREE.Vector3(-2.6, -1.35 - i * 0.32, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      lb.center.set(0, 0.5);
      calcGroup.add(lb);
    });
    controls.text('conc', `${conc}`);
    controls.text('inst', `${instances}`);
    controls.text('cost', `$${costDay.toFixed(0)}`);
  }

  function draw(key) {
    current = key;
    board.clear();
    SYSTEMS[key].draw(board);
    caption.userData.el.textContent = SYSTEMS[key].note;
    controls.text('sys', SYSTEMS[key].label);
    drawCalc();
  }

  controls.seg('sys', {
    label: '系统',
    options: Object.entries(SYSTEMS).map(([v, s]) => ({ v, label: s.label })),
    value: current,
    onChange: (v) => draw(v),
  });
  controls.range('qps', {
    label: '峰值 QPS', min: 5, max: 200, step: 5, value: 50,
    fmt: (v) => `${v}`,
    onInput: (v) => { state.qps = v; drawCalc(); },
  });
  controls.range('p99', {
    label: 'P99', min: 0.5, max: 10, step: 0.5, value: 3,
    fmt: (v) => `${v}s`,
    onInput: (v) => { state.p99 = v; drawCalc(); },
  });
  controls.range('tokens', {
    label: 'token/请求', min: 500, max: 8000, step: 500, value: 2000,
    fmt: (v) => `${v}`,
    onInput: (v) => { state.tokens = v; drawCalc(); },
  });

  controls.readout('sys', { label: '当前' });
  controls.readout('conc', { label: '并发' });
  controls.readout('inst', { label: '实例' });
  controls.readout('cost', { label: '成本/天' });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: '决策 / 索引核心' },
    { color: '#2f5b8f', dot: true, label: '工具 / 处理' },
    { color: '#bf4327', dot: true, label: '审批 / 失败回路' },
  ]);

  draw(current);

  return () => {
    caption.userData.el.remove();
    calcGroup.clear();
    board.dispose();
  };
}

export const meta = { id: 'sysdesign', label: 'System design' };
