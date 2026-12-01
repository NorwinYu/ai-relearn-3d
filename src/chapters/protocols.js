import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';

const PROTO = {
  mcp: {
    nodes: [
      { id: 'Host', x: -2.75, c: 0xe8dff0 },
      { id: 'MCP Client', x: -0.95, c: 0xdfe7f1 },
      { id: 'MCP Server', x: 0.85, c: 0xf3ead3 },
      { id: '外部系统', x: 2.65, c: 0xe6e1d4 },
    ],
    steps: [
      { a: 0, b: 1, name: 'initialize', json: '{"method":"initialize","params":{"protocolVersion":"2025-06"}}', st: '' },
      { a: 1, b: 2, name: 'tools/list', json: '{"method":"tools/list"}', st: '' },
      { a: 2, b: 1, name: 'tools/list → 结果', json: '{"tools":[{"name":"query_order","inputSchema":{...}}]}', st: '' },
      { a: 1, b: 2, name: 'tools/call', json: '{"method":"tools/call","params":{"name":"query_order","arguments":{"id":"A102"}}}', st: '' },
      { a: 2, b: 3, name: 'Server 调外部系统', json: 'GET /orders/A102 → {"status":"shipped"}', st: '' },
      { a: 2, b: 1, name: 'result 回传', json: '{"content":[{"type":"text","text":"订单 A102 已发货"}]}', st: '' },
    ],
  },
  a2a: {
    nodes: [
      { id: 'Client Agent', x: -2.55, c: 0xdfe7f1 },
      { id: 'Remote Agent', x: 0.15, c: 0xf3ead3 },
      { id: 'User', x: 2.6, c: 0xe8dff0 },
    ],
    steps: [
      { a: 0, b: 1, name: 'agent-card', json: 'GET /.well-known/agent-card.json（skills/auth/版本）', st: '' },
      { a: 0, b: 1, name: 'SendMessage', json: '{"taskId":"t-1","message":"改计费逻辑"}', st: 'submitted' },
      { a: 1, b: 0, name: 'WORKING', json: '{"state":"TASK_STATE_WORKING"}', st: 'working' },
      { a: 1, b: 0, name: 'INPUT_REQUIRED', json: '{"state":"TASK_STATE_INPUT_REQUIRED"}', st: 'input-required' },
      { a: 0, b: 1, name: '补充输入', json: '{"taskId":"t-1","message":"沿用 Postgres"}', st: '' },
      { a: 1, b: 0, name: 'AUTH_REQUIRED', json: '{"state":"TASK_STATE_AUTH_REQUIRED"}', st: 'auth-required' },
      { a: 0, b: 1, name: '授权后续传', json: '{"taskId":"t-1","auth":"<token>"}', st: '' },
      { a: 1, b: 0, name: 'COMPLETED + artifact', json: '{"state":"TASK_STATE_COMPLETED","artifact":"diff"}', st: 'completed' },
    ],
  },
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.8), new THREE.Vector3(0, 0.35, 0));
  const root = stage.root;
  const state = { proto: 'mcp', step: -1, running: false, t: 0, transport: 'stdio' };
  const narrow = stage.camera.aspect < 1.05;

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, narrow ? -4.95 : -2.1, 0) });
  root.add(note);

  const p = () => PROTO[state.proto];

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const proto = p();
    const steps = proto.steps;

    proto.nodes.forEach((n, i) => {
      const g = new THREE.Group();
      g.position.set(n.x, 2.05, 0);
      const reached = state.step >= 0 && steps.slice(0, state.step + 1).some((s) => s.a === i || s.b === i);
      g.add(paperCard(1.6, 0.5, { color: reached ? 0xfff3cf : n.c }));
      g.add(makeLabel(n.id, { className: 'year', position: new THREE.Vector3(0, 0, 0.04) }));
      group.add(g);
    });

    const rowH = narrow ? 0.7 : state.proto === 'a2a' ? 0.44 : 0.52;
    const startY = narrow ? 1.45 : 1.35;
    steps.forEach((s, i) => {
      const y = startY - i * rowH;
      const active = i === state.step;
      const done = i < state.step;
      const g = new THREE.Group();
      g.position.set(0, y, 0);
      g.add(paperCard(6.4, rowH - 0.08, { color: active ? 0xf6e6b8 : done ? 0xe9f0e4 : 0xf7f1e2 }));
      const title = narrow && s.st ? `${i + 1} · ${s.name} [${s.st}]` : `${i + 1} · ${s.name}`;
      const name = makeLabel(title, { position: new THREE.Vector3(-2.85, narrow ? 0.17 : 0.07, 0.04) });
      name.userData.el.style.fontSize = narrow ? '8px' : '8.5px';
      name.center.set(0, 0.5);
      g.add(name);
      if (!narrow) {
        const from = makeLabel(`${proto.nodes[s.a].id} → ${proto.nodes[s.b].id}`, { className: 'year', position: new THREE.Vector3(2.6, 0.07, 0.04) });
        from.userData.el.style.fontSize = '7px';
        from.center.set(1, 0.5);
        g.add(from);
      }
      const json = makeLabel(s.json, { position: new THREE.Vector3(narrow ? -2.85 : -1.45, narrow ? -0.17 : -0.1, 0.04) });
      json.userData.el.style.fontSize = narrow ? '6.8px' : '7.2px';
      json.userData.el.style.fontFamily = 'monospace';
      json.userData.el.style.opacity = active || done ? '1' : '0.78';
      json.center.set(0, 0.5);
      g.add(json);
      if (s.st && !narrow) {
        const tag = makeLabel(s.st, { className: 'year', position: new THREE.Vector3(2.62, -0.1, 0.04) });
        tag.userData.el.style.fontSize = '7px';
        tag.center.set(1, 0.5);
        tag.userData.el.style.color = s.st === 'completed' ? '#3d7a52' : (s.st === 'input-required' || s.st === 'auth-required') ? '#bf4327' : '';
        g.add(tag);
      }
      group.add(g);
    });

    const lat = state.proto === 'a2a' ? 120 : state.transport === 'stdio' ? 5 : 65;
    note.userData.el.textContent = state.step < 0
      ? state.proto === 'a2a'
        ? (narrow
          ? 'A2A v1.0：8 步，含 input-required / auth-required'
          : 'A2A v1.0：agent-card → SendMessage → WORKING / INPUT_REQUIRED / AUTH_REQUIRED → COMPLETED + artifact')
        : 'MCP：initialize → tools/list → tools/call → result'
      : `第 ${state.step + 1} / ${steps.length} 步 · ${state.proto === 'a2a' ? 'A2A over HTTP/SSE' : `MCP over ${state.transport.toUpperCase()}`} · 约 ${lat}ms`;
    controls.text('step', `${Math.max(0, state.step + 1)}/${steps.length}`);
    controls.text('lat', `${lat}ms`);
    controls.text('total', `${lat * steps.length}ms`);
  }

  controls.seg('proto', {
    label: '协议',
    options: [{ v: 'mcp', label: 'MCP' }, { v: 'a2a', label: 'A2A' }],
    value: state.proto,
    onChange: (v) => { state.proto = v; state.step = -1; state.running = false; draw(); },
  });
  controls.button({ label: '▶ 播放', solid: true, onClick: () => { state.step = -1; state.running = true; state.t = 0; draw(); } });
  controls.button({ label: '单步', onClick: () => { state.running = false; state.step = Math.min(p().steps.length - 1, state.step + 1); draw(); } });
  controls.button({ label: '重置', onClick: () => { state.running = false; state.step = -1; draw(); } });
  controls.seg('transport', {
    label: '传输',
    options: [{ v: 'stdio', label: 'stdio' }, { v: 'http', label: 'HTTP/SSE' }],
    value: 'stdio',
    onChange: (v) => { state.transport = v; draw(); },
  });
  controls.readout('step', { label: '步骤' });
  controls.readout('lat', { label: '单次往返' });
  controls.readout('total', { label: '总延迟' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#f6e6b8"></span>当前消息</span>
    <span class="lg"><span class="sw" style="background:#e9f0e4"></span>已完成</span>
    <span class="lg" style="color:var(--ink-faint)">MCP 接工具 · A2A 派任务</span>`;

  draw();
  const off = stage.onFrame((dt) => {
    if (!state.running) return;
    state.t += dt;
    if (state.t < 0.9) return;
    state.t = 0;
    state.step += 1;
    if (state.step >= p().steps.length) { state.step = p().steps.length - 1; state.running = false; }
    draw();
  });
  return () => off();
}

export const meta = { id: 'protocols', label: 'MCP / A2A' };
