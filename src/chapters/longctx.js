import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const LENS = [4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288, 1048576];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.4), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { idx: 2, ring: false, rope: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const len = LENS[state.idx];
    const kvGB = (2 * 32 * 32 * 128 * len * 2) / 1e9;

    // 注意力矩阵
    const N = 16;
    const cell = 0.12;
    const gx = -2.6;
    const gy = 1.5;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const v = state.ring && Math.abs(i - j) > 4 ? 0.1 : 0.8;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(cell * 0.92, cell * 0.92), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.paper).lerp(new THREE.Color(C.blue), v) }));
        m.position.set(gx + j * cell, gy - i * cell, 0.02);
        group.add(m);
      }
    }
    group.add(makeLabel(state.ring ? '分块注意力（近似）' : '全注意力 n×n', { className: 'year', position: new THREE.Vector3(gx + 0.9, gy + 0.3, 0) }));

    // 右侧：单卡 or Ring
    if (state.ring) {
      const xs = [-0.3, 0.75, 1.8, 2.85];
      xs.forEach((x, i) => {
        const g = new THREE.Group();
        g.position.set(x, 1.2, 0);
        g.add(paperCard(0.9, 0.55, { color: 0xdfe7f1 }));
        const lb = makeLabel(`GPU${i}`, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
        g.add(lb);
        group.add(g);
        const nx = xs[(i + 1) % 4];
        group.add(sketchCurve([new THREE.Vector3(x + 0.45, 1.4, 0.01), new THREE.Vector3(nx - 0.45, 1.4, 0.01)], { color: C.red, radius: 0.005, opacity: 0.5 }));
      });
      group.add(makeLabel('KV 块沿环传递', { className: 'year', position: new THREE.Vector3(1.3, 0.75, 0) }));
    } else {
      const g = new THREE.Group();
      g.position.set(1.4, 1.2, 0);
      g.add(paperCard(1.5, 0.6, { color: 0xf3d3c9 }));
      g.add(makeLabel('单卡：KV 全量', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(g);
    }

    const eff = state.rope ? len : Math.min(len, 32768);
    const cost = state.ring ? (len / 4096) / 4 : (len / 4096) ** 2;
    const bars = [
      { label: 'KV cache', v: kvGB, max: 600, fmt: `${kvGB.toFixed(0)} GB` },
      { label: '相对成本', v: cost, max: 256, fmt: `${cost.toFixed(1)}×` },
      { label: '有效上下文', v: eff, max: 1048576, fmt: eff >= 1e6 ? '1M' : `${(eff / 1024).toFixed(0)}K` },
    ];
    bars.forEach((b, i) => {
      const y = -0.4 - i * 0.42;
      const lb = makeLabel(b.label, { className: 'year', position: new THREE.Vector3(-2.7, y, 0.04) });
      lb.userData.el.style.fontSize = '8.5px';
      group.add(lb);
      const track = paperCard(3.6, 0.16, { color: 0xefe7d4 });
      track.position.set(0.6, y, 0);
      group.add(track);
      const w = Math.max(0.02, Math.min(1, b.v / b.max) * 3.6);
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), new THREE.MeshBasicMaterial({ color: i === 1 ? C.red : C.green }));
      fill.position.set(-1.2 + w / 2, y, 0.03);
      group.add(fill);
      const val = makeLabel(b.fmt, { className: 'year', position: new THREE.Vector3(2.7, y, 0.04) });
      val.userData.el.style.fontSize = '8.5px';
      group.add(val);
    });

    note.userData.el.textContent = `${(len / 1024).toFixed(0)}K 上下文 · ${state.ring ? 'RingAttention 分块' : '全注意力'} · RoPE ${state.rope ? '外推开' : '关（只到 32K）'}；KV ${kvGB.toFixed(0)} GB`;
    controls.text('len', `${(len / 1024).toFixed(0)}K`);
    controls.text('kv', `${kvGB.toFixed(0)} GB`);
    controls.text('eff', eff >= 1e6 ? '1M' : `${(eff / 1024).toFixed(0)}K`);
  }

  controls.range('idx', { label: '上下文长度', min: 0, max: 8, step: 1, value: 2, fmt: (v) => `${(LENS[v] / 1024).toFixed(0)}K`, onInput: (v) => { state.idx = v; draw(); } });
  controls.toggle('ring', { label: 'RingAttention', value: false, onChange: (v) => { state.ring = v; draw(); } });
  controls.toggle('rope', { label: 'RoPE 外推', value: true, onChange: (v) => { state.rope = v; draw(); } });
  controls.readout('len', { label: '长度' });
  controls.readout('kv', { label: 'KV cache' });
  controls.readout('eff', { label: '有效上下文' });

  renderLegend(legend, [
    { color: '#2f5b8f', dot: true, label: '注意力连接' },
    { color: '#bf4327', dot: true, label: 'KV 传递 / 成本' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'longctx', label: 'Long context' };
