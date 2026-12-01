import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const LAYERS = 4;
const HEADS_SHOWN = 8;
const REAL_LAYERS = 32;
const REAL_HEADS = 32;
const D_HEAD = 128;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 2.4, 9.0), new THREE.Vector3(0.4, 0.6, 0));

  const root = stage.root;
  const state = { mode: 'mha', ctx: 4096 };

  const kvHeads = () => (state.mode === 'mha' ? 8 : state.mode === 'gqa' ? 4 : 1);

  const grid = new THREE.Group();
  root.add(grid);

  const memBar = new THREE.Group();
  root.add(memBar);
  const barW = 0.55;
  const barH = 2.6;
  memBar.position.set(2.7, 0.9, 0);
  memBar.add(paperCard(1.1, barH + 0.2, { color: 0xf1ead9 }));
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(barW, 1),
    new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.75 }),
  );
  fill.position.set(0, -barH / 2, 0.03);
  memBar.add(fill);
  memBar.add(makeLabel('KV cache', { className: 'year', position: new THREE.Vector3(0, barH / 2 + 0.28, 0) }));
  const memLabel = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -barH / 2 - 0.32, 0) });
  memBar.add(memLabel);

  function rebuild() {
    while (grid.children.length) {
      const c = grid.children[0];
      grid.remove(c);
      disposeObject(c);
    }
    const kv = kvHeads();
    const shown = Math.min(HEADS_SHOWN, kv);
    const cell = 0.17;
    for (let l = 0; l < LAYERS; l++) {
      const y = 1.75 - l * 0.62;
      grid.add(makeLabel(`layer ${l}`, { className: 'year', position: new THREE.Vector3(-3.02, y, 0) }));
      for (let h = 0; h < shown; h++) {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(cell, cell),
          new THREE.MeshBasicMaterial({ color: kv === 1 ? 0x8fae88 : 0xb9c9dd }),
        );
        m.position.set(-2.45 + h * (cell + 0.04), y, 0);
        grid.add(m);
      }
      grid.add(
        makeLabel(kv > shown ? `${kv} 头（示意 ${shown}）` : `${kv} 头`, {
          className: 'year',
          position: new THREE.Vector3(-2.45 + shown * (cell + 0.04) + 0.18, y, 0),
        }),
      );
    }
    grid.add(makeLabel('每层缓存 K、V；层数 × KV 头数 × d_head × 长度', {
      className: 'note',
      position: new THREE.Vector3(-1.6, -0.85, 0),
    }));

    const kvFull = state.mode === 'mha' ? REAL_HEADS : state.mode === 'gqa' ? 8 : 1;
    const bytes = 2 * REAL_LAYERS * kvFull * D_HEAD * state.ctx * 2;
    const gb = bytes / 1024 ** 3;
    const rel = kvFull / REAL_HEADS;
    const h = Math.max(0.03, Math.min(1, gb / 4)) * barH;
    fill.scale.y = h / 1;
    fill.position.y = -barH / 2 + h / 2;
    memLabel.userData.el.textContent = `${gb.toFixed(2)} GB`;
    controls.text('mem', `${gb.toFixed(2)} GB`);
    controls.text('rel', `${(rel * 100).toFixed(0)}%`);
    controls.text('heads', `${kvFull} 个 KV 头 / ${REAL_HEADS}`);
  }

  controls.seg('mode', {
    label: '注意力',
    options: [
      { v: 'mha', label: 'MHA' },
      { v: 'gqa', label: 'GQA 8:1' },
      { v: 'mqa', label: 'MQA' },
    ],
    value: 'mha',
    onChange: (v) => {
      state.mode = v;
      rebuild();
    },
  });

  controls.range('ctx', {
    label: '上下文长度',
    min: 1024,
    max: 65536,
    step: 1024,
    value: state.ctx,
    fmt: (v) => `${(v / 1024).toFixed(0)}k`,
    onInput: (v) => {
      state.ctx = v;
      rebuild();
    },
  });

  controls.readout('mem', { label: 'KV cache' });
  controls.readout('rel', { label: '相对 MHA' });
  controls.readout('heads', { label: 'KV 头' });

  root.add(makeLabel('32 层、32 头、d_head=128、fp16 的示意模型', {
    className: 'year',
    position: new THREE.Vector3(-1.2, 2.55, 0),
  }));

  renderLegend(legend, [
    { color: '#b9c9dd', dot: true, label: '每个 KV 头一份缓存' },
    { color: '#8fae88', dot: true, label: 'MQA：所有 query 共用一个 KV 头' },
    { color: '#bf4327', dot: true, label: '显存占用（越短越省）' },
  ]);

  rebuild();
  const off = stage.onFrame((dt, t) => {
    fill.material.opacity = 0.65 + Math.sin(t * 2) * 0.08;
  });
  return () => off();
}

export const meta = { id: 'inference', label: 'KV cache' };
