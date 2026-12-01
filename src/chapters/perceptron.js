import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* ---------------------------------------------------------------- 数据
   线性可分：两团点；XOR：四个象限按奇偶着色，任何直线都切不开。
   ---------------------------------------------------------------- */
const POS_XY = [[0.9, 0.9], [1.3, 0.6], [0.7, 1.4], [1.6, 1.1], [1.15, 1.55]];
const NEG_XY = [[-0.9, -0.7], [-1.4, -1.2], [-0.6, -1.5], [-1.6, -0.5], [-1.15, -1.6]];
const XOR_XY = [
  [1.0, 1.0], [1.5, 1.2], [1.2, 1.7],
  [-1.0, -1.0], [-1.5, -1.3], [-1.2, -1.7],
  [-1.1, 1.0], [-1.6, 1.3], [-1.3, 1.6],
  [1.1, -1.0], [1.6, -1.3], [1.3, -1.6],
];

export function mount({ stage, controls, legend, hoverEl }) {
  stage.setCamera(new THREE.Vector3(0.4, 2.1, 7.4), new THREE.Vector3(0, 0.1, 0));

  const root = stage.root;
  const state = { xor: false, w: [1, 1], b: -0.2, training: false, t: 0 };

  /* ---------------- 坐标系 ---------------- */
  const grid = new THREE.Group();
  root.add(grid);
  for (let v = -2.4; v <= 2.4; v += 0.8) {
    grid.add(sketchCurve([new THREE.Vector3(v, -2.4, 0), new THREE.Vector3(v, 2.4, 0)], { color: C.ink, radius: 0.0035, opacity: 0.12 }));
    grid.add(sketchCurve([new THREE.Vector3(-2.4, v, 0), new THREE.Vector3(2.4, v, 0)], { color: C.ink, radius: 0.0035, opacity: 0.12 }));
  }
  grid.add(sketchCurve([new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(2.6, 0, 0)], { color: C.ink, radius: 0.007, opacity: 0.45 }));
  grid.add(sketchCurve([new THREE.Vector3(0, -2.6, 0), new THREE.Vector3(0, 2.6, 0)], { color: C.ink, radius: 0.007, opacity: 0.45 }));

  /* ---------------- 点 ---------------- */
  const points = [];
  const dotGroup = new THREE.Group();
  root.add(dotGroup);

  function labelsFor() {
    if (state.xor) {
      return XOR_XY.map(([x, y], i) => ({ x, y, y_: x * y > 0 ? 1 : -1, i }));
    }
    return [
      ...POS_XY.map(([x, y], i) => ({ x, y, y_: 1, i })),
      ...NEG_XY.map(([x, y], i) => ({ x, y, y_: -1, i: i + POS_XY.length })),
    ];
  }

  function buildPoints() {
    while (dotGroup.children.length) {
      const c = dotGroup.children[0];
      dotGroup.remove(c);
      c.geometry?.dispose();
      c.material?.dispose();
    }
    points.length = 0;
    labelsFor().forEach((p) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 14, 10),
        new THREE.MeshLambertMaterial({ color: p.y_ > 0 ? C.blue : C.red }),
      );
      mesh.position.set(p.x, p.y, 0.02);
      dotGroup.add(mesh);
      points.push({ mesh, ...p });
    });
  }

  /* ---------------- 决策边界 ---------------- */
  const lineGroup = new THREE.Group();
  root.add(lineGroup);
  const lineLabel = makeLabel('w·x + b = 0', { className: 'note', position: new THREE.Vector3(0, 0.35, 0) });
  lineLabel.userData.el.style.fontSize = '11px';
  root.add(lineLabel);

  const stateLabel = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.4, 0) });
  root.add(stateLabel);

  function drawLine() {
    while (lineGroup.children.length) {
      const c = lineGroup.children[0];
      lineGroup.remove(c);
      disposeObject(c);
    }
    const [w1, w2] = state.w;
    const norm = w1 * w1 + w2 * w2 || 1e-6;
    const px = (-state.b / norm) * w1;
    const py = (-state.b / norm) * w2;
    const dx = -w2 / Math.sqrt(norm);
    const dy = w1 / Math.sqrt(norm);
    const L = 4.2;
    const a = new THREE.Vector3(px - dx * L, py - dy * L, 0.01);
    const bb = new THREE.Vector3(px + dx * L, py + dy * L, 0.01);
    lineGroup.add(sketchCurve([a, bb], { color: C.ink, radius: 0.015, opacity: 0.85 }));
    lineLabel.position.set(px + dy * 0.5, py - dx * 0.5 + 0.22, 0.01);
  }

  /* ---------------- 评估 ---------------- */
  function evaluate() {
    let wrong = 0;
    points.forEach((p) => {
      const score = state.w[0] * p.x + state.w[1] * p.y + state.b;
      const ok = score === 0 ? p.y_ > 0 : Math.sign(score) === Math.sign(p.y_);
      if (!ok) wrong++;
      p.mesh.material.color.set(p.y_ > 0 ? C.blue : C.red);
      p.mesh.scale.setScalar(ok ? 1 : 1.5);
      p.mesh.material.opacity = 1;
    });
    const acc = 1 - wrong / points.length;
    controls.text('acc', `${(acc * 100).toFixed(0)}%`);
    controls.text('wrong', `${wrong} / ${points.length}`);
    stateLabel.userData.el.textContent = state.xor
      ? 'XOR：无论怎么画，一条直线最多只能分对 3/4 的点'
      : wrong === 0
        ? '收敛：这条直线把两类完全分开'
        : '还有错分点：继续调整 w、b（或点「训练」让它自己学）';
    return { wrong, acc };
  }

  /* ---------------- 训练 ---------------- */
  const ETA = 0.18;
  function trainStep() {
    const bad = points.find((p) => {
      const s = state.w[0] * p.x + state.w[1] * p.y + state.b;
      return s === 0 ? p.y_ < 0 : Math.sign(s) !== Math.sign(p.y_);
    });
    if (!bad) return false;
    state.w[0] += ETA * bad.y_ * bad.x;
    state.w[1] += ETA * bad.y_ * bad.y;
    state.b += ETA * bad.y_;
    controls.set('w1', state.w[0]);
    controls.set('w2', state.w[1]);
    controls.set('b', state.b);
    return true;
  }

  function refresh() {
    drawLine();
    evaluate();
  }

  /* ---------------- 控件 ---------------- */
  controls.seg('data', {
    label: '数据',
    options: [
      { v: 'sep', label: '线性可分' },
      { v: 'xor', label: 'XOR' },
    ],
    value: 'sep',
    onChange: (v) => {
      state.xor = v === 'xor';
      state.training = false;
      state.w = [1, 1];
      state.b = -0.2;
      controls.set('w1', 1);
      controls.set('w2', 1);
      controls.set('b', -0.2);
      buildPoints();
      refresh();
    },
  });

  ['w1', 'w2', 'b'].forEach((k, idx) => {
    controls.range(k, {
      label: k === 'b' ? '偏置 b' : `权重 w${idx + 1}`,
      min: -2,
      max: 2,
      step: 0.05,
      value: idx === 2 ? state.b : state.w[idx],
      fmt: (v) => v.toFixed(2),
      onInput: (v) => {
        if (k === 'b') state.b = v;
        else state.w[idx] = v;
        refresh();
      },
    });
  });

  const trainBtn = document.createElement('button');
  trainBtn.className = 'btn tiny';
  trainBtn.textContent = '▶ 感知机训练';
  trainBtn.addEventListener('click', () => {
    state.training = !state.training;
    trainBtn.textContent = state.training ? '⏸ 停止' : '▶ 感知机训练';
  });
  controls.group(null, trainBtn);

  controls.button({
    label: '重置',
    onClick: () => {
      state.training = false;
      trainBtn.textContent = '▶ 感知机训练';
      state.w = [1, 1];
      state.b = -0.2;
      controls.set('w1', 1);
      controls.set('w2', 1);
      controls.set('b', -0.2);
      refresh();
    },
  });

  controls.readout('acc', { label: '准确率' });
  controls.readout('wrong', { label: '错分' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '正类' },
    { color: '#bf4327', dot: true, label: '负类' },
    { color: '#2b2723', label: '决策边界 w·x + b = 0' },
    { color: '#bf4327', label: '放大的点 = 当前错分' },
  ]);

  buildPoints();
  refresh();

  const off = stage.onFrame((dt) => {
    if (!state.training) return;
    state.t += dt;
    if (state.t > 0.22) {
      state.t = 0;
      const moved = trainStep();
      refresh();
      if (!moved || state.xor) {
        state.training = false;
        trainBtn.textContent = '▶ 感知机训练';
      }
    }
  });

  return () => off();
}

export const meta = { id: 'perceptron', label: 'Perceptron' };
