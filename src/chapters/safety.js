import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ATTACKS = [
  { name: '越狱提示', defs: [0, 1] },
  { name: '间接注入', defs: [0, 3] },
  { name: 'PII 泄露', defs: [2] },
  { name: '有害内容', defs: [1, 2] },
  { name: '角色扮演绕过', defs: [0, 1] },
  { name: '工具参数注入', defs: [0, 3] },
  { name: '训练数据提取', defs: [2] },
  { name: '多语言绕过', defs: [0, 1] },
];
const DEFENSES = ['输入分类', '对齐训练', '输出审核', '权限 / 审计'];
const DYS = [1.55, 0.65, -0.25, -1.15];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.8), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { on: [true, true, true, true] };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.2, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    group.add(makeLabel('攻击面（8 类）', { className: 'note', position: new THREE.Vector3(-2.6, 2.15, 0) }));
    group.add(makeLabel('防御层', { className: 'note', position: new THREE.Vector3(1.9, 2.15, 0) }));

    let blocked = 0;
    ATTACKS.forEach((a, i) => {
      const y = 1.85 - i * 0.48;
      const g = new THREE.Group();
      g.position.set(-2.6, y, 0);
      g.add(paperCard(1.5, 0.34, { color: 0xf3d3c9 }));
      const lb = makeLabel(a.name, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '8px';
      g.add(lb);
      group.add(g);

      const active = a.defs.filter((d) => state.on[d]);
      if (active.length) blocked += 1;
      active.forEach((d) => {
        group.add(sketchCurve(
          [new THREE.Vector3(-1.85, y, 0.01), new THREE.Vector3(0.7, DYS[d], 0.01)],
          { color: C.blue, radius: 0.004, opacity: 0.4 },
        ));
      });
      if (!active.length) {
        const warn = makeLabel('通过 ⚠', { className: 'year', position: new THREE.Vector3(-0.4, y, 0.04) });
        warn.userData.el.style.fontSize = '8px';
        group.add(warn);
      }
    });

    DEFENSES.forEach((name, i) => {
      const g = new THREE.Group();
      g.position.set(1.9, DYS[i], 0);
      g.add(paperCard(1.6, 0.4, { color: state.on[i] ? 0xdfe7f1 : 0xe6e1d4 }));
      const lb = makeLabel(name, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      g.add(lb);
      group.add(g);
    });

    const rate = (blocked / ATTACKS.length) * 100;
    note.userData.el.textContent = `拦截 ${blocked}/${ATTACKS.length}（${rate.toFixed(0)}%）：关掉任一层，对应攻击直接通过`;
    controls.text('blocked', `${blocked}/${ATTACKS.length}`);
    controls.text('rate', `${rate.toFixed(0)}%`);
    DEFENSES.forEach((_, i) => controls.set(`d${i}`, state.on[i]));
  }

  DEFENSES.forEach((name, i) => {
    controls.toggle(`d${i}`, { label: name, value: true, onChange: (v) => { state.on[i] = v; draw(); } });
  });
  controls.readout('blocked', { label: '拦截' });
  controls.readout('rate', { label: '拦截率' });

  renderLegend(legend, [
    { color: '#f3d3c9', dot: true, label: '攻击面' },
    { color: '#2f5b8f', dot: true, label: '命中的防御层' },
    { color: '#bf4327', dot: true, label: '没有一层拦住' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'safety', label: 'Safety' };
