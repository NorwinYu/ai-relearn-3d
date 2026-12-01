import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const TOKENS = ['猫', '追', '老鼠', '因为', '它', '饿'];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 2.0, 9.6), new THREE.Vector3(0.4, 0.9, 0));

  const root = stage.root;
  const state = { gamma: 0.62, t: 0 };

  const X0 = -2.7;
  const DX = 0.95;
  const pos = TOKENS.map((_, i) => new THREE.Vector3(X0 + i * DX, 0.35, 0));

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

  /* ---------------- 隐藏状态链 ---------------- */
  const chain = new THREE.Group();
  root.add(chain);
  const nodes = [];
  const segs = [];

  TOKENS.forEach((_, i) => {
    const h = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 12),
      new THREE.MeshLambertMaterial({ color: C.blue }),
    );
    h.position.set(pos[i].x, 1.5, 0);
    chain.add(h);
    nodes.push(h);

    const a = new THREE.Vector3(pos[i].x, 0.62, 0);
    const b = new THREE.Vector3(pos[i].x, 1.35, 0);
    chain.add(arrowLine(a, b, { color: C.ink, radius: 0.007, opacity: 0.35, head: 0.05 }));

    if (i > 0) {
      const s = arrowLine(
        new THREE.Vector3(pos[i - 1].x + 0.15, 1.5, 0),
        new THREE.Vector3(pos[i].x - 0.15, 1.5, 0),
        { color: C.ink, radius: 0.009, opacity: 0.5, head: 0.05 },
      );
      chain.add(s);
      segs.push(s);
    }
  });

  /* ---------------- 上下文向量 ---------------- */
  const ctxGroup = new THREE.Group();
  ctxGroup.position.set(3.35, 1.5, 0);
  const ctxCard = paperCard(1.15, 0.62, { color: 0xf6e6b8 });
  ctxGroup.add(ctxCard);
  ctxGroup.add(makeLabel('context', { className: 'year', position: new THREE.Vector3(0, 0.18, 0.04) }));
  ctxGroup.add(makeLabel('定长向量', { className: 'note', position: new THREE.Vector3(0, -0.16, 0.04) }));
  root.add(ctxGroup);
  chain.add(arrowLine(new THREE.Vector3(pos[5].x + 0.15, 1.5, 0), new THREE.Vector3(3.0, 1.5, 0), { color: C.ink, radius: 0.009, opacity: 0.5, head: 0.05 }));

  const ctxInfo = makeLabel('h₁ → h₆，每一步都覆盖同一个向量', {
    className: 'note',
    position: new THREE.Vector3(3.2, 0.85, 0),
  });
  root.add(ctxInfo);

  /* ---------------- 记忆衰减柱 ---------------- */
  const bars = [];
  TOKENS.forEach((_, i) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1, 0.14),
      new THREE.MeshLambertMaterial({ color: C.green }),
    );
    bar.position.set(pos[i].x, 2.25, 0);
    root.add(bar);
    bars.push(bar);
  });

  /* ---------------- 更新 ---------------- */
  function updateBars() {
    let last = 1;
    TOKENS.forEach((_, i) => {
      const ret = Math.pow(state.gamma, i);
      last = ret;
      const h = Math.max(0.02, ret * 1.5);
      bars[i].scale.y = h;
      bars[i].position.y = 2.2 + h / 2;
      bars[i].material.color.set(C.green).lerp(new THREE.Color(C.paperLo), 1 - ret);
    });
    controls.text('ret', `${(last * 100).toFixed(1)}%`);
    controls.text('len', `${TOKENS.length} 步`);
  }

  /* ---------------- 控件 ---------------- */
  controls.range('gamma', {
    label: '每步保留 γ',
    min: 0.3,
    max: 0.98,
    step: 0.01,
    value: state.gamma,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.gamma = v;
      updateBars();
    },
  });
  controls.readout('ret', { label: '首词保留' });
  controls.readout('len', { label: '时间步' });

  controls.button({
    label: '长句试试',
    onClick: () => {
      state.gamma = Math.max(0.3, state.gamma - 0.12);
      controls.set('gamma', state.gamma.toFixed(2));
      updateBars();
    },
  });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '隐藏状态 h_t（每步被覆盖）' },
    { color: '#3d7a52', dot: true, label: '首词信息在 h_t 中的残留' },
    { color: '#bf4327', dash: true, label: '定长瓶颈：全部压进一个向量' },
  ]);

  updateBars();

  const off = stage.onFrame((dt, t) => {
    // 一个脉冲沿链传递，示意「串行、必须等上一步」
    const k = (t * 1.1) % TOKENS.length;
    nodes.forEach((n, i) => {
      const near = Math.max(0, 1 - Math.abs(i - k));
      n.scale.setScalar(0.9 + near * 0.45);
    });
    ctxGroup.scale.setScalar(1 + Math.sin(t * 2) * 0.02);
  });

  return () => off();
}

export const meta = { id: 'rnn', label: 'RNN' };
