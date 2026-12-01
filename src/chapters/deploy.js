import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.4), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { split: 5, err: 1.2, thr: 2, dep: 0, auto: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.1, 0) });
  root.add(note);
  const slo = makeLabel('', { className: 'year', position: new THREE.Vector3(1.4, 1.95, 0.04) });
  root.add(slo);

  const v2err = () => Math.min(20, state.err + state.dep * 0.7);
  const v1err = () => Math.min(20, state.dep * 0.5);
  const depOutage = () => state.dep >= 3;
  const rollback = () => v2err() > state.thr && !depOutage();

  function bar(y, name, v, color) {
    group.add(makeLabel(name, { position: new THREE.Vector3(-2.75, y + 0.2, 0.04) }));
    const track = paperCard(4.3, 0.24, { color: 0xefe7d4 });
    track.position.set(0.1, y, 0);
    group.add(track);
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.02, 4.3 * v), 0.18), new THREE.MeshBasicMaterial({ color }));
    fill.position.set(-2.05 + (4.3 * v) / 2, y, 0.03);
    group.add(fill);
    const val = makeLabel(`${(v * 100).toFixed(0)}%`, { className: 'year', position: new THREE.Vector3(2.55, y, 0.04) });
    val.userData.el.style.fontSize = '9px';
    group.add(val);
  }

  function errBar(y, label, v, color) {
    const track = paperCard(4.3, 0.16, { color: 0xefe7d4 });
    track.position.set(0.1, y, 0);
    group.add(track);
    const w = Math.min(1, v / 10) * 4.3;
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.02, w), 0.12), new THREE.MeshBasicMaterial({ color }));
    fill.position.set(-2.05 + w / 2, y, 0.03);
    group.add(fill);
    const lb = makeLabel(`${label} ${v.toFixed(1)}%`, { className: 'year', position: new THREE.Vector3(-2.75, y, 0.04) });
    lb.userData.el.style.fontSize = '8.5px';
    lb.userData.el.style.color = color === C.red ? '#bf4327' : '';
    group.add(lb);
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const rb = rollback();

    bar(1.45, 'v1 稳定', 1 - state.split / 100, 0xdfe7f1);
    bar(0.9, 'v2 灰度', state.split / 100, rb ? 0xf3d3c9 : 0xf6e6b8);

    errBar(-0.1, 'v1 错误率', v1err(), v1err() > state.thr ? C.red : C.blue);
    errBar(-0.5, 'v2 错误率', v2err(), v2err() > state.thr ? C.red : C.green);

    const tx = -2.05 + (state.thr / 10) * 4.3;
    group.add(sketchCurve([new THREE.Vector3(tx, -0.7, 0), new THREE.Vector3(tx, 0.05, 0)], { color: C.ink, radius: 0.006, opacity: 0.7 }));
    group.add(makeLabel(`阈值 ${state.thr}%`, { className: 'year', position: new THREE.Vector3(tx, 0.2, 0.04) }));

    const action = depOutage() ? '先查依赖' : rb ? (state.auto ? '自动回滚' : '告警：人工确认') : state.split < 100 ? `放量到 ${Math.min(100, state.split + 20)}%` : '全量';
    const bad = depOutage() || rb;
    const vg = new THREE.Group();
    vg.position.set(0.3, -1.35, 0);
    vg.add(paperCard(4.6, 0.55, { color: bad ? 0xf3d3c9 : 0xe9f0e4 }));
    vg.add(makeLabel(`动作：${action}`, { position: new THREE.Vector3(0, 0, 0.04) }));
    group.add(vg);

    note.userData.el.textContent = depOutage()
      ? 'v1 与 v2 同时升高：先查下游依赖，别把依赖故障当成新版本问题'
      : rb
        ? (state.auto ? 'v2 超过阈值：自动回滚，保留现场与 trace' : 'v2 超过阈值：自动回滚关闭，等人确认')
        : 'readiness 通过才接流量；每档观察窗口看错误率、P99、业务指标与 SLO 燃烧率';
    slo.userData.el.textContent = `SLO 99.9% · 错误预算 0.1% · 当前燃烧 ${(v2err() / 0.1).toFixed(0)}×`;
    controls.text('split', `${state.split}%`);
    controls.text('err', `${v2err().toFixed(1)}%`);
    controls.text('act', action);
    controls.text('burn', `${(v2err() / 0.1).toFixed(0)}×`);
  }

  controls.range('split', { label: 'v2 流量', min: 0, max: 100, step: 5, value: 5, fmt: (v) => `${v}%`, onInput: (v) => { state.split = v; draw(); } });
  controls.range('err', { label: 'v2 错误率', min: 0, max: 10, step: 0.1, value: 1.2, fmt: (v) => `${v.toFixed(1)}%`, onInput: (v) => { state.err = v; draw(); } });
  controls.range('dep', { label: '依赖错误率', min: 0, max: 8, step: 0.5, value: 0, fmt: (v) => `${v.toFixed(1)}%`, onInput: (v) => { state.dep = v; draw(); } });
  controls.range('thr', { label: '回滚阈值', min: 0.5, max: 5, step: 0.5, value: 2, fmt: (v) => `${v}%`, onInput: (v) => { state.thr = v; draw(); } });
  controls.toggle('auto', { label: '自动回滚', value: true, onChange: (v) => { state.auto = v; draw(); } });
  controls.readout('act', { label: '动作' });
  controls.readout('burn', { label: '燃烧' });

  renderLegend(legend, [
    { color: '#dfe7f1', dot: true, label: '稳定版本' },
    { color: '#f6e6b8', dot: true, label: '灰度版本' },
    { color: '#bf4327', dot: true, label: '超过阈值 / 回滚' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'deploy', label: 'Deploy' };
