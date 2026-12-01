import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const X0 = -3.0;
const X1 = 3.0;
const Y0 = -1.3;
const Y1 = 1.8;
const R0 = 0.2;
const R1 = 1.8;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.2), new THREE.Vector3(0, 0.3, 0));
  const root = stage.root;
  const state = { eps: 0.2 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.75, 0) });
  root.add(note);

  const xOf = (r) => X0 + ((r - R0) / (R1 - R0)) * (X1 - X0);
  const yOf = (v) => Y0 + ((v - 0) / 2.0) * (Y1 - Y0);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    // 坐标轴
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X1, Y0, 0)], { color: C.ink, radius: 0.006, opacity: 0.5 }));
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X0, Y1, 0)], { color: C.ink, radius: 0.006, opacity: 0.5 }));
    group.add(makeLabel('概率比 r', { className: 'year', position: new THREE.Vector3(X1 - 0.5, Y0 - 0.25, 0) }));
    group.add(makeLabel('目标', { className: 'year', position: new THREE.Vector3(X0 - 0.3, Y1 - 0.1, 0) }));

    [0.6, 1.0, 1.4].forEach((r) => {
      group.add(sketchCurve([new THREE.Vector3(xOf(r), Y0, 0), new THREE.Vector3(xOf(r), Y0 + 0.08, 0)], { color: C.ink, radius: 0.005, opacity: 0.4 }));
      group.add(makeLabel(`${r.toFixed(1)}`, { className: 'year', position: new THREE.Vector3(xOf(r), Y0 - 0.22, 0) }));
    });

    // clip 区间
    const lo = 1 - state.eps;
    const hi = 1 + state.eps;
    group.add(sketchCurve([new THREE.Vector3(xOf(lo), Y0, 0), new THREE.Vector3(xOf(lo), Y1, 0)], { color: C.red, radius: 0.006, opacity: 0.5, dashed: true }));
    group.add(sketchCurve([new THREE.Vector3(xOf(hi), Y0, 0), new THREE.Vector3(xOf(hi), Y1, 0)], { color: C.red, radius: 0.006, opacity: 0.5, dashed: true }));
    group.add(makeLabel(`1−ε`, { className: 'year', position: new THREE.Vector3(xOf(lo), Y1, 0) }));
    group.add(makeLabel(`1+ε`, { className: 'year', position: new THREE.Vector3(xOf(hi), Y1, 0) }));

    // A > 0：r 被压到 1+ε
    const pos = [];
    const neg = [];
    for (let i = 0; i <= 60; i++) {
      const r = R0 + ((R1 - R0) * i) / 60;
      const yp = Math.min(r, hi);
      const yn = Math.max(-r, -(1 - state.eps)) * 0.9;
      pos.push(new THREE.Vector3(xOf(r), yOf(yp), 0.01));
      neg.push(new THREE.Vector3(xOf(r), yOf(1.8 + yn), 0.01));
    }
    group.add(sketchCurve(pos, { color: C.red, radius: 0.012, opacity: 0.9 }));
    group.add(sketchCurve(neg, { color: C.blue, radius: 0.012, opacity: 0.9 }));
    group.add(makeLabel('A > 0', { className: 'year', position: new THREE.Vector3(X1 - 0.5, yOf(1.35), 0) }));
    group.add(makeLabel('A < 0', { className: 'year', position: new THREE.Vector3(X1 - 0.5, yOf(1.0), 0) }));

    note.userData.el.textContent = `ε=${state.eps.toFixed(2)}：r 超出 [${lo.toFixed(2)}, ${hi.toFixed(2)}] 后梯度为 0，策略不会被一步带太远；ε 越大越激进`;
    controls.text('range', `${lo.toFixed(2)} – ${hi.toFixed(2)}`);
  }

  controls.range('eps', {
    label: 'clip ε',
    min: 0.05, max: 0.45, step: 0.05, value: state.eps,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => { state.eps = v; draw(); },
  });
  controls.readout('range', { label: '信任域' });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: 'A > 0：超过 1+ε 后目标变平' },
    { color: '#2f5b8f', dot: true, label: 'A < 0：低于 1−ε 后目标变平' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'rlalgo', label: 'PPO / GRPO' };
