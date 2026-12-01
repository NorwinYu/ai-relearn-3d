import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const T = 8;
const MODELS = {
  sora: { name: 'Sora', dur: '≤60s', audio: true, res: '1080p' },
  veo: { name: 'Veo', dur: '≤60s', audio: true, res: '1080p' },
  kling: { name: 'Kling', dur: '≤10s', audio: true, res: '1080p' },
  h3: { name: 'MiniMax H3', dur: '4–15s', audio: true, res: '2K' },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.0, 8.8), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { model: 'sora', motion: 0.7, sync: true, temporal: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.0, 0) });
  root.add(note);

  function framePos(i) {
    return [-2.5 + (i % 4) * 1.65, 1.45 - Math.floor(i / 4) * 1.2];
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const m = MODELS[state.model];

    for (let i = 0; i < T; i++) {
      const [x, y] = framePos(i);
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      g.add(paperCard(1.35, 0.85, { color: i === Math.floor(T / 2) ? 0xfff3cf : C.paper }));
      const cx = -0.35 + (i / (T - 1)) * 0.7 * (0.4 + state.motion);
      const ball = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: C.red }));
      ball.position.set(cx, 0.02, 0.03);
      g.add(ball);
      const lb = makeLabel(`t=${i}`, { className: 'year', position: new THREE.Vector3(0, -0.58, 0) });
      lb.userData.el.style.fontSize = '8px';
      g.add(lb);
      group.add(g);
    }

    if (state.temporal) {
      for (let i = 0; i < T - 1; i++) {
        if (i % 4 === 3) continue;
        const [x1, y1] = framePos(i);
        const [x2, y2] = framePos(i + 1);
        group.add(sketchCurve(
          [new THREE.Vector3(x1 + 0.5, y1 + 0.15, -0.02), new THREE.Vector3(x2 - 0.5, y2 + 0.15, -0.02)],
          { color: C.blue, radius: 0.005, opacity: 0.4 },
        ));
      }
    }

    // 音轨
    const ay = -1.35;
    group.add(makeLabel(state.sync ? '音轨（与画面同步）' : '音轨（未对齐）', { className: 'year', position: new THREE.Vector3(-2.6, ay + 0.6, 0) }));
    for (let i = 0; i < 36; i++) {
      const h = state.sync ? 0.12 + Math.abs(Math.sin(i * 0.7)) * 0.35 : 0.12 + (i % 5) * 0.03;
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.05, h), new THREE.MeshBasicMaterial({ color: state.sync ? 0x3d7a52 : 0xbf4327 }));
      bar.position.set(-2.6 + i * 0.15, ay + h / 2, 0);
      group.add(bar);
    }

    note.userData.el.textContent = `${m.name}：${m.dur} · ${m.res} · ${m.audio ? '原生音频' : '无音频'}；时间注意力 ${state.temporal ? '开' : '关'}，音画${state.sync ? '同步' : '未对齐'}`;
    controls.text('dur', m.dur);
    controls.text('res', m.res);
    controls.set('sync', state.sync);
    controls.set('temporal', state.temporal);
  }

  controls.seg('model', {
    label: '模型',
    options: [
      { v: 'sora', label: 'Sora' },
      { v: 'veo', label: 'Veo' },
      { v: 'kling', label: 'Kling' },
      { v: 'h3', label: 'H3' },
    ],
    value: 'sora',
    onChange: (v) => { state.model = v; draw(); },
  });
  controls.range('motion', {
    label: '运动幅度', min: 0, max: 1, step: 0.05, value: 0.7,
    fmt: (v) => `${(v * 100).toFixed(0)}%`,
    onInput: (v) => { state.motion = v; draw(); },
  });
  controls.toggle('temporal', { label: '时间注意力', value: true, onChange: (v) => { state.temporal = v; draw(); } });
  controls.toggle('sync', { label: '音画同步', value: true, onChange: (v) => { state.sync = v; draw(); } });

  controls.readout('dur', { label: '时长' });
  controls.readout('res', { label: '分辨率' });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '运动主体' },
    { color: '#3d7a52', dot: true, label: '音轨' },
    { color: '#2f5b8f', dot: true, label: '跨帧注意力' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'videogen', label: 'Video generation' };
