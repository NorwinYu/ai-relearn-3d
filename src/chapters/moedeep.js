import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const E = 8;
const TOKENS = ['规划', '检索', '写码', '校验'];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0.15, 1.1, 9.6), new THREE.Vector3(0.15, 0.4, 0));
  const root = stage.root;
  const state = { k: 2, shared: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);

  const expertPos = (j) => {
    const col = j % 4;
    const row = Math.floor(j / 4);
    return [0.15 + col * 1.0, 1.35 - row * 0.85];
  };
  const tokenPos = (i) => [-3.15, 1.5 - i * 0.62];

  const score = (i, j) => Math.abs(Math.sin(i * 2.7 + j * 1.9));

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const usage = new Array(E).fill(0);

    TOKENS.forEach((t, i) => {
      const [x, y] = tokenPos(i);
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      g.add(paperCard(0.9, 0.38, { color: C.paper }));
      g.add(makeLabel(t, { position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(g);

      const ranked = Array.from({ length: E }, (_, j) => [j, score(i, j)]).sort((a, b) => b[1] - a[1]);
      const chosen = ranked.slice(0, state.k);
      const sum = chosen.reduce((s, [, v]) => s + v, 0);
      chosen.forEach(([j, v]) => {
        const [ex, ey] = expertPos(j);
        usage[j] += v / sum;
        const w = v / sum;
        group.add(sketchCurve(
          [new THREE.Vector3(x + 0.48, y, 0.01), new THREE.Vector3(ex - 0.3, ey, 0.01)],
          { color: C.blue, radius: 0.004 + w * 0.008, opacity: 0.15 + w * 0.5 },
        ));
      });
    });

    group.add(makeLabel('router', { className: 'year', position: new THREE.Vector3(-1.7, 1.95, 0) }));

    for (let j = 0; j < E; j++) {
      const [x, y] = expertPos(j);
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      const load = usage[j] / TOKENS.length;
      g.add(paperCard(0.9, 0.55, { color: load > 0.7 ? 0xf3d3c9 : C.paper }));
      g.add(makeLabel(`E${j}`, { position: new THREE.Vector3(0, 0.08, 0.04) }));
      const lb = makeLabel(`${(load * 100).toFixed(0)}%`, { className: 'year', position: new THREE.Vector3(0, -0.14, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      g.add(lb);
      group.add(g);
    }

    if (state.shared) {
      const g = new THREE.Group();
      g.position.set(1.6, -0.9, 0);
      g.add(paperCard(0.95, 0.5, { color: 0xf6e6b8 }));
      g.add(makeLabel('共享专家', { position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(g);
      group.add(makeLabel('所有 token 都走，兜住通用能力', { className: 'year', position: new THREE.Vector3(1.6, -1.3, 0) }));
    }

    const maxLoad = Math.max(...usage) / TOKENS.length;
    const active = (state.k / E) * 100;
    note.userData.el.textContent = maxLoad > 0.75
      ? `有专家负载 ${(maxLoad * 100).toFixed(0)}%：路由塌缩，需要负载均衡损失或调容量因子`
      : `top-${state.k}：每 token 激活 ${active.toFixed(0)}% 专家；总参数 = 全部专家，计算量 = 激活部分`;
    controls.text('k', `${state.k}`);
    controls.text('active', `${active.toFixed(0)}%`);
    controls.text('max', `${(maxLoad * 100).toFixed(0)}%`);
  }

  controls.range('k', {
    label: 'top-k',
    min: 1, max: 4, step: 1, value: 2,
    fmt: (v) => `top-${v}`,
    onInput: (v) => { state.k = v; draw(); },
  });
  controls.toggle('shared', {
    label: '共享专家',
    value: true,
    onChange: (v) => { state.shared = v; draw(); },
  });
  controls.readout('active', { label: '激活比例' });
  controls.readout('max', { label: '最高负载' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '路由连线，粗细 = 权重' },
    { color: '#f3d3c9', dot: true, label: '负载过高（路由塌缩）' },
    { color: '#f6e6b8', dot: true, label: '共享专家' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'moedeep', label: 'MoE routing' };
