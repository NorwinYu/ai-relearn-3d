import './styles.css';
import { CHAPTERS, TRACKS, chapterById, chapterIndex } from './data/chapters.js';
import { CURRICULUM } from './data/curriculum.js';
import { createStage } from './core/stage.js';
import { renderPanel, makeControls, renderLegend, h, toast } from './core/ui.js';

/* 场景按需加载：首屏只加载当前章 */
const SCENE_LOADERS = {
  yearmap: () => import('./chapters/yearmap.js'),
  perceptron: () => import('./chapters/perceptron.js'),
  bp: () => import('./chapters/bp.js'),
  optimizer: () => import('./chapters/optimizer.js'),
  cnn: () => import('./chapters/cnn.js'),
  rnn: () => import('./chapters/rnn.js'),
  lstm: () => import('./chapters/lstm.js'),
  word2vec: () => import('./chapters/word2vec.js'),
  seq2seq: () => import('./chapters/seq2seq.js'),
  atlas: () => import('./chapters/atlas.js'),
  attention: () => import('./chapters/attention.js'),
  position: () => import('./chapters/position.js'),
  objectives: () => import('./chapters/objectives.js'),
  scaling: () => import('./chapters/scaling.js'),
  rl: () => import('./chapters/rl.js'),
  alignment: () => import('./chapters/alignment.js'),
  inference: () => import('./chapters/inference.js'),
  moe: () => import('./chapters/moe.js'),
  multimodal: () => import('./chapters/multimodal.js'),
  decoding: () => import('./chapters/decoding.js'),
  reasoning: () => import('./chapters/reasoning.js'),
  posttrain: () => import('./chapters/posttrain.js'),
  peft: () => import('./chapters/peft.js'),
  causal: () => import('./chapters/causal.js'),
  distill: () => import('./chapters/distill.js'),
  orchestration: () => import('./chapters/orchestration.js'),
  memframes: () => import('./chapters/memframes.js'),
  patterns: () => import('./chapters/patterns.js'),
  agent: () => import('./chapters/agent.js'),
  tools: () => import('./chapters/tools.js'),
  context: () => import('./chapters/context.js'),
  memory: () => import('./chapters/memory.js'),
  planning: () => import('./chapters/planning.js'),
  multiagent: () => import('./chapters/multiagent.js'),
  protocols: () => import('./chapters/protocols.js'),
  sandbox: () => import('./chapters/sandbox.js'),
  cua: () => import('./chapters/cua.js'),
  rag: () => import('./chapters/rag.js'),
  ragops: () => import('./chapters/ragops.js'),
  backend: () => import('./chapters/backend.js'),
  failmodes: () => import('./chapters/failmodes.js'),
  tracing: () => import('./chapters/tracing.js'),
  security: () => import('./chapters/security.js'),
  reliability: () => import('./chapters/reliability.js'),
  hitl: () => import('./chapters/hitl.js'),
  evals: () => import('./chapters/evals.js'),
  benchmarks: () => import('./chapters/benchmarks.js'),
  flywheel: () => import('./chapters/flywheel.js'),
  sysdesign: () => import('./chapters/sysdesign.js'),
  interview: () => import('./chapters/interview.js'),
  training: () => import('./chapters/training.js'),
  serving: () => import('./chapters/serving.js'),
  diffusion: () => import('./chapters/diffusion.js'),
  frontier: () => import('./chapters/frontier.js'),
  data: () => import('./chapters/data.js'),
  ecosystem: () => import('./chapters/ecosystem.js'),
  gnn: () => import('./chapters/gnn.js'),
  rlalgo: () => import('./chapters/rlalgo.js'),
  safety: () => import('./chapters/safety.js'),
  speech: () => import('./chapters/speech.js'),
  mlbasics: () => import('./chapters/mlbasics.js'),
  trees: () => import('./chapters/trees.js'),
  recsys: () => import('./chapters/recsys.js'),
  timeseries: () => import('./chapters/timeseries.js'),
  moedeep: () => import('./chapters/moedeep.js'),
  locallm: () => import('./chapters/locallm.js'),
  landscape: () => import('./chapters/landscape.js'),
  engines: () => import('./chapters/engines.js'),
  localprojects: () => import('./chapters/localprojects.js'),
  imagegen: () => import('./chapters/imagegen.js'),
  videogen: () => import('./chapters/videogen.js'),
  vlm: () => import('./chapters/vlm.js'),
  dataeng: () => import('./chapters/dataeng.js'),
  longctx: () => import('./chapters/longctx.js'),
  evalstats: () => import('./chapters/evalstats.js'),
  tasks: () => import('./chapters/tasks.js'),
  debate: () => import('./chapters/debate.js'),
  agenttrain: () => import('./chapters/agenttrain.js'),
  graphrag: () => import('./chapters/graphrag.js'),
  deploy: () => import('./chapters/deploy.js'),
  privacy: () => import('./chapters/privacy.js'),
  codingagents: () => import('./chapters/codingagents.js'),
  abtest: () => import('./chapters/abtest.js'),
  mmrag: () => import('./chapters/mmrag.js'),
  jev: () => import('./chapters/jev.js'),
  cuaground: () => import('./chapters/cuaground.js'),
  cuaeval: () => import('./chapters/cuaeval.js'),
};
import * as placeholder from './chapters/placeholder.js';

const el = (id) => document.getElementById(id);
const stageEl = el('stage');
const hoverEl = el('stage-hover');
const controlsEl = el('controls');
const legendEl = el('legend');
const panelEl = el('panel');
const treeEl = el('chapter-tree');
const wipBadge = el('wip-badge');
const progressEl = el('progress');
const visitedEl = el('visited');
const crumbTrack = el('crumb-track');
const crumbTitle = el('crumb-title');
const kickerEl = el('scene-kicker');
const titleEl = el('scene-title');
const subEl = el('scene-sub');
const searchEl = el('search');
const resultsEl = el('search-results');
const prevBtn = el('prev');
const loadingEl = el('stage-loading');
const nextBtn = el('next');

let stage = null;
try {
  stage = createStage(stageEl);
} catch (err) {
  console.warn('[stage] WebGL unavailable; using reading mode', err);
  stageEl.innerHTML = '<div class="stage-loading">当前浏览器不支持 WebGL，已切换为阅读模式；章节、搜索与讲解仍可正常使用。</div>';
}

const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* 隐私模式或配额不足时仅禁用持久化 */ }
  },
};

function loadVisited() {
  try {
    const saved = JSON.parse(storage.get('ai-map-visited') || '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string' && chapterById(id)) : [];
  } catch {
    return [];
  }
}

const visited = new Set(loadVisited());
const saveVisited = () => storage.set('ai-map-visited', JSON.stringify([...visited]));

let current = null;
let currentView = null;
let disposeScene = null;
let loadSeq = 0;

/* ---------------------------------------------------------------- 侧栏 */
const trackNames = Object.fromEntries(TRACKS.map((t) => [t.id, t]));

const prefetchedScenes = new Set();
function prefetchChapter(c) {
  const loader = SCENE_LOADERS[c.scene];
  if (!loader || prefetchedScenes.has(c.scene)) return;
  prefetchedScenes.add(c.scene);
  loader().catch(() => {});
}

function buildTree() {
  treeEl.innerHTML = '';

  const jump = document.getElementById('chapter-jump');
  if (jump) {
    jump.innerHTML = '';
    TRACKS.forEach((track) => {
      const list = CHAPTERS.filter((c) => c.track === track.id);
      if (!list.length) return;
      const og = document.createElement('optgroup');
      og.label = track.name;
      list.forEach((c) => {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = `${c.num} ${c.title}`;
        og.append(o);
      });
      jump.append(og);
    });
    jump.addEventListener('change', () => select(jump.value));
  }

  const makeItem = (c) => {
    const item = h('button', {
      class: 'chapter-item',
      'data-id': c.id,
      onclick: () => select(c.id),
      onmouseenter: () => prefetchChapter(c),
      onfocus: () => prefetchChapter(c),
    },
      h('span', { class: 'num' }, c.num),
      h('span', { class: 'ttl' }, c.title),
    );
    if (visited.has(c.id)) item.append(h('span', { class: 'dot' }));
    return item;
  };

  TRACKS.forEach((track) => {
    const list = CHAPTERS.filter((c) => c.track === track.id);
    if (!list.length) return;
    const group = h('div', { class: 'track-group' });
    group.append(h('div', { class: 'track-label' }, track.name));

    const cur = CURRICULUM.find((t) => t.track === track.id);
    if (cur) {
      cur.groups.forEach((g) => {
        group.append(h('div', { class: 'group-label' }, g.label));
        g.ids.forEach((id) => {
          const c = chapterById(id);
          if (c) group.append(makeItem(c));
        });
      });
    } else {
      list.forEach((c) => group.append(makeItem(c)));
    }
    treeEl.append(group);
  });
}

function markActive(id) {
  const jump = document.getElementById('chapter-jump');
  if (jump && document.activeElement !== jump) jump.value = id;
  [...treeEl.querySelectorAll('.chapter-item')].forEach((b) => {
    b.classList.toggle('active', b.dataset.id === id);
    if (b.dataset.id === id) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
    b.classList.toggle('wip', !SCENE_LOADERS[chapterById(b.dataset.id).scene]);
    if (visited.has(b.dataset.id) && !b.querySelector('.dot')) b.append(h('span', { class: 'dot' }));
    if (!visited.has(b.dataset.id)) b.querySelector('.dot')?.remove();
  });

  const active = treeEl.querySelector('.chapter-item.active');
  if (active) {
    const r = active.getBoundingClientRect();
    const c = treeEl.getBoundingClientRect();
    if (r.top < c.top || r.bottom > c.bottom) {
      treeEl.scrollTop += r.top - c.top - c.height / 2 + r.height / 2;
    }
  }
}

function updateProgress() {
  const i = chapterIndex(current);
  progressEl.textContent = `${String(i + 1).padStart(2, '0')} / ${CHAPTERS.length}`;
  visitedEl.textContent = `${visited.size} / ${CHAPTERS.length} 已看`;
  prevBtn.disabled = i <= 0;
  nextBtn.disabled = i >= CHAPTERS.length - 1;
}

function clearTensors() {
  stageEl.querySelectorAll('.stage-tensors').forEach((el) => el.remove());
}

/* ---------------------------------------------------------------- 搜索 */
function closeSearch() {
  resultsEl.hidden = true;
  resultsEl.innerHTML = '';
  searchEl.value = '';
}

/* 搜索索引：标题之外也索引机制、对比表、追问；字段单独保留，用于摘要 */
const stripHtml = (str) => String(str).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const SEARCH_INDEX = new Map(
  CHAPTERS.map((c) => {
    const raw = [
      c.sub && { t: '导读', s: c.sub },
      c.intuition && { t: '直觉', s: c.intuition },
      ...(c.mechanism || []).map((s) => ({ t: '机制', s })),
      ...((c.compare?.rows || []).map((row) => ({ t: '对比', s: row.join(' · ') }))),
      ...((c.deep || []).map((d) => ({ t: '追问', s: `${d.q}：${d.a}` }))),
      c.agent?.body && { t: '关联', s: c.agent.body },
    ].filter(Boolean);
    const fields = raw.map((f) => ({ t: f.t, s: stripHtml(f.s) })).filter((f) => f.s);
    return [c.id, { fields, blob: fields.map((f) => f.s).join(' ').toLowerCase() }];
  }),
);

function renderSearch(q) {
  const query = q.trim().toLowerCase();
  if (!query) {
    resultsEl.hidden = true;
    resultsEl.innerHTML = '';
    return;
  }
  const hits = CHAPTERS
    .map((c) => {
      const head = `${c.num} ${c.title} ${c.kicker} ${c.id}`.toLowerCase();
      const sub = (c.sub || '').toLowerCase();
      const blob = SEARCH_INDEX.get(c.id).blob;
      let score = 0;
      if (head.includes(query)) score += 6;
      if (sub.includes(query)) score += 2;
      if (blob.includes(query)) score += 1 + Math.min(4, blob.split(query).length - 1);
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.c);

  resultsEl.innerHTML = '';
  if (!hits.length) {
    resultsEl.append(h('div', { class: 'search-empty' }, '没有匹配的章节'));
  } else {
    const esc = (str) => String(str).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
    const markText = (str) => {
      const at = String(str).toLowerCase().indexOf(query);
      if (at < 0) return esc(str);
      return esc(str.slice(0, at)) + '<mark>' + esc(str.slice(at, at + query.length)) + '</mark>' + esc(str.slice(at + query.length));
    };

    hits.forEach((c) => {
      const idx = SEARCH_INDEX.get(c.id) || { fields: [] };
      const field = idx.fields.find((f) => f.s.toLowerCase().includes(query));
      let snippet = '';
      let fieldTag = '';
      if (field) {
        fieldTag = field.t;
        const text = field.s;
        const at = text.toLowerCase().indexOf(query);
        let start = Math.max(0, at - 34);
        let end = Math.min(text.length, at + query.length + 56);
        if (start > 0) {
          const space = text.indexOf(' ', start);
          if (space > start && space < at) start = space + 1;
        }
        if (end < text.length) {
          const space = text.lastIndexOf(' ', end);
          if (space > at) end = space;
        }
        snippet = `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
      } else if (c.sub) {
        snippet = c.sub;
      }
      resultsEl.append(
        h('button', {
          class: 'search-item',
          onmouseenter: () => prefetchChapter(c),
          onfocus: () => prefetchChapter(c),
          onclick: () => {
            closeSearch();
            select(c.id);
          },
        },
        h('span', { class: 'search-title' },
          h('span', { class: 'n' }, c.num),
          h('span', { html: markText(c.title) }),
        ),
        snippet
          ? h('span', { class: 'search-snippet' },
              fieldTag ? h('span', { class: 'search-tag' }, fieldTag) : '',
              h('span', { html: markText(snippet) }))
          : '',
        ),
      );
    });
  }
  resultsEl.hidden = false;
}

searchEl.addEventListener('input', () => renderSearch(searchEl.value));
searchEl.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    closeSearch();
    searchEl.blur();
    ev.stopPropagation();
    return;
  }
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    const items = [...resultsEl.querySelectorAll('.search-item')];
    if (!items.length) return;
    ev.preventDefault();
    const at = items.findIndex((b) => b.classList.contains('sel'));
    const next = ev.key === 'ArrowDown' ? (at + 1) % items.length : (at <= 0 ? items.length - 1 : at - 1);
    items.forEach((b) => b.classList.remove('sel'));
    items[next].classList.add('sel');
    items[next].scrollIntoView({ block: 'nearest' });
    return;
  }
  if (ev.key === 'Enter') (resultsEl.querySelector('.search-item.sel') || resultsEl.querySelector('.search-item'))?.click();
});
document.addEventListener('click', (ev) => {
  if (!ev.target.closest('.search-wrap')) resultsEl.hidden = true;
});

/* ---------------------------------------------------------------- 场景切换 */
async function select(rawId, { pushHash = true, historyMode = 'push' } = {}) {
  const [id, view] = String(rawId).split('/');
  const chapter = chapterById(id) || CHAPTERS[0];
  if (current === chapter.id && view === currentView) return;

  current = chapter.id;
  currentView = view || null;
  const token = ++loadSeq;

  disposeScene?.();
  disposeScene = null;
  stage?.clear();
  clearTensors();
  stage?.setAutoRotate(0);
  hoverEl.classList.remove('show');
  stageEl.classList.add('switching');

  const sceneKey = chapter.scene;
  const loader = stage ? SCENE_LOADERS[sceneKey] : null;
  wipBadge.hidden = !!loader || !stage;

  crumbTrack.textContent = trackNames[chapter.track].name;
  crumbTitle.textContent = chapter.title;
  kickerEl.textContent = chapter.kicker;
  titleEl.textContent = chapter.title;
  subEl.textContent = chapter.sub;
  document.title = chapter.id === 'map' ? '年表星图 · AI 脉络' : `${chapter.num} ${chapter.title} · AI 脉络`;
  stageEl.setAttribute('aria-label', stage ? `${chapter.num} ${chapter.title} 的三维图解` : `${chapter.num} ${chapter.title} 的阅读模式`);

  renderPanel(panelEl, chapter, (nextId) => select(nextId));
  panelEl.scrollTop = 0;

  legendEl.innerHTML = '';
  const controls = makeControls(controlsEl);

  if (pushHash) {
    const url = `#${chapter.id}${currentView ? '/' + currentView : ''}`;
    const state = { chapter: chapter.id, view: currentView };
    if (historyMode === 'push') history.pushState(state, '', url);
    else history.replaceState(state, '', url);
  }

  let mountFn = stage ? placeholder.mount : null;
  if (loader) {
    loadingEl.hidden = false;
    try {
      const mod = await loader();
      if (token !== loadSeq) return;
      mountFn = mod.mount;
    } catch (err) {
      console.error('[scene]', err);
      toast('场景加载失败，先读右侧讲解');
    } finally {
      if (token === loadSeq) loadingEl.hidden = true;
    }
  }
  if (token !== loadSeq) return;

  clearTensors();
  if (chapter.tensors?.length) {
    const strip = document.createElement('div');
    strip.className = 'stage-tensors';
    strip.innerHTML = '<span class="tt-label">张量</span>' + chapter.tensors.map((t) => `<code>${t}</code>`).join('');
    stageEl.append(strip);
  }

  if (mountFn) {
    try {
      disposeScene = mountFn({
        stage,
        controls,
        legend: legendEl,
        hoverEl,
        chapter,
        view: currentView,
        onNavigate: (nextId) => select(nextId),
        onView: (v) => {
          if (token !== loadSeq) return;
          currentView = v || null;
          const url = `#${chapter.id}${currentView ? '/' + currentView : ''}`;
          if (location.hash !== url) history.replaceState({ chapter: chapter.id, view: currentView }, '', url);
          storage.set('ai-map-last', `${chapter.id}${currentView ? '/' + currentView : ''}`);
        },
      }) || null;
    } catch (err) {
      console.error('[scene mount]', err);
      toast('场景初始化失败，先读右侧讲解');
    }
  }

  requestAnimationFrame(() => stageEl.classList.remove('switching'));

  visited.add(chapter.id);
  saveVisited();
  storage.set('ai-map-last', `${chapter.id}${currentView ? '/' + currentView : ''}`);
  markActive(chapter.id);
  updateProgress();
}

/* ---------------------------------------------------------------- 导航 */
prevBtn.addEventListener('click', () => {
  const i = chapterIndex(current);
  select(CHAPTERS[Math.max(0, i - 1)].id);
});
nextBtn.addEventListener('click', () => {
  const i = chapterIndex(current);
  select(CHAPTERS[Math.min(CHAPTERS.length - 1, i + 1)].id);
});
el('reset-view').addEventListener('click', () => stage?.home());

window.addEventListener('keydown', (ev) => {
  const typing = ev.target.matches('input, textarea, select');
  if (!typing && ev.key === '/') {
    ev.preventDefault();
    searchEl.focus();
    return;
  }
  if (typing || ev.target.matches('button')) return;

  if (ev.key === 'ArrowRight' || ev.key === 'j') {
    const i = chapterIndex(current);
    if (i < CHAPTERS.length - 1) select(CHAPTERS[i + 1].id);
  }
  if (ev.key === 'ArrowLeft' || ev.key === 'k') {
    const i = chapterIndex(current);
    if (i > 0) select(CHAPTERS[i - 1].id);
  }
});

window.addEventListener('popstate', () => {
  const raw = location.hash.replace('#', '');
  const id = raw.split('/')[0];
  select(id && chapterById(id) ? raw : 'map', { pushHash: false });
});

window.addEventListener('hashchange', () => {
  const raw = location.hash.replace('#', '');
  const id = raw.split('/')[0];
  if (id && chapterById(id) && raw !== `${current}${currentView ? '/' + currentView : ''}`) {
    select(raw, { pushHash: false });
  }
});

/* ---------------------------------------------------------------- 启动 */
buildTree();
{
  const raw = location.hash.replace('#', '');
  const last = storage.get('ai-map-last') || '';
  const candidate = raw || last;
  const ok = chapterById(candidate.split('/')[0]);
  select(ok ? candidate : 'map', { historyMode: 'replace' });
}
