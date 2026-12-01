import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ACTIONS = [
  { t: '查询订单', amount: 0, irrev: 0.1, conf: 0.95 },
  { t: '发优惠券 ¥50', amount: 50, irrev: 0.3, conf: 0.8 },
  { t: '退款 ¥2,000', amount: 2000, irrev: 0.8, conf: 0.7 },
  { t: '删除账号', amount: 0, irrev: 1, conf: 0.9 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.6), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { amount: 2000, irrev: 0.8, conf: 0.7, thr: 0.6 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);

  const risk = (a = state.amount, ir = state.irrev, c = state.conf) =>
    Math.min(1, 0.5 * (a / 50000) + 0.3 * ir + 0.2 * (1 - c));

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const r = risk();

    // 风险条
    const track = paperCard(5.4, 0.38, { color: 0xefe7d4 });
    track.position.set(0.2, 1.3, 0);
    group.add(track);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(5.4 * r, 0.3), new THREE.MeshBasicMaterial({ color: r > state.thr ? C.red : C.green }));
    fill.position.set(-2.5 + (5.4 * r) / 2, 1.3, 0.03);
    group.add(fill);
    const tx = -2.5 + 5.4 * state.thr;
    group.add(sketchCurve([new THREE.Vector3(tx, 1.05, 0), new THREE.Vector3(tx, 1.55, 0)], { color: C.ink, radius: 0.007, opacity: 0.7 }));
    group.add(makeLabel(`阈值 ${state.thr.toFixed(2)}`, { className: 'year', position: new THREE.Vector3(tx, 1.7, 0) }));
    group.add(makeLabel(`风险 ${r.toFixed(2)}`, { className: 'year', position: new THREE.Vector3(2.6, 0.95, 0) }));

    const verdict = r > state.thr;
    const vg = new THREE.Group();
    vg.position.set(0.2, 0.35, 0);
    vg.add(paperCard(2.4, 0.6, { color: verdict ? 0xf3d3c9 : 0xe9f0e4 }));
    const vl = makeLabel(verdict ? '转人工审批' : '自动执行 + 审计', { position: new THREE.Vector3(0, 0, 0.04) });
    vl.userData.el.style.fontSize = '11px';
    vg.add(vl);
    group.add(vg);

    ACTIONS.forEach((a, i) => {
      const rr = risk(a.amount, a.irrev, a.conf);
      const need = rr > state.thr;
      const g = new THREE.Group();
      g.position.set(0.2, -0.55 - i * 0.42, 0);
      g.add(paperCard(4.6, 0.34, { color: need ? 0xf6e0da : C.paper }));
      const lb = makeLabel(`${a.t} · 风险 ${rr.toFixed(2)} · ${need ? '审批' : '自动'}`, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      g.add(lb);
      group.add(g);
    });

    const approvals = ACTIONS.filter((a) => risk(a.amount, a.irrev, a.conf) > state.thr).length;
    note.userData.el.textContent = `风险 = 0.5×金额 + 0.3×不可逆 + 0.2×(1−置信度)；阈值 ${state.thr.toFixed(2)} 时 ${approvals}/4 需审批`;
    controls.text('risk', r.toFixed(2));
    controls.text('rate', `${approvals}/4`);
  }

  controls.range('amount', { label: '金额', min: 0, max: 50000, step: 100, value: 2000, fmt: (v) => `¥${v}`, onInput: (v) => { state.amount = v; draw(); } });
  controls.range('irrev', { label: '不可逆', min: 0, max: 1, step: 0.05, value: 0.8, fmt: (v) => v.toFixed(2), onInput: (v) => { state.irrev = v; draw(); } });
  controls.range('conf', { label: '置信度', min: 0, max: 1, step: 0.05, value: 0.7, fmt: (v) => v.toFixed(2), onInput: (v) => { state.conf = v; draw(); } });
  controls.range('thr', { label: '审批阈值', min: 0.2, max: 0.9, step: 0.05, value: 0.6, fmt: (v) => v.toFixed(2), onInput: (v) => { state.thr = v; draw(); } });

  controls.readout('risk', { label: '当前风险' });
  controls.readout('rate', { label: '审批比例' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '低于阈值：自动 + 审计' },
    { color: '#bf4327', dot: true, label: '高于阈值：转人工' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'hitl', label: 'Human-in-the-loop' };
