import * as THREE from 'three';
import { C, makeLabel, sketchCurve, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const N = 40;
const X0 = -3.0, X1 = 3.0, Y0 = -1.5, Y1 = 1.7;

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.1, 8.2), new THREE.Vector3(0, 0.4, 0));
  const root = stage.root;
  const state = { horizon: 10, season: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -1.95, 0) });
  root.add(note);

  const val = (i) => {
    const trend = i * 0.018;
    const season = state.season ? 0.55 * Math.sin(i * 0.42) : 0;
    const noise = 0.08 * Math.sin(i * 7.3);
    return trend + season + noise;
  };
  const xOf = (i) => X0 + (i / (N + 18)) * (X1 - X0);
  const yOf = (v) => Y0 + ((v + 1) / 2.4) * (Y1 - Y0);

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X1, Y0, 0)], { color: C.ink, radius: 0.006, opacity: 0.4 }));
    group.add(sketchCurve([new THREE.Vector3(X0, Y0, 0), new THREE.Vector3(X0, Y1, 0)], { color: C.ink, radius: 0.006, opacity: 0.4 }));
    group.add(makeLabel('历史', { className: 'year', position: new THREE.Vector3(xOf(N / 2), Y1 - 0.1, 0) }));
    group.add(makeLabel('预测', { className: 'year', position: new THREE.Vector3(xOf(N + state.horizon / 2), Y1 - 0.1, 0) }));

    const hist = [];
    for (let i = 0; i < N; i++) hist.push(new THREE.Vector3(xOf(i), yOf(val(i)), 0.01));
    group.add(sketchCurve(hist, { color: C.ink, radius: 0.011, opacity: 0.9 }));

    const fc = [];
    const up = [];
    const lo = [];
    for (let k = 1; k <= state.horizon; k++) {
      const i = N + k;
      const v = val(i);
      fc.push(new THREE.Vector3(xOf(i), yOf(v), 0.01));
      up.push(new THREE.Vector3(xOf(i), yOf(v + 0.18 + k * 0.02), 0.01));
      lo.push(new THREE.Vector3(xOf(i), yOf(v - 0.18 - k * 0.02), 0.01));
    }
    group.add(sketchCurve(fc, { color: C.red, radius: 0.011, opacity: 0.9, dashed: true }));
    group.add(sketchCurve(up, { color: C.red, radius: 0.005, opacity: 0.4 }));
    group.add(sketchCurve(lo, { color: C.red, radius: 0.005, opacity: 0.4 }));
    group.add(sketchCurve([new THREE.Vector3(xOf(N), Y0, 0), new THREE.Vector3(xOf(N), Y1, 0)], { color: C.ink, radius: 0.005, opacity: 0.3, dashed: true }));

    note.userData.el.textContent = state.season
      ? `趋势 + 季节 + 残差：预测 ${state.horizon} 步，虚线是区间；越远越宽，别把区间当确定值`
      : '去掉季节项后只剩趋势 + 噪声：周期波动会被当成误差，预测会系统性偏低/偏高';
    controls.text('h', `${state.horizon}`);
    controls.text('mape', `${(6 + state.horizon * 0.6).toFixed(1)}%`);
  }

  controls.range('horizon', {
    label: '预测步数',
    min: 4, max: 16, step: 1, value: state.horizon,
    fmt: (v) => `${v}`,
    onInput: (v) => { state.horizon = v; draw(); },
  });
  controls.toggle('season', {
    label: '季节项',
    value: true,
    onChange: (v) => { state.season = v; draw(); },
  });
  controls.readout('h', { label: '预测步数' });
  controls.readout('mape', { label: 'MAPE' });

  renderLegend(legend, [
    { color: '#2b2723', dot: true, label: '历史观测' },
    { color: '#bf4327', dot: true, label: '预测与区间' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'timeseries', label: 'Forecasting' };
