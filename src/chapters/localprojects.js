import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const STRATA = [
  { t: '桌面 App（GUI 会话）', c: 0xf6e6b8 },
  { t: 'Terminal / CLI', c: 0xf6e6b8 },
  { t: '引擎（自动选卡）', c: 0xdfe7f1 },
  { t: 'NVIDIA / AMD / Intel / Apple', c: 0xe6e1d4 },
];
const MAYA = [
  { t: 'OpenAI / Anthropic 兼容 API', c: 0xdfe7f1 },
  { t: 'Server + Dashboard', c: 0xf6e6b8 },
  { t: '引擎（多卡调度）', c: 0xdfe7f1 },
  { t: '量化工具（1–4bit）', c: 0xf3d3c9 },
  { t: '1–16 张 NVIDIA / AMD', c: 0xe6e1d4 },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.8), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { mode: 'both', offload: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.1, 0) });
  root.add(note);

  function column(x, items, title, active, tint) {
    group.add(makeLabel(title, { className: 'note', position: new THREE.Vector3(x, 2.85, 0) }));
    const top = 2.3;
    const step = 0.72;
    items.forEach((it, i) => {
      const y = top - i * step;
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      const card = paperCard(2.35, 0.55, { color: active ? it.c : 0xefe9da });
      g.add(card);
      const lb = makeLabel(it.t, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '10px';
      if (!active) lb.userData.el.style.opacity = '0.45';
      g.add(lb);
      group.add(g);
    });
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const showS = state.mode === 'both' || state.mode === 'strata';
    const showM = state.mode === 'both' || state.mode === 'maya';
    if (showS) column(-1.85, STRATA, 'Strata', state.mode === 'strata' || state.mode === 'both', C.yellow);
    if (showM) column(1.75, MAYA, 'Project Maya', state.mode === 'maya' || state.mode === 'both', C.blue);

    if (state.offload) {
      const gpu = new THREE.Group();
      gpu.position.set(0.2, -1.45, 0);
      gpu.add(paperCard(1.15, 0.45, { color: 0xdfe7f1 }));
      gpu.add(makeLabel('显存：常驻 + top-k 专家', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(gpu);

      const ram = new THREE.Group();
      ram.position.set(2.35, -1.45, 0);
      ram.add(paperCard(1.25, 0.45, { color: 0xe6e1d4 }));
      ram.add(makeLabel('内存 / SSD：其余专家', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(ram);

      group.add(sketchCurve(
        [new THREE.Vector3(0.85, -1.45, 0.01), new THREE.Vector3(1.65, -1.45, 0.01)],
        { color: C.red, radius: 0.007, opacity: 0.6 },
      ));
      group.add(makeLabel('按路由搬运', { className: 'year', position: new THREE.Vector3(1.25, -1.25, 0) }));
    }

    const map = {
      both: '左边 Strata、右边 Maya；两者共用「量化 + 专家 offload + KV 管理」这套底座',
      strata: 'Strata：桌面 App + Terminal + 引擎，重体验与自动选卡',
      maya: 'Project Maya：API + Server + Dashboard + 量化工具，重多卡与私有化',
    };
    note.userData.el.textContent = map[state.mode];
    controls.text('form', state.mode === 'strata' ? '桌面应用' : state.mode === 'maya' ? '私有化服务' : '两类');
    controls.set('mode', state.mode);
    controls.set('offload', state.offload);
  }

  controls.seg('mode', {
    label: '看哪个',
    options: [
      { v: 'both', label: '并排' },
      { v: 'strata', label: 'Strata' },
      { v: 'maya', label: 'Maya' },
    ],
    value: 'both',
    onChange: (v) => { state.mode = v; draw(); },
  });
  controls.toggle('offload', {
    label: '专家 offload',
    value: true,
    onChange: (v) => { state.offload = v; draw(); },
  });
  controls.readout('form', { label: '形态' });

  renderLegend(legend, [
    { color: '#f6e6b8', dot: true, label: '界面 / 服务层' },
    { color: '#dfe7f1', dot: true, label: '引擎 / API' },
    { color: '#f3d3c9', dot: true, label: '量化工具' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'localprojects', label: 'Strata / Maya' };
