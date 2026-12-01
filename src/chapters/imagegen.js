import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const ARCH = {
  unet: { name: 'UNet（SDXL）', params: '2.6B' },
  dit: { name: 'DiT（FLUX）', params: '12B' },
  cascade: { name: '级联扩散（Imagen）', params: '多阶段' },
  qwen: { name: 'Single-Stream DiT（Qwen 2.1）', params: '7B' },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.6), new THREE.Vector3(0, 0.55, 0));
  const root = stage.root;
  const state = { arch: 'dit', cnet: true, lora: false, ipa: false, cfg: 7, steps: 28 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  const XS = [-3.05, -1.8, -0.55, 0.7, 1.95, 3.1];
  const NAMES = ['提示词', '文本编码', '潜空间噪声', '去噪骨干', 'VAE 解码', '图像'];

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    const arch = ARCH[state.arch];
    XS.forEach((x, i) => {
      const g = new THREE.Group();
      g.position.set(x, 1.35, 0);
      g.add(paperCard(1.05, 0.62, { color: i === 3 ? 0xdfe7f1 : C.paper }));
      const lb = makeLabel(i === 3 ? arch.name : NAMES[i], { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = i === 3 ? '8px' : '9px';
      g.add(lb);
      group.add(g);
      if (i < XS.length - 1) {
        group.add(sketchCurve(
          [new THREE.Vector3(x + 0.55, 1.35, 0.01), new THREE.Vector3(XS[i + 1] - 0.55, 1.35, 0.01)],
          { color: C.ink, radius: 0.005, opacity: 0.35 },
        ));
      }
    });

    // 条件分支
    const extras = [];
    if (state.cnet) extras.push({ x: -0.55, label: 'ControlNet（边缘/深度/姿态）' });
    if (state.lora) extras.push({ x: 0.7, label: 'LoRA（风格/角色）' });
    if (state.ipa) extras.push({ x: -1.8, label: 'IP-Adapter（参考图）' });

    extras.forEach((e, i) => {
      const y = 0.25 - i * 0.45;
      const g = new THREE.Group();
      g.position.set(e.x, y, 0);
      g.add(paperCard(1.5, 0.35, { color: 0xf6e6b8 }));
      const lb = makeLabel(e.label, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '8px';
      g.add(lb);
      group.add(g);
      group.add(sketchCurve(
        [new THREE.Vector3(e.x, y + 0.2, 0.01), new THREE.Vector3(e.x, 1.0, 0.01)],
        { color: C.blue, radius: 0.005, opacity: 0.45 },
      ));
    });

    const cost = (state.steps / 28) * (state.arch === 'dit' ? 1.6 : 1);
    note.userData.el.textContent = `${arch.name} · ${arch.params} 参数；${state.steps} 步、CFG ${state.cfg.toFixed(0)}；条件分支 ${extras.length} 条`;
    controls.text('params', arch.params);
    controls.text('steps', `${state.steps}`);
    controls.text('cfg', `${state.cfg.toFixed(0)}`);
    controls.text('cost', `${cost.toFixed(1)}×`);
  }

  controls.seg('arch', {
    label: '骨干',
    options: [
      { v: 'unet', label: 'UNet' },
      { v: 'dit', label: 'DiT' },
      { v: 'cascade', label: '级联' },
      { v: 'qwen', label: 'Qwen 2.1' },
    ],
    value: 'dit',
    onChange: (v) => { state.arch = v; draw(); },
  });
  controls.toggle('cnet', { label: 'ControlNet', value: true, onChange: (v) => { state.cnet = v; draw(); } });
  controls.toggle('lora', { label: 'LoRA', value: false, onChange: (v) => { state.lora = v; draw(); } });
  controls.toggle('ipa', { label: 'IP-Adapter', value: false, onChange: (v) => { state.ipa = v; draw(); } });
  controls.range('cfg', {
    label: 'CFG', min: 1, max: 15, step: 0.5, value: 7,
    fmt: (v) => v.toFixed(1),
    onInput: (v) => { state.cfg = v; draw(); },
  });
  controls.range('steps', {
    label: '步数', min: 4, max: 40, step: 2, value: 28,
    fmt: (v) => `${v}`,
    onInput: (v) => { state.steps = v; draw(); },
  });

  controls.readout('params', { label: '参数量' });
  controls.readout('steps', { label: '步数' });
  controls.readout('cfg', { label: 'CFG' });
  controls.readout('cost', { label: '相对成本' });

  renderLegend(legend, [
    { color: '#dfe7f1', dot: true, label: '去噪骨干（UNet / DiT / 级联）' },
    { color: '#f6e6b8', dot: true, label: '条件分支：结构 / 风格 / 参考图' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'imagegen', label: 'Image generation' };
