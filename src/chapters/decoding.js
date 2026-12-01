import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const TOKENS = ['猫', '狗', '跑', '走', '睡', '吃', '了', '。'];
const BASE = [3.4, 2.6, 2.2, 1.7, 1.2, 0.7, 0.2, -0.4];

function softmax(logits, T) {
  const m = Math.max(...logits);
  const ex = logits.map((l) => Math.exp((l - m) / T));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((v) => v / s);
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.7, 7.8), new THREE.Vector3(0, 0.7, 0));

  const root = stage.root;
  const state = { T: 0.9, topP: 0.9, picked: -1 };

  const bars = [];
  const labels = [];
  const X0 = -3.15;
  const DX = 0.9;

  TOKENS.forEach((tok, i) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 1, 0.46),
      new THREE.MeshLambertMaterial({ color: C.ink }),
    );
    bar.position.set(X0 + i * DX, 0.5, 0);
    root.add(bar);
    bars.push(bar);

    const lab = makeLabel(tok, { position: new THREE.Vector3(X0 + i * DX, -0.22, 0) });
    lab.userData.el.style.fontSize = '14px';
    root.add(lab);
    labels.push(lab);
  });

  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, 2.55, 0) });
  root.add(note);

  const pickMark = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.22, 8),
    new THREE.MeshBasicMaterial({ color: C.yellow }),
  );
  pickMark.rotation.z = Math.PI;
  pickMark.visible = false;
  root.add(pickMark);

  function update() {
    const p = softmax(BASE, state.T);
    const order = p.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
    let cum = 0;
    const keep = new Set();
    order.forEach((o) => {
      cum += o.v;
      if (cum - o.v < state.topP) keep.add(o.i);
    });

    let maxH = 0;
    p.forEach((v, i) => {
      const h = Math.max(0.03, v * 3.6);
      maxH = Math.max(maxH, h);
      bars[i].scale.y = h;
      bars[i].position.y = h / 2;
      const kept = keep.has(i);
      const picked = i === state.picked;
      bars[i].material.color.set(picked ? C.yellow : kept ? new THREE.Color(C.ink).lerp(new THREE.Color(C.red), v * 1.6) : C.paperLo);
      bars[i].material.opacity = 1;
      labels[i].userData.el.style.opacity = kept || picked ? '1' : '0.3';
    });

    const H = -p.reduce((s, v) => s + (v > 1e-9 ? v * Math.log2(v) : 0), 0);
    controls.text('keep', `${keep.size} / ${TOKENS.length}`);
    controls.text('entropy', `${H.toFixed(2)} bit`);
    controls.text('picked', state.picked >= 0 ? TOKENS[state.picked] : '—');

    if (state.picked >= 0) {
      pickMark.visible = true;
      pickMark.position.set(X0 + state.picked * DX, bars[state.picked].scale.y + 0.28, 0);
    } else {
      pickMark.visible = false;
    }

    note.userData.el.textContent =
      state.T < 0.5 ? 'T 低：分布变尖，几乎总选同一个词'
        : state.T > 1.3 ? 'T 高：分布变平，开始冒险'
          : 'T 适中：保留一点随机性';
  }

  controls.range('T', {
    label: '温度 T',
    min: 0.2,
    max: 2,
    step: 0.05,
    value: state.T,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.T = v;
      state.picked = -1;
      update();
    },
  });

  controls.range('topP', {
    label: 'top-p',
    min: 0.3,
    max: 1,
    step: 0.01,
    value: state.topP,
    fmt: (v) => v.toFixed(2),
    onInput: (v) => {
      state.topP = v;
      state.picked = -1;
      update();
    },
  });

  controls.button({
    label: '🎲 采样一次',
    solid: true,
    onClick: () => {
      const p = softmax(BASE, state.T);
      const order = p.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
      let cum = 0;
      const keep = [];
      order.forEach((o) => {
        cum += o.v;
        if (cum - o.v < state.topP) keep.push(o);
      });
      const total = keep.reduce((s, o) => s + o.v, 0);
      let r = Math.random() * total;
      let picked = keep[keep.length - 1].i;
      for (const o of keep) {
        r -= o.v;
        if (r <= 0) {
          picked = o.i;
          break;
        }
      }
      state.picked = picked;
      update();
    },
  });

  controls.readout('keep', { label: '候选数' });
  controls.readout('entropy', { label: '熵' });
  controls.readout('picked', { label: '采样结果' });

  renderLegend(legend, [
    { color: '#2b2723', label: 'bar 高度 = 下一个 token 的概率' },
    { color: '#bf4327', dot: true, label: 'top-p 以内的候选' },
    { color: '#f0cf68', dot: true, label: '这次采样到的词' },
  ]);

  update();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'decoding', label: 'Decoding' };
