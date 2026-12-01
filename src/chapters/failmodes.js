import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.3, 8.6), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { step: -1, running: false, triggers: [] };

  const METERS = [
    { id: 'rep', x: -2.5, name: '动作重复度', thr: 0.85, def: '强制跳出 + 让模型总结当前进展' },
    { id: 'drift', x: 0, name: '目标偏移', thr: 0.5, def: '回滚到最近检查点，重述原始目标' },
    { id: 'ctx', x: 2.5, name: '上下文占用', thr: 0.8, def: '摘要压缩，把旧工具结果落盘' },
  ];

  const bars = {};
  METERS.forEach((m) => {
    const g = new THREE.Group();
    g.position.set(m.x, 0.9, 0);
    g.add(paperCard(0.55, 2.4, { color: 0xf1ead9 }));
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 1),
      new THREE.MeshBasicMaterial({ color: C.green, transparent: true, opacity: 0.8 }),
    );
    fill.position.set(0, -1.2, 0.03);
    g.add(fill);
    const name = makeLabel(m.name, { className: 'year', position: new THREE.Vector3(0, 1.35, 0) });
    g.add(name);
    const val = makeLabel('0%', { position: new THREE.Vector3(0, -1.45, 0.04) });
    val.userData.el.style.fontSize = '10px';
    g.add(val);
    // 阈值线
    g.add(sketchCurve(
      [new THREE.Vector3(-0.32, -1.2 + m.thr * 2.4, 0.04), new THREE.Vector3(0.32, -1.2 + m.thr * 2.4, 0.04)],
      { color: C.red, radius: 0.006, opacity: 0.8 },
    ));
    root.add(g);
    bars[m.id] = { fill, val, g };
  });

  root.add(makeLabel('三个闸门：重复、偏移、水位', { className: 'note', position: new THREE.Vector3(0, 2.65, 0) }));
  const status = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(status);

  function values() {
    const s = Math.max(0, state.step);
    return {
      rep: Math.min(1, 0.2 + s * 0.065),
      drift: Math.min(1, 0.1 + s * 0.05),
      ctx: Math.min(1, 0.28 + s * 0.048),
    };
  }

  function render() {
    const v = values();
    METERS.forEach((m) => {
      const b = bars[m.id];
      const h = Math.max(0.02, v[m.id] * 2.4);
      b.fill.scale.y = h;
      b.fill.position.y = -1.2 + h / 2;
      const over = v[m.id] >= m.thr;
      b.fill.material.color.set(over ? C.red : v[m.id] > m.thr * 0.75 ? C.yellow : C.green);
      b.val.userData.el.textContent = `${Math.round(v[m.id] * 100)}%`;
    });
    const triggered = METERS.filter((m) => v[m.id] >= m.thr);
    status.userData.el.textContent = triggered.length
      ? triggered.map((m) => `⚠ ${m.name} 超阈值 → ${m.def}`).join('；')
      : state.running
        ? '运行中：三个指标都在爬升'
        : '点「运行 14 步」看三个闸门依次触发';
    status.userData.el.style.color = triggered.length ? 'var(--red)' : '';
    controls.text('step', `${Math.max(0, state.step + 1)} 步`);
    controls.text('alarm', `${triggered.length}`);
  }

  controls.button({
    label: '▶ 运行 14 步',
    solid: true,
    onClick: () => {
      state.step = -1;
      state.running = true;
      state.t = 0;
      render();
    },
  });
  controls.button({
    label: '重置',
    onClick: () => {
      state.step = -1;
      state.running = false;
      render();
    },
  });

  controls.readout('step', { label: '步数' });
  controls.readout('alarm', { label: '触发闸门' });

  renderLegend(legend, [
    { color: '#3d7a52', dot: true, label: '安全区' },
    { color: '#f0cf68', dot: true, label: '接近阈值' },
    { color: '#bf4327', dot: true, label: '超过阈值：必须干预' },
  ]);

  render();

  let acc = 0;
  const off = stage.onFrame((dt) => {
    if (!state.running) return;
    acc += dt;
    if (acc > 0.55) {
      acc = 0;
      state.step += 1;
      if (state.step >= 13) {
        state.step = 13;
        state.running = false;
      }
      render();
    }
  });

  return () => off();
}

export const meta = { id: 'failmodes', label: 'Failure modes' };
