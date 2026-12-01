import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.8), new THREE.Vector3(0.45, 0.5, 0));
  const root = stage.root;
  const state = { size: 200, overlap: 40, incr: false };

  const doc = new THREE.Group();
  doc.position.set(-2.9, 0.9, 0);
  doc.add(paperCard(1.4, 2.5, { color: 0xfdf9ee }));
  doc.add(makeLabel('文档', { className: 'year', position: new THREE.Vector3(0, 1.15, 0.04) }));
  for (let i = 0; i < 7; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.05), new THREE.MeshBasicMaterial({ color: 0xc9c0ad }));
    line.position.set(0, 0.85 - i * 0.28, 0.03);
    doc.add(line);
  }
  root.add(doc);

  const chunks = new THREE.Group();
  root.add(chunks);
  const index = new THREE.Group();
  root.add(index);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.8, 0) });
  root.add(note);

  function draw() {
    while (chunks.children.length) {
      const c = chunks.children[0];
      chunks.remove(c);
      disposeObject(c);
    }
    while (index.children.length) {
      const c = index.children[0];
      index.remove(c);
      disposeObject(c);
    }

    const step = Math.max(30, state.size - state.overlap);
    const n = Math.max(1, Math.min(8, Math.round(900 / step)));
    for (let i = 0; i < n; i++) {
      const c = paperCard(0.95, 0.28, { color: i === n - 1 && state.incr ? 0xf6e6b8 : C.paper });
      c.position.set(-1.35, 1.55 - i * 0.36, 0);
      chunks.add(c);
      const lb = makeLabel(`C${i + 1}`, { className: 'year', position: new THREE.Vector3(-1.35, 1.55 - i * 0.36, 0.05) });
      lb.userData.el.style.fontSize = '8.5px';
      chunks.add(lb);
    }

    // HNSW 三层
    const layers = [
      { y: 1.55, xs: [1.1, 2.3], name: 'L2' },
      { y: 0.75, xs: [0.9, 1.7, 2.5], name: 'L1' },
      { y: -0.05, xs: [0.7, 1.3, 1.9, 2.5, 3.1], name: 'L0' },
    ];
    layers.forEach((L) => {
      index.add(makeLabel(L.name, { className: 'year', position: new THREE.Vector3(L.xs[0] - 0.45, L.y, 0) }));
      L.xs.forEach((x) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshLambertMaterial({ color: 0xb9c9dd }));
        m.position.set(x, L.y, 0.02);
        index.add(m);
      });
      for (let i = 0; i < L.xs.length - 1; i++) {
        index.add(sketchCurve(
          [new THREE.Vector3(L.xs[i], L.y, 0.01), new THREE.Vector3(L.xs[i + 1], L.y, 0.01)],
          { color: C.ink, radius: 0.005, opacity: 0.3 },
        ));
      }
    });

    if (state.incr) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshLambertMaterial({ color: C.red }));
      m.position.set(3.55, -0.05, 0.03);
      index.add(m);
      index.add(sketchCurve([new THREE.Vector3(3.1, -0.05, 0.02), new THREE.Vector3(3.45, -0.05, 0.02)], { color: C.red, radius: 0.006, opacity: 0.7 }));
      index.add(makeLabel('新增', { className: 'year', position: new THREE.Vector3(3.45, -0.35, 0) }));
    }

    note.userData.el.textContent = state.incr
      ? '增量更新：只重算变更切片，索引里插入一个新节点（不需要全量重建）'
      : `切片 ${state.size} 字、重叠 ${state.overlap} 字 → ${n} 个片段；重叠防止边界信息被切断`;
    controls.text('chunks', `${n}`);
    controls.text('step', `${step}`);
    controls.set('incr', state.incr);
  }

  controls.range('size', {
    label: '切片大小',
    min: 100,
    max: 400,
    step: 20,
    value: state.size,
    fmt: (v) => `${v.toFixed(0)} 字`,
    onInput: (v) => { state.size = v; draw(); },
  });
  controls.range('overlap', {
    label: '重叠',
    min: 0,
    max: 120,
    step: 10,
    value: state.overlap,
    fmt: (v) => `${v.toFixed(0)} 字`,
    onInput: (v) => { state.overlap = v; draw(); },
  });
  controls.toggle('incr', { label: '增量更新', value: false, onChange: (v) => { state.incr = v; draw(); } });

  controls.readout('chunks', { label: '切片数' });
  controls.readout('step', { label: '步长' });

  renderLegend(legend, [
    { color: '#2b2723', label: '切片 → HNSW 三层索引（越上层越稀疏）' },
    { color: '#bf4327', dot: true, label: '增量插入的新节点' },
    { color: '#f6e6b8', dot: true, label: '刚更新的切片' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'ragops', label: 'RAG ops' };
