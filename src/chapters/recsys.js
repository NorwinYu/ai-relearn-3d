import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const M = 8;

function rating(i, j, mode) {
  const h = Math.abs((Math.sin(i * 3.1 + j * 1.7) * 43758.5453) % 1);
  if (h < 0.18) return 0;
  if (mode === 'random') return 1 + Math.round(h * 4);
  const same = (i < 4) === (j < 4);
  return same ? 4 + (h > 0.5 ? 1 : 0) : 1 + (h > 0.6 ? 1 : 0);
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0.2, 1.1, 8.4), new THREE.Vector3(0.2, 0.45, 0));
  const root = stage.root;
  const state = { mode: 'cf' };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0.2, -1.95, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const mx = -2.75;
    const my = 1.5;
    group.add(makeLabel('用户 × 物品评分（第 0 行高亮）', { className: 'year', position: new THREE.Vector3(mx + 0.85, my + 0.75, 0) }));
    for (let i = 0; i < M; i++) {
      for (let j = 0; j < M; j++) {
        const r = rating(i, j, state.mode);
        const cell = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ color: r === 0 ? 0xf1ebdd : new THREE.Color(C.paper).lerp(new THREE.Color(C.blue), r / 5) }));
        cell.position.set(mx + j * 0.22, my - i * 0.22, 0.02);
        group.add(cell);
      }
      if (i === 0) {
        group.add(makeLabel('→', { className: 'year', position: new THREE.Vector3(mx - 0.3, my, 0.04) }));
      }
    }

    const scores = Array.from({ length: M }, (_, j) => {
      let s = 0, n = 0;
      for (let u = 0; u < 4; u++) {
        const r = rating(u, j, state.mode);
        if (r > 0) { s += r; n += 1; }
      }
      return n ? s / n : 0;
    });
    const ranked = scores.map((s, j) => [j, s]).sort((a, b) => b[1] - a[1]).slice(0, 3);

    group.add(makeLabel('给用户 0 的 Top-3', { className: 'note', position: new THREE.Vector3(1.5, 2.0, 0) }));
    ranked.forEach(([j, s], k) => {
      const g = new THREE.Group();
      g.position.set(1.5, 1.4 - k * 0.65, 0);
      g.add(paperCard(2.5, 0.5, { color: k === 0 ? 0xf6e6b8 : C.paper }));
      const lb = makeLabel(`#${k + 1}  物品 ${j}  ·  ${s.toFixed(2)}`, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '10px';
      g.add(lb);
      group.add(g);
    });

    note.userData.el.textContent = state.mode === 'cf'
      ? '协同过滤：同群用户喜欢的东西被顶上来（块结构可见）；分数是同群用户的平均评分'
      : '随机矩阵：没有用户/物品结构，Top-3 基本是噪声——这就是"数据没信号"时的推荐';
    controls.text('top', `物品 ${ranked[0][0]}`);
    controls.text('score', ranked[0][1].toFixed(2));
    controls.set('mode', state.mode);
  }

  controls.seg('mode', {
    label: '数据',
    options: [{ v: 'cf', label: '块结构' }, { v: 'random', label: '随机' }],
    value: 'cf',
    onChange: (v) => { state.mode = v; draw(); },
  });
  controls.readout('top', { label: 'Top-1' });
  controls.readout('score', { label: '分数' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '评分（越深越高）' },
    { color: '#f6e6b8', dot: true, label: 'Top-1 推荐' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'recsys', label: 'Recsys' };
