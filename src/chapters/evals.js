import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { order: 'ab', long: true, gap: 0.4, pos: 0.35 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function scores() {
    const base = 8.5;
    let a = base - state.gap;
    let b = base;
    if (state.order === 'ab') a += state.pos; else b += state.pos;
    if (state.long) b += 0.4;
    return { a: Math.min(10, a), b: Math.min(10, b) };
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const s = scores();
    const cards = [
      { x: -2.1, t: '回答 A', body: '简洁、正确，但只有 3 行', color: 0xf7f1e2, v: s.a },
      { x: 2.1, t: '回答 B', body: state.long ? '同样正确，但写了 12 行' : '简洁、正确（5 行）', color: 0xf7f1e2, v: s.b },
    ];
    cards.forEach((c) => {
      const g = new THREE.Group();
      g.position.set(c.x, 1.4, 0);
      g.add(paperCard(2.4, 1.15, { color: c.color }));
      const t = makeLabel(c.t, { position: new THREE.Vector3(0, 0.36, 0.04) });
      g.add(t);
      const b = makeLabel(c.body, { className: 'year', position: new THREE.Vector3(0, 0.05, 0.04) });
      b.userData.el.style.fontSize = '9px';
      g.add(b);
      group.add(g);
    });

    const judge = new THREE.Group();
    judge.position.set(0, -0.1, 0);
    judge.add(paperCard(2.6, 0.7, { color: 0xe8dff0 }));
    judge.add(makeLabel('LLM-as-judge：谁更好？', { position: new THREE.Vector3(0, 0.15, 0.04) }));
    const jl = makeLabel(state.order === 'ab' ? 'A 在前，B 在后' : 'B 在前，A 在后', { className: 'year', position: new THREE.Vector3(0, -0.12, 0.04) });
    jl.userData.el.style.fontSize = '8.5px';
    judge.add(jl);
    group.add(judge);

    [['A', s.a, -1.6], ['B', s.b, 1.6]].forEach(([name, v, x]) => {
      const track = paperCard(2.2, 0.2, { color: 0xefe7d4 });
      track.position.set(x, -1.15, 0);
      group.add(track);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(2.2 * (v / 10), 0.15), new THREE.MeshBasicMaterial({ color: name === 'A' ? C.blue : C.green }));
      fill.position.set(x - 1.1 + (2.2 * (v / 10)) / 2, -1.15, 0.03);
      group.add(fill);
      const lb = makeLabel(`${name} ${v.toFixed(2)}`, { className: 'year', position: new THREE.Vector3(x, -0.9, 0.04) });
      group.add(lb);
    });

    const bias = (s.b - s.a) - state.gap;
    note.userData.el.textContent = `A ${s.a.toFixed(2)}，B ${s.b.toFixed(2)}；质量差 ${state.gap.toFixed(2)}，评委偏差 ${bias.toFixed(2)}（位置 +${state.pos}，长度 ${state.long ? '+0.4' : '0'}）`;
    controls.text('a', s.a.toFixed(2));
    controls.text('b', s.b.toFixed(2));
    controls.text('bias', bias.toFixed(2));
  }

  controls.seg('order', {
    label: '顺序',
    options: [{ v: 'ab', label: 'A 先' }, { v: 'ba', label: 'B 先' }],
    value: 'ab',
    onChange: (v) => { state.order = v; draw(); },
  });
  controls.toggle('long', { label: 'B 更长', value: true, onChange: (v) => { state.long = v; draw(); } });
  controls.range('gap', {
    label: '真实质量差', min: 0, max: 1.5, step: 0.05, value: 0.4,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => { state.gap = v; draw(); },
  });

  controls.readout('a', { label: 'A 得分' });
  controls.readout('b', { label: 'B 得分' });
  controls.readout('bias', { label: '评委偏差' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '回答 A' },
    { color: '#3d7a52', dot: true, label: '回答 B' },
    { color: '#bf4327', dot: true, label: '偏差 = 分数差 − 真实质量差' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'evals', label: 'Evals' };
