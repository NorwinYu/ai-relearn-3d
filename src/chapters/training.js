import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const CAP = 160; // 图上的上限 GB
const H = 4.0;
const BASE = -1.6;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0.2, 1.1, 9.4), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { params: 7, batch: 1, seq: 2048, bits: 16, ckpt: false, zero: true };

  const bars = new THREE.Group();
  root.add(bars);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.26, 0) });
  root.add(note);

  root.add(makeLabel('显存构成（1 GB = 0.025 单位）', { className: 'year', position: new THREE.Vector3(0, 3.1, 0) }));
  // 80G 参考线
  root.add(sketchCurve(
    [new THREE.Vector3(-3.0, BASE + (80 / CAP) * H, 0.02), new THREE.Vector3(3.0, BASE + (80 / CAP) * H, 0.02)],
    { color: C.red, radius: 0.006, opacity: 0.7, dashed: true, dashScale: 0.7 },
  ));
  root.add(makeLabel('80GB', { className: 'year', position: new THREE.Vector3(3.3, BASE + (80 / CAP) * H, 0) }));

  function calc() {
    const P = state.params * 1e9;
    const bytes = state.bits / 8;
    const w = (P * bytes) / 1e9;
    const g = (P * bytes) / 1e9;
    const opt = (P * 12) / 1e9;
    const baseAct = 0.012 * state.batch * state.seq * Math.sqrt(state.params / 7);
    const act = state.ckpt ? baseAct / 6 : baseAct;
    const single = w + g + opt + act;
    const zero = (w + g + opt) / 8 + act;
    return { w, g, opt, act, single, zero };
  }

  function bar(x, data, title, colorMap) {
    const g = new THREE.Group();
    g.position.set(x, BASE, 0);
    let y = 0;
    const segs = [
      { v: data.w, color: 0xb9c9dd, name: '权重' },
      { v: data.g, color: 0xbfd4b9, name: '梯度' },
      { v: data.opt, color: 0xf3d3c9, name: '优化器' },
      { v: data.act, color: 0xf0d9a8, name: '激活' },
    ];
    segs.forEach((s) => {
      const h = Math.min((s.v / CAP) * H, H);
      if (h <= 0.001) return;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.72, h), new THREE.MeshBasicMaterial({ color: s.color }));
      mesh.position.set(0, y + h / 2, 0);
      g.add(mesh);
      y += h;
    });
    g.add(makeLabel(title, { position: new THREE.Vector3(0, -0.28, 0) }));
    const total = segs.reduce((a, s) => a + s.v, 0);
    g.add(makeLabel(`${total.toFixed(1)} GB`, { className: 'year', position: new THREE.Vector3(0, Math.min(y, H) + 0.25, 0) }));
    bars.add(g);
  }

  function draw() {
    while (bars.children.length) {
      const c = bars.children[0];
      bars.remove(c);
      disposeObject(c);
    }
    const d = calc();
    bar(-1.6, d, state.zero ? '单卡（不分片）' : '单卡', null);
    if (state.zero) bar(1.2, { w: d.w / 8, g: d.g / 8, opt: d.opt / 8, act: d.act, single: d.zero }, 'ZeRO-3 · 8 卡');
    else bar(1.2, { w: 0, g: 0, opt: 0, act: 0 }, '—');

    const perCard = state.zero ? d.zero : d.single;
    const cards = Math.max(1, Math.ceil(d.single / 80));
    note.userData.el.textContent = perCard > 80
      ? `单卡需要 ${perCard.toFixed(0)} GB，超过 80GB：至少要 ${cards} 张卡 + 并行策略`
      : `单卡 ${perCard.toFixed(0)} GB，放得下 80GB 卡；全参训练共需约 ${cards} 张（未分片时）`;
    note.userData.el.style.color = perCard > 80 ? 'var(--red)' : '';
    controls.text('mem', `${perCard.toFixed(0)} GB`);
    controls.text('cards', `${cards}`);
    controls.text('act', `${d.act.toFixed(0)} GB`);
  }

  controls.range('params', {
    label: '参数量',
    min: 1, max: 70, step: 1, value: state.params,
    fmt: (v) => `${v}B`,
    onInput: (v) => { state.params = v; draw(); },
  });
  controls.range('batch', {
    label: 'batch',
    min: 1, max: 32, step: 1, value: state.batch,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => { state.batch = v; draw(); },
  });
  controls.range('seq', {
    label: '序列长度',
    min: 512, max: 8192, step: 512, value: state.seq,
    fmt: (v) => `${(v / 1024).toFixed(1)}k`,
    onInput: (v) => { state.seq = v; draw(); },
  });
  controls.seg('bits', {
    label: '精度',
    options: [{ v: 16, label: 'fp16' }, { v: 8, label: 'fp8' }],
    value: 16,
    onChange: (v) => { state.bits = v; draw(); },
  });
  controls.toggle('ckpt', {
    label: '梯度检查点',
    value: false,
    onChange: (v) => { state.ckpt = v; draw(); },
  });
  controls.toggle('zero', {
    label: 'ZeRO-3',
    value: true,
    onChange: (v) => { state.zero = v; draw(); },
  });

  controls.readout('mem', { label: '每卡' });
  controls.readout('cards', { label: '最少卡数' });
  controls.readout('act', { label: '激活' });

  renderLegend(legend, [
    { color: '#b9c9dd', dot: true, label: '权重' },
    { color: '#bfd4b9', dot: true, label: '梯度' },
    { color: '#f3d3c9', dot: true, label: '优化器状态（约 12B/参数）' },
    { color: '#f0d9a8', dot: true, label: '激活值' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'training', label: 'Training' };
