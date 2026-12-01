/** 图像生成与视频生成模型 */

export const GEN_CHAPTERS = [
  {
    id: 'imagegen',
    track: 'D',
    num: 'D12',
    title: '图像生成：SD、FLUX 与 DiT',
    kicker: '2022–2026 · image generation',
    sub: '文本编码 + 潜空间去噪 + 解码',
    scene: 'imagegen',
    status: 'ready',
    intuition:
      '图像生成的主线是「文本 → 潜空间噪声 → 去噪 → VAE 解码」。模型差异在<em>骨干（UNet vs DiT）、训练目标（DDPM vs flow matching）、条件注入（cross-attn / ControlNet / LoRA）</em>。',
    numbers: [
      { v: '7B', l: 'Qwen-Image 2.1' },
      { v: '12B', l: 'FLUX.1' },
      { v: '2K', l: '原生输出' },
      { v: '10 张', l: 'Qwen 2.1 参考图' },
    ],
    mechanism: [
      'Stable Diffusion 系列：SD1.5 / SDXL 用 UNet + CLIP 文本编码，在 1/8 潜空间扩散；SD3.5 换成了 MMDiT + flow matching。',
      'FLUX.1：12B 的 DiT（rectified flow），文本用 T5 + CLIP 双编码器；对提示词遵循和文字渲染明显更强。',
      'Imagen：T5 文本编码 + 级联扩散（低分辨率→超分），主打照片真实感；DALL·E 3 更强调"把长提示改写成好提示"。',
      'Qwen-Image 2.1（2026-09）：7B、32 层 Single-Stream DiT + Qwen3-VL-8B 编码器；原生 RGBA 透明、最多 10 张参考图、2K 输出，Diffusers/ComfyUI Day-0；权重是 Qwen Research License，商用需另授权。',
      '条件控制：ControlNet 注入边缘/深度/姿态；LoRA 学风格或角色；IP-Adapter 用参考图当提示；inpainting 只重绘遮罩区。',
      '采样：步数与 CFG 是质量/成本旋钮；蒸馏版（Turbo/Lightning）1–4 步出图，但多样性与细节下降。',
    ],
    agent: {
      title: '和 agent 的关系',
      body: 'agent 生成配图/海报时，先让模型写结构化提示（主体/风格/构图/文字），再调图像模型；需要精确排版时用 ControlNet/区域重绘，而不是反复抽卡。',
    },
    code: {
      label: '一次生成的主干',
      src: `prompt_emb = text_encoder(prompt)        # CLIP / T5
z = randn(1, 4, 128, 128)                # 潜空间噪声
for t in scheduler.timesteps:            # 20-30 步
    eps = denoiser(z, t, prompt_emb)     # UNet 或 DiT
    z = scheduler.step(eps, z, t, cfg=7)
image = vae.decode(z)                    # 1024x1024
# ControlNet: + condition(edge/depth) 分支
# LoRA: + 低秩增量 (B @ A)`,
    },
    papers: [
      { t: 'High-Resolution Image Synthesis with Latent Diffusion Models', y: 2021, url: 'https://arxiv.org/abs/2112.10752' },
      { t: 'SDXL: Improving Latent Diffusion Models for High-Resolution Image Synthesis', y: 2023, url: 'https://arxiv.org/abs/2307.01952' },
      { t: 'Scaling Rectified Flow Transformers for High-Resolution Image Synthesis (SD3)', y: 2024, url: 'https://arxiv.org/abs/2403.03206' },
    ],
    quiz: [
      {
        q: 'FLUX 和 SDXL 的主要架构差异？',
        options: ['FLUX 用 UNet', 'FLUX 用 DiT + rectified flow，SDXL 用 UNet + DDPM', 'FLUX 不需要文本编码', 'SDXL 在像素空间扩散'],
        answer: 1,
        why: 'FLUX 是 12B 的 DiT、rectified flow 目标；SDXL 是 UNet + 经典扩散，两者都在潜空间做。',
      },
    ],
    deep: [
      { q: 'UNet 和 DiT 在图像生成里差在哪？', a: 'UNet 有下采样/上采样与 skip connection，适合多尺度；DiT 用 Transformer 处理 patch token，scaling 更好、长程一致性强，但显存与数据需求更高。' },
      { q: 'CFG 为什么会让图"过饱和"？', a: 'CFG 放大条件与无条件预测的差，等价于加强提示词影响；系数过高会牺牲多样性、产生高对比伪影，常用 5–9。' },
      { q: 'LoRA 和 ControlNet 分别控制什么？', a: 'LoRA 调"风格/角色"（权重增量），ControlNet 调"结构/构图"（边缘、深度、姿态等条件分支）；两者可以叠加。' },
    ],
    compare: {
      title: '图像模型怎么选',
      cols: ['模型', '骨干', '强项', '许可'],
      rows: [
        ['SDXL', 'UNet', '生态最大、LoRA 多', 'OpenRAIL'],
        ['SD3.5', 'MMDiT', '文字渲染、提示遵循', '社区许可'],
        ['FLUX.1', 'DiT 12B', '质量/文字/可控性', '非商用/商用两档'],
        ['Imagen', '级联扩散', '照片真实感', '闭源 API'],
        ['Midjourney', '闭源', '审美与风格', '订阅'],
        ['Qwen-Image 2.1', 'DiT 7B', 'RGBA 透明、10 图编辑', '研究许可'],
      ],
    },
    calc: {
      q: '1024×1024、20 步、单张图大概多少算力？',
      formula: `潜空间 128×128×4
每步一次 UNet/DiT 前向 ≈ 2 × 参数量 FLOPs
20 步 × 2.6B ≈ 1.0e11 FLOPs 量级
A100 约 3e14 FLOP/s → 单张 < 1s（不含排队/解码）`,
      answer: '真正的成本在并发与显存（VAE 解码、注意力），单张算力并不大；批量出图时显存和排队才是瓶颈。',
    },
  },

];
