import * as THREE from 'three';
import { C, makeLabel, paperCard, arrowLine, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const CHAINS = [
  { steps: ['23 × 4 = 82', '82 + 9 = 91'], ans: '91', ok: false },
  { steps: ['23 × 4 = 92', '92 + 9 = 101'], ans: '101', ok: true },
  { steps: ['20×4=80, 3×4=12', '80+12+9=101'], ans: '101', ok: true },
  { steps: ['23×4 = 92', '92 + 9 = 101'], ans: '101', ok: true },
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.7, 8.8), new THREE.Vector3(0.1, 0.8, 0));

  const root = stage.root;
  const state = { k: 4, temp: 0.7 };

  root.add(makeLabel('一道题：23 × 4 + 9 = ?', {
    className: 'note',
    position: new THREE.Vector3(-2.1, 2.55, 0),
  }));

  const rows = [];
  CHAINS.forEach((chain, ci) => {
    const y = 1.8 - ci * 1.0;
    const g = new THREE.Group();
    g.position.set(0, y, 0);
    root.add(g);

    const tag = makeLabel(`#${ci + 1}`, { className: 'year', position: new THREE.Vector3(-2.75, 0.42, 0) });
    g.add(tag);

    chain.steps.forEach((step, si) => {
      const x = -2.75 + si * 1.55;
      const card = paperCard(1.4, 0.5, { color: C.paper });
      card.position.set(x, 0, 0);
      g.add(card);
      const lab = makeLabel(step, { position: new THREE.Vector3(x, 0, 0.05) });
      lab.userData.el.style.fontSize = '11.5px';
      lab.userData.el.style.background = 'rgba(251,247,236,.85)';
      g.add(lab);
      if (si > 0) {
        g.add(arrowLine(new THREE.Vector3(x - 0.78, 0, 0.04), new THREE.Vector3(x - 0.72, 0, 0.04), {
          color: C.ink, radius: 0.005, opacity: 0.3, head: 0.05,
        }));
      }
    });

    const ansCard = paperCard(0.95, 0.5, { color: chain.ok ? 0xd9e6d3 : 0xf3d3c9 });
    ansCard.position.set(1.6, 0, 0);
    g.add(ansCard);
    const ansLab = makeLabel(chain.ans, { position: new THREE.Vector3(1.6, 0, 0.05) });
    ansLab.userData.el.style.fontSize = '15px';
    g.add(ansLab);

    rows.push({ g, chain, ansCard, ansLab });
  });

  const voteLabel = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.2, 0) });
  root.add(voteLabel);

  function apply() {
    rows.forEach((r, i) => {
      const on = i < state.k;
      r.g.children.forEach((c) => {
        if (c.isCSS2DObject) c.userData.el.style.opacity = on ? '1' : '0.22';
        else if (c.material) {
          c.material.transparent = true;
          c.material.opacity = on ? 1 : 0.3;
        } else {
          c.traverse?.((o) => {
            if (o.material) {
              o.material.transparent = true;
              o.material.opacity = on ? 1 : 0.25;
            }
          });
        }
      });
    });

    const active = CHAINS.slice(0, state.k);
    const counts = {};
    active.forEach((c) => (counts[c.ans] = (counts[c.ans] || 0) + 1));
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    voteLabel.userData.el.textContent =
      `投票：${Object.entries(counts).map(([a, n]) => `${a} ×${n}`).join(' · ')} → 选 ${best[0]}`;
    controls.text('cost', `${state.k} × 3 步 = ${state.k * 3} 个 step`);
    controls.text('vote', `${best[0]}（${best[1]}/${state.k}）`);
    controls.set('k', state.k);
  }

  controls.range('k', {
    label: '采样条数 k',
    min: 1,
    max: 4,
    step: 1,
    value: state.k,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => {
      state.k = v;
      apply();
    },
  });

  controls.range('temp', {
    label: '采样温度',
    min: 0.2,
    max: 1.2,
    step: 0.05,
    value: state.temp,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.temp = v;
    },
  });

  controls.button({
    label: '再加一条',
    onClick: () => {
      state.k = Math.min(4, state.k + 1);
      apply();
    },
  });

  controls.readout('vote', { label: '多数答案' });
  controls.readout('cost', { label: '推理成本' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '这条链的结果' },
    { color: '#bf4327', dot: true, label: '错误的链（早期算错）' },
    { color: '#2b2723', label: '采样多条 + 投票 = self-consistency' },
  ]);

  apply();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'reasoning', label: 'CoT voting' };
