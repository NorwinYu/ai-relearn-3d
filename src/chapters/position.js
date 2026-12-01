import * as THREE from 'three';
import { C, makeLabel, sketchCurve, arrowLine, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const N = 6;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 2.2, 8.6), new THREE.Vector3(0, 0.9, 0));

  const root = stage.root;
  const state = { i: 4, j: 1, omega: 32, mode: 'rope' };

  const CXY = new THREE.Vector3(0, 1.9, 0);
  const R = 1.15;

  /* 单位圆 */
  const circle = [];
  for (let k = 0; k <= 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    circle.push(new THREE.Vector3(CXY.x + Math.cos(a) * R, CXY.y + Math.sin(a) * R, 0));
  }
  root.add(sketchCurve(circle, { color: C.ink, radius: 0.008, opacity: 0.28, segments: 100 }));

  /* 向量 */
  const qArrow = new THREE.Group();
  const kArrow = new THREE.Group();
  root.add(qArrow, kArrow);

  const angleLabel = makeLabel('', { className: 'note', position: new THREE.Vector3(0, CXY.y + R + 0.35, 0) });
  root.add(angleLabel);

  const cosLabel = makeLabel('', { className: 'year', position: new THREE.Vector3(0, CXY.y - R - 0.32, 0) });
  root.add(cosLabel);

  /* 底部 token 刻度 */
  const tickGroup = new THREE.Group();
  root.add(tickGroup);
  const tickLabels = [];
  for (let i = 0; i < N; i++) {
    const x = (i - (N - 1) / 2) * 0.95;
    const a = (i * state.omega * Math.PI) / 180;
    tickGroup.add(
      sketchCurve(
        [new THREE.Vector3(x, -0.55, 0), new THREE.Vector3(x + Math.cos(a) * 0.28, -0.55 + Math.sin(a) * 0.28, 0)],
        { color: C.ink, radius: 0.008, opacity: 0.45 },
      ),
    );
    const lab = makeLabel(`t${i}`, { className: 'year', position: new THREE.Vector3(x, -1.0, 0) });
    tickGroup.add(lab);
    tickLabels.push(lab);
  }
  tickGroup.add(makeLabel('每个位置一个固定转速：位置越靠后，转得越多', {
    className: 'note',
    position: new THREE.Vector3(0, -1.45, 0),
  }));
  tickGroup.add(makeLabel('绝对编码给每个位置加一个固定向量；RoPE 把位置变成旋转，点积只依赖 i−j', {
    className: 'year',
    position: new THREE.Vector3(0, -1.85, 0),
  }));

  function clear(g) {
    while (g.children.length) {
      const c = g.children[0];
      g.remove(c);
      disposeObject(c);
    }
  }

  function draw() {
    const ai = (state.i * state.omega * Math.PI) / 180;
    const aj = (state.j * state.omega * Math.PI) / 180;
    clear(qArrow);
    clear(kArrow);

    const qi = new THREE.Vector3(CXY.x + Math.cos(ai) * R, CXY.y + Math.sin(ai) * R, 0.02);
    const kj = new THREE.Vector3(CXY.x + Math.cos(aj) * R, CXY.y + Math.sin(aj) * R, 0.02);

    qArrow.add(arrowLine(CXY.clone().setZ(0.02), qi, { color: C.red, radius: 0.018, opacity: 1, head: 0.1 }));
    kArrow.add(arrowLine(CXY.clone().setZ(0.03), kj, { color: C.blue, radius: 0.018, opacity: 1, head: 0.1 }));

    qArrow.add(makeLabel('q', { className: 'note', position: qi.clone().add(new THREE.Vector3(0.18, 0.1, 0)) }));
    kArrow.add(makeLabel('k', { className: 'blue', position: kj.clone().add(new THREE.Vector3(0.18, -0.15, 0)) }));

    const delta = Math.abs(state.i - state.j) * state.omega;
    const cos = Math.cos((delta * Math.PI) / 180);
    angleLabel.userData.el.textContent = `Δ = |i − j| · ω = ${Math.round(delta)}°`;
    cosLabel.userData.el.textContent = `q·k ∝ cos(${Math.round(delta)}°) = ${cos.toFixed(2)}`;

    tickLabels.forEach((lab, i) => {
      const on = i === state.i || i === state.j;
      lab.userData.el.style.color = on ? 'var(--red)' : '';
      lab.userData.el.style.fontSize = on ? '12px' : '10px';
    });
  }

  /* ---------------- 控件 ---------------- */
  ['i', 'j'].forEach((key) => {
    controls.range(key, {
      label: `位置 ${key}`,
      min: 0,
      max: N - 1,
      step: 1,
      value: state[key],
      fmt: (v) => v.toFixed(0),
      onInput: (v) => {
        state[key] = v;
        draw();
      },
    });
  });

  controls.range('omega', {
    label: '转速 ω',
    min: 12,
    max: 55,
    step: 1,
    value: state.omega,
    fmt: (v) => `${v.toFixed(0)}°`,
    onInput: (v) => {
      state.omega = v;
      draw();
    },
  });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: 'query（按位置旋转）' },
    { color: '#2f5b8f', dot: true, label: 'key（按位置旋转）' },
    { color: '#2b2723', label: '点积只取决于两个位置的夹角' },
  ]);

  draw();

  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'position', label: 'RoPE' };
