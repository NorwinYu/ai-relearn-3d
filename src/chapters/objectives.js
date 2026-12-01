import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const TOKENS = ['猫', '追', '老鼠', '因为', '它', '饿', '了', '。'];

export function mount({ stage, controls, legend, onNavigate }) {
  stage.setCamera(new THREE.Vector3(0, 1.5, 8.2), new THREE.Vector3(0, 0.7, 0));

  const root = stage.root;
  const state = { mode: 'gpt', target: 4 };

  const cards = [];
  TOKENS.forEach((tok, i) => {
    const g = new THREE.Group();
    g.position.set((i - (TOKENS.length - 1) / 2) * 0.86, 0.7, 0);
    const card = paperCard(0.8, 0.52, { color: C.paper });
    g.add(card);
    const lab = makeLabel(tok, { className: 'card-label', position: new THREE.Vector3(0, 0.01, 0.05) });
    lab.userData.el.style.fontSize = '19px';
    g.add(lab);
    g.userData.pickId = i;
    cards.push({ g, card, lab });
    root.add(g);
  });

  /* 目标标记 */
  const marker = new THREE.Group();
  root.add(marker);
  const markerLabel = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 0, 0) });
  root.add(markerLabel);

  root.add(makeLabel('GPT：只能看左边，预测下一个', {
    className: 'note',
    position: new THREE.Vector3(-2.2, 1.75, 0),
  }));
  const modeNote = makeLabel('', { className: 'note', position: new THREE.Vector3(1.9, 1.75, 0) });
  root.add(modeNote);

  const formula = makeLabel('', { className: 'year', position: new THREE.Vector3(0, -0.45, 0) });
  root.add(formula);

  function apply() {
    const t = state.target;
    cards.forEach((c, i) => {
      const visible = state.mode === 'gpt' ? i < t : i !== t;
      const target = i === t;
      c.card.children[0].material.color.set(target ? 0xf6e6b8 : visible ? 0xfdf9ee : 0xe8dfc9);
      c.lab.userData.el.style.opacity = visible || target ? '1' : '0.35';
      c.g.scale.setScalar(target ? 1.1 : 1);
      if (target) {
        c.lab.userData.el.style.color = 'var(--red)';
      } else {
        c.lab.userData.el.style.color = '';
      }
    });

    while (marker.children.length) {
      const c = marker.children[0];
      marker.remove(c);
      disposeObject(c);
    }
    const x = cards[t].g.position.x;
    marker.add(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.2, 8),
        new THREE.MeshBasicMaterial({ color: C.red }),
      ),
    );
    marker.children[0].position.set(x, 1.2, 0);
    marker.children[0].rotation.z = Math.PI;

    modeNote.userData.el.textContent =
      state.mode === 'gpt' ? 'causal mask：右边全部不可见' : 'BERT：挖掉一个词，两边都能看';
    formula.userData.el.textContent =
      state.mode === 'gpt'
        ? `loss = −log P(「${TOKENS[t]}」 | ${TOKENS.slice(0, t).join(' ') || '（句首）'})`
        : `loss = −log P(「${TOKENS[t]}」 | 其余 ${TOKENS.length - 1} 个词)`;
    controls.text('seen', state.mode === 'gpt' ? `${t}` : `${TOKENS.length - 1}`);
    controls.text('sup', state.mode === 'gpt' ? `${TOKENS.length} 个位置` : `约 15% 的位置`);
  }

  /* ---------------- 控件 ---------------- */
  controls.seg('mode', {
    label: '目标函数',
    options: [
      { v: 'gpt', label: 'GPT 自回归' },
      { v: 'bert', label: 'BERT 掩码' },
    ],
    value: 'gpt',
    onChange: (v) => {
      state.mode = v;
      apply();
    },
  });

  controls.button({
    label: '← 前一个位置',
    onClick: () => {
      state.target = Math.max(0, state.target - 1);
      apply();
    },
  });
  controls.button({
    label: '后一个位置 →',
    onClick: () => {
      state.target = Math.min(TOKENS.length - 1, state.target + 1);
      apply();
    },
  });

  controls.readout('seen', { label: '可见 token' });
  controls.readout('sup', { label: '监督信号' });

  controls.button({ label: '看结构图 →', onClick: () => onNavigate('atlas/gpt') });

  renderLegend(legend, [
    { color: '#bf4327', dot: true, label: '当前位置（要预测/被遮住）' },
    { color: '#fdf9ee', label: '可见的上文' },
    { color: '#e8dfc9', label: '被 mask 掉的位置' },
  ]);

  const canvas = stage.renderer.domElement;
  const onClick = () => {
    const hit = stage.pick(cards.map((c) => c.g));
    if (hit) {
      state.target = hit.id;
      apply();
    }
  };
  canvas.addEventListener('click', onClick);

  apply();

  return () => {
    canvas.removeEventListener('click', onClick);
  };
}

export const meta = { id: 'objectives', label: 'GPT vs BERT' };
