import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// Một project, hai website:
//   npm run dev            -> trang chủ 3D          (http://localhost:5173)
//   npm run dev:portfolio  -> portfolio tuyển dụng  (http://localhost:5174)
//   npm run build          -> dist/home + dist/portfolio
const APPS = {
  home: { root: 'apps/home', port: 5173 },
  portfolio: { root: 'apps/portfolio', port: 5174 },
}

const here = (p) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig(({ mode }) => {
  const name = APPS[mode] ? mode : 'home'
  const app = APPS[name]

  return {
    root: here(`./${app.root}`),
    publicDir: here('./public'),
    // Đường dẫn tương đối -> chạy được ở mọi thư mục / subdomain
    base: './',
    plugins: [react()],
    server: { port: app.port },
    preview: { port: app.port },
    build: {
      outDir: here(`./dist/${name}`),
      emptyOutDir: true,
      chunkSizeWarningLimit: 1600,
    },
  }
})
