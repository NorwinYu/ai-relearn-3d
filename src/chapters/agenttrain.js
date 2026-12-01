import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const G = 8;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.4), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { epoch: 0, rlvr: true, g: 8 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function passRate() {
    return Math.min(0.92, 0.28 + state.epoch * 0.08);
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const p = passRate();
    const samples = Array.from({ length: G }, (_, i) => {
      const h = Math.abs((Math.sin(i * 12.9898 + state.epoch * 7.1) * 43758.5453) % 1);
      return h < p;
    }).slice(0, state.g);
    const pass = samples.filter(Boolean).length;

    // 采样卡片
    samples.forEach((ok, i) => {
      const g = new THREE.Group();
      g.position.set(-2.7 + i * 0.72, 1.5, 0);
      g.add(paperCard(0.6, 0.6, { color: ok ? 0xe9f0e4 : 0xf3d3c9 }));
      const lb = makeLabel(ok ? '✓' : '✗', { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '12px';
      g.add(lb);
      group.add(g);
    });
    group.add(makeLabel(`每题采样 ${state.g} 条轨迹`, { className: 'year', position: new THREE.Vector3(-2.4, 2.0, 0) }));

    const prm = new THREE.Group();
    prm.position.set(0.9, 0.6, 0);
    prm.add(paperCard(2.2, 0.8, { color: 0xe8dff0 }));
    prm.add(makeLabel(state.rlvr ? '奖励：验证器（RLVR）' : '奖励：PRM 步级打分', { position: new THREE.Vector3(0, 0.12, 0.04) }));
    const sub = makeLabel(state.rlvr ? '单测 / 规则判对错' : '每步打分，定位错在哪', { className: 'year', position: new THREE.Vector3(0, -0.15, 0.04) });
    sub.userData.el.style.fontSize = '8px';
    prm.add(sub);
    group.add(prm);

    const bars = [
      { label: 'pass@1', v: p, fmt: `${(p * 100).toFixed(0)}%` },
      { label: `pass@${state.g}`, v: 1 - Math.pow(1 - p, state.g), fmt: `${((1 - Math.pow(1 - p, state.g)) * 100).toFixed(0)}%` },
      { label: '本轮通过', v: pass / state.g, fmt: `${pass}/${state.g}` },
    ];
    bars.forEach((b, i) => {
      const y = -0.2 - i * 0.42;
      const lb = makeLabel(b.label, { className: 'year', position: new THREE.Vector3(-2.7, y, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      group.add(lb);
      const track = paperCard(3.6, 0.16, { color: 0xefe7d4 });
      track.position.set(0.4, y, 0);
      group.add(track);
      const w = Math.max(0.02, b.v * 3.6);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), new THREE.MeshBasicMaterial({ color: i === 1 ? C.green : C.blue }));
      fill.position.set(-1.4 + w / 2, y, 0.03);
      group.add(fill);
      const val = makeLabel(b.fmt, { className: 'year', position: new THREE.Vector3(2.5, y, 0.04) });
      val.userData.el.style.fontSize = '8.5px';
      group.add(val);
    });

    note.userData.el.textContent = `第 ${state.epoch} 轮：pass@1 ${(p * 100).toFixed(0)}%，采 ${state.g} 条中 ${pass} 条通过；${state.rlvr ? 'RLVR 用单测/规则当奖励' : 'PRM 要给每一步打标签，成本更高'}`;
    controls.text('p1', `${(p * 100).toFixed(0)}%`);
    controls.text('pg', `${((1 - Math.pow(1 - p, state.g)) * 100).toFixed(0)}%`);
    controls.text('pass', `${pass}/${state.g}`);
    controls.set('rlvr', state.rlvr);
  }

  controls.button({ label: '训练一轮', solid: true, onClick: () => { state.epoch += 1; draw(); } });
  controls.button({ label: '重置', onClick: () => { state.epoch = 0; draw(); } });
  controls.range('g', { label: '采样条数', min: 1, max: 8, step: 1, value: 8, fmt: (v) => `${v}`, onInput: (v) => { state.g = v; draw(); } });
  controls.toggle('rlvr', { label: 'RLVR', value: true, onChange: (v) => { state.rlvr = v; draw(); } });
  controls.readout('p1', { label: 'pass@1' });
  controls.readout('pg', { label: 'pass@G' });
  controls.readout('pass', { label: '本轮' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '通过的轨迹' },
    { color: '#bf4327', dot: true, label: '失败的轨迹' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'agenttrain', label: 'Agent training' };
