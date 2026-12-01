import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const T = 8;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.0, 8.6), new THREE.Vector3(0, 0.55, 0));
  const root = stage.root;
  const state = { t: 3, attn: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.8, 0) });
  root.add(note);

  function framePos(i) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return [-2.55 + col * 1.7, 1.1 - row * 1.25];
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }

    for (let i = 0; i < T; i++) {
      const [x, y] = framePos(i);
      const g = new THREE.Group();
      g.position.set(x, y, 0);
      g.add(paperCard(1.4, 0.9, { color: i === state.t ? 0xfff3cf : C.paper }));
      const cx = -0.35 + (i / (T - 1)) * 0.7;
      const ball = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: C.red }));
      ball.position.set(cx, 0.02, 0.03);
      g.add(ball);
      const lb = makeLabel(`t=${i}`, { className: 'year', position: new THREE.Vector3(0, -0.62, 0) });
      lb.userData.el.style.fontSize = '9px';
      g.add(lb);
      group.add(g);
    }

    if (state.attn) {
      for (let i = 0; i < T - 1; i++) {
        if (i % 4 === 3) continue;
        const [x1, y1] = framePos(i);
        const [x2, y2] = framePos(i + 1);
        group.add(sketchCurve(
          [new THREE.Vector3(x1 + 0.5, y1 + 0.2, -0.02), new THREE.Vector3(x2 - 0.5, y2 + 0.2, -0.02)],
          { color: C.blue, radius: 0.005, opacity: 0.45 },
        ));
      }
    }

    note.userData.el.textContent = state.attn
      ? `时间注意力跨帧连接：第 ${state.t} 帧会参考前后帧，动作才连贯；显存随帧数增长`
      : '去掉时间注意力：每帧独立去噪，画面会闪、物体跳变';
    controls.text('t', `${state.t}`);
    controls.text('tokens', `${T}×32×32`);
  }

  controls.range('t', {
    label: '当前帧',
    min: 0, max: T - 1, step: 1, value: state.t,
    fmt: (v) => `t=${v}`,
    onInput: (v) => { state.t = v; draw(); },
  });
  controls.toggle('attn', {
    label: '时间注意力',
    value: true,
    onChange: (v) => { state.attn = v; draw(); },
  });
  controls.readout('t', { label: '帧' });
  controls.readout('tokens', { label: '时空 token' });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '运动目标' },
    { color: '#2f5b8f', dot: true, label: '跨帧注意力' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'video', label: 'Video' };
