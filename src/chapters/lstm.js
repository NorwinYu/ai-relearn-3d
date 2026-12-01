import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const TOKENS = ['猫', '追', '老鼠', '因为', '它', '饿'];

export function mount({ stage, controls, legend, onNavigate }) {
  stage.setCamera(new THREE.Vector3(0, 2.2, 9.4), new THREE.Vector3(0.2, 1.0, 0));
  const root = stage.root;
  const state = { f: 0.86, mode: 'lstm', t: 0 };

  const X0 = -2.7;
  const DX = 0.95;
  const pos = TOKENS.map((_, i) => new THREE.Vector3(X0 + i * DX, 0.15, 0));

  /* ---------------- token ---------------- */
  TOKENS.forEach((tok, i) => {
    const g = new THREE.Group();
    g.position.copy(pos[i]);
    g.add(paperCard(0.72, 0.5, { color: C.paper }));
    const lab = makeLabel(tok, { className: 'card-label', position: new THREE.Vector3(0, 0.01, 0.04) });
    lab.userData.el.style.fontSize = '17px';
    g.add(lab);
    root.add(g);
  });

  /* ---------------- 细胞状态传送带 ---------------- */
  const beltY = 1.85;
  const belt = sketchCurve(
    [new THREE.Vector3(X0 - 0.2, beltY, 0), new THREE.Vector3(X0 + (TOKENS.length - 1) * DX + 0.2, beltY, 0)],
    { color: C.ink, radius: 0.035, opacity: 0.18 },
  );
  root.add(belt);
  root.add(makeLabel('cell state c_t（加法更新，梯度好走）', {
    className: 'year',
    position: new THREE.Vector3(X0 + 2.0, beltY + 0.42, 0),
  }));

  /* ---------------- 门 ---------------- */
  const gates = [];
  TOKENS.forEach((_, i) => {
    if (i === 0) return;
    const gate = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.028, 8, 20),
      new THREE.MeshBasicMaterial({ color: C.red }),
    );
    gate.position.set(pos[i].x - DX / 2, beltY, 0.02);
    root.add(gate);
    const gLab = makeLabel('×f', {
      className: 'year',
      position: new THREE.Vector3(pos[i].x - DX / 2, beltY - 0.3, 0),
    });
    root.add(gLab);
    gates.push(gate);
  });

  /* ---------------- 记忆柱 ---------------- */
  const bars = [];
  TOKENS.forEach((_, i) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1, 0.16),
      new THREE.MeshLambertMaterial({ color: C.green }),
    );
    bar.position.set(pos[i].x, 0.9, 0);
    root.add(bar);
    bars.push(bar);
  });


  function update() {
    const decay = state.mode === 'lstm' ? state.f : 0.55;
    let last = 1;
    TOKENS.forEach((_, i) => {
      const ret = Math.pow(decay, i);
      last = ret;
      const h = Math.max(0.02, ret * 1.0);
      bars[i].scale.y = h;
      bars[i].position.y = 0.75 + h / 2;
      bars[i].material.color.set(C.green).lerp(new THREE.Color(C.paperLo), 1 - ret);
    });
    belt.material.opacity = 0.15 + last * 0.7;
    belt.material.color.set(C.ink).lerp(new THREE.Color(C.green), 0.5 + last * 0.5);
    gates.forEach((g) => g.scale.setScalar(0.85 + state.f * 0.5));
    controls.text('ret', `${(last * 100).toFixed(1)}%`);
    controls.text('rnn', `RNN ${(Math.pow(0.55, TOKENS.length - 1) * 100).toFixed(1)}%`);
    controls.set('f', state.f);
  }

  controls.seg('mode', {
    label: '结构',
    options: [
      { v: 'lstm', label: 'LSTM 门控' },
      { v: 'rnn', label: '普通 RNN' },
    ],
    value: 'lstm',
    onChange: (v) => {
      state.mode = v;
      update();
    },
  });

  controls.range('f', {
    label: '遗忘门 f',
    min: 0.3,
    max: 0.99,
    step: 0.01,
    value: state.f,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.f = v;
      update();
    },
  });

  controls.readout('ret', { label: '首词保留' });
  controls.readout('rnn', { label: '同条件 RNN' });

  controls.button({ label: '看结构图 →', onClick: () => onNavigate('atlas/lstmGates') });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '细胞状态 / 记忆残留' },
    { color: '#bf4327', dot: true, label: '门（sigmoid 软开关）' },
    { color: '#2b2723', label: 'c_t = f ⊙ c_{t−1} + i ⊙ g' },
  ]);

  update();

  const off = stage.onFrame((dt, t) => {
    const phase = (t * 0.9) % 1;
    const x = X0 - 0.2 + phase * ((TOKENS.length - 1) * DX + 0.4);
    belt.material.opacity = 0.15 + Math.sin(Math.min(1, phase) * Math.PI) * 0.25 + (state.mode === 'lstm' ? state.f : 0.55) * 0.4;
    gates.forEach((g, i) => {
      const d = Math.abs(g.position.x - x);
      g.material.opacity = 1;
      g.scale.setScalar(0.85 + state.f * 0.5 + Math.max(0, 1 - d) * 0.35);
    });
    bars.forEach((b, i) => {
      const d = Math.abs(pos[i].x - x);
      const glow = d < 0.3 ? 0.16 : 0;
      b.material.emissive?.setRGB(glow, glow, glow);
    });
  });

  return () => off();
}

export const meta = { id: 'lstm', label: 'LSTM' };
