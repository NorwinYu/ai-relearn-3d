import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const NODES = [
  { id: 'A公司', x: -1.8, y: 1.5 },
  { id: 'B公司', x: 0.2, y: 1.8 },
  { id: '张三', x: -0.6, y: 0.6 },
  { id: '投资', x: 1.4, y: 1.0 },
  { id: '诉讼', x: 1.6, y: -0.3 },
];
const EDGES = [[0, 2], [2, 1], [1, 3], [0, 3], [1, 4]];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.4), new THREE.Vector3(0.2, 0.5, 0));
  const root = stage.root;
  const state = { mode: 'graph' };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    if (state.mode === 'vector') {
      [-2.4, -0.6, 1.2].forEach((x, i) => {
        const g = new THREE.Group();
        g.position.set(x, 1.3, 0);
        g.add(paperCard(1.6, 1.6, { color: i === 0 ? 0xf6e6b8 : C.paper }));
        const lb = makeLabel(`片段 ${i + 1}`, { position: new THREE.Vector3(0, 0.55, 0.04) });
        g.add(lb);
        const txt = makeLabel(i === 0 ? '“A 公司投资了 B 公司…”' : i === 1 ? '“张三曾任 A 公司董事…”' : '“B 公司涉及一起诉讼…”', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
        txt.userData.el.style.fontSize = '8px';
        txt.userData.el.style.whiteSpace = 'normal';
        txt.userData.el.style.maxWidth = '130px';
        g.add(txt);
        group.add(g);
      });
      group.add(makeLabel('向量检索：取最相似的 3 段，关系要自己拼', { className: 'note', position: new THREE.Vector3(0, 2.5, 0) }));
    } else {
      EDGES.forEach(([a, b]) => {
        group.add(sketchCurve(
          [new THREE.Vector3(NODES[a].x, NODES[a].y, 0.01), new THREE.Vector3(NODES[b].x, NODES[b].y, 0.01)],
          { color: C.blue, radius: 0.006, opacity: 0.5 },
        ));
      });
      NODES.forEach((n, i) => {
        const g = new THREE.Group();
        g.position.set(n.x, n.y, 0);
        g.add(paperCard(1.05, 0.42, { color: i === 0 ? 0xf6e6b8 : C.paper }));
        const lb = makeLabel(n.id, { position: new THREE.Vector3(0, 0, 0.04) });
        lb.userData.el.style.fontSize = '9px';
        g.add(lb);
        group.add(g);
      });
      group.add(makeLabel('实体图：从 A 公司出发 1–2 跳，把投资、人、诉讼串起来', { className: 'note', position: new THREE.Vector3(0, 2.5, 0) }));
    }

    note.userData.el.textContent = state.mode === 'graph'
      ? '关系型问题（谁投了谁、谁在打官司）用图；全局问题（这批文档的主要风险）用社区摘要'
      : '相似片段能回答“政策怎么规定的”，回答不了“这两家公司什么关系”';
    controls.text('mode', state.mode === 'graph' ? '实体图' : '向量片段');
    controls.set('mode', state.mode);
  }

  controls.seg('mode', {
    label: '检索方式',
    options: [{ v: 'graph', label: '实体图' }, { v: 'vector', label: '向量片段' }],
    value: 'graph',
    onChange: (v) => { state.mode = v; draw(); },
  });
  controls.readout('mode', { label: '当前' });

  renderLegend(legend, [
    { color: '#f6e6b8', dot: true, label: '查询起点实体' },
    { color: '#2f5b8f', dot: true, label: '关系边' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'graphrag', label: 'GraphRAG' };
