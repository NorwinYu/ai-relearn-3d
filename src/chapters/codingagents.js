import * as THREE from 'three';
import { C, makeLabel, paperCard, arrowLine, inkedSphere, sketchCurve, disposeObject } from '../core/sketch.js';

/* ------------------------------------------------------------------
   六个卡点
   ------------------------------------------------------------------ */
const LOOP = [
  {
    t: '① 组装上下文',
    d: '这一轮模型能看到什么',
    impl: '系统提示 + AGENTS.md / CLAUDE.md + 按需读文件 + 检索（repo map / 索引）',
    fail: '塞太多 → 中间遗忘；漏关键文件 → 对着空气改代码',
  },
  {
    t: '② 模型决策',
    d: '选哪个工具、并行几个、要不要先规划',
    impl: '原生 tool calling / 结构化输出 / plan mode（先出计划再执行）',
    fail: '工具太多选错；只规划不执行；一轮塞 20 个调用',
  },
  {
    t: '③ 解析工具调用',
    d: '把模型输出变成可执行调用',
    impl: 'JSON schema 校验、参数修复、并行 tool_call_id 一一配对',
    fail: '参数缺字段；并行结果错配；流式截断导致半条 JSON',
  },
  {
    t: '④ 权限判定',
    d: '这次调用放不放行',
    impl: 'allow / ask / deny + 路径与命令 glob + 沙箱 + 审批记忆',
    fail: '一律自动批准 → rm -rf；一律询问 → 没人愿意用',
  },
  {
    t: '⑤ 执行',
    d: '真正跑命令、改文件',
    impl: 'PTY、超时、输出截断、LSP 诊断、容器 / seatbelt / landlock',
    fail: '断网装不上依赖；超时被杀当代码错；输出太长撑爆上下文',
  },
  {
    t: '⑥ 观察与压缩',
    d: '结果怎么进历史，超限怎么办',
    impl: '截断 + 结构化摘要 + compaction（保留最近 N token，不切断 tool 对）',
    fail: '把 tool_call 和 tool_result 切开；摘要丢掉文件清单与待办',
  },
];

/* ------------------------------------------------------------------
   14 个产品：形态 / 编辑 / 上下文 / 权限
   ------------------------------------------------------------------ */
const AGENTS = [
  { n: 'DSH', cat: 'cli', sig: '本地 harness', edit: 'patch', ctx: 'file', perm: 'sandbox', bet: 5, ext: 'skills / plugins / subagents', note: '把 skills、子代理、插件当一等公民；workspace-write 沙箱 + 审批，压缩与子代理都走同一套会话。' },
  { n: 'Claude Code', cat: 'cli', sig: 'hooks + skills', edit: 'patch', ctx: 'file', perm: 'approve', bet: 3, ext: 'hooks / skills / MCP / plugins', note: 'hooks 把生命周期变成可编程约束；plan mode 把「先想后做」做成产品能力。' },
  { n: 'Codex CLI', cat: 'cli', sig: 'Rust + V4A 补丁', edit: 'patch', ctx: 'file', perm: 'sandbox', bet: 2, ext: 'MCP / exec / 云端任务', note: 'apply_patch 不数行号；只读 / 可写 / 全权三档沙箱，把编辑格式和权限都做成协议。' },
  { n: 'Gemini CLI', cat: 'cli', sig: 'Apache-2.0 ReAct', edit: 'patch', ctx: 'file', perm: 'sandbox', bet: 4, ext: 'extensions / MCP', note: '内置搜索与抓取；replace / write_file 两件套；git checkpoint 让「回滚一整轮」成为默认动作。' },
  { n: 'OpenCode', cat: 'cli', sig: 'client / server', edit: 'patch', ctx: 'index', perm: 'approve', bet: 4, ext: '插件 / MCP / 自定义 agent', note: 'TUI 与 server 分离，可远程、可嵌入；LSP 诊断直接进上下文。' },
  { n: 'Pi', cat: 'cli', sig: '最小内核', edit: 'patch', ctx: 'session', perm: 'none', bet: 5, ext: 'extensions / skills / packages', note: '会话是 JSONL 树，压缩和分支都是一等条目；扩展在进程内跑，信任靠项目授权，不靠沙箱。' },
  { n: 'Aider', cat: 'cli', sig: 'repo map + git', edit: 'diff', ctx: 'map', perm: 'none', bet: 0, ext: 'lint / test 钩子', note: 'tree-sitter 建符号图 + PageRank 选片段；每轮自动 commit，回滚用 git。' },
  { n: 'Cline', cat: 'ide', sig: 'Plan / Act', edit: 'whole', ctx: 'file', perm: 'approve', bet: 3, ext: 'MCP 市场 / checkpoints', note: 'write_to_file / apply_diff 两套工具，几乎每步都要人点同意；checkpoint 用影子 git，把「审批」做成交互核心。' },
  { n: 'Roo Code', cat: 'ide', sig: '自定义 mode', edit: 'patch', ctx: 'file', perm: 'approve', bet: 0, ext: 'mode / 子任务', note: '把 system prompt 拆成可切换的 mode（architect/code/debug），子任务用 boomerang 回收。' },
  { n: 'Cursor', cat: 'ide', sig: '索引 + diff', edit: 'diff', ctx: 'index', perm: 'approve', bet: 1, ext: 'MCP / rules / 后台 agent', note: '代码库 embedding 索引 + 自研补全模型；agent 产出 diff 由人接受，终端命令单独确认。' },
  { n: 'Windsurf', cat: 'ide', sig: 'Cascade 流程', edit: 'diff', ctx: 'index', perm: 'approve', bet: 1, ext: 'MCP / flows', note: '把多步操作做成可回放的 flow，Codemaps 给结构摘要而不是整文件。' },
  { n: 'OpenHands', cat: 'cloud', sig: '容器 + 事件流', edit: 'patch', ctx: 'session', perm: 'sandbox', bet: 4, ext: '微代理 / 换 runtime', note: '所有动作进事件流，运行时在 Docker 里；agent 和工具都可替换，适合做研究基线。' },
  { n: 'Devin', cat: 'cloud', sig: '云 VM + 规划', edit: 'patch', ctx: 'index', perm: 'sandbox', bet: 1, ext: 'Slack / Linear / 知识库', note: '卖的是环境与长时程：浏览器、终端、编辑器 + 知识库，断线还能继续跑。' },
  { n: 'Copilot agent', cat: 'cloud', sig: 'issue → PR', edit: 'patch', ctx: 'file', perm: 'sandbox', bet: 3, ext: 'MCP / Actions', note: '把权限交给 Actions 沙箱与分支保护，产出是 PR 而不是终端里的改动。' },
];

const CATS = {
  cli: { label: '终端 / TUI', color: C.green, fill: 0xe4efdf, css: '#e4efdf' },
  ide: { label: 'IDE / 编辑器', color: C.blue, fill: 0xdfe7f2, css: '#dfe7f2' },
  cloud: { label: '云端 / 自治', color: C.red, fill: 0xf6e0da, css: '#f6e0da' },
};
const COLS = [
  { cat: 'cli', x: -0.5 },
  { cat: 'ide', x: 1.0 },
  { cat: 'cloud', x: 2.5 },
];

const LENS = {
  form: {
    label: '形态',
    values: {
      cli: { label: '终端 / TUI', color: C.green, fill: 0xe4efdf },
      ide: { label: 'IDE / 编辑器', color: C.blue, fill: 0xdfe7f2 },
      cloud: { label: '云端 / 自治', color: C.red, fill: 0xf6e0da },
    },
  },
  edit: {
    label: '改文件',
    values: {
      patch: { label: '小补丁（apply_patch / str_replace）', color: C.green, fill: 0xe4efdf },
      diff: { label: 'unified diff', color: C.blue, fill: 0xdfe7f2 },
      whole: { label: '整文件重写', color: C.violet, fill: 0xe8e0f2 },
    },
  },
  ctx: {
    label: '上下文',
    values: {
      file: { label: '项目指令文件（AGENTS / CLAUDE / GEMINI）', color: C.green, fill: 0xe4efdf },
      index: { label: '索引 / LSP / embedding', color: C.blue, fill: 0xdfe7f2 },
      map: { label: 'repo map（符号图）', color: C.violet, fill: 0xe8e0f2 },
      session: { label: '会话树 / 事件流', color: 0xb08a20, fill: 0xf6ecc9 },
    },
  },
  perm: {
    label: '权限',
    values: {
      sandbox: { label: '沙箱隔离（OS / 容器）', color: C.green, fill: 0xe4efdf },
      approve: { label: '逐次审批', color: C.blue, fill: 0xdfe7f2 },
      none: { label: '无隔离，靠项目信任', color: C.red, fill: 0xf6e0da },
    },
  },
};

const EDIT_TEXT = {
  patch: 'apply_patch / str_replace 小补丁',
  diff: 'unified diff（按行）',
  whole: '整文件重写',
};
const CTX_TEXT = {
  file: '项目指令文件常驻',
  index: '代码库索引 / LSP 诊断',
  map: 'repo map 符号图排序',
  session: '会话树 / 事件流',
};
const PERM_TEXT = {
  sandbox: '沙箱隔离 + 审批',
  approve: '逐次人工审批',
  none: '无沙箱，靠项目信任',
};

/* ------------------------------------------------------------------
   回放数据：一个 16 轮任务的典型分布（示意，不是某次真实 trace）
   上下文单位 k token；耗时单位秒
   ------------------------------------------------------------------ */
const WINDOW = 200;
const TURNS = [
  { st: 0, ctx: 12, cached: 0.0, out: 700, model: 8, tool: 2, appr: 0, note: '读 issue，定位到 3 个文件' },
  { st: 2, ctx: 30, cached: 0.62, out: 900, model: 9, tool: 3, appr: 0, note: '第一次跑测试：3 个失败' },
  { st: 1, ctx: 47, cached: 0.74, out: 1100, model: 10, tool: 5, appr: 0, note: '改第一个失败用例' },
  { st: 4, ctx: 65, cached: 0.78, out: 800, model: 8, tool: 4, appr: 0, note: '两个用例转绿' },
  { st: 3, ctx: 82, cached: 0.8, out: 900, model: 9, tool: 2, appr: 45, note: '想 rm -rf 测试目录，被审批拦下', danger: true },
  { st: 1, ctx: 99, cached: 0.81, out: 1200, model: 11, tool: 6, appr: 0, note: '补边界条件' },
  { st: 0, ctx: 116, cached: 0.82, out: 700, model: 7, tool: 3, appr: 0, note: 'grep 全仓库找调用点' },
  { st: 4, ctx: 133, cached: 0.83, out: 1000, model: 9, tool: 7, appr: 0, note: '沙箱断网，pip 装依赖失败', netfail: true },
  { st: 4, ctx: 150, cached: 0.84, out: 1300, model: 12, tool: 5, appr: 0, note: '改用仓库自带 venv' },
  { st: 4, ctx: 167, cached: 0.85, out: 900, model: 9, tool: 4, appr: 0, note: '回归测试' },
  { st: 0, ctx: 184, cached: 0.85, out: 1100, model: 10, tool: 3, appr: 0, note: '准备提交，读 diff' },
  { st: 5, ctx: 40, cached: 0.3, out: 1200, model: 11, tool: 4, appr: 0, note: '压缩：186k → 40k，保留文件清单与待办', compacted: true },
  { st: 1, ctx: 58, cached: 0.7, out: 900, model: 8, tool: 5, appr: 0, note: '继续修 lint' },
  { st: 2, ctx: 76, cached: 0.74, out: 1400, model: 12, tool: 9, appr: 0, note: '子代理并行查 3 个模块' },
  { st: 1, ctx: 94, cached: 0.78, out: 800, model: 8, tool: 3, appr: 0, note: '合并子代理结论' },
  { st: 4, ctx: 112, cached: 0.8, out: 1000, model: 9, tool: 2, appr: 0, note: '最终测试 + 汇总' },
];

const PRICE_IN = 3 / 1e6;
const PRICE_OUT = 15 / 1e6;
const CACHE_DISCOUNT = 0.1;

export function mount({ stage, controls, legend, hoverEl, chapter, view, onView }) {
  stage.setCamera(new THREE.Vector3(0, 1.0, 8.9), new THREE.Vector3(-0.18, 0.45, 0));
  const root = stage.root;
  const state = { mode: view === 'run' ? 'run' : 'anatomy', cat: 'all', lens: 'form', agent: null, stage: null, turn: 11, compact: true, approve: true };

  const anatomy = new THREE.Group();
  root.add(anatomy);
  const runGroup = new THREE.Group();
  runGroup.visible = false;
  root.add(runGroup);
  let pickables = [];
  let bars = [];

  /* ================= 解剖视图 ================= */
  const loopGroup = new THREE.Group();
  anatomy.add(loopGroup);

  const card = paperCard(2.6, 3.95, { color: 0xf7f1e1 });
  card.position.set(-2.55, 0.62, 0);
  loopGroup.add(card);

  const title = makeLabel('AGENT LOOP · 一轮', { className: 'year', position: new THREE.Vector3(-2.55, 2.42, 0.03) });
  title.userData.el.style.fontSize = '9.5px';
  title.userData.el.style.letterSpacing = '0.12em';
  loopGroup.add(title);

  const rows = [];
  LOOP.forEach((s, i) => {
    const y = 1.9 - i * 0.58;
    const rowCard = paperCard(2.36, 0.52, { color: 0xefe7d4, opacity: 0.55, ink: false });
    rowCard.position.set(-2.55, y, 0.012);
    rowCard.userData.pickId = `s${i}`;
    loopGroup.add(rowCard);

    const lab = makeLabel(`${s.t}`, { position: new THREE.Vector3(-3.62, y + 0.11, 0.04) });
    lab.center.set(0, 0.5);
    lab.userData.el.style.fontSize = '10.5px';
    loopGroup.add(lab);

    const hint = makeLabel(s.d, { position: new THREE.Vector3(-3.62, y - 0.13, 0.04) });
    hint.center.set(0, 0.5);
    hint.userData.el.style.fontSize = '8.2px';
    hint.userData.el.style.color = '#8a7f6c';
    loopGroup.add(hint);

    rows.push({ card: rowCard, mesh: rowCard.children[0], base: 0xefe7d4, i });
  });

  loopGroup.add(sketchCurve(
    [new THREE.Vector3(-1.31, 2.02, 0.02), new THREE.Vector3(-1.31, -1.18, 0.02)],
    { color: C.faint, radius: 0.006, dashed: true, opacity: 0.5, segments: 30 },
  ));

  const dot = inkedSphere(0.045, C.red, { seg: 12 });
  dot.position.set(-1.31, 1.98, 0.05);
  loopGroup.add(dot);

  const foot = makeLabel('一轮 = 一次模型请求 + 一批工具调用', { className: 'year', position: new THREE.Vector3(-2.55, -1.28, 0.03) });
  foot.userData.el.style.fontSize = '8px';
  loopGroup.add(foot);

  const chips = [];
  COLS.forEach((col) => {
    const list = AGENTS.filter((a) => a.cat === col.cat);
    const head = makeLabel(`${CATS[col.cat].label} · ${list.length}`, { className: 'year', position: new THREE.Vector3(col.x, 2.5, 0.03) });
    head.userData.el.style.fontSize = '9.5px';
    head.userData.el.style.letterSpacing = '0.08em';
    anatomy.add(head);

    list.forEach((a, i) => {
      const y = 2.1 - i * 0.55;
      const g = new THREE.Group();
      g.position.set(col.x, y, 0.02);
      g.userData.pickId = a.n;

      const pc = paperCard(1.42, 0.4, { color: CATS[a.cat].fill, radius: 0.03 });
      g.add(pc);

      const lab = makeLabel(a.n, { position: new THREE.Vector3(0, 0.062, 0.02) });
      lab.userData.el.style.fontSize = '10.5px';
      g.add(lab);

      const sig = makeLabel(a.sig, { position: new THREE.Vector3(0, -0.085, 0.02) });
      sig.userData.el.style.fontSize = '8px';
      sig.userData.el.style.color = '#8a7f6c';
      sig.userData.el.style.letterSpacing = '0';
      g.add(sig);

      anatomy.add(g);
      chips.push({ a, g, mesh: pc.children[0], lab, sig, baseY: y, phase: Math.random() * 6.28 });
    });
  });

  const linkGroup = new THREE.Group();
  anatomy.add(linkGroup);

  const cap = makeLabel('同一条循环，14 种取舍：点卡片看它押注哪一环，点环节看这一环怎么坏', {
    className: 'note', position: new THREE.Vector3(-0.2, -1.98, 0.02),
  });
  anatomy.add(cap);

  function stageAnchor(i) {
    return new THREE.Vector3(-1.42, 1.9 - i * 0.58, 0.04);
  }

  function drawLink() {
    while (linkGroup.children.length) {
      const c = linkGroup.children[0];
      linkGroup.remove(c);
      disposeObject(c);
    }
    if (!state.agent) return;
    const chip = chips.find((c) => c.a.n === state.agent);
    if (!chip) return;
    const a = new THREE.Vector3(chip.g.position.x - 0.69, chip.g.position.y, 0.04);
    const b = stageAnchor(chip.a.bet);
    const color = CATS[chip.a.cat].color;
    linkGroup.add(arrowLine(a, b, { color, radius: 0.009, head: 0.06, opacity: 0.55, bow: 0.24, dashed: true }));
  }

  function showPinned(html, accent, strip = false) {
    hoverEl.innerHTML = html;
    hoverEl.style.top = 'auto';
    hoverEl.style.left = strip ? '12px' : 'auto';
    hoverEl.style.right = strip ? '12px' : '14px';
    hoverEl.style.bottom = strip ? '10px' : '14px';
    hoverEl.style.maxWidth = strip ? 'none' : '392px';
    hoverEl.style.width = strip ? 'auto' : '';
    hoverEl.style.boxSizing = strip ? 'border-box' : '';
    hoverEl.style.borderLeft = `3px solid ${accent || 'var(--ink)'}`;
    hoverEl.classList.add('show');
  }

  function hidePinned() {
    hoverEl.classList.remove('show');
    hoverEl.style.left = '';
    hoverEl.style.right = '';
    hoverEl.style.top = '';
    hoverEl.style.bottom = '';
    hoverEl.style.maxWidth = '';
    hoverEl.style.width = '';
    hoverEl.style.boxSizing = '';
    hoverEl.style.borderLeft = '';
  }

  function selectAgent(name) {
    const a = AGENTS.find((x) => x.n === name);
    if (!a) return;
    state.agent = name;
    state.stage = null;
    highlight();
    drawLink();
    showPinned(
      `<div class="h-title">${a.n} · ${CATS[a.cat].label}</div>
       <div style="font-size:10.8px;line-height:1.68">
         <div><b>改文件</b> · ${EDIT_TEXT[a.edit]}</div>
         <div><b>上下文</b> · ${CTX_TEXT[a.ctx]}</div>
         <div><b>权限</b> · ${PERM_TEXT[a.perm]}</div>
         <div><b>扩展</b> · ${a.ext}</div>
         <div><b>押注</b> · ${LOOP[a.bet].t}</div>
       </div>
       <div class="h-note">${a.note}</div>`,
      '#' + CATS[a.cat].color.toString(16).padStart(6, '0'),
    );
  }

  function selectStage(i) {
    const s = LOOP[i];
    state.stage = i;
    state.agent = null;
    highlight();
    drawLink();
    showPinned(
      `<div class="h-title">${s.t}</div>
       <div style="font-size:11px;line-height:1.6">
         <div><b>决定</b>：${s.d}</div>
         <div><b>常见实现</b>：${s.impl}</div>
         <div style="color:var(--red)"><b>失败模式</b>：${s.fail}</div>
       </div>`,
      '#bf4327',
    );
  }

  function highlight() {
    const bet = state.agent ? AGENTS.find((x) => x.n === state.agent)?.bet : null;
    rows.forEach((r) => {
      const on = state.stage === r.i;
      const isBet = bet === r.i;
      r.mesh.material.color.setHex(on ? 0xf0cf68 : isBet ? 0xf6ecc9 : r.base);
      r.mesh.material.opacity = on ? 0.95 : isBet ? 0.9 : 0.55;
    });
    chips.forEach((c) => {
      const on = state.agent === c.a.n;
      c.g.scale.setScalar(on ? 1.06 : 1);
      const visible = state.cat === 'all' || c.a.cat === state.cat;
      c.g.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        o.material.transparent = true;
        o.material.opacity = visible ? 1 : 0.1;
      });
      c.lab.userData.el.style.opacity = visible ? 1 : 0.15;
      c.sig.userData.el.style.opacity = visible ? 1 : 0.12;
    });
  }

  function applyLens() {
    const def = LENS[state.lens];
    chips.forEach((c) => {
      const v = state.lens === 'form' ? c.a.cat : c.a[state.lens];
      c.mesh.material.color.setHex(def.values[v].fill);
    });
    renderLegend();
  }

  function renderLegend() {
    const def = LENS[state.lens];
    const counts = {};
    AGENTS.forEach((a) => {
      const v = state.lens === 'form' ? a.cat : a[state.lens];
      counts[v] = (counts[v] || 0) + 1;
    });
    const items = Object.entries(def.values)
      .filter(([k]) => counts[k])
      .map(([k, v]) => `<span class="lg"><span class="sw" style="background:${v.fill};border:1px solid rgba(43,39,35,.3)"></span>${v.label}（${counts[k]}）</span>`);
    items.push('<span class="lg" style="color:var(--ink-faint)">点卡片 / 环节看细节</span>');
    legend.innerHTML = items.join('');
  }

  /* ================= 回放视图 ================= */
  function turnData(i) {
    const t = TURNS[i];
    const ctx = state.compact ? t.ctx : 12 + 17 * i;
    const appr = state.approve ? t.appr : 0;
    const over = ctx > WINDOW;
    return { ...t, i, ctx, appr, over };
  }

  function totals() {
    const valid = TURNS.map((_, i) => turnData(i)).filter((t) => !t.over);
    const cost = valid.reduce((s, t) => {
      const input = t.ctx * 1000;
      const eff = input * ((1 - t.cached) + t.cached * CACHE_DISCOUNT);
      return s + eff * PRICE_IN + t.out * PRICE_OUT;
    }, 0);
    const wall = valid.reduce((s, t) => s + t.model + t.tool + t.appr, 0);
    return { cost, wall, last: valid.at(-1)?.ctx ?? 0 };
  }

  function fmtWall(s) {
    const m = Math.floor(s / 60);
    return m ? `${m}m${Math.round(s - m * 60)}s` : `${Math.round(s)}s`;
  }

  function updateStats() {
    const t = totals();
    const over = TURNS.some((_, i) => turnData(i).over);
    controls.text('stats', `${t.last}k · $${t.cost.toFixed(2)} · ${fmtWall(t.wall)}${over ? ' · 溢出' : ''}`);
  }

  function tokenY(ctx) {
    return 1.45 + (Math.min(ctx, WINDOW + 20) / (WINDOW + 20)) * 1.3;
  }

  function buildRun() {
    while (runGroup.children.length) {
      const c = runGroup.children[0];
      runGroup.remove(c);
      disposeObject(c);
    }
    bars = [];

    const xs = TURNS.map((_, i) => -3.42 + i * 0.45);
    const baseY = -1.15;

    runGroup.add(sketchCurve(
      [new THREE.Vector3(-3.5, baseY, 0.01), new THREE.Vector3(3.55, baseY, 0.01)],
      { color: C.ink, radius: 0.008, opacity: 0.5, segments: 40 },
    ));
    runGroup.add(sketchCurve(
      [new THREE.Vector3(-3.5, baseY, 0.01), new THREE.Vector3(-3.5, 2.96, 0.01)],
      { color: C.ink, radius: 0.008, opacity: 0.5, segments: 30 },
    ));

    const key = makeLabel('柱顶数字 = 这一轮卡在哪：① 上下文 ② 模型 ③ 工具 ④ 权限 ⑤ 执行 ⑥ 压缩', {
      position: new THREE.Vector3(0.2, 1.36, 0.02),
    });
    key.userData.el.style.fontSize = '8.2px';
    key.userData.el.style.color = '#8a7f6c';
    runGroup.add(key);

    const head = makeLabel('一个 16 轮任务：上下文在涨，压缩把它按回去（示意数据）', {
      className: 'year', position: new THREE.Vector3(-0.2, 3.24, 0.02),
    });
    head.userData.el.style.fontSize = '9px';
    runGroup.add(head);

    const ylab = makeLabel('上下文 tokens', { className: 'year', position: new THREE.Vector3(-3.28, 2.76, 0.02) });
    ylab.userData.el.style.fontSize = '8px';
    runGroup.add(ylab);

    // 200k 窗口线
    const wy = tokenY(WINDOW);
    runGroup.add(sketchCurve(
      [new THREE.Vector3(-3.5, wy, 0.02), new THREE.Vector3(3.55, wy, 0.02)],
      { color: C.red, radius: 0.006, dashed: true, opacity: 0.5, segments: 60 },
    ));
    const wlab = makeLabel('200k 窗口', { className: 'year', position: new THREE.Vector3(2.55, wy + 0.12, 0.03) });
    wlab.userData.el.style.fontSize = '7.6px';
    wlab.userData.el.style.color = '#bf4327';
    runGroup.add(wlab);

    // 柱子
    TURNS.forEach((_, i) => {
      const t = turnData(i);
      const g = new THREE.Group();
      g.position.set(xs[i], baseY, 0.02);
      g.userData.pickId = `t${i}`;

      if (t.over) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.1), new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.55 }));
        m.position.y = 0.05;
        g.add(m);
        const x = makeLabel('×', { position: new THREE.Vector3(0, 0.24, 0.03) });
        x.userData.el.style.color = '#bf4327';
        x.userData.el.style.fontSize = '13px';
        g.add(x);
      } else {
        let y0 = 0;
        [{ s: t.model, c: C.blue }, { s: t.tool, c: C.green }, { s: t.appr, c: C.yellow }].forEach((p) => {
          if (p.s <= 0) return;
          const h = (p.s / 60) * 1.95;
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, h), new THREE.MeshBasicMaterial({ color: p.c, transparent: true, opacity: 0.8 }));
          m.position.y = y0 + h / 2;
          g.add(m);
          y0 += h;
        });
        if (t.appr > 0 && state.approve) {
          const a = makeLabel('?', { position: new THREE.Vector3(0.22, y0 + 0.08, 0.03) });
          a.userData.el.style.fontSize = '9px';
          a.userData.el.style.color = '#bf4327';
          g.add(a);
        }
      }
      runGroup.add(g);
      bars.push({ i, g, t });

      const total = t.over ? 0.1 : t.model + t.tool + t.appr;
      const topY = baseY + (total / 60) * 1.95;
      const tag = makeLabel('①②③④⑤⑥'[t.st], { position: new THREE.Vector3(xs[i], topY + 0.12, 0.03) });
      tag.userData.el.style.fontSize = '9.5px';
      tag.userData.el.style.color = '#8a7f6c';
      runGroup.add(tag);

      if (i === 4 || i === 7 || i === 11 || i === 13) {
        const flag = makeLabel({ 4: '审批拦截', 7: '断网', 11: '压缩', 13: '子代理' }[i], {
          position: new THREE.Vector3(xs[i], topY + 0.34, 0.03),
        });
        flag.userData.el.style.fontSize = '7.6px';
        flag.userData.el.style.color = '#bf4327';
        runGroup.add(flag);
      }
    });

    // 轮次刻度
    TURNS.forEach((_, i) => {
      if (i % 2 !== 1) return;
      const lb = makeLabel(`${i + 1}`, { className: 'year', position: new THREE.Vector3(xs[i], baseY - 0.2, 0.03) });
      lb.userData.el.style.fontSize = '7.5px';
      runGroup.add(lb);
    });

    // 上下文曲线
    const pts = [];
    TURNS.forEach((_, i) => {
      const t = turnData(i);
      if (t.over) return;
      pts.push(new THREE.Vector3(xs[i], tokenY(t.ctx), 0.03));
    });
    if (pts.length > 1) {
      runGroup.add(sketchCurve(pts, { color: C.blue, radius: 0.014, opacity: 0.75, segments: 80 }));
    }
    TURNS.forEach((_, i) => {
      const t = turnData(i);
      const d = inkedSphere(0.035, t.over ? C.red : C.blue, { seg: 10 });
      d.position.set(xs[i], t.over ? wy + 0.06 : tokenY(t.ctx), 0.04);
      runGroup.add(d);
    });

    // 压缩标记
    if (state.compact) {
      const cx = xs[11];
      runGroup.add(sketchCurve(
        [new THREE.Vector3(cx, baseY, 0.015), new THREE.Vector3(cx, 2.98, 0.015)],
        { color: C.red, radius: 0.007, dashed: true, opacity: 0.55, segments: 40 },
      ));
      const cl = makeLabel('压缩 186k → 40k', { className: 'year', position: new THREE.Vector3(cx + 0.5, 2.86, 0.03) });
      cl.userData.el.style.fontSize = '8px';
      cl.userData.el.style.color = '#bf4327';
      runGroup.add(cl);
    }

    // 选中线
    runGroup.add(sketchCurve(
      [new THREE.Vector3(xs[state.turn], baseY, 0.025), new THREE.Vector3(xs[state.turn], 2.9, 0.025)],
      { color: C.ink, radius: 0.005, opacity: 0.28, segments: 20 },
    ));


    pickables = bars.map((b) => b.g);
    updateStats();
  }

  function highlightRun() {
    bars.forEach((b) => {
      const on = b.i === state.turn;
      b.g.scale.setScalar(on ? 1.05 : 1);
      b.g.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        o.material.opacity = on ? 0.95 : 0.45;
      });
    });
  }

  function showTurn(i) {
    const t = turnData(i);
    if (t.over) {
      showPinned(
        `<div style="display:flex;gap:16px;align-items:baseline;flex-wrap:wrap;font-size:10.8px">
           <span class="h-title" style="margin:0;color:var(--red)">第 ${i + 1} 轮 · ${t.ctx}k 超过 200k 窗口</span>
           <span>请求被拒，模型看不到后半段文件；重试仍失败</span>
         </div>
         <div class="h-note" style="margin-top:2px">关掉压缩的代价：省了摘要调用，丢掉的是整条任务。</div>`,
        '#bf4327',
        true,
      );
      return;
    }
    const input = t.ctx * 1000;
    const cost = input * ((1 - t.cached) + t.cached * CACHE_DISCOUNT) * PRICE_IN + t.out * PRICE_OUT;
    const danger = t.danger
      ? state.approve
        ? '<div style="color:var(--red)"><b>审批</b> · 危险命令被拦下（等待 45s）</div>'
        : '<div style="color:var(--red)"><b>审批</b> · 已关闭：rm -rf 直接执行</div>'
      : '';
    let note = t.note;
    if (!state.compact && i === 11 && !t.over) note = '压缩已关闭：上下文 199k，下一轮就会越过 200k 窗口';
    showPinned(
      `<div style="display:flex;gap:16px;align-items:baseline;flex-wrap:wrap;font-size:10.8px">
         <span class="h-title" style="margin:0">第 ${i + 1} 轮 · 上下文 ${t.ctx}k</span>
         <span><b>模型</b> ${t.model.toFixed(0)}s</span>
         <span><b>工具</b> ${t.tool.toFixed(0)}s</span>
         <span><b>审批</b> ${t.appr ? `${t.appr}s` : '无'}</span>
         <span><b>输出</b> ${t.out} tok</span>
         <span><b>缓存</b> ${(t.cached * 100).toFixed(0)}%</span>
         <span><b>卡点</b> ${'①②③④⑤⑥'[t.st]} ${LOOP[t.st].t.slice(2)}</span>
         <span><b>成本</b> $${cost.toFixed(3)}</span>
         ${t.danger && !state.approve ? '<span style="color:var(--red)"><b>危险命令已执行</b></span>' : ''}
       </div>
       <div class="h-note" style="margin-top:2px">${note}</div>`,
      t.danger && !state.approve ? '#bf4327' : 'var(--ink)',
      true,
    );
  }

  /* ================= 控件 ================= */
  function setMode(m) {
    state.mode = m;
    anatomy.visible = m === 'anatomy';
    runGroup.visible = m === 'run';
    hidePinned();
    if (m === 'run') {
      buildRun();
      highlightRun();
      showTurn(state.turn);
      legend.innerHTML = `
        <span class="lg"><span class="sw" style="background:#dfe7f2;border:1px solid rgba(43,39,35,.3)"></span>模型</span>
        <span class="lg"><span class="sw" style="background:#e4efdf;border:1px solid rgba(43,39,35,.3)"></span>工具</span>
        <span class="lg"><span class="sw" style="background:#f6ecc9;border:1px solid rgba(43,39,35,.3)"></span>审批等待</span>
        <span class="lg" style="color:var(--ink-faint)">点柱子 / 拖轮次看单轮</span>`;
    } else {
      pickables = [...chips.map((c) => c.g), ...rows.map((r) => r.card)];
      applyLens();
      highlight();
      drawLink();
    }
    buildControls();
    if (m === 'run') updateStats();
    const url = `#${chapter?.id || 'codingagents'}${m === 'anatomy' ? '' : '/' + m}`;
    if (location.hash !== url) history.replaceState(null, '', url);
    onView?.(m === 'anatomy' ? null : m);
  }

  function buildControls() {
    controls.clear();
    controls.seg('mode', {
      label: '视图',
      options: [{ v: 'anatomy', label: '解剖' }, { v: 'run', label: '回放' }],
      value: state.mode,
      onChange: setMode,
    });
    if (state.mode === 'anatomy') {
      controls.seg('cat', {
        label: '形态',
        options: [
          { v: 'all', label: '全部' },
          { v: 'cli', label: '终端' },
          { v: 'ide', label: 'IDE' },
          { v: 'cloud', label: '云端' },
        ],
        value: state.cat,
        onChange: (v) => { state.cat = v; highlight(); controls.text('n', String(AGENTS.filter((a) => v === 'all' || a.cat === v).length)); },
      });
      controls.seg('lens', {
        label: '着色',
        options: [
          { v: 'form', label: '形态' },
          { v: 'edit', label: '改文件' },
          { v: 'ctx', label: '上下文' },
          { v: 'perm', label: '权限' },
        ],
        value: state.lens,
        onChange: (v) => { state.lens = v; applyLens(); },
      });
      controls.readout('n', { label: '显示', value: String(AGENTS.filter((a) => state.cat === 'all' || a.cat === state.cat).length) });
    } else {
      controls.range('turn', {
        label: '轮次', min: 1, max: TURNS.length, step: 1, value: state.turn + 1,
        fmt: (v) => `#${v}`,
        onInput: (v) => { state.turn = v - 1; highlightRun(); showTurn(state.turn); },
      });
      controls.toggle('compact', {
        label: '压缩', value: state.compact,
        onChange: (v) => { state.compact = v; buildRun(); highlightRun(); showTurn(state.turn); },
      });
      controls.toggle('approve', {
        label: '审批', value: state.approve,
        onChange: (v) => { state.approve = v; buildRun(); highlightRun(); showTurn(state.turn); },
      });
      controls.readout('stats', { label: '末轮上下文 · 花费 · 墙钟' });
    }
  }

  /* ================= 交互 ================= */
  const canvas = stage.renderer.domElement;

  function onClick(ev) {
    const rect = canvas.getBoundingClientRect();
    stage.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    stage.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    const hit = stage.pick(pickables);
    if (!hit) return;
    if (hit.id.startsWith('s')) selectStage(Number(hit.id.slice(1)));
    else if (hit.id.startsWith('t')) {
      state.turn = Number(hit.id.slice(1));
      controls.set('turn', state.turn + 1);
      highlightRun();
      showTurn(state.turn);
    } else selectAgent(hit.id);
  }
  canvas.addEventListener('click', onClick);

  let hover = null;
  const off = stage.onFrame((dt, t) => {
    if (state.mode === 'anatomy') {
      chips.forEach((c) => {
        c.g.position.y = c.baseY + Math.sin(t * 0.9 + c.phase) * 0.012;
      });
      dot.position.y = 1.98 - ((t * 0.32) % 1) * 3.16;
      dot.visible = Math.sin(t * 3) > -0.6;
    }

    const hit = stage.pick(pickables);
    const id = hit ? hit.id : null;
    if (id !== hover) {
      hover = id;
      if (state.mode === 'anatomy') {
        chips.forEach((c) => {
          if (state.agent === c.a.n) return;
          c.g.scale.setScalar(id === c.a.n ? 1.03 : 1);
        });
        rows.forEach((r) => {
          if (state.stage === r.i) return;
          r.mesh.material.opacity = id === `s${r.i}` ? 0.85 : 0.55;
        });
      } else {
        bars.forEach((b) => {
          if (b.i === state.turn) return;
          b.g.scale.setScalar(id === `t${b.i}` ? 1.03 : 1);
        });
      }
    }
  });

  setMode(state.mode);

  return () => {
    off();
    canvas.removeEventListener('click', onClick);
    hidePinned();
    legend.innerHTML = '';
  };
}

export const meta = { id: 'codingagents', label: 'Coding agents' };
