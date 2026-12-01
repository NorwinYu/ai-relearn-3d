/**
 * C38 多模态 RAG：页面、表格、图表与引用框
 * 补齐文档 AI 的工程细节：解析、三种索引粒度、晚交互与引用定位。
 */
export const MMRAG_CHAPTERS = [
  {
    id: 'mmrag',
    track: 'C',
    num: 'C38',
    title: '多模态 RAG：把页面当页面检索',
    kicker: '2023–2026 · document AI',
    sub: '版面、表格、图表与引用框',
    scene: 'mmrag',
    status: 'ready',
    intuition:
      '企业文档的重要信息不只在文字，也在<em>版面</em>里：表格的行列、图表的趋势、公式的上下标。纯文本 chunk 会丢失这些结构，<em>页面图 / patch 检索</em>为保留版面提供了另一条路线；代价是存储与检索计算显著增加。',
    numbers: [
      { v: '~1024', l: 'patch / 页' },
      { v: '150 KB', l: '页面图' },
      { v: '2 KB', l: '同页文本' },
      { v: '50–100×', l: '存储差' },
    ],
    mechanism: [
      '<b>解析是天花板</b>：OCR 之后要做版面分析（标题 / 段落 / 表格 / 图 / 公式），表格还原行列、公式转 LaTeX；解析错，后面检索与生成全错。扫描件、双栏、跨页表格是三大坑。',
      '<b>三种索引粒度</b>：文本 chunk（本例原文约 2 KB/页，便宜、丢版面）、整页图单向量（保版面、粒度粗；若同时保存 150 KB 页面图，存储主要来自原图而非单向量）、页面 patch 晚交互（本例约 1024 patch/页，细、向量存储最贵）。',
      '<b>检索方式不同</b>：文本走 BM25 / 向量；页面图走 CLIP 类单向量；ColPali 用 query token 与 patch 做 max-sim 再求和（late interaction），不依赖 OCR，对版面敏感。',
      '<b>生成阶段</b>：把 top-k 整页图喂给 VLM 最稳但 token 贵；也可以按 bbox 裁剪到表格/图表区域，或只喂解析出的结构化表格，按成本选。',
      '<b>引用定位</b>：解析时保存每个元素的 bbox（页号 + 坐标），答案回填到框；跨页表格要按表头合并，否则引用只能指到半张表。',
      '<b>评测要分题型</b>：文字 / 表格 / 图表 / 公式分开看 recall@k 与引用准确率；页面图模式的存储常是文本的 50–100 倍，别用一个平均分掩盖题型差异。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: '企业 agent 的文档问答，先问「文档类型 + 题型」：纯文本合同用文本 chunk 就够；财报、研报、扫描件里表格与图表多，页面图或 ColPali 更稳。混合检索通常是最佳性价比：文本保召回，页面图保版面。',
    },
    code: {
      label: '页面级索引与晚交互检索',
      src: `page = render_pdf_page(pdf, i, dpi=150)          # 150 KB 左右
elems = layout_parse(page)                           # 标题/段落/表格/图 + bbox
text_chunks = chunk(elems.text, 400, overlap=80)
patches = siglip_patches(page)                        # ~1024 个 patch
patch_emb = embed_patches(patches)                    # [1024, 128] fp16

# 检索：文本 + 页面 patch 晚交互，RRF 融合
hits_text = bm25(query, text_chunks, k=20)
sim = max_sim(query_tokens, patch_emb)                # [Q, 1024]
hits_page = top_pages(sim.sum(dim=1), k=10)
pages = rrf(hits_text, hits_page)[:5]                 # 取整页

# 生成：整页图 + 引用框
answer = vlm(query, [page_image(p) for p in pages],
             bbox_hint=[elem.bbox for p in pages for elem in p.elems])`,
    },
    papers: [
      { t: 'ColPali: Efficient Document Retrieval with Vision Language Models', y: 2024, url: 'https://arxiv.org/abs/2407.01449' },
      { t: 'LayoutLMv3: Pre-training for Document AI with Unified Text and Image Masking', y: 2022, url: 'https://arxiv.org/abs/2204.08387' },
      { t: 'Nougat: Neural Optical Understanding for Academic Documents', y: 2023, url: 'https://arxiv.org/abs/2308.13418' },
      { t: 'DocVQA: A Dataset for VQA on Document Images', y: 2020, url: 'https://arxiv.org/abs/2007.00398' },
    ],
    quiz: [
      {
        q: '财报问答里，纯文本 chunk 最容易丢的是什么？',
        options: ['字体颜色', '表格的行列关系与图表趋势', '页眉页脚', 'PDF 元数据'],
        answer: 1,
        why: '文本抽取会把表格压成一行行字，行列对应关系与图表趋势丢失；这类题需要版面或页面图检索。',
      },
      {
        q: 'ColPali 相比「整页图 CLIP」的关键差别是？',
        options: ['用更大的模型', 'query token 与页面 patch 做晚交互，保留细粒度对齐', '不需要向量库', '只能处理表格'],
        answer: 1,
        why: 'ColPali 不把整页压成一个向量，而是保留 patch 级表示，用 late interaction 打分，对版面细节更敏感，代价是存储。',
      },
    ],
    compare: {
      title: '文档检索的四种粒度',
      cols: ['方案', '版面', '本例存储/页（含原始资产）', '适合'],
      rows: [
        ['文本 chunk', '丢', '≈2 KB 文本', '纯文本、合同'],
        ['整页图 CLIP', '保', '≈150 KB 页面图 + 单向量', '版式固定的文档'],
        ['ColPali 晚交互', '保且细', '≈256 KB patch 向量，页面图另计', '表格/图表/扫描件'],
        ['混合（文本 + 页面）', '保', '文本 + 页面资产 + 向量', '需要兼顾文字与版面的场景'],
      ],
    },
    deep: [
      {
        q: '为什么表格解析比 OCR 难得多？',
        a: 'OCR 只给字符与坐标，表格要恢复「单元格—行列—合并」结构：无线框表要靠对齐推断，跨页表要接表头，嵌套表要建层级。解析出的 HTML/JSON 结构错了，检索和生成都会拿到错的行列。',
      },
      {
        q: 'ColPali 的存储到底贵在哪？',
        a: '每页保留约 1024 个 patch、每个 128 维 fp16，约 256 KB/页；100 万页就是 256 GB，还要加索引副本。它省掉 OCR 与解析，但把成本转移到了向量存储与打分（query token × patch 的矩阵运算）。',
      },
      {
        q: '晚交互（late interaction）怎么打分？',
        a: '每个 query token 与所有 patch 算相似度，取 max，再对所有 query token 求和/平均；相当于「每个词找它最匹配的图块」。比单向量内积细，但无法用普通 ANN 直接加速，要先粗筛再精排。',
      },
      {
        q: '引用框（bbox）怎么保证不指错？',
        a: '解析阶段给每个元素存 page_id + bbox + 文本哈希；生成时只允许引用检索到的元素 id，回填时按 id 取框。跨页表格要存「表 id + 行号」，否则只能框到半张表；旋转/缩放的 PDF 要先归一化坐标。',
      },
      {
        q: '多模态 RAG 怎么评测？',
        a: '按题型拆：文字题看 recall@k 与答案准确率；表格题看单元格/行列是否命中；图表题看趋势描述是否正确；再加引用准确率（框是否落在证据上）。公开集 DocVQA/ChartQA 只能参考，必须建自己的 100–300 题集。',
      },
      {
        q: '整页图喂给 VLM，token 成本怎么控？',
        a: '先按 bbox 裁剪到相关区域、降低 DPI（150 足够）、只喂 top-3 页；表格可先转 HTML 再喂，省图 token。高 DPI 整页图在长文档里很容易把上下文吃满，且收益递减。',
      },
    ],
    calc: {
      q: '100 万页文档，三种索引各要多少存储？',
      formula: `文本：2 KB/页 × 1M = 2 GB
页图：150 KB/页 × 1M = 150 GB
patch 向量：1024 × 128 × 2 B ≈ 256 KB/页
          × 1M = 256 GB
加 1 份副本 + 索引开销 ≈ ×2
→ 文本 4 GB / 页图 300 GB / patch 512 GB`,
      answer: '在这组明确假设下，页面图约为文本的 75 倍，patch 向量约为 128 倍；两者比较的是不同资产，实际系统还要另计单向量、原始页面、索引与副本。先按题型决定是否需要保留版面。',
    },
    tensors: ['page [H,W]', 'patches [1024,d]', 'scores [Q,1024]'],
  },
];
