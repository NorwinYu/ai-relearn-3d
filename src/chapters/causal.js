import * as THREE from 'three';
import { C, makeLabel, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 因果推断：两组前后对比。拖动「初始差异」看朴素估计跑偏，DID 把它扣掉。 */

const BASE = 30;
const GROWTH = 4;
const TRUE_EFFECT = 10;
const SCALE = 0.055;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 9.4), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { bias: 0.5 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.05, 0) });
  root.add(note);

  function bar(x, value, color) {
    const h = Math.max(0.08, value * SCALE);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, h),
      new THREE.MeshBasicMaterial({ color }),
    );
    m.position.set(x, h / 2, 0.02);
    group.add(m);
    group.add(
      makeLabel(String(Math.round(value)), {
        className: 'year',
        position: new THREE.Vector3(x, h + 0.18, 0.05),
      }),
    );
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const tPre = BASE + state.bias * 20;
    const cPre = BASE;
    const tPost = tPre + GROWTH + TRUE_EFFECT;
    const cPost = cPre + GROWTH;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 0.02),
      new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.22 }),
    );
    floor.position.set(0, 0, 0);
    group.add(floor);

    bar(-2.1, tPre, 0xcfc6b0);
    bar(-1.15, tPost, C.green);
    bar(1.15, cPre, 0xcfc6b0);
    bar(2.1, cPost, 0x8fa9c9);

    group.add(makeLabel('处理组', { position: new THREE.Vector3(-1.62, 2.62, 0) }));
    group.add(makeLabel('对照组', { position: new THREE.Vector3(1.62, 2.62, 0) }));

    const naive = tPost - cPost;
    const did = tPost - tPre - (cPost - cPre);

    note.userData.el.textContent =
      `朴素估计 = ${naive.toFixed(1)}(混入了 ${(state.bias * 20).toFixed(1)} 的组间初始差异)` +
      ` │ DID = ${did.toFixed(1)} │ 真实效应 = ${TRUE_EFFECT}`;

    controls.text('naive', naive.toFixed(1));
    controls.text('did', did.toFixed(1));
  }

  controls.range('bias', {
    label: '小组初始差异(自选择)',
    min: 0,
    max: 1,
    step: 0.05,
    value: 0.5,
    fmt: (v) => `+${(v * 20).toFixed(0)}`,
    onInput: (v) => {
      state.bias = v;
      draw();
    },
  });
  controls.readout('naive', { label: '朴素估计' });
  controls.readout('did', { label: 'DID 估计' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '处理组 · 处理后' },
    { color: '#8fa9c9', dot: true, label: '对照组 · 处理后' },
    { color: '#cfc6b0', dot: true, label: '处理前基线' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'causal', label: 'Causal inference' };
