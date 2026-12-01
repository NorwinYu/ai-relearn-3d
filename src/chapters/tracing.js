import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const T0 = -2.8;
const T1 = 3.0;
const MAXT = 10;

const SPANS = [
  { id: 'agent', name: 'agent.run', start: 0, end: 6.2, depth: 0 },
  { id: 'plan', name: 'llm.plan', start: 0.1, end: 2.0, depth: 1 },
  { id: 'toolA', name: 'tool.search', start: 2.1, end: 3.4, depth: 1 },
  { id: 'toolB', name: 'tool.db', start: 2.1, end: 2.9, depth: 1 },
  { id: 'sum', name: 'llm.summarize', start: 3.5, end: 5.0, depth: 1 },
  { id: 'val', name: 'guard.validate', start: 5.1, end: 6.2, depth: 1 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.6), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { parallel: true, slow: false };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  const xOf = (t) => T0 + (t / MAXT) * (T1 - T0);

  function spans() {
    if (state.slow) {
      return [
        { id: 'agent', name: 'agent.run', start: 0, end: 9.2, depth: 0 },
        { id: 'plan', name: 'llm.plan (P99)', start: 0.1, end: 5.0, depth: 1, slow: true },
        { id: 'toolA', name: 'tool.search', start: 5.1, end: 6.4, depth: 1 },
        { id: 'toolB', name: 'tool.db', start: 5.1, end: 5.9, depth: 1 },
        { id: 'sum', name: 'llm.summarize', start: 6.5, end: 8.0, depth: 1 },
        { id: 'val', name: 'guard.validate', start: 8.1, end: 9.2, depth: 1 },
      ];
    }
    if (state.parallel) return SPANS;
    return SPANS.map((s) => {
      if (s.id === 'toolB') return { ...s, start: 3.4, end: 4.2, delayed: true };
      if (s.id === 'sum') return { ...s, start: 4.3, end: 5.8 };
      if (s.id === 'val') return { ...s, start: 5.9, end: 7.0 };
      return s;
    });
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const list = spans();
    const total = Math.max(...list.map((s) => s.end));

    group.add(sketchCurve([new THREE.Vector3(T0, -1.4, 0), new THREE.Vector3(T1, -1.4, 0)], { color: C.ink, radius: 0.005, opacity: 0.4 }));
    for (let t = 0; t <= MAXT; t += 2) {
      group.add(makeLabel(`${t}s`, { className: 'year', position: new THREE.Vector3(xOf(t), -1.6, 0) }));
    }

    list.forEach((s, i) => {
      const y = 1.5 - s.depth * 0.75 - i * 0.42;
      const x1 = xOf(s.start);
      const x2 = xOf(s.end);
      const critical = ['agent', 'plan', 'toolA', 'sum', 'val'].includes(s.id);
      const g = new THREE.Group();
      g.position.set((x1 + x2) / 2, y, 0);
      g.add(paperCard(Math.max(0.12, x2 - x1), 0.24, { color: s.slow ? 0xf3d3c9 : s.id === 'toolB' && !state.parallel ? 0xf3d3c9 : critical ? 0xf6e6b8 : 0xdfe7f1 }));
      group.add(g);
      const lb = makeLabel(s.name, { className: 'year', position: new THREE.Vector3(x1, y + 0.24, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      lb.center.set(0, 0);
      group.add(lb);
    });

    note.userData.el.textContent = state.slow
      ? `P99 慢请求：一次 llm.plan 从 2.0s 变成 5.0s，总耗时 ${total.toFixed(1)}s——只看平均值会漏掉它`
      : state.parallel
        ? `并行：tool.search 与 tool.db 同时跑，总耗时 ${total.toFixed(1)}s；关键路径 = plan → search → summarize → validate`
        : `串行：tool.db 被推迟到 3.4s，总耗时 ${total.toFixed(1)}s；并行省下的就是这条分支的耗时`;
    controls.text('total', `${total.toFixed(1)}s`);
    controls.text('spans', `${list.length}`);
    controls.text('sample', state.slow ? '慢/错 100%' : '成功 5%');
    controls.set('parallel', state.parallel);
  }

  controls.toggle('parallel', {
    label: '并行工具',
    value: true,
    onChange: (v) => { state.parallel = v; draw(); },
  });
  controls.toggle('slow', {
    label: 'P99 慢请求', value: false,
    onChange: (v) => { state.slow = v; draw(); },
  });
  controls.readout('total', { label: '总耗时' });
  controls.readout('spans', { label: 'span 数' });
  controls.readout('sample', { label: '采样' });

  renderLegend(legend, [
    { color: '#f6e6b8', dot: true, label: '关键路径' },
    { color: '#dfe7f1', dot: true, label: '非关键（可并行）' },
    { color: '#f3d3c9', dot: true, label: '被串行推迟' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'tracing', label: 'Tracing' };
