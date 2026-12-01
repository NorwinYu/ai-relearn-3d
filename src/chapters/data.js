import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const TEXT = '低代码平台让智能体更容易落地';
const MERGES = [
  ['智', '能'],
  ['智能', '体'],
  ['低', '代'],
  ['低代', '码'],
  ['平', '台'],
];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.0), new THREE.Vector3(0, 0.55, 0));
  const root = stage.root;
  const state = { step: 5 };

  const row = new THREE.Group();
  root.add(row);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.7, 0) });
  root.add(note);

  function tokensAfter(step) {
    let tokens = TEXT.split('');
    for (let s = 0; s < step; s++) {
      const [a, b] = MERGES[s];
      const out = [];
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i] === a && tokens[i + 1] === b) {
          out.push(a + b);
          i++;
        } else out.push(tokens[i]);
      }
      tokens = out;
    }
    return tokens;
  }

  function draw() {
    while (row.children.length) {
      const c = row.children[0];
      row.remove(c);
      disposeObject(c);
    }
    const tokens = tokensAfter(state.step);
    const w = Math.min(0.52, 6.2 / tokens.length - 0.06);
    const total = tokens.length * (w + 0.06);
    tokens.forEach((t, i) => {
      const x = -total / 2 + w / 2 + i * (w + 0.08);
      const g = new THREE.Group();
      g.position.set(x, 0.9, 0);
      const fresh = state.step > 0 ? MERGES[state.step - 1].join('') : null;
      g.add(paperCard(w, 0.5, { color: t === fresh ? 0xf6e6b8 : C.paper }));
      const lb = makeLabel(t, { position: new THREE.Vector3(0, 0.02, 0.04) });
      lb.userData.el.style.fontSize = t.length > 1 ? '10px' : '12px';
      g.add(lb);
      const id = [...t].reduce((a, ch) => (a * 31 + ch.codePointAt(0)) % 49999, 7);
      const idl = makeLabel(`${id}`, { className: 'year', position: new THREE.Vector3(0, -0.34, 0.04) });
      idl.userData.el.style.fontSize = '7px';
      g.add(idl);
      row.add(g);
    });

    const ratio = (TEXT.length / tokens.length).toFixed(2);
    note.userData.el.textContent = `合并 ${state.step} 次：${TEXT.length} 字 → ${tokens.length} token（${ratio} 字/token）；词表越大 token 越少，单次调用越便宜`;
    controls.text('tokens', `${tokens.length}`);
    controls.text('cost', `${(tokens.length * 0.003).toFixed(3)}`);
    controls.set('step', state.step);
  }

  controls.range('step', {
    label: '合并步数',
    min: 0, max: MERGES.length, step: 1, value: MERGES.length,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => { state.step = v; draw(); },
  });
  controls.readout('tokens', { label: 'token 数' });
  controls.readout('cost', { label: '成本（相对）' });

  renderLegend(legend, [
    { color: '#f6e6b8', dot: true, label: '这一步刚合并出来的 token' },
    { color: '#2b2723', label: 'BPE：反复合并最高频的相邻对' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'data', label: 'Data & tokenizer' };
