import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ROLES = [
  { t: '正方', s: '给方案', x: -2.5, c: 0xdfe7f1 },
  { t: '反方', s: '找漏洞', x: 0, c: 0xf3d3c9 },
  { t: '裁判', s: '按 rubric 裁决', x: 2.5, c: 0xf6e6b8 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.6), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { rounds: 2, judge: true };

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

    ROLES.forEach((r) => {
      const g = new THREE.Group();
      g.position.set(r.x, 1.7, 0);
      const active = r.t !== '裁判' || state.judge;
      g.add(paperCard(1.6, 0.62, { color: active ? r.c : 0xefe9da }));
      const t = makeLabel(r.t, { position: new THREE.Vector3(0, 0.12, 0.04) });
      t.userData.el.style.fontSize = '11px';
      g.add(t);
      const s = makeLabel(r.s, { className: 'year', position: new THREE.Vector3(0, -0.14, 0.04) });
      s.userData.el.style.fontSize = '8px';
      g.add(s);
      group.add(g);
    });

    const gap = 0.8 * Math.pow(0.55, state.rounds);
    const pro = 0.5 + gap / 2;
    const con = 0.5 - gap / 2;
    [[1.0, '正方置信', pro, C.blue], [0.5, '反方置信', con, C.red]].forEach(([y, name, v, color]) => {
      const lb = makeLabel(name, { className: 'year', position: new THREE.Vector3(-2.7, y, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      group.add(lb);
      const track = paperCard(3.8, 0.18, { color: 0xefe7d4 });
      track.position.set(0.7, y, 0);
      group.add(track);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(3.8 * v, 0.13), new THREE.MeshBasicMaterial({ color }));
      fill.position.set(-1.2 + (3.8 * v) / 2, y, 0.03);
      group.add(fill);
      const val = makeLabel(`${(v * 100).toFixed(0)}%`, { className: 'year', position: new THREE.Vector3(2.9, y, 0.04) });
      val.userData.el.style.fontSize = '8.5px';
      group.add(val);
    });

    const verdict = !state.judge
      ? '没有裁判：两方各说各话，收不了口'
      : gap < 0.15
        ? '裁判裁决：采纳正方，反方的风险点记为待办'
        : `裁判暂不裁决：分歧 ${gap.toFixed(2)}，再辩一轮`;
    const vg = new THREE.Group();
    vg.position.set(0.5, -0.55, 0);
    vg.add(paperCard(4.6, 0.6, { color: state.judge && gap < 0.15 ? 0xe9f0e4 : 0xf6e6b8 }));
    const vl = makeLabel(verdict, { position: new THREE.Vector3(0, 0, 0.04) });
    vl.userData.el.style.fontSize = '9px';
    vg.add(vl);
    group.add(vg);

    note.userData.el.textContent = `第 ${state.rounds} 轮：分歧 ${gap.toFixed(2)}；${state.judge ? '裁判按正确性/成本/风险打分' : '无裁判，容易互相附和或无限争论'}；成本约 ${(1 + state.rounds * 2)}× 单 agent`;
    controls.text('gap', gap.toFixed(2));
    controls.text('rounds', `${state.rounds}`);
    controls.text('verdict', state.judge && gap < 0.15 ? '已裁决' : '未裁决');
  }

  controls.range('rounds', { label: '辩论轮数', min: 1, max: 3, step: 1, value: 2, fmt: (v) => `${v} 轮`, onInput: (v) => { state.rounds = v; draw(); } });
  controls.toggle('judge', { label: '启用裁判', value: true, onChange: (v) => { state.judge = v; draw(); } });
  controls.readout('gap', { label: '分歧度' });
  controls.readout('rounds', { label: '轮数' });
  controls.readout('verdict', { label: '状态' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '正方' },
    { color: '#bf4327', dot: true, label: '反方' },
    { color: '#f6e6b8', dot: true, label: '裁判' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'debate', label: 'Debate' };
