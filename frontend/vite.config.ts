import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
  },
  server: {
    // 同じPCからだけ接続できるようにする
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // APIへの通信をSpring Bootへ中継する
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
})
