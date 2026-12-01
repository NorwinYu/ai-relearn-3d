import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject, lerp } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 一个非凸的玩具损失面：碗 + 正弦波纹 */
const LOSS = (x, y) => 0.22 * (x * x + y * y) + 0.45 * Math.sin(2.2 * x) * Math.cos(1.8 * y) + 6;
const GRAD = (x, y) => [
  0.44 * x + 0.45 * 2.2 * Math.cos(2.2 * x) * Math.cos(1.8 * y),
  0.44 * y - 0.45 * 1.8 * Math.sin(2.2 * x) * Math.sin(1.8 * y),
];

const SPAN = 3.0;
const START = [-2.2, 1.95];

function run(opt, lr, mom, steps = 46) {
  let x = START[0], y = START[1];
  let vx = 0, vy = 0, mx = 0, my = 0, sx = 0, sy = 0;
  const path = [[x, y]];
  for (let i = 0; i < steps; i++) {
    const [gx, gy] = GRAD(x, y);
    if (opt === 'sgd') {
      x -= lr * gx; y -= lr * gy;
    } else if (opt === 'momentum') {
      vx = mom * vx - lr * gx; vy = mom * vy - lr * gy;
      x += vx; y += vy;
    } else {
      mx = 0.9 * mx + 0.1 * gx; my = 0.9 * my + 0.1 * gy;
      sx = 0.999 * sx + 0.001 * gx * gx; sy = 0.999 * sy + 0.001 * gy * gy;
      x -= (lr * 3.2 * mx) / (Math.sqrt(sx) + 1e-8);
      y -= (lr * 3.2 * my) / (Math.sqrt(sy) + 1e-8);
    }
    x = Math.max(-SPAN, Math.min(SPAN, x));
    y = Math.max(-SPAN, Math.min(SPAN, y));
    path.push([x, y]);
  }
  return { path, loss: LOSS(x, y) };
}

function makeTexture() {
  const N = 240;
  const canvas = document.createElement('canvas');
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const cream = [251, 247, 236];
  const deep = [122, 106, 74];
  const levels = 14;
  const val = (i, j) => LOSS(-SPAN + (2 * SPAN * j) / (N - 1), -SPAN + (2 * SPAN * i) / (N - 1));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const v = val(i, j);
      const t = Math.max(0, Math.min(1, (v - 5.6) / 4.2));
      const band = Math.floor(t * levels);
      const edge =
        band !== Math.floor(((val(i, Math.min(N - 1, j + 1)) - 5.6) / 4.2) * levels) ||
        band !== Math.floor(((val(Math.min(N - 1, i + 1), j) - 5.6) / 4.2) * levels);
      const shade = edge ? 0.32 : 0.12 + (band / levels) * 0.5;
      const k = i * N + j;
      img.data[k * 4 + 0] = lerp(cream[0], deep[0], shade * (edge ? 1 : t));
      img.data[k * 4 + 1] = lerp(cream[1], deep[1], shade * (edge ? 1 : t));
      img.data[k * 4 + 2] = lerp(cream[2], deep[2], shade * (edge ? 1 : t));
      img.data[k * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 5.4, 5.9), new THREE.Vector3(0, 0, 0));

  const root = stage.root;
  const state = { lr: 0.09, mom: 0.9, t: 0 };

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(SPAN * 2, SPAN * 2),
    new THREE.MeshBasicMaterial({ map: makeTexture(), side: THREE.DoubleSide }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.02;
  root.add(plane);

  const OPT = [
    { id: 'sgd', name: 'SGD', color: C.red, h: 0.06 },
    { id: 'momentum', name: 'Momentum', color: C.blue, h: 0.12 },
    { id: 'adam', name: 'Adam', color: C.green, h: 0.18 },
  ];

  const runs = {};
  const groups = {};
  const balls = {};

  function clearRun() {
    Object.values(groups).forEach((g) => {
      root.remove(g);
      disposeObject(g);
    });
    Object.values(balls).forEach((b) => {
      root.remove(b);
      b.geometry.dispose();
      b.material.dispose();
    });
  }

  function recompute() {
    clearRun();
    OPT.forEach((o) => {
      const r = run(o.id, o.id === 'adam' ? state.lr * 0.5 : state.lr, state.mom);
      runs[o.id] = r;
      const pts = r.path.map(([x, y]) => new THREE.Vector3(x, o.h, y));
      const g = new THREE.Group();
      g.add(sketchCurve(pts, { color: o.color, radius: 0.022, opacity: 0.9, amp: 0.004, segments: pts.length * 3 }));
      root.add(g);
      groups[o.id] = g;

      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshLambertMaterial({ color: o.color }));
      root.add(ball);
      balls[o.id] = ball;
    });
    state.t = 0;
    controls.text('sgd', runs.sgd.loss.toFixed(2));
    controls.text('mom', runs.momentum.loss.toFixed(2));
    controls.text('adam', runs.adam.loss.toFixed(2));
  }

  controls.range('lr', {
    label: '学习率',
    min: 0.01,
    max: 0.25,
    step: 0.005,
    value: state.lr,
    fmt: (v) => v.toFixed(3),
    onInput: (v) => {
      state.lr = v;
      recompute();
    },
  });
  controls.range('mom', {
    label: '动量 β',
    min: 0.5,
    max: 0.99,
    step: 0.01,
    value: state.mom,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.mom = v;
      recompute();
    },
  });
  controls.button({ label: '重跑', onClick: () => recompute() });

  controls.readout('sgd', { label: 'SGD loss' });
  controls.readout('mom', { label: 'Momentum' });
  controls.readout('adam', { label: 'Adam' });

  root.add(makeLabel('起点', { className: 'note', position: new THREE.Vector3(START[0], 0.35, START[1]) }));
  root.add(makeLabel('等高线越密 = 越陡；小球 = 参数 (w₁, w₂)', {
    className: 'note',
    position: new THREE.Vector3(0, 2.62, 0),
  }));

  renderLegend(legend, [
    { color: '#bf4327', label: 'SGD：方向 = 负梯度' },
    { color: '#2f5b8f', label: 'Momentum：累积速度，冲过小坑' },
    { color: '#3d7a52', label: 'Adam：按维度自适应步长' },
  ]);

  recompute();

  const off = stage.onFrame((dt) => {
    state.t += dt * 22;
    OPT.forEach((o) => {
      const r = runs[o.id];
      if (!r) return;
      const i = Math.min(r.path.length - 1, Math.floor(state.t));
      const [x, y] = r.path[i];
      balls[o.id].position.set(x, o.h + 0.05, y);
    });
    if (state.t > 55) state.t = 0;
  });

  return () => off();
}

export const meta = { id: 'optimizer', label: 'Optimizers' };
