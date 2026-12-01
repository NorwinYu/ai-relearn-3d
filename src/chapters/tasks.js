import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';
import { renderLegend } from '../core/ui.js';

const STEPS = ['入队', 'worker 拉取', '执行', '超时 / 崩溃', '重试 / 死信', '完成'];

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 1.15, 8.6), new THREE.Vector3(0, 0.45, 0));
  const root = stage.root;
  const state = { failure: 'slow', dur: 180, timeout: 60, maxRetry: 3, lease: true, idem: true, backoff: true };

  const group = new THREE.Group();
  root.add(group);
  const note = makeLabel('', { className: 'note', position: new THREE.Vector3(0, -2.05, 0) });
  root.add(note);

  function outcome() {
    if (state.failure === 'crash') {
      if (state.lease) {
        return { status: '租约过期后重入队，第二次完成', attempts: 2, dup: state.idem ? 0 : 1, dead: false, hot: 3 };
      }
      return { status: '僵尸任务：worker 已死，没人回收租约', attempts: 1, dup: 0, dead: false, stuck: true, hot: 3 };
    }
    if (state.failure === 'poison') {
      const attempts = state.backoff ? state.maxRetry + 1 : 30;
      const dead = state.backoff && state.maxRetry >= 0;
      return {
        status: state.backoff ? '毒任务进死信，等人工处理' : '重试风暴：30 次/分钟，队列被打满',
        attempts, dup: state.idem ? 0 : attempts - 1, dead, storm: !state.backoff, hot: 4,
      };
    }
    const need = Math.ceil(state.dur / state.timeout) - 1;
    const retry = Math.min(Math.max(0, need), state.maxRetry);
    const dead = need > state.maxRetry;
    return {
      status: dead ? '重试耗尽，进死信队列' : retry ? `第 ${retry} 次重试后完成` : '一次跑完',
      attempts: retry + 1, dup: retry > 0 && !state.idem ? 1 : 0, dead, hot: 3,
    };
  }

  function draw() {
    while (group.children.length) {
      const c = group.children[0];
      group.remove(c);
      disposeObject(c);
    }
    const o = outcome();

    STEPS.forEach((s, i) => {
      const x = -2.7 + i * 1.1;
      const g = new THREE.Group();
      g.position.set(x, 1.7, 0);
      const bad = o.dup || o.dead || o.stuck || o.storm;
      const hot = i === o.hot || (i === 5 && !bad);
      g.add(paperCard(1.0, 0.5, { color: hot ? (bad ? 0xf3d3c9 : 0xe9f0e4) : C.paper }));
      const lb = makeLabel(s, { position: new THREE.Vector3(0, 0, 0.04) });
      lb.userData.el.style.fontSize = '8px';
      g.add(lb);
      group.add(g);
    });

    const lines = [
      `故障：${state.failure === 'slow' ? '慢任务' : state.failure === 'crash' ? 'worker 崩溃' : '毒任务'} · 尝试 ${o.attempts} 次`,
      o.status,
      o.dup ? `副作用：${o.dup} 次重复（没有幂等键）` : '副作用：0 次重复',
    ];
    lines.forEach((t, i) => {
      const lb = makeLabel(t, { position: new THREE.Vector3(-2.7, 0.85 - i * 0.36, 0.04) });
      lb.userData.el.style.fontSize = '9px';
      lb.userData.el.style.color = i === 2 && o.dup ? '#bf4327' : '';
      lb.center.set(0, 0.5);
      group.add(lb);
    });

    const vg = new THREE.Group();
    vg.position.set(0.4, -0.85, 0);
    vg.add(paperCard(4.4, 0.58, { color: o.dup || o.dead || o.stuck || o.storm ? 0xf3d3c9 : 0xe9f0e4 }));
    vg.add(makeLabel(o.dup || o.dead || o.stuck || o.storm ? '需要人工介入 / 修复' : '任务闭环，无重复副作用', { position: new THREE.Vector3(0, 0, 0.04) }));
    group.add(vg);

    note.userData.el.textContent = state.failure === 'crash'
      ? `租约 ${state.lease ? '开' : '关'} · 幂等 ${state.idem ? '开' : '关'}：${state.lease ? '崩溃后可回收，但重跑要防重复副作用' : '没有租约，任务会永远卡在「执行中」'}`
      : state.failure === 'poison'
        ? `退避 ${state.backoff ? '开' : '关'} · 幂等 ${state.idem ? '开' : '关'}：毒任务不能无限重试，必须设上限并进死信`
        : `超时 ${state.timeout}s · 最大重试 ${state.maxRetry}：重试只对可恢复错误，写操作要带幂等键`;
    controls.text('state', o.stuck ? '僵尸' : o.dead ? '死信' : o.storm ? '风暴' : '完成');
    controls.text('attempts', `${o.attempts}`);
    controls.text('dup', `${o.dup}`);
  }

  controls.seg('failure', {
    label: '故障',
    options: [
      { v: 'slow', label: '慢任务' },
      { v: 'crash', label: 'worker 崩溃' },
      { v: 'poison', label: '毒任务' },
    ],
    value: state.failure,
    onChange: (v) => { state.failure = v; draw(); },
  });
  controls.range('dur', { label: '任务时长', min: 10, max: 300, step: 10, value: 180, fmt: (v) => `${v}s`, onInput: (v) => { state.dur = v; draw(); } });
  controls.range('timeout', { label: '超时阈值', min: 20, max: 120, step: 10, value: 60, fmt: (v) => `${v}s`, onInput: (v) => { state.timeout = v; draw(); } });
  controls.range('maxRetry', { label: '最大重试', min: 0, max: 5, step: 1, value: 3, fmt: (v) => `${v}`, onInput: (v) => { state.maxRetry = v; draw(); } });
  controls.toggle('lease', { label: '租约 / 心跳', value: true, onChange: (v) => { state.lease = v; draw(); } });
  controls.toggle('idem', { label: '幂等键', value: true, onChange: (v) => { state.idem = v; draw(); } });
  controls.toggle('backoff', { label: '退避', value: true, onChange: (v) => { state.backoff = v; draw(); } });
  controls.readout('state', { label: '结局' });
  controls.readout('attempts', { label: '尝试' });
  controls.readout('dup', { label: '重复副作用' });

  renderLegend(legend, [
    { color: '#e9f0e4', dot: true, label: '正常完成' },
    { color: '#f3d3c9', dot: true, label: '死信 / 僵尸 / 重复' },
  ]);

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'tasks', label: 'Long tasks' };
