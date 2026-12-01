import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const BUDGET = 8000;
const SEG = [
  { k: 'system', name: '系统提示', v: 1200, color: 0xd9d2c2 },
  { k: 'tools', name: '工具定义', v: 1500, color: 0xdfe7f1 },
  { k: 'hist', name: '对话历史', v: 0, color: 0xf3d3c9 },
  { k: 'ret', name: '检索片段', v: 1800, color: 0xf0d9a8 },
  { k: 'free', name: '预留', v: 800, color: 0xe9e2cf },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.8), new THREE.Vector3(0, 0.7, 0));
  const root = stage.root;
  const state = { turns: 4, mode: 'raw' };

  const barW = 6.2;
  const barX = 0;
  const barY = 2.15;

  const barGroup = new THREE.Group();
  root.add(barGroup);
  const segLabels = [];
  SEG.forEach((s) => {
    const lb = makeLabel(s.name, { className: 'year', position: new THREE.Vector3(0, barY + 0.28, 0) });
    root.add(lb);
    segLabels.push(lb);
  });
  root.add(makeLabel('上下文预算 8k tokens', { className: 'note', position: new THREE.Vector3(-2.9, barY + 0.62, 0) }));

  const cards = new THREE.Group();
  root.add(cards);
  const summary = new THREE.Group();
  root.add(summary);

  const usage = makeLabel('', { className: 'year', position: new THREE.Vector3(0, barY - 0.32, 0) });
  root.add(usage);
  const status = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.55, 0) });
  root.add(status);

  function histTokens() {
    if (state.mode === 'summary') return Math.min(state.turns, 2) * 750 + 900;
    if (state.mode === 'struct') return Math.min(state.turns, 2) * 750 + 500;
    return state.turns * 750;
  }

  function draw() {
    while (barGroup.children.length) {
      const c = barGroup.children[0];
      barGroup.remove(c);
      disposeObject(c);
    }
    while (cards.children.length) {
      const c = cards.children[0];
      cards.remove(c);
      disposeObject(c);
    }
    while (summary.children.length) {
      const c = summary.children[0];
      summary.remove(c);
      disposeObject(c);
    }

    const hist = histTokens();
    const segs = [
      { v: 1200, color: 0xd9d2c2 },
      { v: 1500, color: 0xdfe7f1 },
      { v: hist, color: 0xf3d3c9 },
      { v: 1800, color: 0xf0d9a8 },
      { v: 800, color: 0xe9e2cf },
    ];
    const total = segs.reduce((a, s) => a + s.v, 0);
    let x = -barW / 2;
    segs.forEach((s, i) => {
      const w = (s.v / BUDGET) * barW;
      if (w <= 0.001) return;
      const card = paperCard(w - 0.03, 0.34, { color: s.color });
      card.position.set(x + w / 2, barY, 0);
      barGroup.add(card);
      segLabels[i].position.set(x + w / 2, barY + 0.28, 0);
      if (w > 0.45) segLabels[i].userData.el.style.opacity = '1';
      else segLabels[i].userData.el.style.opacity = '0';
      x += w;
    });

    if (total > BUDGET) {
      const over = ((total - BUDGET) / BUDGET) * barW;
      const card = paperCard(Math.min(1.2, over), 0.34, { color: 0xf3c9bd });
      card.position.set(barW / 2 + Math.min(1.2, over) / 2 + 0.06, barY, 0.02);
      barGroup.add(card);
    }

    // 历史卡片
    const n = state.turns;
    const shown = state.mode === 'raw' ? n : Math.min(n, 2);
    for (let i = 0; i < shown; i++) {
      const card = paperCard(0.62, 0.55, { color: i >= n - 2 ? 0xf6e6b8 : 0xf1e9d6 });
      card.position.set(-2.5 + i * 0.72, 0.9, 0);
      cards.add(card);
      const lb = makeLabel(`T${state.mode === 'raw' ? i + 1 : n - shown + 1 + i}`, { className: 'year', position: new THREE.Vector3(-2.5 + i * 0.72, 0.9, 0.05) });
      cards.add(lb);
    }
    if (state.mode !== 'raw' && n > 2) {
      if (state.mode === 'summary') {
        const card = paperCard(2.2, 0.62, { color: 0xd9e6d3 });
        card.position.set(-2.0, 0.12, 0);
        summary.add(card);
        summary.add(makeLabel('摘要：用户在改计费服务', { position: new THREE.Vector3(-2.0, 0.26, 0.05) }));
        summary.add(makeLabel('细节丢失：约束、数字、失败路径', { className: 'year', position: new THREE.Vector3(-2.0, 0.02, 0.05) }));
      } else {
        const card = paperCard(2.65, 0.8, { color: 0xe4efdf });
        card.position.set(-1.85, 0.08, 0);
        summary.add(card);
        summary.add(makeLabel('结构化状态', { position: new THREE.Vector3(-1.85, 0.35, 0.05) }));
        summary.add(makeLabel('任务：迁移计费 · 已改：billing.ts', { className: 'year', position: new THREE.Vector3(-1.85, 0.11, 0.05) }));
        summary.add(makeLabel('待办：回归 · 约束：不要改测试', { className: 'year', position: new THREE.Vector3(-1.85, -0.11, 0.05) }));
      }
    }

    controls.text('used', `${(total / 1000).toFixed(1)}k / 8k`);
    usage.userData.el.textContent = `${(total / 1000).toFixed(1)}k / 8k · ${state.mode === 'raw' ? '原始历史' : state.mode === 'summary' ? '摘要压缩' : '结构化压缩'}`;
    controls.set('turns', state.turns);
    status.userData.el.textContent = total > BUDGET
      ? '溢出：模型会截断最早的内容（通常是最关键的任务约束），或者直接报错'
      : state.mode === 'summary'
        ? '摘要腾出了空间，但「不要改测试」这类约束可能被压没，且无法校验'
        : state.mode === 'struct'
          ? '结构化状态保留任务/已改/待办/约束，压缩后还能做一致性检查'
          : '还有余量：可以把检索片段和最近两轮完整保留';
    status.userData.el.style.color = total > BUDGET ? 'var(--red)' : '';
    controls.text('kept', state.mode === 'raw' ? '在' : state.mode === 'struct' ? '保留' : '可能丢失');
  }

  controls.range('turns', {
    label: '对话轮数',
    min: 1,
    max: 10,
    step: 1,
    value: state.turns,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => {
      state.turns = v;
      draw();
    },
  });

  controls.seg('mode', {
    label: '压缩',
    options: [
      { v: 'raw', label: '不压缩' },
      { v: 'summary', label: '摘要' },
      { v: 'struct', label: '结构化' },
    ],
    value: state.mode,
    onChange: (v) => { state.mode = v; draw(); },
  });

  controls.readout('used', { label: '已用' });
  controls.readout('kept', { label: '约束' });

  renderLegend(legend, [
    { color: '#d9d2c2', dot: true, label: '系统提示 / 工具定义' },
    { color: '#f3d3c9', dot: true, label: '对话历史（最容易被压缩）' },
    { color: '#f0d9a8', dot: true, label: '检索片段' },
    { color: '#bf4327', dot: true, label: '超出预算的部分' },
  ]);

  draw();

  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'context', label: 'Context engineering' };
