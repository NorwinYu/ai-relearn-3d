import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const STAGES = [
  { t: '采集', x: -2.3, y: 1.2 },
  { t: '归因', x: 0, y: 2.0 },
  { t: '标注', x: 2.3, y: 1.2 },
  { t: '训练', x: 1.5, y: -0.9 },
  { t: '评估', x: -1.5, y: -0.9 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { n: 30, auto: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    STAGES.forEach((s, i) => {
      const nxt = STAGES[(i + 1) % STAGES.length];
      group.add(sketchCurve(
        [new THREE.Vector3(s.x, s.y, 0), new THREE.Vector3(nxt.x, nxt.y, 0)],
        { color: C.blue, radius: 0.006, opacity: 0.35 },
      ));
      const g = new THREE.Group();
      g.position.set(s.x, s.y, 0);
      g.add(paperCard(1.25, 0.55, { color: i === 2 ? 0xf6e6b8 : C.paper }));
      const lb = makeLabel(s.t, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '10px';
      g.add(lb);
      group.add(g);
    });

    const eff = state.auto ? 1.3 : 1.0;
    const score = 55 + 35 * (1 - Math.exp(-(state.n * eff) / 25));
    const cost = state.n * (state.auto ? 0.3 : 0.6);
    const prev = 55 + 35 * (1 - Math.exp(-((state.n - 5) * eff) / 25));
    const marginal = (score - prev) / 5;

    const bars = [
      { label: '评测分', v: score, max: 100, fmt: score.toFixed(1) },
      { label: '标注成本', v: cost, max: 80, fmt: `$${cost.toFixed(1)}` },
      { label: '边际收益', v: marginal * 20, max: 6, fmt: marginal.toFixed(2) },
    ];
    bars.forEach((b, i) => {
      const y = 0.35 - i * 0.42;
      const lb = makeLabel(b.label, { className: 'year', position: new THREE.Vector3(-2.7, y, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      group.add(lb);
      const track = paperCard(3.6, 0.16, { color: 0xefe7d4 });
      track.position.set(0.4, y, 0);
      group.add(track);
      const w = Math.max(0.02, (b.v / b.max) * 3.6);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), new THREE.MeshBasicMaterial({ color: i === 2 ? C.red : C.green }));
      fill.position.set(-1.4 + w / 2, y, 0.03);
      group.add(fill);
      const val = makeLabel(b.fmt, { className: 'year', position: new THREE.Vector3(2.55, y, 0.04) });
      val.userData.el.style.fontSize = '8.5px';
      group.add(val);
    });

    note.userData.el.textContent = state.auto
      ? `自动筛选把标注效率提到 1.3×：${state.n} 条样本 → 分数 ${score.toFixed(1)}，边际收益 ${marginal.toFixed(2)} 分/条`
      : `纯人工标注：${state.n} 条样本 → 分数 ${score.toFixed(1)}，边际收益 ${marginal.toFixed(2)} 分/条`;
    controls.text('score', score.toFixed(1));
    controls.text('cost', `$${cost.toFixed(1)}`);
    controls.text('marg', marginal.toFixed(2));
  }

  controls.range('n', { label: '标注量', min: 0, max: 100, step: 5, value: 30, fmt: (v) => `${v} 条`, onInput: (v) => { state.n = v; draw(); } });
  controls.toggle('auto', { label: '自动筛选', value: true, onChange: (v) => { state.auto = v; draw(); } });
  controls.readout('score', { label: '评测分' });
  controls.readout('cost', { label: '成本' });
  controls.readout('marg', { label: '边际收益' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '评测分 / 成本' },
    { color: '#bf4327', dot: true, label: '边际收益（会递减）' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'flywheel', label: 'Data flywheel' };
