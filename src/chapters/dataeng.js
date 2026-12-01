import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const STEPS = ['原始语料', '去重', '质量过滤', '配比', '训练集'];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { raw: 10, dedup: 25, filter: 30, synth: false };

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
    const kept = state.raw * (1 - state.dedup / 100) * (1 - state.filter / 100);
    const final = kept * (state.synth ? 1.05 : 1);

    STEPS.forEach((s, i) => {
      const x = -2.75 + i * 1.38;
      const g = new THREE.Group();
      g.position.set(x, 1.7, 0);
      g.add(paperCard(1.2, 0.5, { color: i === 2 ? 0xf6e6b8 : C.paper }));
      const lb = makeLabel(s, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      g.add(lb);
      group.add(g);
    });

    const track = paperCard(5.6, 0.4, { color: 0xefe7d4 });
    track.position.set(0, 0.8, 0);
    group.add(track);
    const wKept = 5.6 * (final / 10);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.05, wKept), 0.34), new THREE.MeshBasicMaterial({ color: C.green }));
    fill.position.set(-2.8 + wKept / 2, 0.8, 0.03);
    group.add(fill);
    const dropped = new THREE.Mesh(new THREE.PlaneGeometry(5.6 - wKept, 0.34), new THREE.MeshBasicMaterial({ color: 0xf3d3c9 }));
    dropped.position.set(-2.8 + wKept + (5.6 - wKept) / 2, 0.8, 0.02);
    group.add(dropped);
    group.add(makeLabel(`保留 ${final.toFixed(1)}T`, { className: 'year', position: new THREE.Vector3(-2.4, 1.05, 0) }));
    group.add(makeLabel(`丢弃 ${(state.raw - final).toFixed(1)}T`, { className: 'year', position: new THREE.Vector3(1.4, 1.05, 0) }));

    note.userData.el.textContent = `${state.raw}T 原始 → 去重 ${state.dedup}% → 过滤 ${state.filter}% → ${final.toFixed(1)}T${state.synth ? '（含 5% 合成）' : ''}；按 20 token/参数可训约 ${(final * 1e12 / 20 / 1e9).toFixed(0)}B 参数一遍`;
    controls.text('kept', `${final.toFixed(1)}T`);
    controls.text('drop', `${(state.raw - final).toFixed(1)}T`);
    controls.set('synth', state.synth);
  }

  controls.range('raw', { label: '原始 token', min: 1, max: 10, step: 0.5, value: 10, fmt: (v) => `${v}T`, onInput: (v) => { state.raw = v; draw(); } });
  controls.range('dedup', { label: '去重', min: 0, max: 40, step: 1, value: 25, fmt: (v) => `${v}%`, onInput: (v) => { state.dedup = v; draw(); } });
  controls.range('filter', { label: '过滤', min: 0, max: 50, step: 1, value: 30, fmt: (v) => `${v}%`, onInput: (v) => { state.filter = v; draw(); } });
  controls.toggle('synth', { label: '合成数据 +5%', value: false, onChange: (v) => { state.synth = v; draw(); } });
  controls.readout('kept', { label: '保留' });
  controls.readout('drop', { label: '丢弃' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '保留下来的 token' },
    { color: '#f3d3c9', dot: true, label: '被去重/过滤丢掉' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'dataeng', label: 'Data engineering' };
