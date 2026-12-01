import * as THREE from 'three';
import { C, makeLabel, paperCard, disposeObject } from '../core/sketch.js';

const STEPS = 25;
const RUNS = 12;
const STEP_COST = 0.009;

const rnd = (i) => {
  const v = Math.sin((i + 1) * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.75, 8.6), new THREE.Vector3(0, 0.2, 0));
  const root = stage.root;
  const state = { p: 0.98, verify: false, checkpoint: false, gate: false };

  const head = makeLabel('12 次任务 × 25 步：单步 98%，能跑完的有几次？', {
    className: 'note', position: new THREE.Vector3(-1.0, 2.42, 0),
  });
  root.add(head);

  /* ---------------- 12 条任务轨 ---------------- */
  const rows = new THREE.Group();
  root.add(rows);

  const title = makeLabel('每次任务 = 一步一格；红 = 失败，黄 = 校验后恢复', {
    className: 'year', position: new THREE.Vector3(-1.0, 1.95, 0.03),
  });
  title.userData.el.style.fontSize = '8px';
  root.add(title);

  function simulate(p, verify) {
    const out = [];
    for (let r = 0; r < RUNS; r += 1) {
      let done = true;
      let failStep = -1;
      let recovered = 0;
      const recoveredAt = [];
      let steps = 0;
      for (let i = 0; i < STEPS; i += 1) {
        steps += 1;
        if (rnd(r * 97 + i * 7) > p) {
          if (verify && rnd(r * 53 + i * 3 + 11) < 0.9) {
            recovered += 1;
            recoveredAt.push(i);
            steps += 1; // 重试一步
          } else {
            done = false;
            failStep = i;
            break;
          }
        }
      }
      out.push({ r, done, failStep, recovered, recoveredAt, steps });
    }
    return out;
  }

  function drawRows() {
    while (rows.children.length) {
      const c = rows.children[0];
      rows.remove(c);
      disposeObject(c);
    }
    const sim = simulate(state.p, state.verify);
    sim.forEach((run, r) => {
      const y = 1.62 - r * 0.17;
      for (let i = 0; i < STEPS; i += 1) {
        let color = 0xe3dccb;
        if (run.done || i < run.failStep) color = 0xb9d0b7;
        if (run.recoveredAt.includes(i)) color = 0xf0cf68;
        if (i === run.failStep) color = 0xd96a4a;
        const dot = new THREE.Mesh(
          new THREE.PlaneGeometry(0.095, 0.095),
          new THREE.MeshBasicMaterial({ color }),
        );
        dot.position.set(-2.55 + i * 0.135, y, 0.02);
        rows.add(dot);
      }

    });
    return sim;
  }

  /* ---------------- 右侧指标 ---------------- */
  const stats = [
    { key: 'done', label: '12 次里跑完' },
    { key: 'succ', label: '期望成功率' },
    { key: 'cost', label: '每成功任务成本' },
    { key: 'risk', label: '屏幕注入' },
  ];
  const statLabels = stats.map((s, i) => {
    const g = new THREE.Group();
    g.position.set(2.3, 1.35 - i * 0.62, 0);
    g.add(paperCard(1.9, 0.52, { color: 0xfbf7ec, radius: 0.04 }));
    const l = makeLabel(s.label, { position: new THREE.Vector3(-0.82, 0.12, 0.03) });
    l.center.set(0, 0.5);
    l.userData.el.style.fontSize = '7.5px';
    l.userData.el.style.color = '#6f6555';
    g.add(l);
    const v = makeLabel('', { position: new THREE.Vector3(-0.82, -0.12, 0.03) });
    v.center.set(0, 0.5);
    v.userData.el.style.fontSize = '12px';
    v.userData.el.style.fontFamily = 'var(--mono)';
    g.add(v);
    root.add(g);
    return { g, v };
  });

  const note = makeLabel('', { className: 'year', position: new THREE.Vector3(-0.6, -2.0, 0.03) });
  root.add(note);

  function draw() {
    const sim = drawRows();
    const p = state.p;
    const succ = state.verify ? (p + (1 - p) * 0.9) ** STEPS : p ** STEPS;
    const doneN = sim.filter((r) => r.done).length;
    const retries = sim.reduce((a, r) => a + r.recovered, 0);
    const retryLen = state.checkpoint ? 5 : STEPS;
    // 失败的任务按「从头重跑一次」计入成本，再摊到成功任务上
    const totalSteps = sim.reduce((a, r) => a + r.steps, 0)
      + retries * (retryLen - 1)
      + (RUNS - doneN) * STEPS;
    const cost = doneN ? (totalSteps * STEP_COST) / doneN : totalSteps * STEP_COST;

    statLabels[0].v.userData.el.textContent = `${doneN} / ${RUNS}`;
    statLabels[0].v.userData.el.style.color = doneN <= 6 ? '#bf4327' : '#3d7a52';
    statLabels[1].v.userData.el.textContent = `${(succ * 100).toFixed(1)}%`;
    statLabels[1].v.userData.el.style.color = succ < 0.7 ? '#bf4327' : '#3d7a52';
    statLabels[2].v.userData.el.textContent = `$${cost.toFixed(3)}`;
    statLabels[3].v.userData.el.textContent = state.gate ? '已拦截' : '未拦截';
    statLabels[3].v.userData.el.style.color = state.gate ? '#3d7a52' : '#bf4327';

    note.userData.el.textContent = (state.checkpoint
      ? '检查点：失败只回滚 5 步（约 $0.045/次）；'
      : '无检查点：失败从头重跑（约 $0.225/次）；') + '12 次只是抽样；失败按重跑一次摊进成本';

    controls.text('done', `${doneN}/${RUNS}`);
    controls.text('succ', `${(succ * 100).toFixed(1)}%`);
    controls.text('cost', `$${cost.toFixed(3)}`);
    controls.text('risk', state.gate ? '拦截' : '注入成功');
  }

  controls.seg('p', {
    label: '单步成功率',
    options: [{ v: '0.95', label: '95%' }, { v: '0.98', label: '98%' }, { v: '0.99', label: '99%' }],
    value: '0.98',
    onChange: (v) => { state.p = Number(v); draw(); },
  });
  controls.toggle('verify', {
    label: '每步校验 + 恢复', value: false,
    onChange: (v) => { state.verify = v; draw(); },
  });
  controls.toggle('checkpoint', {
    label: '每 5 步检查点', value: false,
    onChange: (v) => { state.checkpoint = v; draw(); },
  });
  controls.toggle('gate', {
    label: '不可逆动作确认门', value: false,
    onChange: (v) => { state.gate = v; draw(); },
  });
  controls.readout('done', { label: '跑完' });
  controls.readout('succ', { label: '期望' });
  controls.readout('cost', { label: '成本' });
  controls.readout('risk', { label: '注入' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#b9d0b7"></span>完成</span>
    <span class="lg"><span class="sw" style="background:#d96a4a"></span>失败</span>
    <span class="lg"><span class="sw" style="background:#f0cf68"></span>校验后恢复</span>
    <span class="lg" style="color:var(--ink-faint)">每行 = 一次 25 步任务</span>`;

  draw();
  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'cuaeval', label: 'CUA 长任务' };
