import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const T = 18;
const F = 10;
const TOKENS = ['你', '好', '，', '今', '天', '天', '气'];

function envelope(i) {
  return 0.25 + 0.75 * Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.13));
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.6), new THREE.Vector3(0, 0.55, 0));
  const root = stage.root;
  const state = { noise: 0.15, dir: 'asr' };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.85, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    // 波形
    const wx = -2.95;
    group.add(makeLabel('波形 16kHz', { className: 'year', position: new THREE.Vector3(wx, 1.85, 0) }));
    for (let i = 0; i < T; i++) {
      const h = Math.min(1.1, envelope(i) * (0.6 + state.noise * 0.6));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, h), new THREE.MeshBasicMaterial({ color: 0x2f5b8f }));
      m.position.set(wx + i * 0.078, 0.9, 0);
      group.add(m);
    }

    // mel 频谱
    const mx = -1.0;
    group.add(makeLabel('log-mel（帧 × 频带）', { className: 'year', position: new THREE.Vector3(mx + 0.65, 1.85, 0) }));
    for (let i = 0; i < T; i++) {
      for (let f = 0; f < F; f++) {
        const e = envelope(i) * Math.exp(-f * 0.18);
        const v = Math.max(0, Math.min(1, e + (Math.sin(i * 7 + f * 3) * 0.5 + 0.5) * state.noise));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paper).lerp(new THREE.Color(C.ink), v) }));
        m.position.set(mx + i * 0.078, 1.35 - f * 0.078, 0);
        group.add(m);
      }
    }

    // token
    const tx = 1.55;
    group.add(makeLabel('token', { className: 'year', position: new THREE.Vector3(tx + 0.5, 1.85, 0) }));
    TOKENS.forEach((t, i) => {
      const g = new THREE.Group();
      g.position.set(tx + (i % 4) * 0.44, 1.0 - Math.floor(i / 4) * 0.5, 0);
      g.add(paperCard(0.38, 0.38, { color: C.paper }));
      g.add(makeLabel(t, { position: new THREE.Vector3(0, 0, 0.03) }));
      group.add(g);
    });

    // 方向箭头
    const dir = state.dir === 'asr' ? 1 : -1;
    const y = 0.15;
    group.add(sketchCurve(
      [new THREE.Vector3(-0.95, y, 0), new THREE.Vector3(-0.35, y, 0)],
      { color: C.red, radius: 0.008, opacity: 0.75 },
    ));
    group.add(sketchCurve(
      [new THREE.Vector3(0.55, y, 0), new THREE.Vector3(1.25, y, 0)],
      { color: C.red, radius: 0.008, opacity: 0.75 },
    ));
    group.add(makeLabel(state.dir === 'asr' ? 'ASR：波形 → mel → token' : 'TTS：token → 声学特征 → 波形', {
      className: 'year', position: new THREE.Vector3(0.1, y - 0.3, 0),
    }));

    note.userData.el.textContent = `噪声 ${(state.noise * 100).toFixed(0)}%：mel 越糊，ASR 越容易错；流式延迟预算通常 300–800ms`;
    controls.text('tok', `${TOKENS.length}`);
    controls.text('lat', state.dir === 'asr' ? '320ms' : '180ms');
    controls.set('dir', state.dir);
  }

  controls.range('noise', {
    label: '噪声',
    min: 0, max: 1, step: 0.05, value: state.noise,
    fmt: (v) => `${(v * 100).toFixed(0)}%`,
    onInput: (v) => { state.noise = v; draw(); },
  });
  controls.seg('dir', {
    label: '方向',
    options: [{ v: 'asr', label: 'ASR 识别' }, { v: 'tts', label: 'TTS 合成' }],
    value: 'asr',
    onChange: (v) => { state.dir = v; draw(); },
  });

  controls.readout('tok', { label: 'token' });
  controls.readout('lat', { label: '首包延迟' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '波形 / mel 特征' },
    { color: '#bf4327', dot: true, label: '识别或合成的方向' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'speech', label: 'Speech' };
