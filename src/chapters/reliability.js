import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const MODELS = [
  { id: 'small', name: '小模型', cost: 0.15, quality: 70, latency: 0.4, color: 0xd9e6d3 },
  { id: 'mid', name: '中模型', cost: 0.6, quality: 85, latency: 0.9, color: 0xf3ead3 },
  { id: 'large', name: '大模型', cost: 2.5, quality: 95, latency: 2.1, color: 0xf3d3c9 },
];
const TASKS = [
  { req: 60, label: '分类' },
  { req: 72, label: '摘要' },
  { req: 80, label: '抽取' },
  { req: 88, label: '写作' },
  { req: 92, label: '代码' },
  { req: 95, label: '推理' },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.3, 8.6), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { threshold: 70 };

  MODELS.forEach((m, i) => {
    const g = new THREE.Group();
    g.position.set(-2.75 + i * 2.7, 1.75, 0);
    g.add(paperCard(2.0, 1.0, { color: m.color }));
    const n = makeLabel(m.name, { position: new THREE.Vector3(0, 0.26, 0.04) });
    n.userData.el.style.fontSize = '13px';
    g.add(n);
    const info = makeLabel(`$${m.cost}/1k · 质量 ${m.quality} · ${m.latency}s`, {
      className: 'year',
      position: new THREE.Vector3(0, -0.02, 0.04),
    });
    info.userData.el.style.fontSize = '8.5px';
    g.add(info);
    root.add(g);
  });

  const row = new THREE.Group();
  root.add(row);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.55, 0) });
  root.add(note);

  function route(req) {
    const fit = MODELS.filter((m) => m.quality >= Math.max(req, state.threshold));
    return fit[0] || MODELS[2];
  }

  function draw() {
    while (row.children.length) {
      const c = row.children[0];
      row.remove(c);
      disposeObject(c);
    }
    let cost = 0;
    let qSum = 0;
    let large = 0;
    TASKS.forEach((t, i) => {
      const m = route(t.req);
      cost += m.cost;
      qSum += m.quality;
      if (m.id === 'large') large++;
      const x = -2.85 + i * 1.14;
      const g = new THREE.Group();
      g.position.set(x, 0.55, 0);
      g.add(paperCard(1.0, 0.75, { color: m.color }));
      const n = makeLabel(t.label, { position: new THREE.Vector3(0, 0.18, 0.04) });
      n.userData.el.style.fontSize = '10.5px';
      g.add(n);
      const r = makeLabel(`需 ${t.req}`, { className: 'year', position: new THREE.Vector3(0, -0.02, 0.04) });
      r.userData.el.style.fontSize = '8.5px';
      g.add(r);
      const c2 = makeLabel(m.name, { className: 'year', position: new THREE.Vector3(0, -0.24, 0.04) });
      c2.userData.el.style.fontSize = '9px';
      g.add(c2);
      row.add(g);
    });

    note.userData.el.textContent = `路由策略：任务要求 ≥ ${state.threshold} 才允许小模型；否则升级到满足要求的最便宜模型`;
    controls.text('cost', `$${cost.toFixed(2)}`);
    controls.text('quality', `${(qSum / TASKS.length).toFixed(1)}`);
    controls.text('large', `${large} / ${TASKS.length}`);
    controls.set('threshold', state.threshold);
  }

  controls.range('threshold', {
    label: '质量门槛',
    min: 60,
    max: 95,
    step: 1,
    value: state.threshold,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => {
      state.threshold = v;
      draw();
    },
  });

  controls.readout('cost', { label: '总成本 / 轮' });
  controls.readout('quality', { label: '平均质量' });
  controls.readout('large', { label: '大模型占比' });

  renderLegend(legend, [
    { color: '#d9e6d3', dot: true, label: '小模型：便宜、快、质量低' },
    { color: '#f3ead3', dot: true, label: '中模型' },
    { color: '#f3d3c9', dot: true, label: '大模型：贵、慢、质量高' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'reliability', label: 'Routing & cost' };
