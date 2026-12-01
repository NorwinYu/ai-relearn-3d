import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.4), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { n: 200, p1: 0.72, p2: 0.75 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const { n, p1, p2 } = state;
    const half = (p) => 1.96 * Math.sqrt((p * (1 - p)) / n);
    const se = Math.sqrt((p1 * (1 - p1)) / n + (p2 * (1 - p2)) / n);
    const sig = Math.abs(p2 - p1) > 1.96 * se;

    [[1.3, '模型 A', p1, C.blue], [0.45, '模型 B', p2, C.green]].forEach(([y, name, p, color]) => {
      const lb = makeLabel(name, { position: new THREE.Vector3(-3.0, y + 0.22, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      group.add(lb);
      const track = paperCard(5.2, 0.24, { color: 0xefe7d4 });
      track.position.set(0.2, y, 0);
      group.add(track);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(5.2 * p, 0.18), new THREE.MeshBasicMaterial({ color }));
      fill.position.set(-2.4 + (5.2 * p) / 2, y, 0.03);
      group.add(fill);
      const h = half(p);
      const x1 = -2.4 + 5.2 * (p - h);
      const x2 = -2.4 + 5.2 * (p + h);
      group.add(sketchCurve([new THREE.Vector3(x1, y - 0.18, 0.04), new THREE.Vector3(x1, y + 0.18, 0.04)], { color: C.red, radius: 0.005, opacity: 0.8 }));
      group.add(sketchCurve([new THREE.Vector3(x2, y - 0.18, 0.04), new THREE.Vector3(x2, y + 0.18, 0.04)], { color: C.red, radius: 0.005, opacity: 0.8 }));
      group.add(sketchCurve([new THREE.Vector3(x1, y, 0.04), new THREE.Vector3(x2, y, 0.04)], { color: C.red, radius: 0.004, opacity: 0.6 }));
      const val = makeLabel(`${(p * 100).toFixed(0)}% ±${(h * 100).toFixed(1)}`, { className: 'year', position: new THREE.Vector3(2.9, y, 0.04) });
      val.userData.el.style.fontSize = '8.5px';
      group.add(val);
    });

    const vg = new THREE.Group();
    vg.position.set(0.2, -0.6, 0);
    vg.add(paperCard(4.4, 0.55, { color: sig ? 0xe9f0e4 : 0xf6e6b8 }));
    vg.add(makeLabel(sig ? `显著：差 ${((p2 - p1) * 100).toFixed(1)} 点，超出噪声` : `不显著：差 ${((p2 - p1) * 100).toFixed(1)} 点，落在区间内`, { position: new THREE.Vector3(0, 0, 0.04) }));
    group.add(vg);

    note.userData.el.textContent = `每组 n=${n}，95% 置信区间 ±${(half(p1) * 100).toFixed(1)} 点；样本越小，区间越宽，越难判断“真差”`;
    controls.text('ci', `±${(half(p1) * 100).toFixed(1)}`);
    controls.text('diff', `${((p2 - p1) * 100).toFixed(1)}`);
    controls.text('sig', sig ? '显著' : '不显著');
  }

  controls.range('n', { label: '每组样本', min: 50, max: 5000, step: 50, value: 200, fmt: (v) => `${v}`, onInput: (v) => { state.n = v; draw(); } });
  controls.range('p1', { label: 'A 分', min: 0.5, max: 0.95, step: 0.01, value: 0.72, fmt: (v) => `${(v * 100).toFixed(0)}%`, onInput: (v) => { state.p1 = v; draw(); } });
  controls.range('p2', { label: 'B 分', min: 0.5, max: 0.95, step: 0.01, value: 0.75, fmt: (v) => `${(v * 100).toFixed(0)}%`, onInput: (v) => { state.p2 = v; draw(); } });
  controls.readout('ci', { label: 'CI 半宽' });
  controls.readout('diff', { label: '差值' });
  controls.readout('sig', { label: '显著性' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '模型 A' },
    { color: '#3d7a52', dot: true, label: '模型 B' },
    { color: '#bf4327', dot: true, label: '95% 置信区间' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'evalstats', label: 'Eval statistics' };
