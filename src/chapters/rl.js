import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ARMS = [
  { name: 'A', mean: 1.0, color: C.green },
  { name: 'B', mean: 0.55, color: C.blue },
  { name: 'C', mean: 0.15, color: 0xb08a20 },
  { name: 'D', mean: -0.35, color: C.violet },
];

function softmax(z) {
  const m = Math.max(...z);
  const ex = z.map((v) => Math.exp(v - m));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / s);
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.8, 7.8), new THREE.Vector3(0, 0.7, 0));

  const root = stage.root;
  const state = { lr: 0.25, logits: [0, 0, 0, 0], samples: 0, total: 0, last: -1, baseline: true };

  const X0 = -2.4;
  const DX = 1.6;
  const bars = [];
  const labels = [];
  const pcts = [];

  ARMS.forEach((a, i) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1, 0.7),
      new THREE.MeshLambertMaterial({ color: a.color }),
    );
    bar.position.set(X0 + i * DX, 0.5, 0);
    root.add(bar);
    bars.push(bar);

    const lab = makeLabel(a.name, { position: new THREE.Vector3(X0 + i * DX, -0.35, 0) });
    lab.userData.el.style.fontSize = '18px';
    root.add(lab);
    labels.push(lab);

    const rw = makeLabel(`平均奖励 ${a.mean.toFixed(2)}`, { className: 'year', position: new THREE.Vector3(X0 + i * DX, -0.62, 0) });
    root.add(rw);

    const pc = makeLabel('25%', { position: new THREE.Vector3(X0 + i * DX, 1.5, 0) });
    pc.userData.el.style.fontSize = '12px';
    pc.userData.el.style.fontFamily = 'var(--mono)';
    root.add(pc);
    pcts.push(pc);
  });

  // 均匀基线 25%
  root.add(sketchCurve(
    [new THREE.Vector3(X0 - 0.9, 1.15, 0), new THREE.Vector3(X0 + 3 * DX + 0.9, 1.15, 0)],
    { color: C.faint, radius: 0.007, dashed: true, opacity: 0.6, segments: 40 },
  ));
  const baseLab = makeLabel('均匀 25%', { className: 'year', position: new THREE.Vector3(X0 - 0.55, 1.32, 0) });
  baseLab.userData.el.style.fontSize = '9px';
  root.add(baseLab);

  // 概率轴
  root.add(sketchCurve(
    [new THREE.Vector3(X0 - 1.1, 0, 0), new THREE.Vector3(X0 - 1.1, 2.9, 0)],
    { color: C.ink, radius: 0.008, opacity: 0.45, segments: 20 },
  ));
  const axisLab = makeLabel('π(a)', { className: 'year', position: new THREE.Vector3(X0 - 0.55, 2.6, 0) });
  axisLab.userData.el.style.fontSize = '9px';
  root.add(axisLab);

  const pick = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.24, 8),
    new THREE.MeshBasicMaterial({ color: C.yellow }),
  );
  pick.rotation.z = Math.PI;
  pick.visible = false;
  root.add(pick);

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.55, 0) });
  root.add(note);

  function draw() {
    const p = softmax(state.logits);
    const exp = p.reduce((s, v, i) => s + v * ARMS[i].mean, 0);
    p.forEach((v, i) => {
      const h = Math.max(0.06, v * 2.9);
      bars[i].scale.y = h;
      bars[i].position.y = h / 2;
      bars[i].material.color.set(ARMS[i].color);
      if (state.last >= 0 && i !== state.last) bars[i].material.color.lerp(new THREE.Color(C.paper), 0.45);
      pcts[i].position.y = h + 0.28;
      pcts[i].userData.el.textContent = `${(v * 100).toFixed(0)}%`;
      pcts[i].userData.el.style.color = i === state.last ? '#bf4327' : '#2b2723';
      pcts[i].userData.el.style.fontWeight = i === state.last ? '600' : '400';
    });
    pick.visible = state.last >= 0;
    if (state.last >= 0) {
      pick.position.set(X0 + state.last * DX, bars[state.last].scale.y + 0.58, 0);
    }
    controls.text('exp', exp.toFixed(2));
    controls.text('samples', `${state.samples} 次 · 累计 ${state.total.toFixed(1)}`);
    note.userData.el.textContent =
      state.samples === 0
        ? '初始策略均匀：每个动作 25%'
        : `最近一次选了 ${ARMS[state.last].name}；策略正在向高奖励动作倾斜`;
  }

  function step() {
    const p = softmax(state.logits);
    let r = Math.random();
    let a = 0;
    for (let i = 0; i < p.length; i++) {
      r -= p[i];
      if (r <= 0) { a = i; break; }
    }
    const reward = ARMS[a].mean + (Math.random() - 0.5) * 0.9;
    const baseline = state.baseline ? state.total / Math.max(1, state.samples) : 0;
    for (let i = 0; i < state.logits.length; i++) {
      const onehot = i === a ? 1 : 0;
      state.logits[i] += state.lr * (reward - baseline) * (onehot - p[i]);
    }
    state.samples += 1;
    state.total += reward;
    state.last = a;
    draw();
  }

  controls.range('lr', {
    label: '学习率',
    min: 0.02,
    max: 0.6,
    step: 0.02,
    value: state.lr,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => { state.lr = v; },
  });

  controls.button({ label: '采样 + 更新', solid: true, onClick: step });
  controls.button({
    label: '自动 10 步',
    onClick: () => { for (let i = 0; i < 10; i++) step(); },
  });
  controls.button({ label: '重置策略', onClick: () => {
    state.logits = [0, 0, 0, 0]; state.samples = 0; state.total = 0; state.last = -1; draw();
  } });

  controls.readout('exp', { label: '期望奖励' });
  controls.readout('samples', { label: '采样' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '柱高 / 数字 = 策略概率 π(a)' },
    { color: '#8a7f6c', dash: true, label: '均匀策略 25% 基线' },
    { color: '#bf4327', dot: true, label: '最近一次被选中的动作' },
    { color: '#f0cf68', dot: true, label: '奖励越高，logit 越快上涨' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'rl', label: 'Policy Gradient' };
