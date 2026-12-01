import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const NTOK = 8;
const NEXP = 4;

/* 固定的「路由分数」，让画面稳定可读 */
const SCORES = [
  [0.9, 0.5, 0.2, 0.1],
  [0.8, 0.6, 0.3, 0.1],
  [0.2, 0.9, 0.5, 0.2],
  [0.1, 0.8, 0.6, 0.3],
  [0.2, 0.4, 0.9, 0.5],
  [0.1, 0.3, 0.8, 0.6],
  [0.3, 0.2, 0.5, 0.9],
  [0.2, 0.1, 0.4, 0.9],
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 2.3, 9.2), new THREE.Vector3(0, 0.5, 0));

  const root = stage.root;
  const state = { topk: 2 };

  const tokY = (i) => 1.9 - i * 0.52;
  const expY = (i) => 1.7 - i * 1.15;

  const tokens = [];
  for (let i = 0; i < NTOK; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshLambertMaterial({ color: 0x9aa7b8 }));
    m.position.set(-3.0, tokY(i), 0);
    root.add(m);
    tokens.push(m);
    root.add(makeLabel(`t${i}`, { className: 'year', position: new THREE.Vector3(-3.32, tokY(i), 0) }));
  }

  const experts = [];
  for (let i = 0; i < NEXP; i++) {
    const g = new THREE.Group();
    g.position.set(2.75, expY(i), 0);
    g.add(paperCard(1.0, 0.62, { color: C.paper }));
    const lab = makeLabel(`专家 ${i + 1}`, { position: new THREE.Vector3(0, 0.06, 0.04) });
    lab.userData.el.style.fontSize = '12px';
    g.add(lab);
    const cnt = makeLabel('0', { className: 'year', position: new THREE.Vector3(0, -0.17, 0.04) });
    g.add(cnt);
    root.add(g);
    experts.push({ g, cnt });
  }

  const router = new THREE.Group();
  root.add(router);
  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: C.red }));
  root.add(packet);

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0.2, 2.5, 0) });
  root.add(note);

  function rebuild() {
    while (router.children.length) {
      const c = router.children[0];
      router.remove(c);
      disposeObject(c);
    }
    const counts = new Array(NEXP).fill(0);
    for (let i = 0; i < NTOK; i++) {
      const order = SCORES[i].map((s, e) => ({ s, e })).sort((a, b) => b.s - a.s).slice(0, state.topk);
      const sum = order.reduce((a, o) => a + o.s, 0);
      order.forEach((o) => {
        counts[o.e]++;
        const w = o.s / sum;
        const a = new THREE.Vector3(-2.85, tokY(i), 0);
        const b = new THREE.Vector3(2.2, expY(o.e), 0);
        router.add(
          sketchCurve([a, new THREE.Vector3((a.x + b.x) / 2, a.y, 0), b], {
            color: C.ink,
            radius: 0.005 + w * 0.02,
            opacity: 0.18 + w * 0.6,
            amp: 0.004,
          }),
        );
      });
    }
    experts.forEach((e, i) => {
      e.cnt.userData.el.textContent = `${counts[i]} 个 token`;
      e.g.scale.setScalar(counts[i] / NTOK > 0.35 ? 1.06 : 1);
    });
    note.userData.el.textContent =
      state.topk === 2 ? 'top-2 路由：每个 token 只经过 2 个专家，其余专家不参与计算' : 'top-1 路由：更省，但每个 token 只得到一份专家能力';
    controls.text('act', `${state.topk} / ${NEXP} = ${((state.topk / NEXP) * 100).toFixed(0)}%`);
    controls.set('k', state.topk);
  }

  controls.seg('k', {
    label: '路由',
    options: [
      { v: 1, label: 'top-1' },
      { v: 2, label: 'top-2' },
    ],
    value: 2,
    onChange: (v) => {
      state.topk = v;
      rebuild();
    },
  });

  controls.readout('act', { label: '激活参数占比' });

  root.add(makeLabel('MoE：参数总量大，但每个 token 只激活少数专家', {
    className: 'year',
    position: new THREE.Vector3(-0.6, 2.95, 0),
  }));

  renderLegend(legend, [
    { color: '#2b2723', label: '路由线：粗细 = 门控权重' },
    { color: '#bf4327', dot: true, label: 'token（只走 top-k 专家）' },
    { color: '#2b2723', dot: true, label: '专家：各有一份 FFN 权重' },
  ]);

  rebuild();

  let t = 0;
  const off = stage.onFrame((dt) => {
    t += dt;
    const i = Math.floor(t / 0.55) % NTOK;
    const y = tokY(i);
    const k = (t % 0.55) / 0.55;
    packet.position.set(-2.85 + (2.2 + 2.85) * k, y + (expY(0) - y) * k * 0.25, 0.05);
  });

  return () => off();
}

export const meta = { id: 'moe', label: 'MoE' };
