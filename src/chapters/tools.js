import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { createBoard } from '../core/board.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.3, 8.6), new THREE.Vector3(0, 0.55, 0));
  const board = createBoard(stage);
  const state = { validate: true, bad: false, phase: 'idle', t: 0 };
  const Y = 0.9;

  board.box('llm', { x: -2.85, y: Y, w: 1.0, h: 0.7, title: 'LLM', sub: '只产生调用意图', kind: 'attn' });
  board.box('call', { x: -1.5, y: Y, w: 1.15, h: 0.7, title: 'tool_call', sub: 'JSON', kind: 'data' });
  board.box('val', { x: -0.15, y: Y, w: 1.0, h: 0.7, title: '校验', sub: 'schema · 权限', kind: 'norm' });
  board.box('exec', { x: 1.15, y: Y, w: 1.05, h: 0.7, title: '执行', sub: '沙箱 · 限流', kind: 'op' });
  board.box('res', { x: 2.55, y: Y, w: 0.85, h: 0.7, title: '观察', sub: '结果 / 错误', kind: 'data' });

  board.link('llm', 'call');
  board.link('call', 'val');
  board.link('val', 'exec');
  board.link('exec', 'res');
  board.skip('res', 'llm', { side: 'b', label: '结果写回上下文' });

  board.note(-1.9, 1.62, '{"name":"weather.get"}', { size: 10 });
  board.note(1.15, 1.62, '副作用在这里', { size: 10 });

  const status = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.35, 0) });
  stage.root.add(status);

  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), new THREE.MeshBasicMaterial({ color: C.red }));
  packet.visible = false;
  stage.root.add(packet);

  const X = { llm: -2.35, call: -0.93, val: 0.35, exec: 1.68, res: 2.98 };

  function run() {
    state.phase = 'move';
    state.t = 0;
    packet.visible = true;
    packet.material.color.set(state.bad ? C.red : C.ink);
  }

  function finish(reason) {
    state.phase = 'done';
    packet.visible = false;
    status.userData.el.textContent = reason;
    status.userData.el.style.color = '';
    if (reason.includes('✗')) status.userData.el.style.color = 'var(--red)';
  }

  controls.toggle('validate', {
    label: '参数校验 + 权限',
    value: true,
    onChange: (v) => {
      state.validate = v;
    },
  });
  controls.toggle('bad', {
    label: '这次带坏参数',
    value: false,
    onChange: (v) => {
      state.bad = v;
    },
  });
  controls.button({ label: '▶ 试一次', solid: true, onClick: run });
  controls.button({
    label: '重置',
    onClick: () => {
      state.phase = 'idle';
      packet.visible = false;
      status.userData.el.textContent = '';
    },
  });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: '模型：只输出意图，不直接执行' },
    { color: '#8a6a1f', dot: true, label: '校验：schema、权限、额度' },
    { color: '#2f5b8f', dot: true, label: '执行：沙箱里真正调用工具' },
  ]);

  const off = stage.onFrame((dt) => {
    if (state.phase !== 'move') return;
    state.t = Math.min(1, state.t + dt * 0.9);
    const t = state.t;
    let from;
    let to;
    let stopAt = 1;
    if (state.bad && state.validate) {
      from = X.llm; to = X.val; stopAt = 0.98;
    } else if (state.bad && !state.validate) {
      from = X.llm; to = X.exec; stopAt = 0.9;
    } else {
      from = X.llm; to = X.res;
    }
    const x = from + (to - from) * Math.min(t / stopAt, 1);
    packet.position.set(x, Y + 0.02, 0.1);
    if (t >= stopAt) {
      if (state.bad && state.validate) finish('✗ 参数不合法：校验层直接拒绝，把错误写回上下文让模型重试');
      else if (state.bad && !state.validate) finish('✗ 坏参数进了执行层：沙箱报错，可能已经产生副作用');
      else finish('✓ 调用完成：结果作为 Observation 写回上下文');
    }
  });

  return () => off();
}

export const meta = { id: 'tools', label: 'Tool design' };
