import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const S = 1.8;

const SPLITS = {
  1: [['v', 0]],
  2: [['v', 0], ['h', 0.2]],
  3: [['v', -0.8], ['v', 0.8], ['h', 0.3]],
  4: [['v', -0.9], ['v', 0], ['v', 0.9], ['h', 0.2]],
};

function rnd(i, k) {
  const v = (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  return (v * 0.5 + 0.5) * 2 * S - S;
}

function label(x, y) {
  return x * x + y * y < 1.25 ? 1 : 0;
}

function leafKey(x, y, splits) {
  return splits.map(([axis, at]) => (axis === 'v' ? (x < at ? 0 : 1) : (y < at ? 0 : 1))).join('');
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.2), new THREE.Vector3(0, 0.35, 0));
  const root = stage.root;
  const state = { depth: 2 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);

  const train = Array.from({ length: 80 }, (_, i) => ({ x: rnd(i, 1), y: rnd(i, 2), c: 0 }));
  train.forEach((p) => { p.c = label(p.x, p.y); });
  const test = Array.from({ length: 50 }, (_, i) => ({ x: rnd(i + 500, 3), y: rnd(i + 500, 4), c: 0 }));
  test.forEach((p) => { p.c = label(p.x, p.y); });

  function majority(splits) {
    const map = new Map();
    train.forEach((p) => {
      const k = leafKey(p.x, p.y, splits);
      if (!map.has(k)) map.set(k, { 0: 0, 1: 0 });
      map.get(k)[p.c] += 1;
    });
    const out = new Map();
    map.forEach((v, k) => out.set(k, v[1] >= v[0] ? 1 : 0));
    return out;
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const splits = SPLITS[state.depth];
    const maj = majority(splits);

    group.add(sketchCurve([new THREE.Vector3(-S, -S, 0), new THREE.Vector3(S, -S, 0)], { color: C.ink, radius: 0.005, opacity: 0.35 }));
    group.add(sketchCurve([new THREE.Vector3(-S, -S, 0), new THREE.Vector3(-S, S, 0)], { color: C.ink, radius: 0.005, opacity: 0.35 }));

    [...train, ...test].forEach((p, i) => {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(i < train.length ? 0.05 : 0.065, 12),
        new THREE.MeshBasicMaterial({ color: p.c ? C.red : C.blue, transparent: true, opacity: i < train.length ? 0.85 : 0.3 }),
      );
      m.position.set(p.x, p.y, 0.03);
      group.add(m);
    });

    splits.forEach(([axis, at]) => {
      if (axis === 'v') {
        group.add(sketchCurve([new THREE.Vector3(at, -S, 0), new THREE.Vector3(at, S, 0)], { color: C.ink, radius: 0.006, opacity: 0.6, dashed: true }));
      } else {
        group.add(sketchCurve([new THREE.Vector3(-S, at, 0), new THREE.Vector3(S, at, 0)], { color: C.ink, radius: 0.006, opacity: 0.6, dashed: true }));
      }
    });

    const acc = (data) => {
      let ok = 0;
      data.forEach((p) => {
        const pred = maj.get(leafKey(p.x, p.y, splits));
        if (pred === p.c) ok += 1;
      });
      return ok / data.length;
    };
    const trainAcc = acc(train);
    const testAcc = acc(test);

    note.userData.el.textContent = `深度 ${state.depth}：训练 ${(trainAcc * 100).toFixed(0)}%，测试 ${(testAcc * 100).toFixed(0)}%；浅点 = 留出集，虚线 = 一次轴对齐切分`;
    controls.text('train', `${(trainAcc * 100).toFixed(0)}%`);
    controls.text('test', `${(testAcc * 100).toFixed(0)}%`);
    controls.text('leaves', `${maj.size}`);
  }

  controls.range('depth', {
    label: '树深', min: 1, max: 4, step: 1, value: 2,
    fmt: (v) => `${v}`,
    onInput: (v) => { state.depth = v; draw(); },
  });
  controls.readout('train', { label: '训练准确率' });
  controls.readout('test', { label: '测试准确率' });
  controls.readout('leaves', { label: '叶子数' });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '类别 A' },
    { color: '#2f5b8f', dot: true, label: '类别 B' },
    { color: '#2b2723', label: '实心 = 训练，浅色 = 留出' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'trees', label: 'Decision trees' };
