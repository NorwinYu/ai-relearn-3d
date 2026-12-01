import * as THREE from 'three';
import { C, makeLabel, inkedSphere, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const NODES = [
  [-2.4, 1.25], [-1.4, 1.7], [-1.2, 0.7], [-2.3, 0.2],
  [1.0, 1.2], [2.1, 1.65], [1.4, 0.45], [2.4, 0.6],
];
const EDGES = [
  [0, 1], [0, 2], [1, 2], [2, 3], [1, 3],
  [3, 4], [4, 5], [4, 6], [5, 6], [6, 7], [4, 7],
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.4), new THREE.Vector3(0, 0.6, 0));
  const root = stage.root;
  const state = { layers: 1 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.6, 0) });
  root.add(note);

  function propagate() {
    let a = NODES.map((_, i) => (i === 3 ? 1 : 0));
    for (let l = 0; l < state.layers; l++) {
      const next = a.map((v, i) => {
        const nb = EDGES.filter(([x, y]) => x === i || y === i).map(([x, y]) => (x === i ? y : x));
        const mean = nb.length ? nb.reduce((s, j) => s + a[j], 0) / nb.length : 0;
        return 0.5 * v + 0.5 * mean;
      });
      a = next;
    }
    return a;
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const a = propagate();

    EDGES.forEach(([i, j]) => {
      group.add(sketchCurve(
        [new THREE.Vector3(NODES[i][0], NODES[i][1], -0.02), new THREE.Vector3(NODES[j][0], NODES[j][1], -0.02)],
        { color: C.ink, radius: 0.006, opacity: 0.35 },
      ));
    });

    NODES.forEach(([x, y], i) => {
      const v = Math.min(1, a[i] * 1.6);
      const ball = inkedSphere(0.15, C.ink, { seg: 18 });
      const mesh = ball.children[0];
      mesh.material.color = new THREE.Color(C.paper).lerp(new THREE.Color(C.ink), 0.15 + v * 0.8);
      ball.position.set(x, y, 0.02);
      const m = ball;
      group.add(m);
      const lb = makeLabel(i === 3 ? '目标' : `n${i}`, { className: 'year', position: new THREE.Vector3(x, y - 0.32, 0) });
      lb.userData.el.style.fontSize = '9px';
      group.add(lb);
    });

    const reach = a.filter((v) => v > 0.01).length;
    note.userData.el.textContent = state.layers >= 3
      ? `${state.layers} 层：信息几乎铺满全图，节点表示趋同——这就是过平滑`
      : `${state.layers} 层消息传递：目标节点的信息扩散到 ${reach} 个节点（${state.layers}-hop 感受野）`;
    controls.text('reach', `${reach}`);
    controls.text('edges', `${EDGES.length}`);
    controls.text('layer', `${state.layers}`);
  }

  controls.range('layers', {
    label: '层数',
    min: 0, max: 4, step: 1, value: 1,
    fmt: (v) => `${v} 层`,
    onInput: (v) => { state.layers = v; draw(); },
  });
  controls.readout('reach', { label: '覆盖节点' });
  controls.readout('edges', { label: '边数' });
  controls.readout('layer', { label: '层数' });

  renderLegend(legend, [
    { color: '#2b2723', dot: true, label: '颜色越深：聚合到的信息越多' },
    { color: '#8f8577', label: '每条边做一次邻居聚合' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'gnn', label: 'GNN' };
