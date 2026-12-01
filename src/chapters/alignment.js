import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const NODES = [
  { key: 'pref', label: '偏好数据', sub: 'A / B 两个回答', a: 90, color: C.blue },
  { key: 'rm', label: '奖励模型', sub: '给回答打分', a: 0, color: C.green },
  { key: 'update', label: '策略更新', sub: 'PPO / DPO', a: -90, color: C.red },
  { key: 'policy', label: '新策略', sub: '回到对话', a: 180, color: C.violet },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 2.0, 8.6), new THREE.Vector3(0, 0.9, 0));

  const root = stage.root;
  const state = { beta: 0.12, t: 0 };

  const R = 1.9;
  const CY = 1.0;

  const pos = NODES.map((n) => {
    const a = (n.a * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(a) * R, CY + Math.sin(a) * R, 0);
  });

  const ring = [];
  for (let k = 0; k <= 80; k++) {
    const a = (k / 80) * Math.PI * 2;
    ring.push(new THREE.Vector3(Math.cos(a) * R, CY + Math.sin(a) * R, -0.05));
  }
  root.add(sketchCurve(ring, { color: C.ink, radius: 0.008, opacity: 0.18, segments: 100 }));

  /* 节点 */
  const nodes = NODES.map((n, i) => {
    const g = new THREE.Group();
    g.position.copy(pos[i]);
    g.add(paperCard(1.15, 0.62, { color: C.paper }));
    const lab = makeLabel(n.label, { position: new THREE.Vector3(0, 0.1, 0.05) });
    lab.userData.el.style.fontSize = '13px';
    g.add(lab);
    const sub = makeLabel(n.sub, { position: new THREE.Vector3(0, -0.16, 0.05) });
    sub.userData.el.style.fontSize = '10px';
    sub.userData.el.style.color = 'var(--ink-faint)';
    g.add(sub);
    root.add(g);
    return g;
  });

  /* 顺时针箭头 */
  for (let i = 0; i < NODES.length; i++) {
    const a0 = (NODES[i].a * Math.PI) / 180;
    const a1 = (NODES[(i + 1) % NODES.length].a * Math.PI) / 180;
    let d = a1 - a0;
    while (d > 0) d -= Math.PI * 2;
    const steps = 16;
    const pts = [];
    for (let k = 0; k <= steps; k++) {
      const a = a0 + (d * k) / steps;
      pts.push(new THREE.Vector3(Math.cos(a) * R, CY + Math.sin(a) * R, 0.01));
    }
    root.add(sketchCurve(pts, { color: C.ink, radius: 0.011, opacity: 0.45 }));
    const tip = pts[steps];
    const prev = pts[steps - 3];
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.18, 8),
      new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.55 }),
    );
    cone.position.copy(tip);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(prev).normalize());
    root.add(cone);
  }

  /* 参考策略 + 当前策略 */
  const refRing = [];
  for (let k = 0; k <= 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    refRing.push(new THREE.Vector3(Math.cos(a) * 0.55, CY + Math.sin(a) * 0.55, 0.02));
  }
  root.add(sketchCurve(refRing, { color: C.ink, radius: 0.006, opacity: 0.3, dashed: true, dashScale: 0.6 }));
  root.add(makeLabel('SFT 参考策略', { className: 'year', position: new THREE.Vector3(0, CY - 0.85, 0) }));

  const drift = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshLambertMaterial({ color: C.violet }));
  drift.position.set(0.55, CY, 0.03);
  root.add(drift);
  drift.add(makeLabel('当前策略', { className: 'note', position: new THREE.Vector3(0, 0.34, 0) }));

  const warn = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(warn);

  function update() {
    const driftR = 0.55 + (0.5 - state.beta) * 2.2;
    drift.position.x = Math.min(1.15, Math.max(0.3, driftR));
    const hacking = state.beta < 0.05;
    warn.userData.el.textContent = hacking
      ? 'β 太小：策略会去钻奖励模型的空子（reward hacking）'
      : state.beta > 0.3
        ? 'β 大：稳稳贴着参考策略，但学得慢'
        : 'β 适中：既能提高奖励，又不至于跑偏';
    controls.text('beta', state.beta.toFixed(2));
    controls.text('state', hacking ? '危险' : state.beta > 0.3 ? '保守' : '平衡');
    controls.set('beta', state.beta);
  }

  controls.range('beta', {
    label: 'KL 约束 β',
    min: 0.01,
    max: 0.5,
    step: 0.01,
    value: state.beta,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.beta = v;
      update();
    },
  });
  controls.readout('beta', { label: 'β' });
  controls.readout('state', { label: '状态' });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: '当前策略（离参考越远越危险）' },
    { color: '#2b2723', label: '偏好 → 奖励 → 更新 的循环' },
    { color: '#bf4327', dash: true, label: 'β 控制允许偏离多远' },
  ]);

  update();

  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: C.red }));
  root.add(packet);

  const off = stage.onFrame((dt) => {
    state.t += dt;
    const a = (state.t * 0.9) % (Math.PI * 2);
    packet.position.set(Math.cos(a + Math.PI / 2) * R, CY + Math.sin(a + Math.PI / 2) * R, 0.05);
  });

  return () => off();
}

export const meta = { id: 'alignment', label: 'RLHF' };
