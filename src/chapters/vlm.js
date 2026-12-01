import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.6), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { res: 336, projector: 'mlp' };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  const patches = () => Math.round((state.res / 14) ** 2);
  const imgTokens = () => (state.projector === 'qformer' ? 64 : patches());

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const img = new THREE.Group();
    img.position.set(-2.75, 1.25, 0);
    img.add(paperCard(1.8, 1.8, { color: 0xf7f1e2 }));
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        const cell = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paper).lerp(new THREE.Color(C.blue), ((i + j) % 3) / 3) }));
        cell.position.set(-0.65 + j * 0.26, 0.65 - i * 0.26, 0.03);
        img.add(cell);
      }
    }
    img.add(makeLabel('图像 → patch', { className: 'year', position: new THREE.Vector3(0, -1.0, 0) }));
    group.add(img);

    const boxes = [
      { x: -0.95, t: 'ViT', s: `${patches()} patch`, c: 0xdfe7f1 },
      { x: 0.75, t: state.projector === 'qformer' ? 'Q-Former' : 'MLP', s: `${imgTokens()} token`, c: 0xf6e6b8 },
      { x: 2.45, t: 'LLM', s: '拼进序列', c: 0xe8dff0 },
    ];
    boxes.forEach((b) => {
      const g = new THREE.Group();
      g.position.set(b.x, 1.25, 0);
      g.add(paperCard(1.5, 0.9, { color: b.c }));
      const t = makeLabel(b.t, { position: new THREE.Vector3(0, 0.16, 0.04) });
      t.userData.el.style.fontSize = '12px';
      g.add(t);
      const s = makeLabel(b.s, { className: 'year', position: new THREE.Vector3(0, -0.16, 0.04) });
      s.userData.el.style.fontSize = '9px';
      g.add(s);
      group.add(g);
    });

    [[-1.85, -0.95], [-0.2, 0.75], [1.5, 2.45]].forEach(([a, b]) => {
      group.add(sketchCurve([new THREE.Vector3(a + 0.8, 1.25, 0.01), new THREE.Vector3(b - 0.8, 1.25, 0.01)], { color: C.ink, radius: 0.005, opacity: 0.4 }));
    });

    for (let i = 0; i < 6; i++) {
      const t = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xf0d9a8 }));
      t.position.set(-0.5 + i * 0.22, 0.2, 0.03);
      group.add(t);
    }
    group.add(makeLabel(`图像 token（${imgTokens()}）`, { className: 'year', position: new THREE.Vector3(0.15, -0.05, 0) }));

    const total = imgTokens() + 300;
    note.userData.el.textContent = `分辨率 ${state.res}px → ${patches()} patch；projector ${state.projector === 'qformer' ? '压缩成 64' : '全保留'}；加 300 文本 token ≈ ${total}`;
    controls.text('patch', `${patches()}`);
    controls.text('imgtok', `${imgTokens()}`);
    controls.text('total', `${total}`);
    controls.set('projector', state.projector);
  }

  controls.seg('res', {
    label: '分辨率',
    options: [{ v: 224, label: '224' }, { v: 336, label: '336' }, { v: 448, label: '448' }],
    value: 336,
    onChange: (v) => { state.res = v; draw(); },
  });
  controls.seg('projector', {
    label: 'projector',
    options: [{ v: 'mlp', label: 'MLP' }, { v: 'qformer', label: 'Q-Former' }],
    value: 'mlp',
    onChange: (v) => { state.projector = v; draw(); },
  });
  controls.readout('patch', { label: 'patch' });
  controls.readout('imgtok', { label: '图像 token' });
  controls.readout('total', { label: '总 token' });

  renderLegend(legend, [
    { color: '#dfe7f1', dot: true, label: '视觉编码' },
    { color: '#f6e6b8', dot: true, label: 'projector（维度对齐 / 压缩）' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'vlm', label: 'VLM' };
