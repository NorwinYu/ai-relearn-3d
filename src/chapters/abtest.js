import * as THREE from 'three';
import { C, makeLabel, paperCard, sketchCurve, disposeObject } from '../core/sketch.js';

const BASE_RATE = 0.72;
const LIFT_PP = 1.5;
const Z = 1.96;

function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + z / 2);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
    t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}

export function mount({ stage, controls, legend }) {
  stage.setCamera(new THREE.Vector3(0, 0.7, 8.5), new THREE.Vector3(0, 0.35, 0));
  const root = stage.root;
  const state = { n: 5000, split: 50, cuped: false, guard: false };

  const head = makeLabel('一次实验：分流 → 指标 → 统计 → 决策', { className: 'note', position: new THREE.Vector3(0, 2.95, 0) });
  root.add(head);

  const footnote = makeLabel('同一 user_id 永远落同一组；样本 = 实际曝光，不是「被分组」', {
    className: 'year', position: new THREE.Vector3(0, -2.45, 0),
  });
  footnote.userData.el.style.fontSize = '8.5px';
  root.add(footnote);

  const cards = [];
  const cardX = [-2.9, -0.95, 1.0, 2.95];
  const cardTitles = ['① 分流', '② 指标', '③ 统计', '④ 决策'];
  cardTitles.forEach((t, i) => {
    const g = new THREE.Group();
    g.position.set(cardX[i], 1.15, 0.02);
    g.add(paperCard(1.78, 2.2, { color: 0xf7f1e1, radius: 0.05 }));
    const title = makeLabel(t, { position: new THREE.Vector3(0, 0.95, 0.03) });
    title.userData.el.style.fontSize = '11px';
    title.userData.el.style.color = '#8a7f6c';
    g.add(title);
    const lines = [];
    for (let k = 0; k < 4; k += 1) {
      const lb = makeLabel('', { position: new THREE.Vector3(0, 0.48 - k * 0.38, 0.03) });
      lb.userData.el.style.fontSize = k === 0 ? '12px' : '9.5px';
      lb.userData.el.style.fontFamily = 'var(--mono)';
      g.add(lb);
      lines.push(lb);
    }
    root.add(g);
    cards.push({ g, lines });
  });

  const chart = new THREE.Group();
  root.add(chart);

  function fmtP(p) {
    if (p < 0.001) return '< 0.001';
    return p.toFixed(3);
  }

  function update() {
    const n = state.n;                       // 每组样本
    const total = 2 * n;
    const aShare = state.split / 100;
    const obsA = Math.round(total * aShare);
    const obsB = total - obsA;
    const chi2 = (obsA - n) ** 2 / n + (obsB - n) ** 2 / n;
    const srmP = erfc(Math.sqrt(chi2 / 2));

    const halfRaw = Z * Math.sqrt((2 * 0.735 * 0.265) / n) * 100;
    const half = halfRaw * (state.cuped ? 0.7 : 1);
    const sig = LIFT_PP - half > 0;
    const srmBad = srmP < 0.001;

    const convA = Math.round(n * BASE_RATE);
    const convB = Math.round(n * (BASE_RATE + LIFT_PP / 100));
    const rateA = (100 * convA) / n;
    const rateB = (100 * convB) / n;

    cards[0].lines[0].userData.el.textContent = `N = ${total.toLocaleString()}`;
    cards[0].lines[1].userData.el.textContent = `A ${obsA.toLocaleString()} · B ${obsB.toLocaleString()}`;
    cards[0].lines[2].userData.el.textContent = state.split === 50 ? '分流 50 / 50' : `分流 ${state.split} / ${100 - state.split}`;
    cards[0].lines[3].userData.el.textContent = 'hash(user_id) % 100';

    cards[1].lines[0].userData.el.textContent = `A ${rateA.toFixed(1)}%`;
    cards[1].lines[1].userData.el.textContent = `B ${rateB.toFixed(1)}%`;
    cards[1].lines[2].userData.el.textContent = `+${LIFT_PP.toFixed(1)} pp`;
    cards[1].lines[2].userData.el.style.color = '#bf4327';
    cards[1].lines[3].userData.el.textContent = `A ${convA.toLocaleString()} / B ${convB.toLocaleString()}`;

    cards[2].lines[0].userData.el.textContent = `SRM p ${srmP < 0.001 ? '< 0.001' : '= ' + srmP.toFixed(3)}`;
    cards[2].lines[0].userData.el.style.color = srmP < 0.001 ? '#bf4327' : '';
    cards[2].lines[1].userData.el.textContent = `CI ±${halfRaw.toFixed(1)} pp`;
    cards[2].lines[2].userData.el.textContent = state.cuped ? `CUPED ±${half.toFixed(1)} pp` : 'CUPED 未开启';
    cards[2].lines[2].userData.el.style.color = state.cuped ? '#3d7a52' : '#8a7f6c';
    cards[2].lines[3].userData.el.textContent = `效应 +${LIFT_PP} pp`;

    let verdict = '不显著：继续跑';
    let tone = '#2b2723';
    if (srmP < 0.001) { verdict = 'SRM：先修实验'; tone = '#bf4327'; }
    else if (state.guard) { verdict = '护栏不通过：不上线'; tone = '#bf4327'; }
    else if (sig) { verdict = '显著正向：可上线'; tone = '#3d7a52'; }
    cards[3].lines[0].userData.el.textContent = verdict;
    cards[3].lines[0].userData.el.style.color = tone;
    cards[3].lines[1].userData.el.textContent = `CI [${(LIFT_PP - half).toFixed(1)}, ${(LIFT_PP + half).toFixed(1)}] pp`;
    cards[3].lines[2].userData.el.textContent = state.guard ? '延迟 P99 +18%' : '延迟 P99 持平';
    cards[3].lines[2].userData.el.style.color = state.guard ? '#bf4327' : '#8a7f6c';
    cards[3].lines[3].userData.el.textContent = state.cuped ? '方差已降 50%' : '未用 CUPED';

    drawChart(LIFT_PP, half, halfRaw, sig, srmBad);
    controls.text('srm', fmtP(srmP));
    controls.text('ci', srmBad ? '—' : `±${half.toFixed(1)} pp`);
  }

  function drawChart(effect, half, halfRaw, sig, srmBad) {
    while (chart.children.length) {
      const c = chart.children[0];
      chart.remove(c);
      disposeObject(c);
    }
    const scale = 0.55;                       // 1 pp → 0.55 world
    const zeroX = 0;
    const xOf = (pp) => zeroX + pp * scale;

    chart.add(sketchCurve(
      [new THREE.Vector3(-3.2, -0.85, 0.01), new THREE.Vector3(3.2, -0.85, 0.01)],
      { color: C.ink, radius: 0.007, opacity: 0.4, segments: 40 },
    ));
    chart.add(sketchCurve(
      [new THREE.Vector3(0, -0.55, 0.01), new THREE.Vector3(0, -1.95, 0.01)],
      { color: C.faint, radius: 0.006, dashed: true, opacity: 0.45, segments: 20 },
    ));
    [-4, -2, 0, 2, 4].forEach((pp) => {
      const t = makeLabel(`${pp > 0 ? '+' : ''}${pp}`, { className: 'year', position: new THREE.Vector3(xOf(pp), -0.68, 0.02) });
      t.userData.el.style.fontSize = '7.5px';
      chart.add(t);
    });
    const axisLab = makeLabel('效应（pp）', { className: 'year', position: new THREE.Vector3(2.9, -0.5, 0.02) });
    axisLab.userData.el.style.fontSize = '8px';
    chart.add(axisLab);

    if (srmBad) {
      const warn = makeLabel('SRM 未通过：先修分流，效应不可解读', {
        className: 'note', position: new THREE.Vector3(0.3, -1.35, 0.03),
      });
      warn.userData.el.style.fontSize = '11px';
      chart.add(warn);
      return;
    }
    const rows = [{ y: -1.15, h: halfRaw, label: 'raw' }];
    if (state.cuped) rows.push({ y: -1.65, h: half, label: 'CUPED' });
    rows.forEach((r, i) => {
      const x0 = xOf(effect - r.h);
      const x1 = xOf(effect + r.h);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.max(0.02, x1 - x0), 0.14),
        new THREE.MeshBasicMaterial({ color: i === 0 ? C.blue : C.green, transparent: true, opacity: 0.35 }),
      );
      mesh.position.set((x0 + x1) / 2, r.y, 0.02);
      chart.add(mesh);
      const capL = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.26), new THREE.MeshBasicMaterial({ color: i === 0 ? C.blue : C.green }));
      capL.position.set(x0, r.y, 0.03);
      chart.add(capL);
      const capR = capL.clone();
      capR.position.set(x1, r.y, 0.03);
      chart.add(capR);
      const lab = makeLabel(r.label, { className: 'year', position: new THREE.Vector3(-3.35, r.y, 0.02) });
      lab.userData.el.style.fontSize = '8.5px';
      chart.add(lab);
      const val = makeLabel(`[${(effect - r.h).toFixed(1)}, ${(effect + r.h).toFixed(1)}]`, {
        className: 'year', position: new THREE.Vector3(x1 + 0.42, r.y, 0.02),
      });
      val.userData.el.style.fontSize = '8px';
      chart.add(val);
    });

    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: sig ? C.green : C.red }));
    dot.position.set(xOf(effect), -1.15, 0.04);
    chart.add(dot);

    const note = makeLabel(
      !state.cuped ? '开 CUPED：同一批数据，区间更窄'
        : sig ? 'CUPED 下区间不跨 0：显著' : '区间跨 0：仍然不显著',
      { className: 'note', position: new THREE.Vector3(1.9, -2.02, 0.02) },
    );
    note.userData.el.style.fontSize = '9px';
    chart.add(note);
  }

  controls.range('n', {
    label: '每组样本', min: 500, max: 8000, step: 500, value: state.n,
    fmt: (v) => v.toLocaleString(),
    onInput: (v) => { state.n = v; update(); },
  });
  controls.range('split', {
    label: '分流比例 A', min: 45, max: 55, step: 0.5, value: state.split,
    fmt: (v) => `${v.toFixed(1)}%`,
    onInput: (v) => { state.split = v; update(); },
  });
  controls.toggle('cuped', {
    label: 'CUPED', value: state.cuped,
    onChange: (v) => { state.cuped = v; update(); },
  });
  controls.toggle('guard', {
    label: '护栏告警', value: state.guard,
    onChange: (v) => { state.guard = v; update(); },
  });
  controls.readout('srm', { label: 'SRM p' });
  controls.readout('ci', { label: 'CI' });

  legend.innerHTML = `
    <span class="lg"><span class="sw" style="background:#dfe7f2"></span>raw 区间</span>
    <span class="lg"><span class="sw" style="background:#e4efdf"></span>CUPED 区间</span>
    <span class="lg" style="color:var(--ink-faint)">拖分流到 52% 看 SRM；开 CUPED 看区间收窄</span>`;

  update();

  const off = stage.onFrame(() => {});
  return () => off();
}

export const meta = { id: 'abtest', label: 'Experimentation' };
