import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const DIMS = [
  { id: 'decision', label: '决策过程', w: 0.3 },
  { id: 'metric', label: '量化指标', w: 0.3 },
  { id: 'retro', label: '失败复盘', w: 0.2 },
  { id: 'choice', label: '选型取舍', w: 0.2 },
];

const PRESETS = {
  a: { decision: 2, metric: 2, retro: 1, choice: 3 },
  b: { decision: 9, metric: 8, retro: 8, choice: 9 },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.4), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { decision: 9, metric: 8, retro: 8, choice: 9 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function total() {
    return DIMS.reduce((s, d) => s + state[d.id] * d.w, 0);
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    DIMS.forEach((d, i) => {
      const y = 1.35 - i * 0.55;
      const lb = makeLabel(d.label, { className: 'year', position: new THREE.Vector3(-2.7, y, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      group.add(lb);
      const track = paperCard(3.8, 0.2, { color: 0xefe7d4 });
      track.position.set(0.5, y, 0);
      group.add(track);
      const v = state[d.id] / 10;
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(3.8 * v, 0.15), new THREE.MeshBasicMaterial({ color: v > 0.7 ? C.green : v > 0.4 ? C.yellow : C.red }));
      fill.position.set(-1.4 + (3.8 * v) / 2, y, 0.03);
      group.add(fill);
      const val = makeLabel(`${state[d.id]}`, { className: 'year', position: new THREE.Vector3(2.6, y, 0.04) });
      val.userData.el.style.fontSize = '9px';
      group.add(val);
    });

    const t = total();
    const verdict = t >= 8 ? '通过' : t >= 6 ? '待定' : '淘汰';
    const g = new THREE.Group();
    g.position.set(0.5, -1.15, 0);
    g.add(paperCard(3.2, 0.55, { color: t >= 8 ? 0xe9f0e4 : t >= 6 ? 0xf6e6b8 : 0xf3d3c9 }));
    const vl = makeLabel(`总分 ${t.toFixed(1)} · ${verdict}`, { position: new THREE.Vector3(0, 0, 0.04) });
    vl.userData.el.style.fontSize = '11px';
    g.add(vl);
    group.add(g);

    note.userData.el.textContent = t >= 8
      ? '有决策、有数字、有失败复盘：面试官能复述你做过什么'
      : t >= 6
        ? '有内容但缺量化或复盘：把"效果不错"换成前后对比数字'
        : '全是名词：没有约束、没有取舍、没有衡量';
    controls.text('total', t.toFixed(1));
    controls.text('verdict', verdict);
  }

  DIMS.forEach((d) => {
    controls.range(d.id, {
      label: d.label, min: 0, max: 10, step: 1, value: state[d.id],
      fmt: (v) => `${v}`,
      onInput: (v) => { state[d.id] = v; draw(); },
    });
  });
  controls.seg('preset', {
    label: '预设',
    options: [{ v: 'a', label: '报菜名' }, { v: 'b', label: '讲决策' }],
    value: 'b',
    onChange: (v) => { Object.assign(state, PRESETS[v]); DIMS.forEach((d) => controls.set(d.id, state[d.id])); draw(); },
  });
  controls.readout('total', { label: '总分' });
  controls.readout('verdict', { label: '判定' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '≥8 通过' },
    { color: '#f0cf68', dot: true, label: '6–8 待定' },
    { color: '#bf4327', dot: true, label: '<6 淘汰' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'interview', label: 'Interview' };
