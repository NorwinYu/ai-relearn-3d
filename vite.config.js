import { defineConfig } from 'vite';

// GitHub Pages 项目页要跑在 /<repo>/ 下；本地与用户页仍是 /
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
