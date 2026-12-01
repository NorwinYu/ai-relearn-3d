import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.6), new THREE.Vector3(0, 0.5, 0));
  const root = stage.root;
  const state = { idem: true, lock: true, sse: false };

  const X0 = -3.0;
  const SEC = 1.55;
  const lanes = [1.5, 0.8, 0.1];

  const bars = new THREE.Group();
  root.add(bars);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.9, 0) });
  root.add(note);

  root.add(makeLabel('同一笔订单的 3 个并发请求', { className: 'note', position: new THREE.Vector3(0, 2.4, 0) }));

  function draw() {
    while (bars.children.length) {
      const c = bars.children[0];
      bars.remove(c);
      disposeObject(c);
    }
    const writeX = X0 + 1.05 * SEC;
    const lockedX = [writeX, writeX + 0.35, writeX + 0.7];

    lanes.forEach((y, i) => {
      const name = makeLabel(`R${i + 1}`, { className: 'year', position: new THREE.Vector3(X0 - 0.35, y, 0.04) });
      bars.add(name);

      // 模型调用
      const llm = paperCard(0.95 * SEC, 0.34, { color: 0xe8dff0 });
      llm.position.set(X0 + (0.95 * SEC) / 2, y, 0);
      bars.add(llm);
      const lab = makeLabel(state.sse ? 'LLM（流式）' : 'LLM', { className: 'year', position: new THREE.Vector3(X0 + 0.35, y, 0.05) });
      lab.userData.el.style.fontSize = '8.5px';
      bars.add(lab);

      // 写操作
      const w = state.lock ? lockedX[i] : writeX;
      const dup = state.idem && i > 0;
      const card = paperCard(0.42 * SEC, 0.34, { color: dup ? 0xe2dccb : state.lock ? 0xf6e6b8 : 0xf3d3c9 });
      card.position.set(w + 0.21 * SEC, y, 0);
      bars.add(card);
      const wl = makeLabel(dup ? '去重' : '写入', { className: 'year', position: new THREE.Vector3(w + 0.21 * SEC, y, 0.05) });
      wl.userData.el.style.fontSize = '8px';
      bars.add(wl);
    });

    // 扣款行
    const dy = -0.85;
    bars.add(makeLabel('扣款', { className: 'year', position: new THREE.Vector3(X0 - 0.35, dy, 0.04) }));
    const charges = state.idem ? 1 : 3;
    for (let i = 0; i < charges; i++) {
      const c = paperCard(0.32, 0.3, { color: 0xf3d3c9 });
      c.position.set(writeX + 0.16 + i * 0.38, dy, 0);
      bars.add(c);
    }
    bars.add(makeLabel(`${charges} 次`, { className: 'year', position: new THREE.Vector3(writeX + charges * 0.38 + 0.3, dy, 0.04) }));

    const total = state.lock ? 1.7 : 1.3;
    note.userData.el.textContent = state.idem
      ? `幂等键生效：3 个请求只真正执行 1 次${state.lock ? '；锁把写操作串行化，避免竞态' : ''}${state.sse ? '；SSE 让首字在 0.2s 就到达' : ''}`
      : '没有幂等键：3 个请求各写一次 → 重复扣款（生产事故）';
    note.userData.el.style.color = state.idem ? '' : 'var(--red)';
    controls.text('charge', `${charges}`);
    controls.text('ttft', state.sse ? '0.2s' : `${total.toFixed(1)}s`);
    controls.set('idem', state.idem);
    controls.set('lock', state.lock);
    controls.set('sse', state.sse);
  }

  controls.toggle('idem', { label: '幂等键', value: true, onChange: (v) => { state.idem = v; draw(); } });
  controls.toggle('lock', { label: '分布式锁', value: true, onChange: (v) => { state.lock = v; draw(); } });
  controls.toggle('sse', { label: 'SSE 流式', value: false, onChange: (v) => { state.sse = v; draw(); } });

  controls.readout('charge', { label: '扣款次数' });
  controls.readout('ttft', { label: '首字延迟' });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: '模型调用' },
    { color: '#f6e6b8', dot: true, label: '写操作（持锁）' },
    { color: '#bf4327', dot: true, label: '重复写 / 重复扣款' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'backend', label: 'Backend for agents' };
