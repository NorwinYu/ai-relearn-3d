import * as THREE from 'three';
import { C, makeLabel, sketchCurve, inkedSphere, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const LAYERS = [
  { n: 3, label: '输入 x' },
  { n: 4, label: '隐藏层 1' },
  { n: 4, label: '隐藏层 2' },
  { n: 2, label: '输出 → loss' },
];

export function mount({ stage, controls, legend, hoverEl, onNavigate }) {
  stage.setCamera(new THREE.Vector3(0.2, 2.7, 8.9), new THREE.Vector3(0, 0.5, 0));

  const root = stage.root;
  const state = { dir: 'fwd', act: 'sigmoid', playing: true };

  const X0 = -2.9;
  const GAP = 1.9;
  const layerNodes = [];

  LAYERS.forEach((L, li) => {
    const x = X0 + li * GAP;
    const nodes = [];
    for (let k = 0; k < L.n; k++) {
      const y = (k - (L.n - 1) / 2) * 0.62;
      const g = inkedSphere(0.11, C.paper, { seg: 18 });
      g.position.set(x, y, 0);
      g.children[0].material = new THREE.MeshLambertMaterial({ color: 0xfdf9ee });
      root.add(g);
      nodes.push({ group: g, pos: new THREE.Vector3(x, y, 0) });
    }
    layerNodes.push(nodes);
    const lab = makeLabel(L.label, { className: 'year', position: new THREE.Vector3(x, -1.42, 0) });
    root.add(lab);
  });

  // 边
  const edges = [];
  for (let li = 0; li < layerNodes.length - 1; li++) {
    layerNodes[li].forEach((a) => {
      layerNodes[li + 1].forEach((b) => {
        const mesh = sketchCurve([a.pos, b.pos], {
          color: C.ink,
          radius: 0.0045,
          opacity: 0.18,
          amp: 0.004,
          segments: 6,
        });
        root.add(mesh);
        edges.push({ mesh, a: a.pos, b: b.pos, layer: li });
      });
    });
  }

  // 流动的粒子：权重的梯度就是沿这些边回传的
  const dots = [];
  edges.forEach((e) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 6),
      new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.85 }),
    );
    root.add(m);
    dots.push({ mesh: m, edge: e, offset: Math.random(), speed: 0.45 + Math.random() * 0.35 });
  });

  root.add(
    makeLabel('链式法则：每过一层，乘一个局部导数', {
      className: 'note',
      position: new THREE.Vector3(0, 2.15, 0),
    }),
  );

  const flowLabel = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.15, 0) });
  root.add(flowLabel);

  const lossBox = makeLabel('L = loss', { className: 'card-label', position: new THREE.Vector3(3.45, 0.55, 0) });
  root.add(lossBox);

  /* ---------------- 控件 ---------------- */
  const factor = () => (state.act === 'sigmoid' ? 0.25 : 0.85);

  function refreshLabels() {
    const f = factor();
    const g1 = Math.pow(f, 3);
    controls.text('grad', `${g1.toExponential(1)} × 上游`);
    controls.text('depth', `3 层连乘 = ${f.toFixed(2)}³`);
    flowLabel.userData.el.textContent =
      state.dir === 'fwd' ? '前向：激活值向右流，缓存中间结果' : '反向：梯度向左流，每层乘 f′(z)';
    controls.set('dir', state.dir);
    controls.set('act', state.act);
  }

  const playBtn = document.createElement('button');
  playBtn.className = 'btn tiny';
  playBtn.textContent = '⏸ 暂停';
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
  });
  controls.group(null, playBtn);

  controls.seg('dir', {
    label: '方向',
    options: [
      { v: 'fwd', label: '前向' },
      { v: 'bwd', label: '反向' },
    ],
    value: state.dir,
    onChange: (v) => {
      state.dir = v;
      refreshLabels();
    },
  });

  controls.seg('act', {
    label: '激活',
    options: [
      { v: 'sigmoid', label: 'sigmoid' },
      { v: 'relu', label: 'ReLU' },
    ],
    value: state.act,
    onChange: (v) => {
      state.act = v;
      refreshLabels();
    },
  });

  controls.readout('grad', { label: '第 1 层梯度' });
  controls.readout('depth', { label: '衰减' });

  controls.button({ label: '看结构图 →', onClick: () => onNavigate('atlas/resnet') });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '前向：激活值' },
    { color: '#bf4327', dot: true, label: '反向：梯度' },
    { color: '#2b2723', label: '线 = 权重，亮度 = 梯度大小' },
  ]);

  refreshLabels();

  const off = stage.onFrame((dt, t) => {
    const f = factor();
    const color = state.dir === 'fwd' ? C.blue : C.red;

    dots.forEach((d) => {
      // 梯度大小按层衰减
      const depthFromEnd = LAYERS.length - 1 - d.edge.layer;
      const mag = state.dir === 'bwd' ? Math.pow(f, depthFromEnd) : 1;
      const tt = (t * d.speed + d.offset) % 1;
      const p = state.dir === 'fwd' ? tt : 1 - tt;
      d.mesh.position.copy(d.edge.a.clone().lerp(d.edge.b, p));
      d.mesh.material.color.set(color);
      d.mesh.material.opacity = state.playing ? 0.25 + mag * 0.75 : mag * 0.45;
      d.mesh.scale.setScalar(0.55 + mag * 0.9);
    });

    edges.forEach((e) => {
      const depthFromEnd = LAYERS.length - 1 - e.layer;
      const mag = state.dir === 'bwd' ? Math.pow(f, depthFromEnd) : 1;
      e.mesh.material.opacity = 0.1 + mag * 0.18;
    });
  });

  return () => off();
}

export const meta = { id: 'bp', label: 'Backprop' };
