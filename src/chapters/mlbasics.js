import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const X0 = -3.0, X1 = 3.0, Y0 = -1.3, Y1 = 1.9, YMAX = 2.4;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.2), new THREE.Vector3(0, 0.35, 0));
  const root = stage.root;
  const state = { x: 0.45 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.75, 0) });
  root.add(note);

  const xOf = (x) => X0 + x * (X1 - X0);
  const yOf = (v) => Y0 + (v / YMAX) * (Y1 - Y0);

  function curves() {
    const bias = [], vari = [], total = [];
    for (let i = 0; i <= 60; i++) {
      const x = i / 60;
      const b = 0.15 + 1.5 * Math.pow(1 - x, 1.7);
      const v = 1.7 * Math.pow(x, 2.2);
      bias.push([x, b]);
      vari.push([x, v]);
      total.push([x, b + v + 0.12]);
    }
    return { bias, vari, total };
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X1, Y0, 0)], { color: C.ink, radius: 0.006, opacity: 0.5 }));
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X0, Y1, 0)], { color: C.ink, radius: 0.006, opacity: 0.5 }));
    group.add(makeLabel('模型复杂度 →', { className: 'year', position: new THREE.Vector3(X1 - 0.9, Y0 - 0.3, 0) }));
    group.add(makeLabel('误差', { className: 'year', position: new THREE.Vector3(X0 - 0.12, Y1 - 0.1, 0) }));

    const { bias, vari, total } = curves();
    const toPts = (arr) => arr.map(([x, v]) => new THREE.Vector3(xOf(x), yOf(v), 0.01));
    group.add(sketchCurve(toPts(bias), { color: C.blue, radius: 0.012, opacity: 0.9 }));
    group.add(sketchCurve(toPts(vari), { color: C.green, radius: 0.012, opacity: 0.9 }));
    group.add(sketchCurve(toPts(total), { color: C.red, radius: 0.014, opacity: 0.95 }));

    // 最优点
    const best = total.reduce((a, b) => (b[1] < a[1] ? b : a));
    group.add(makeLabel('最优', { className: 'year', position: new THREE.Vector3(xOf(best[0]), yOf(best[1]) - 0.22, 0) }));

    const x = state.x;
    const b = 0.15 + 1.5 * Math.pow(1 - x, 1.7);
    const v = 1.7 * Math.pow(x, 2.2);
    const t = b + v + 0.12;

    group.add(sketchCurve([new THREE.Vector3(xOf(x), Y0, 0), new THREE.Vector3(xOf(x), Y1 - 0.1, 0)], { color: C.ink, radius: 0.005, opacity: 0.35, dashed: true }));
    [[b, C.blue], [v, C.green], [t, C.red]].forEach(([val, col]) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: col }));
      m.position.set(xOf(x), yOf(val), 0.02);
      group.add(m);
    });

    note.userData.el.textContent = x < 0.25
      ? `复杂度 ${(x * 100).toFixed(0)}%：偏差 ${b.toFixed(2)} 占主导——欠拟合，加特征/加容量`
      : x > 0.72
        ? `复杂度 ${(x * 100).toFixed(0)}%：方差 ${v.toFixed(2)} 占主导——过拟合，加正则/早停/更多数据`
        : `复杂度 ${(x * 100).toFixed(0)}%：偏差 ${b.toFixed(2)} + 方差 ${v.toFixed(2)}，接近最优点`;
    controls.text('bias', b.toFixed(2));
    controls.text('var', v.toFixed(2));
    controls.text('err', t.toFixed(2));
  }

  controls.range('x', {
    label: '模型复杂度',
    min: 0, max: 1, step: 0.01, value: state.x,
    fmt: (v) => `${(v * 100).toFixed(0)}%`,
    onInput: (v) => { state.x = v; draw(); },
  });
  controls.readout('bias', { label: '偏差²' });
  controls.readout('var', { label: '方差' });
  controls.readout('err', { label: '总误差' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '偏差²：越复杂越低' },
    { color: '#3d7a52', dot: true, label: '方差：越复杂越高' },
    { color: '#bf4327', dot: true, label: '总误差 = 偏差² + 方差 + 噪声' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'mlbasics', label: 'Bias-variance' };
