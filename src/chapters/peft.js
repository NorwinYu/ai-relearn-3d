import * as THREE from 'three';
import { C, makeLabel, paperCard, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const D = 12;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 2.2, 8.4), new THREE.Vector3(0.3, 0.8, 0));

  const root = stage.root;
  const state = { r: 2 };

  /* W */
  const wGroup = new THREE.Group();
  root.add(wGroup);
  const cell = 0.15;
  const wX = -2.5;
  const wY = 0.95;
  const wCells = [];
  for (let i = 0; i < D; i++) {
    for (let j = 0; j < D; j++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(cell * 0.88, cell * 0.88),
        new THREE.MeshBasicMaterial({ color: 0xd9d2c2 }),
      );
      m.position.set(wX + (j - D / 2) * cell, wY + (D / 2 - i) * cell, 0);
      wGroup.add(m);
      wCells.push(m);
    }
  }
  wGroup.add(makeLabel('W（冻结）', { className: 'note', position: new THREE.Vector3(wX, wY + D * cell / 2 + 0.22, 0) }));

  /* A / B / ΔW */
  const abGroup = new THREE.Group();
  root.add(abGroup);
  const aCells = [];
  const bCells = [];

  const aX = 0.35;
  const aY = 1.35;
  const bX = 1.35;
  const bY = 1.9;
  const dwX = 2.45;
  const dwY = 0.95;

  function rebuild() {
    while (abGroup.children.length) {
      const c = abGroup.children[0];
      abGroup.remove(c);
      disposeObject(c);
    }
    aCells.length = 0;
    bCells.length = 0;

    const r = state.r;
    // A: r × D，横条
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < D; j++) {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(cell * 0.88, cell * 0.88),
          new THREE.MeshBasicMaterial({ color: 0xbfd4b9 }),
        );
        m.position.set(aX + (j - D / 2) * cell, aY + (r / 2 - i) * cell, 0);
        abGroup.add(m);
        aCells.push(m);
      }
    }
    // B: D × r，竖条
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < r; j++) {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(cell * 0.88, cell * 0.88),
          new THREE.MeshBasicMaterial({ color: 0xbfd4b9 }),
        );
        m.position.set(bX + (j - r / 2) * cell, bY + (D / 2 - i) * cell, 0);
        abGroup.add(m);
        bCells.push(m);
      }
    }
    // ΔW
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < D; j++) {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(cell * 0.85, cell * 0.85),
          new THREE.MeshBasicMaterial({ color: 0xf0d9a8 }),
        );
        m.position.set(dwX + (j - D / 2) * cell, dwY + (D / 2 - i) * cell, 0);
        abGroup.add(m);
      }
    }

    abGroup.add(makeLabel(`A（r×d）`, { className: 'note', position: new THREE.Vector3(aX, aY - 0.28 - r * cell * 0.5, 0) }));
    abGroup.add(makeLabel(`B（d×r）`, { className: 'note', position: new THREE.Vector3(bX + 0.75, bY, 0) }));
    abGroup.add(makeLabel('ΔW = B·A', { className: 'note', position: new THREE.Vector3(dwX, dwY - 1.0, 0) }));

    abGroup.add(arrowLine(new THREE.Vector3(aX + 0.9, aY, 0.05), new THREE.Vector3(bX - 0.55, bY, 0.05), {
      color: C.ink, radius: 0.008, opacity: 0.5, head: 0.06,
    }));
    abGroup.add(arrowLine(new THREE.Vector3(bX + 0.45, bY - 0.5, 0.05), new THREE.Vector3(dwX - 0.95, dwY + 0.6, 0.05), {
      color: C.ink, radius: 0.008, opacity: 0.5, head: 0.06,
    }));

    const trainable = r * D * 2;
    controls.text('params', `${trainable} / ${D * D}=144`);
    controls.text('pct', `${((trainable / (D * D)) * 100).toFixed(0)}%`);
  }

  controls.range('r', {
    label: '秩 r',
    min: 1,
    max: 8,
    step: 1,
    value: state.r,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => {
      state.r = v;
      rebuild();
    },
  });

  controls.readout('params', { label: '可训练参数' });
  controls.readout('pct', { label: '占比' });

  root.add(makeLabel('W 不动，只学一个低秩增量 ΔW', {
    className: 'note',
    position: new THREE.Vector3(-1.0, -0.75, 0),
  }));

  renderLegend(legend, [
    { color: '#d9d2c2', dot: true, label: '冻结的原始权重 W' },
    { color: '#bfd4b9', dot: true, label: '可训练的 A / B' },
    { color: '#f0d9a8', dot: true, label: '推理时可合并回 W' },
  ]);

  rebuild();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'peft', label: 'LoRA' };
