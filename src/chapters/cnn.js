import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 9×9 的合成图：一条斜边 + 一条竖条 */
function makeImage() {
  const N = 9;
  const img = [];
  for (let i = 0; i < N; i++) {
    const row = [];
    for (let j = 0; j < N; j++) {
      const disc = (i - 3.5) ** 2 + (j - 3.5) ** 2 <= 8.5;
      const bar = j >= 6 && j <= 7 && i >= 1;
      row.push(disc || bar ? 1 : 0);
    }
    img.push(row);
  }
  return img;
}

const KERNELS = {
  edge: { label: '边缘', k: [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]] },
  vedge: { label: '竖边', k: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]] },
  blur: { label: '模糊', k: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]] },
};

const N = 9;
const CELL = 0.25;
const STEP = CELL + 0.035;
const IMG_X = -2.1;
const MAP_X = 2.0;

export function mount({ stage, controls, legend, onNavigate }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.6), new THREE.Vector3(0, 0.15, 0));

  const root = stage.root;
  const state = { preset: 'edge', stride: 1, playing: true, cursor: 0, timer: 0 };

  const img = makeImage();
  const imgCells = [];
  const mapCells = [];
  let positions = [];
  let mapGroup = new THREE.Group();
  let windowFrame = new THREE.Group();

  /* ---------------- 输入图 ---------------- */
  const imgGroup = new THREE.Group();
  root.add(imgGroup);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const v = img[i][j];
      const cell = new THREE.Mesh(
        new THREE.PlaneGeometry(CELL, CELL),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paper).lerp(new THREE.Color(C.ink), v * 0.82) }),
      );
      cell.position.set(IMG_X + (j - 4) * STEP, (4 - i) * STEP, 0);
      imgGroup.add(cell);
      imgCells.push(cell);
    }
  }
  root.add(makeLabel('输入 9×9', { className: 'year', position: new THREE.Vector3(IMG_X, 1.42, 0) }));
  {
    const h = 4.5 * STEP;
    const pts = [];
    const corners = [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]];
    for (let c = 0; c < 4; c++) {
      for (let k = 0; k < 8; k++) {
        const [x0, y0] = corners[c];
        const [x1, y1] = corners[c + 1];
        pts.push(new THREE.Vector3(IMG_X + x0 + (x1 - x0) * (k / 8), y0 + (y1 - y0) * (k / 8), 0.01));
      }
    }
    root.add(sketchCurve(pts.concat([pts[0]]), { color: C.ink, radius: 0.008, opacity: 0.4, amp: 0.003, segments: 60 }));
  }

  /* ---------------- 卷积核示意 ---------------- */
  const kernGroup = new THREE.Group();
  kernGroup.position.set(0, 1.5, 0);
  root.add(kernGroup);
  const kernLabel = makeLabel('', { className: 'year', position: new THREE.Vector3(0, 0.55, 0) });
  kernGroup.add(kernLabel);
  const kernCells = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ color: C.paperLo }));
      c.position.set((j - 1) * 0.2, (1 - i) * 0.2, 0);
      kernGroup.add(c);
      kernCells.push(c);
    }
  }

  /* ---------------- 特征图 ---------------- */
  function rebuildFeature() {
    root.remove(mapGroup);
    disposeObject(mapGroup);
    mapGroup = new THREE.Group();
    root.add(mapGroup);
    mapCells.length = 0;

    const outN = state.stride === 1 ? 7 : 4;
    const span = (outN - 1) * STEP;
    for (let i = 0; i < outN; i++) {
      for (let j = 0; j < outN; j++) {
        const cell = new THREE.Mesh(
          new THREE.PlaneGeometry(CELL, CELL),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paperLo), transparent: true, opacity: 0.25 }),
        );
        cell.position.set(MAP_X + (j - (outN - 1) / 2) * STEP, ((outN - 1) / 2 - i) * STEP - 0.1, 0);
        mapGroup.add(cell);
        mapCells.push(cell);
      }
    }
    mapGroup.add(makeLabel(`特征图 ${outN}×${outN}`, {
      className: 'year',
      position: new THREE.Vector3(MAP_X, span / 2 + 0.42, 0),
    }));
    mapGroup.add(makeLabel(state.stride === 1 ? '步长 1' : '步长 2', {
      className: 'year',
      position: new THREE.Vector3(MAP_X, -span / 2 - 0.42, 0),
    }));
  }

  /* ---------------- 卷积窗口 ---------------- */
  function buildWindow() {
    if (windowFrame.parent) root.remove(windowFrame);
    windowFrame = new THREE.Group();
    const s = 3 * STEP;
    const a = new THREE.Vector3(-s / 2, -s / 2, 0.03);
    const b = new THREE.Vector3(s / 2, -s / 2, 0.03);
    const c = new THREE.Vector3(s / 2, s / 2, 0.03);
    const d = new THREE.Vector3(-s / 2, s / 2, 0.03);
    windowFrame.add(sketchCurve([a, b, c, d], { color: C.red, radius: 0.014, closed: true, opacity: 0.95, amp: 0.004, segments: 40 }));
    windowFrame.position.z = 0.02;
    root.add(windowFrame);
  }

  /* ---------------- 计算 ---------------- */
  function positionsList() {
    const outN = state.stride === 1 ? 7 : 4;
    const list = [];
    for (let i = 0; i < outN; i++) {
      for (let j = 0; j < outN; j++) list.push([i, j]);
    }
    return list;
  }

  function convAt(i, j) {
    const k = KERNELS[state.preset].k;
    let sum = 0;
    for (let di = 0; di < 3; di++) {
      for (let dj = 0; dj < 3; dj++) {
        sum += img[i * state.stride + di][j * state.stride + dj] * k[di][dj];
      }
    }
    return sum;
  }

  function reset() {
    state.cursor = 0;
    state.timer = 0;
    rebuildFeature();
    positions = positionsList();
    mapCells.forEach((c) => {
      c.material.opacity = 0.2;
      c.material.color.set(C.paperLo);
    });
    applyWindow(positions[0]);
    updateKernelSwatch();
    controls.text('reuse', `${positions.length} 个位置 × 同一组 9 个参数`);
  }

  function updateKernelSwatch() {
    const k = KERNELS[state.preset].k;
    kernLabel.userData.el.textContent = `3×3 卷积核 · ${KERNELS[state.preset].label}`;
    kernCells.forEach((c, idx) => {
      const v = k[Math.floor(idx / 3)][idx % 3];
      const mag = Math.min(1, Math.abs(v) / 3);
      c.material.color.set(v >= 0
        ? new THREE.Color(0.18, 0.35, 0.58).lerp(new THREE.Color(0.97, 0.94, 0.87), 1 - mag)
        : new THREE.Color(0.75, 0.25, 0.14).lerp(new THREE.Color(0.97, 0.94, 0.87), 1 - mag));
    });
  }

  function applyWindow([i, j]) {
    windowFrame.position.set(IMG_X + (j + 1 - 4) * STEP, (4 - (i + 1)) * STEP, 0.02);
  }

  function revealAt(i, j) {
    const outN = state.stride === 1 ? 7 : 4;
    const cell = mapCells[i * outN + j];
    if (!cell) return;
    const v = convAt(i, j);
    const mag = Math.min(1, Math.abs(v) / 2.6);
    cell.material.opacity = 1;
    const base = new THREE.Color(0.93, 0.88, 0.76);
    cell.material.color.set(
      v > 0.001 ? base.clone().lerp(new THREE.Color(0.72, 0.24, 0.13), mag)
        : v < -0.001 ? base.clone().lerp(new THREE.Color(0.16, 0.33, 0.55), mag)
          : base,
    );
  }

  /* ---------------- 控件 ---------------- */
  controls.seg('preset', {
    label: '卷积核',
    options: Object.entries(KERNELS).map(([v, o]) => ({ v, label: o.label })),
    value: state.preset,
    onChange: (v) => {
      state.preset = v;
      reset();
    },
  });
  controls.seg('stride', {
    label: '步长',
    options: [{ v: 1, label: '1' }, { v: 2, label: '2' }],
    value: 1,
    onChange: (v) => {
      state.stride = v;
      reset();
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

  controls.button({ label: '重置', onClick: () => reset() });
  controls.readout('reuse', { label: '权重共享' });

  controls.button({ label: '看结构图 →', onClick: () => onNavigate('atlas/lenetConv') });

  renderLegend(legend, [
    { color: '#bf4327', label: '3×3 窗口在滑动' },
    { color: '#bf4327', dot: true, label: '正响应' },
    { color: '#2f5b8f', dot: true, label: '负响应' },
    { color: '#2b2723', label: '同一组权重用遍所有位置' },
  ]);

  buildWindow();
  reset();

  const off = stage.onFrame((dt) => {
    if (!state.playing) return;
    state.acc = (state.acc || 0) + dt;
    let guard = 0;
    while (state.acc > 0.05 && guard < 8) {
      state.acc -= 0.05;
      guard++;
      const [i, j] = positions[state.cursor];
      applyWindow([i, j]);
      revealAt(i, j);
      state.cursor = (state.cursor + 1) % positions.length;
      if (state.cursor === 0) {
        // 一轮结束，停留一下再重来
        state.acc = -1.1;
        break;
      }
    }
  });

  return () => {
    off();
    disposeObject(root);
  };
}

export const meta = { id: 'cnn', label: 'CNN' };
