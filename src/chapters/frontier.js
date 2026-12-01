import * as THREE from 'three';
import { C, makeLabel, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const N = 9;
const CELL = 0.2;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { w: 3 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);
  const axis = makeLabel('亮 = 该 query 能直接看到该 key（行 = query，列 = key）', {
    className: 'year', position: new THREE.Vector3(0, 2.25, 0),
  });
  axis.userData.el.style.fontSize = '9px';
  root.add(axis);

  function matrix(cx, title, sub, fn, color) {
    const g = new THREE.Group();
    g.position.set(cx, 0.9, 0);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const v = fn(i, j);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.88, CELL * 0.88), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paper).lerp(new THREE.Color(color), v) }));
        m.position.set((j - N / 2) * CELL, (N / 2 - i) * CELL, 0);
        g.add(m);
      }
    }
    g.add(makeLabel(title, { position: new THREE.Vector3(0, -1.25, 0) }));
    g.add(makeLabel(sub, { className: 'year', position: new THREE.Vector3(0, -1.5, 0) }));
    group.add(g);
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    matrix(-2.5, '全注意力', 'O(n²)', () => 0.85, C.red);
    matrix(0, '滑窗注意力', `O(n·w), w=${state.w}`, (i, j) => (Math.abs(i - j) <= state.w ? 0.85 : 0.06), C.blue);
    matrix(2.5, '线性 / SSM', 'O(n)', (i, j) => (i === j ? 0.9 : 0.18), C.green);

    const rel = state.w / (N - 1);
    note.userData.el.textContent = `每行能看到的位置：全注意力 ${N} 个，滑窗 ${state.w * 2 + 1} 个，SSM 只有 1 个状态（历史被压缩）`;
    controls.text('cost', `1 : ${(rel).toFixed(2)} : ${(1 / N).toFixed(2)}`);
    controls.text('w', `${state.w}`);
  }

  controls.range('w', {
    label: '滑窗宽度 w',
    min: 1, max: 6, step: 1, value: state.w,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => { state.w = v; draw(); },
  });
  controls.readout('cost', { label: '相对计算量' });
  controls.readout('w', { label: '窗口' });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '全连接：n² 次交互' },
    { color: '#2f5b8f', dot: true, label: '滑窗：只看附近' },
    { color: '#3d7a52', dot: true, label: '线性 / SSM：压缩成状态' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'frontier', label: 'Beyond attention' };
