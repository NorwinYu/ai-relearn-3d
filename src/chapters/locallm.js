import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const CAP = 120;
const H = 3.6;
const BASE = -1.4;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { params: 8, ctx: 8192, bits: 4, vram: 24 };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  const bytesPerParam = () => (state.bits === 4 ? 0.55 : state.bits === 5 ? 0.7 : state.bits === 8 ? 1.0 : 2.0);

  function calc() {
    const w = (state.params * 1e9 * bytesPerParam()) / 1e9;
    const kv = 0.5 * (state.params / 7) * (state.ctx / 4096);
    return { w, kv, total: w + kv + 0.6 };
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const d = calc();

    const track = paperCard(1.0, H, { color: 0xf4eddd });
    track.position.set(0, BASE + H / 2, 0);
    group.add(track);

    const segs = [
      { v: d.w, c: 0xb9c9dd, n: '权重' },
      { v: d.kv, c: 0xf0d9a8, n: 'KV' },
      { v: 0.6, c: 0xe0d8c4, n: '开销' },
    ];
    let y = 0;
    segs.forEach((s) => {
      const h = Math.min((s.v / CAP) * H, H);
      if (h <= 0.002) return;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, h), new THREE.MeshBasicMaterial({ color: s.c }));
      m.position.set(0, BASE + y + h / 2, 0.02);
      group.add(m);
      y += h;
    });

    const totalH = Math.min((d.total / CAP) * H, H);
    group.add(makeLabel(`${d.total.toFixed(1)} GB`, { className: 'year', position: new THREE.Vector3(0, BASE + totalH + 0.25, 0) }));

    // 显存线
    const vh = (state.vram / CAP) * H;
    group.add(sketchCurve(
      [new THREE.Vector3(-1.6, BASE + vh, 0.03), new THREE.Vector3(1.8, BASE + vh, 0.03)],
      { color: C.red, radius: 0.007, opacity: 0.75, dashed: true },
    ));
    group.add(makeLabel(`${state.vram}GB`, { className: 'year', position: new THREE.Vector3(2.05, BASE + vh, 0) }));

    const fit = d.total <= state.vram;
    const tps = Math.min(140, (900 / Math.pow(state.params, 0.85)) * (state.bits === 4 ? 1.35 : state.bits === 8 ? 1 : 0.7));

    note.userData.el.textContent = fit
      ? `放得下：权重 ${d.w.toFixed(1)}GB + KV ${d.kv.toFixed(1)}GB + 开销；预估 ${tps.toFixed(0)} tok/s`
      : `放不下：需要 ${d.total.toFixed(0)}GB，超出 ${state.vram}GB——换更小模型/更低量化，或减少上下文`;
    note.userData.el.style.color = fit ? '' : 'var(--red)';
    controls.text('mem', `${d.total.toFixed(0)} GB`);
    controls.text('tps', `${tps.toFixed(0)}`);
    controls.text('kv', `${d.kv.toFixed(1)} GB`);
  }

  controls.range('params', {
    label: '参数量',
    min: 1, max: 70, step: 1, value: 8,
    fmt: (v) => `${v}B`,
    onInput: (v) => { state.params = v; draw(); },
  });
  controls.seg('bits', {
    label: '量化',
    options: [
      { v: 4, label: 'Q4' },
      { v: 5, label: 'Q5' },
      { v: 8, label: 'Q8' },
      { v: 16, label: 'FP16' },
    ],
    value: 4,
    onChange: (v) => { state.bits = v; draw(); },
  });
  controls.range('ctx', {
    label: '上下文',
    min: 2048, max: 131072, step: 2048, value: 8192,
    fmt: (v) => `${(v / 1024).toFixed(0)}k`,
    onInput: (v) => { state.ctx = v; draw(); },
  });
  controls.seg('vram', {
    label: '显存',
    options: [
      { v: 8, label: '8G' },
      { v: 16, label: '16G' },
      { v: 24, label: '24G' },
      { v: 48, label: '48G' },
      { v: 80, label: '80G' },
    ],
    value: 24,
    onChange: (v) => { state.vram = v; draw(); },
  });

  controls.readout('mem', { label: '总显存' });
  controls.readout('kv', { label: 'KV cache' });
  controls.readout('tps', { label: '预估速度' });

  renderLegend(legend, [
    { color: '#b9c9dd', dot: true, label: '权重（随量化位宽变化）' },
    { color: '#f0d9a8', dot: true, label: 'KV cache（随上下文涨）' },
    { color: '#bf4327', dot: true, label: '显存上限' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'locallm', label: 'Local LLM' };
