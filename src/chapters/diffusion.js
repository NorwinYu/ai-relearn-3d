import * as THREE from 'three';
import { C, makeLabel, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const N = 14;
const CELL = 0.24;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.0), new THREE.Vector3(0, 0.65, 0));
  const root = stage.root;
  const state = { step: 0, max: 24, playing: true, t: 0 };

  const grid = new THREE.Group();
  root.add(grid);
  const cells = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.9, CELL * 0.9), new THREE.MeshBasicMaterial({ color: C.paper }));
      m.position.set((j - N / 2) * CELL, (N / 2 - i) * CELL, 0);
      grid.add(m);
      cells.push(m);
    }
  }

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function target(i, j) {
    const x = (j - N / 2) / N;
    const y = (i - N / 2) / N;
    const r = Math.hypot(x, y - 0.05);
    return r > 0.16 && r < 0.3 ? 1 : 0.12;
  }

  function draw() {
    const p = state.step / state.max;
    const noiseAmp = 1 - p;
    cells.forEach((m, k) => {
      const i = Math.floor(k / N);
      const j = k % N;
      const base = target(i, j);
      let v = base + (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1) * noiseAmp;
      v = Math.max(0, Math.min(1, v));
      m.material.color.set(new THREE.Color(C.paper).lerp(new THREE.Color(C.ink), v * 0.85));
    });
    note.userData.el.textContent = `第 ${state.step} / ${state.max} 步：${state.step === 0 ? '纯噪声' : state.step < state.max ? '逐步去噪，轮廓开始出现' : '去噪完成'}`;
    controls.text('step', `${state.step}`);
    controls.text('noise', `${(noiseAmp * 100).toFixed(0)}%`);
  }

  controls.range('step', {
    label: '去噪步数',
    min: 0, max: 24, step: 1, value: 0,
    fmt: (v) => `${v}`,
    onInput: (v) => {
      state.playing = false;
      state.step = v;
      draw();
    },
  });
  const playBtn = document.createElement('button');
  playBtn.className = 'btn tiny';
  playBtn.textContent = '⏸ 暂停';
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
  });
  controls.group(null, playBtn);

  controls.readout('step', { label: '步数' });
  controls.readout('noise', { label: '噪声' });

  renderLegend(legend, [
    { color: '#f4eddd', dot: true, label: '噪声' },
    { color: '#2b2723', dot: true, label: '信号' },
    { color: '#2b2723', label: '每一步预测噪声并减去一点' },
  ]);

  draw();
  const off = stage.onFrame((dt) => {
    if (!state.playing) return;
    state.t += dt;
    if (state.t < 0.12) return;
    state.t = 0;
    state.step = (state.step + 1) % (state.max + 1);
    controls.set('step', state.step);
    draw();
  });
  return () => off();
}

export const meta = { id: 'diffusion', label: 'Diffusion' };
