import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const REQS = ['总结这份合同', '查一下退款政策', '写个 SQL 查询', '解释这段代码'];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.6), new THREE.Vector3(0, 0.55, 0));
  const root = stage.root;
  const state = { cache: true, share: 0.75 };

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

    // 请求
    REQS.forEach((q, i) => {
      const y = 1.6 - i * 0.62;
      const g = new THREE.Group();
      g.position.set(-2.9, y, 0);
      g.add(paperCard(1.25, 0.34, { color: C.paper }));
      const lb = makeLabel(`R${i + 1} ${q}`, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '8px';
      g.add(lb);
      group.add(g);
    });

    // 根 + 系统提示
    const rootNode = new THREE.Group();
    rootNode.position.set(-0.3, 2.0, 0);
    rootNode.add(paperCard(0.95, 0.32, { color: 0xe6e1d4 }));
    rootNode.add(makeLabel('root', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
    group.add(rootNode);

    const sharedY = 1.15;
    if (state.cache) {
      const s = new THREE.Group();
      s.position.set(-0.3, sharedY, 0);
      s.add(paperCard(1.05, 0.4, { color: 0xdfe7f1 }));
      s.add(makeLabel('系统提示 · 缓存', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(s);
      group.add(sketchCurve([new THREE.Vector3(-0.3, 1.9, 0.01), new THREE.Vector3(-0.3, 1.35, 0.01)], { color: C.ink, radius: 0.006, opacity: 0.4 }));

      REQS.forEach((q, i) => {
        const y = 1.55 - i * 0.55;
        const leaf = new THREE.Group();
        leaf.position.set(1.7, y, 0);
        leaf.add(paperCard(1.15, 0.32, { color: 0xf6e6b8 }));
        const lb = makeLabel(`Q${i + 1}`, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) });
        leaf.add(lb);
        group.add(leaf);
        group.add(sketchCurve(
          [new THREE.Vector3(0.25, sharedY - 0.05, 0.01), new THREE.Vector3(1.1, y, 0.01)],
          { color: C.blue, radius: 0.005, opacity: 0.5 },
        ));
      });
    } else {
      group.add(makeLabel('每个请求各算一遍系统提示', { className: 'year', position: new THREE.Vector3(0.6, 1.55, 0) }));
      REQS.forEach((q, i) => {
        const y = 1.55 - i * 0.55;
        const s = new THREE.Group();
        s.position.set(0.55, y, 0);
        s.add(paperCard(0.85, 0.3, { color: 0xf3d3c9 }));
        s.add(makeLabel('系统提示', { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
        group.add(s);

        const leaf = new THREE.Group();
        leaf.position.set(1.95, y, 0);
        leaf.add(paperCard(0.8, 0.3, { color: C.paper }));
        leaf.add(makeLabel(`Q${i + 1}`, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
        group.add(leaf);

        group.add(sketchCurve(
          [new THREE.Vector3(0.15, 2.0, 0.01), new THREE.Vector3(0.55, y, 0.01)],
          { color: C.ink, radius: 0.004, opacity: 0.3 },
        ));
        group.add(sketchCurve(
          [new THREE.Vector3(1.0, y, 0.01), new THREE.Vector3(1.55, y, 0.01)],
          { color: C.red, radius: 0.005, opacity: 0.5 },
        ));
      });
    }

    const hit = state.cache ? state.share : 0;
    const sysLen = 2000;
    const perReq = 200 + sysLen * (1 - hit);
    note.userData.el.textContent = state.cache
      ? `命中 ${(hit * 100).toFixed(0)}%：系统提示只 prefill 一次，后续请求直接复用 KV（Radix 树 / block 哈希）`
      : '关闭前缀缓存：每个请求都要重新 prefill 整段系统提示，TTFT 和成本都翻倍';
    controls.text('hit', `${(hit * 100).toFixed(0)}%`);
    controls.text('ttft', `${(0.2 + 0.8 * (1 - hit)).toFixed(2)}s`);
    controls.text('tok', `${Math.round(perReq)}`);
    controls.set('cache', state.cache);
  }

  controls.toggle('cache', {
    label: '前缀缓存',
    value: true,
    onChange: (v) => { state.cache = v; draw(); },
  });
  controls.range('share', {
    label: '共享前缀比例',
    min: 0, max: 1, step: 0.05, value: state.share,
    fmt: (v) => `${(v * 100).toFixed(0)}%`,
    onInput: (v) => { state.share = v; draw(); },
  });

  controls.readout('hit', { label: '命中率' });
  controls.readout('ttft', { label: 'TTFT' });
  controls.readout('tok', { label: '每请求 prefill' });

  renderLegend(legend, [
    { color: '#dfe7f1', dot: true, label: '共享前缀（缓存）' },
    { color: '#f6e6b8', dot: true, label: '各自的问题（必须算）' },
    { color: '#bf4327', dot: true, label: '重复 prefill' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'engines', label: 'vLLM / SGLang' };
