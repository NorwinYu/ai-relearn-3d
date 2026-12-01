import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.2, 8.6), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { batch: true, conc: 8 };

  const gap = new THREE.Group();
  root.add(gap);

  function draw() {
    while (gap.children.length) {
      const c = gap.children[0];
      gap.remove(c);
      disposeObject(c);
    }

    const prefill = paperCard(1.9, 0.9, { color: 0xe8dff0 });
    prefill.position.set(-2.3, 1.4, 0);
    gap.add(prefill);
    gap.add(makeLabel('Prefill', { position: new THREE.Vector3(-2.3, 1.65, 0.04) }));
    gap.add(makeLabel('整段 prompt 并行 → 决定 TTFT', { className: 'year', position: new THREE.Vector3(-2.3, 1.1, 0.04) }));

    const decode = paperCard(1.9, 0.9, { color: 0xdfe7f1 });
    decode.position.set(0.0, 1.4, 0);
    gap.add(decode);
    gap.add(makeLabel('Decode', { position: new THREE.Vector3(0.0, 1.65, 0.04) }));
    gap.add(makeLabel('每步 1 token → 受显存带宽限制', { className: 'year', position: new THREE.Vector3(0.0, 1.1, 0.04) }));

    const kv = paperCard(1.9, 0.9, { color: 0xf3ead3 });
    kv.position.set(2.3, 1.4, 0);
    gap.add(kv);
    gap.add(makeLabel('KV cache', { position: new THREE.Vector3(2.3, 1.65, 0.04) }));
    gap.add(makeLabel('分页存储，prefix 可复用', { className: 'year', position: new THREE.Vector3(2.3, 1.1, 0.04) }));

    // GPU 利用率
    const util = state.batch ? 0.35 + Math.min(0.5, state.conc * 0.05) : 0.2 + Math.min(0.25, state.conc * 0.02);
    gap.add(makeLabel('GPU 利用率', { className: 'year', position: new THREE.Vector3(-2.6, 0.35, 0) }));
    const track = paperCard(4.6, 0.3, { color: 0xefe7d4 });
    track.position.set(0.4, 0.05, 0);
    gap.add(track);
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.05, 4.6 * util), 0.24),
      new THREE.MeshBasicMaterial({ color: util > 0.7 ? C.green : util > 0.4 ? C.yellow : C.red }),
    );
    fill.position.set(-1.9 + (4.6 * util) / 2, 0.05, 0.03);
    gap.add(fill);
    gap.add(makeLabel(`${(util * 100).toFixed(0)}%`, { className: 'year', position: new THREE.Vector3(2.9, 0.35, 0) }));

    const ttft = 0.28 + state.conc * 0.012;
    const tpot = 0.018 + state.conc * 0.0015;
    const tps = (state.batch ? 55 : 18) * (1 + state.conc * 0.08);

    const note = state.batch
      ? '连续批处理：请求完成就退出、新请求随时插入，decode 步拼批，GPU 不再等最长请求'
      : '静态批处理：要等整批最长的那条结束，短请求早早完成却占着位置，GPU 空转';
    gap.add(makeLabel(note, { className: 'note', position: new THREE.Vector3(0, -0.55, 0) }));

    controls.text('ttft', `${ttft.toFixed(2)}s`);
    controls.text('tpot', `${(tpot * 1000).toFixed(0)}ms`);
    controls.text('tps', `${tps.toFixed(0)} tok/s`);
  }

  controls.toggle('batch', {
    label: '连续批处理',
    value: true,
    onChange: (v) => { state.batch = v; draw(); },
  });
  controls.range('conc', {
    label: '并发',
    min: 1, max: 32, step: 1, value: state.conc,
    fmt: (v) => v.toFixed(0),
    onInput: (v) => { state.conc = v; draw(); },
  });

  controls.readout('ttft', { label: 'TTFT' });
  controls.readout('tpot', { label: 'TPOT' });
  controls.readout('tps', { label: '吞吐' });

  renderLegend(legend, [
    { color: '#6b4a8f', dot: true, label: 'Prefill：算力密集，决定首字延迟' },
    { color: '#2f5b8f', dot: true, label: 'Decode：带宽密集，一次一个 token' },
    { color: '#f0d9a8', dot: true, label: 'KV cache：长上下文的真正成本' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'serving', label: 'Serving' };
