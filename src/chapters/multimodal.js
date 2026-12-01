import * as THREE from 'three';
import { C, makeLabel, paperCard, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ITEMS = [
  { cap: '一只红色的鸟', color: 0xc2452d, name: '鸟' },
  { cap: '蓝色的海面', color: 0x2f5b8f, name: '海' },
  { cap: '绿色的森林', color: 0x3d7a52, name: '森林' },
];

export function mount({ stage, controls, legend, onNavigate }) {
  stage.setCamera(new THREE.Vector3(0, 1.9, 8.8), new THREE.Vector3(0, 0.5, 0));

  const root = stage.root;
  const state = { trained: true };

  const rows = [1.9, 0.65, -0.6];

  /* 图像 patch */
  ITEMS.forEach((it, i) => {
    const g = new THREE.Group();
    g.position.set(-3.1, rows[i], 0);
    for (let a = 0; a < 2; a++) {
      for (let b = 0; b < 2; b++) {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(0.24, 0.24),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(it.color).lerp(new THREE.Color(0xfaf6ea), a + b ? 0.25 : 0) }),
        );
        m.position.set((b - 0.5) * 0.27, (0.5 - a) * 0.27, 0);
        g.add(m);
      }
    }
    root.add(g);

    const lab = makeLabel(it.cap, { position: new THREE.Vector3(-1.45, rows[i], 0) });
    lab.userData.el.style.fontSize = '12px';
    root.add(lab);
  });

  root.add(makeLabel('图像 encoder', { className: 'year', position: new THREE.Vector3(-3.1, 2.55, 0) }));
  root.add(makeLabel('文本 encoder', { className: 'year', position: new THREE.Vector3(-1.45, 2.55, 0) }));

  /* 相似度矩阵 */
  const mx = 1.0;
  const my = 0.65;
  const cell = 0.42;
  const cells = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(cell * 0.9, cell * 0.9),
        new THREE.MeshBasicMaterial({ color: C.paperLo }),
      );
      m.position.set(mx + (j - 1) * cell, my + (1 - i) * cell, 0);
      root.add(m);
      cells.push(m);
    }
  }
  root.add(makeLabel('相似度矩阵', { className: 'note', position: new THREE.Vector3(mx, my + 1.05, 0) }));
  root.add(makeLabel('对角线 = 正确配对', { className: 'year', position: new THREE.Vector3(mx, my - 1.05, 0) }));

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(mx, 2.45, 0) });
  root.add(note);

  function apply() {
    const vals = state.trained
      ? [0.92, 0.18, 0.15, 0.2, 0.9, 0.22, 0.16, 0.24, 0.91]
      : [0.55, 0.52, 0.5, 0.53, 0.54, 0.51, 0.5, 0.53, 0.52];
    cells.forEach((c, idx) => {
      const v = vals[idx];
      c.material.color.set(new THREE.Color(C.paperLo).lerp(new THREE.Color(C.red), Math.max(0, (v - 0.2) / 0.75)));
      c.material.opacity = 1;
    });
    const diag = (vals[0] + vals[4] + vals[8]) / 3;
    controls.text('sim', diag.toFixed(2));
    controls.set('trained', state.trained);
    note.userData.el.textContent = state.trained
      ? '训练后：正确配对的相似度被拉到 0.9，错误配对压到 0.2'
      : '训练前：图文在两个空间里各说各话，矩阵几乎均匀';
  }

  controls.toggle('trained', {
    label: '训练后',
    value: true,
    onChange: (v) => {
      state.trained = v;
      apply();
    },
  });

  controls.readout('sim', { label: '对角线均值' });

  root.add(makeLabel('CLIP 的思路：把图像和文本投到同一个空间，用对比学习对齐', {
    className: 'year',
    position: new THREE.Vector3(-0.9, -1.65, 0),
  }));

  controls.button({ label: '看结构图 →', onClick: () => onNavigate('atlas/vit') });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '高相似度（正确配对）' },
    { color: '#ece2cc', dot: true, label: '低相似度' },
    { color: '#2b2723', label: '对比学习：拉近正样本，推远负样本' },
  ]);

  apply();
  const off = stage.onFrame((dt, t) => {
    if (state.trained) {
      cells.forEach((c, idx) => {
        if (idx % 4 === 0) c.scale.setScalar(1 + Math.sin(t * 2 + idx) * 0.02);
      });
    }
  });
  return () => off();
}

export const meta = { id: 'multimodal', label: 'CLIP' };
