/* 轻量 UI：讲解栏、控制条、图例、自测 */

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const PY_KW =
  /\b(def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|lambda|None|True|False|try|except|finally|with|raise|yield|pass|break|continue|self|print|range|len|sum|min|max)\b/;

function highlight(code) {
  const src = escapeHtml(code);
  const parts = [];
  const re = /(#[^\n]*)|("""[\s\S]*?"""|'[^'\n]*'|"[^"\n]*")|(\b\d+\.?\d*\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push(src.slice(last, m.index));
    if (m[1]) parts.push(`<span class="tk-cm">${m[1]}</span>`);
    else if (m[2]) parts.push(`<span class="tk-num">${m[2]}</span>`);
    else if (m[3]) parts.push(`<span class="tk-num">${m[3]}</span>`);
    else if (m[4] && PY_KW.test(m[4])) parts.push(`<span class="tk-kw">${m[4]}</span>`);
    else parts.push(m[4]);
    last = re.lastIndex;
  }
  parts.push(src.slice(last));
  return parts.join('');
}

/* ------------------------------------------------------------------ 讲解栏 */
export function renderPanel(root, chapter, onNavigate) {
  root.innerHTML = '';

  const intuition = h('div', { class: 'sec' },
    h('div', { class: 'sec-title' }, '一句话直觉'),
    h('p', { class: 'intuition', html: chapter.intuition }),
  );
  root.append(intuition);

  if (chapter.numbers?.length) {
    const chips = h('div', { class: 'numbers' },
      ...chapter.numbers.map((n) => h('span', { class: 'chip' }, h('b', {}, n.v), ` ${n.l}`)),
    );
    root.append(h('div', { class: 'sec' }, h('div', { class: 'sec-title' }, '关键数字'), chips));
  }

  if (chapter.mechanism?.length) {
    const list = h('ol', { class: 'mech' },
      ...chapter.mechanism.map((m) => h('li', { html: m })),
    );
    root.append(h('div', { class: 'sec' }, h('div', { class: 'sec-title' }, '机制拆解'), list));
  }

  if (chapter.derive) {
    const d = chapter.derive;
    const rows = d.lines.map((l) =>
      h('div', { class: 'derive-row' },
        h('span', { class: 'dl' }, l.label),
        h('code', { class: 'df' }, l.f),
      ),
    );
    root.append(h('div', { class: 'sec' },
      h('div', { class: 'sec-title' }, `推导 · ${d.title}`),
      h('div', { class: 'derive' }, ...rows, h('p', { class: 'takeaway', html: d.takeaway })),
    ));
  }

  if (chapter.deep?.length) {
    const items = chapter.deep.map((d) =>
      h('details', { class: 'deep-item' },
        h('summary', {}, d.q),
        h('p', { html: d.a }),
      ),
    );
    root.append(h('div', { class: 'sec' },
      h('div', { class: 'sec-title' }, '深入一层'),
      h('div', { class: 'deep' }, ...items),
    ));
  }

  if (chapter.calc) {
    const c = chapter.calc;
    root.append(h('div', { class: 'sec' },
      h('div', { class: 'sec-title' }, '算一题'),
      h('details', { class: 'calc-block' },
        h('summary', {}, c.q),
        h('pre', {}, h('code', {}, c.formula)),
        h('p', { class: 'calc-answer', html: c.answer }),
      ),
    ));
  }

  if (chapter.compare) {
    const c = chapter.compare;
    const head = h('tr', {}, ...c.cols.map((x) => h('th', {}, x)));
    const body = c.rows.map((r) => h('tr', {}, ...r.map((x) => h('td', {}, x))));
    root.append(h('div', { class: 'sec' },
      h('div', { class: 'sec-title' }, `横向对比 · ${c.title}`),
      h('div', { class: 'table-wrap' }, h('table', { class: 'cmp' }, h('thead', {}, head), h('tbody', {}, ...body))),
    ));
  }

  if (chapter.incident) {
    const c = chapter.incident;
    root.append(h('div', { class: 'sec' },
      h('div', { class: 'sec-title' }, '事故复盘'),
      h('div', { class: 'incident' },
        h('h5', {}, c.title),
        h('p', { class: 'inc-story', html: c.story }),
        h('p', { html: `<b>根因</b>：${c.cause}` }),
        h('p', { html: `<b>修复</b>：${c.fix}` }),
        h('p', { class: 'incident-note' }, '合成教学示例，不指涉真实公司、产品或用户。'),
      ),
    ));
  }

  if (chapter.agent) {
    root.append(h('div', { class: 'sec' },
      h('div', { class: 'agent-card' },
        h('h5', {}, chapter.agent.title || '和 agent 的关系'),
        h('p', { html: chapter.agent.body }),
        chapter.agent.link
          ? h('button', {
              class: 'agent-link',
              onclick: () => onNavigate?.(chapter.agent.link.to),
            }, `${chapter.agent.link.label} →`)
          : '',
      ),
    ));
  }

  if (chapter.code) {
    const pre = h('pre', {}, h('code', { html: highlight(chapter.code.src) }));
    const det = h('details', { class: 'code-block' },
      h('summary', {}, chapter.code.label || 'PyTorch 伪代码'),
      pre,
    );
    root.append(h('div', { class: 'sec' }, h('div', { class: 'sec-title' }, '动手看一眼'), det));
  }

  if (chapter.papers?.length) {
    const links = h('div', { class: 'papers' },
      ...chapter.papers.map((p) =>
        h('a', { class: 'paper-link', href: p.url, target: '_blank', rel: 'noreferrer' },
          h('span', { class: 'yr' }, p.y), h('span', {}, p.t)),
      ),
    );
    root.append(h('div', { class: 'sec' }, h('div', { class: 'sec-title' }, '原论文 / 一手资料'), links));
  }

  if (chapter.quiz?.length) {
    const wrap = h('div', { class: 'sec' }, h('div', { class: 'sec-title' }, '自测 ', h('b', {}, `(${chapter.quiz.length})`)));
    chapter.quiz.forEach((q, qi) => {
      const why = h('div', { class: 'quiz-why', html: q.why });
      const opts = h('div', { class: 'quiz-opts' },
        ...q.options.map((o, oi) =>
          h('button', {
            class: 'quiz-opt',
            onclick: (ev) => {
              const btn = ev.currentTarget;
              const parent = btn.parentElement;
              [...parent.children].forEach((c) => c.classList.remove('correct', 'wrong'));
              if (oi === q.answer) btn.classList.add('correct');
              else {
                btn.classList.add('wrong');
                parent.children[q.answer]?.classList.add('correct');
              }
              why.classList.add('show');
            },
          }, o),
        ),
      );
      wrap.append(h('div', { class: 'quiz-item' },
        h('div', { class: 'quiz-q' }, h('span', { class: 'qn' }, `Q${qi + 1}`), q.q),
        opts, why,
      ));
    });
    root.append(wrap);
  }
}

/* ------------------------------------------------------------------ 图例 */
export function renderLegend(root, items = []) {
  root.innerHTML = '';
  items.forEach((it) => {
    const sw = h('span', { class: `sw ${it.dash ? 'dash' : ''} ${it.dot ? 'dot' : ''}` });
    sw.style.background = it.dot || it.dash ? undefined : it.color;
    if (it.dot) sw.style.background = it.color;
    if (it.dash) sw.style.backgroundImage = `repeating-linear-gradient(90deg, ${it.color} 0 3px, transparent 3px 6px)`;
    root.append(h('span', { class: 'lg' }, sw, it.label));
  });
}

/* ------------------------------------------------------------------ 控制条 */
export function makeControls(root) {
  const refs = new Map();
  root.innerHTML = '';

  const register = (key, node, extra) => {
    refs.set(key, { node, ...extra });
    return node;
  };

  const api = {
    group(label, ...nodes) {
      const g = h('div', { class: 'ctl-group' });
      if (label) g.append(h('span', { class: 'ctl-label' }, label));
      nodes.forEach((n) => n && g.append(n));
      root.append(g);
      return g;
    },

    range(key, { label, min, max, step = 0.01, value, fmt = (v) => v.toFixed(2), onInput }) {
      const input = h('input', {
        type: 'range', min, max, step, value,
        oninput: (e) => {
          const v = parseFloat(e.target.value);
          val.textContent = fmt(v);
          onInput?.(v);
        },
      });
      const val = h('span', { class: 'ctl-val' }, fmt(value));
      register(key, input, { set: (v) => { const n = Number(v); input.value = n; val.textContent = fmt(n); } });
      api.group(label, input, val);
      return input;
    },

    seg(key, { label, options, value, onChange }) {
      const wrap = h('div', { class: 'ctl-group' });
      if (label) wrap.append(h('span', { class: 'ctl-label' }, label));
      const btns = options.map((o) =>
        h('button', {
          class: `pill ${o.v === value ? 'on' : ''}`,
          onclick: () => {
            btns.forEach((b) => b.classList.remove('on'));
            btns[options.indexOf(o)].classList.add('on');
            onChange?.(o.v);
          },
        }, o.label),
      );
      btns.forEach((b) => wrap.append(b));
      root.append(wrap);
      register(key, wrap, {
        set: (v) => {
          btns.forEach((b, i) => b.classList.toggle('on', options[i].v === v));
        },
      });
      return wrap;
    },

    toggle(key, { label, value, onChange }) {
      const btn = h('button', { class: `pill ${value ? 'on' : ''}` }, label);
      btn.addEventListener('click', () => {
        const next = !btn.classList.contains('on');
        btn.classList.toggle('on', next);
        onChange?.(next);
      });
      api.group(null, btn);
      register(key, btn, { set: (v) => btn.classList.toggle('on', !!v) });
      return btn;
    },

    button({ label, onClick, solid = false, key }) {
      const btn = h('button', { class: `btn ${solid ? 'solid' : ''}`, onclick: onClick }, label);
      api.group(null, btn);
      if (key) register(key, btn, {});
      return btn;
    },

    readout(key, { label, value = '—' }) {
      const val = h('span', { class: 'ctl-val', style: 'min-width:64px;font-size:11px' }, value);
      register(key, val, { setText: (t) => { val.textContent = t; } });
      api.group(label, val);
      return val;
    },

    spacer() {
      root.append(h('div', { style: 'flex:1 1 auto' }));
    },

    set(key, v) {
      refs.get(key)?.set?.(v);
    },
    text(key, t) {
      refs.get(key)?.setText?.(t);
    },
    /** 清空控制条（场景切换模式时重建） */
    clear() {
      refs.clear();
      root.innerHTML = '';
    },
  };

  return api;
}

/* ------------------------------------------------------------------ 小提示 */
let toastTimer = null;
export function toast(msg) {
  let node = document.querySelector('.toast');
  if (!node) {
    node = h('div', { class: 'toast' });
    document.body.append(node);
  }
  node.textContent = msg;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}
