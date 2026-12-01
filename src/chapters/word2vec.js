import * as THREE from 'three';
import { C, makeLabel, inkedSphere, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

/* 一个手摆的 3D 词向量空间：簇 + 类比方向 */
const CLUSTERS = {
  royal: { name: '王室', color: C.red },
  country: { name: '国家', color: C.blue },
  capital: { name: '首都', color: C.green },
  animal: { name: '动物', color: 0xb07b2a },
  tech: { name: '科技', color: C.violet },
};

const WORDS = [
  { w: 'king', zh: '国王', c: 'royal', p: [1.55, 1.25, 0.4] },
  { w: 'queen', zh: '王后', c: 'royal', p: [2.0, 0.55, 0.55] },
  { w: 'man', zh: '男人', c: 'royal', p: [2.35, 2.0, 0.05] },
  { w: 'woman', zh: '女人', c: 'royal', p: [2.75, 1.3, 0.2] },
  { w: 'China', zh: '中国', c: 'country', p: [-1.7, 1.55, 1.0] },
  { w: 'France', zh: '法国', c: 'country', p: [-2.35, 0.95, 1.35] },
  { w: 'Japan', zh: '日本', c: 'country', p: [-1.5, 0.65, 1.7] },
  { w: 'Beijing', zh: '北京', c: 'capital', p: [-0.65, 0.45, 1.85] },
  { w: 'Paris', zh: '巴黎', c: 'capital', p: [-1.35, -0.1, 2.1] },
  { w: 'Tokyo', zh: '东京', c: 'capital', p: [-0.5, -0.2, 2.3] },
  { w: 'cat', zh: '猫', c: 'animal', p: [0.2, -1.7, -1.15] },
  { w: 'dog', zh: '狗', c: 'animal', p: [0.95, -1.85, -0.75] },
  { w: 'tiger', zh: '虎', c: 'animal', p: [0.45, -1.15, -1.6] },
  { w: 'computer', zh: '电脑', c: 'tech', p: [-0.3, 1.9, -1.8] },
  { w: 'phone', zh: '手机', c: 'tech', p: [-1.05, 1.35, -2.0] },
  { w: 'chip', zh: '芯片', c: 'tech', p: [0.2, 1.05, -2.2] },
];

const ANALOGIES = [
  ['man', 'king'],
  ['woman', 'queen'],
  ['China', 'Beijing'],
  ['France', 'Paris'],
];

export function mount({ stage, controls, legend, hoverEl }) {
  stage.setCamera(new THREE.Vector3(0.2, 2.6, 9.0), new THREE.Vector3(0, 0.15, 0.3));
  stage.setAutoRotate(0.12);

  const root = stage.root;
  const state = { analogies: true, colors: true };

  const nodes = [];
  WORDS.forEach((w) => {
    const g = new THREE.Group();
    g.position.set(...w.p);
    const color = CLUSTERS[w.c].color;
    const ball = inkedSphere(0.085, color, { seg: 16 });
    ball.userData.pickId = w.w;
    ball.traverse((o) => (o.userData.pickId = w.w));
    g.add(ball);

    const label = makeLabel(w.w, {
      position: new THREE.Vector3(0, -0.26, 0),
      sub: w.zh,
    });
    label.userData.el.style.fontSize = '12.5px';
    g.add(label);

    root.add(g);
    nodes.push({ g, ball, data: w });
  });

  /* 类比箭头 */
  const arrows = new THREE.Group();
  root.add(arrows);
  ANALOGIES.forEach(([a, b], i) => {
    const A = WORDS.find((x) => x.w === a).p;
    const B = WORDS.find((x) => x.w === b).p;
    const va = new THREE.Vector3(...A);
    const vb = new THREE.Vector3(...B);
    arrows.add(
      arrowLine(va, vb, { color: C.red, radius: 0.012, opacity: 0.85, head: 0.07 }),
    );
  });
  arrows.add(makeLabel('king − man ≈ queen − woman', {
    className: 'note',
    position: new THREE.Vector3(2.0, 2.85, 0.2),
  }));

  const hoveredRef = { id: null };
  let lastHover = null;

  function applyStyle() {
    nodes.forEach(({ ball, g, data }) => {
      const c = state.colors ? CLUSTERS[data.c].color : C.ink;
      ball.traverse((o) => {
        if (o.isMesh) o.material.color.set(c);
      });
      g.visible = true;
    });
    arrows.visible = state.analogies;
  }

  controls.toggle('analogies', {
    label: '显示类比箭头',
    value: true,
    onChange: (v) => {
      state.analogies = v;
      applyStyle();
    },
  });
  controls.toggle('colors', {
    label: '按词簇着色',
    value: true,
    onChange: (v) => {
      state.colors = v;
      applyStyle();
    },
  });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '王室' },
    { color: '#2f5b8f', dot: true, label: '国家' },
    { color: '#3d7a52', dot: true, label: '首都' },
    { color: '#bf4327', dash: true, label: '平行的类比方向' },
  ]);

  applyStyle();

  const off = stage.onFrame((dt, t) => {
    nodes.forEach(({ g, data }, i) => {
      g.position.y = data.p[1] + Math.sin(t * 0.9 + i) * 0.03;
    });

    const hit = stage.pick(nodes.map((n) => n.ball));
    const id = hit ? hit.id : null;
    if (id !== lastHover) {
      lastHover = id;
      nodes.forEach((n) => n.ball.scale.setScalar(n.data.w === id ? 1.6 : 1));
    }
    if (id) {
      const w = WORDS.find((x) => x.w === id);
      hoverEl.innerHTML = `<div class="h-title">${w.w} · ${w.zh}</div>
        <div class="h-note">簇：${CLUSTERS[w.c].name} · 3D 里的方向才是语义</div>`;
      const v = new THREE.Vector3(...w.p).project(stage.camera);
      const rect = stage.renderer.domElement.getBoundingClientRect();
      hoverEl.style.left = `${(v.x * 0.5 + 0.5) * rect.width + 14}px`;
      hoverEl.style.top = `${(-v.y * 0.5 + 0.5) * rect.height - 10}px`;
      hoverEl.classList.add('show');
    } else {
      hoverEl.classList.remove('show');
    }
  });

  return () => {
    off();
    disposeObject(root);
  };
}

export const meta = { id: 'word2vec', label: 'word2vec' };
