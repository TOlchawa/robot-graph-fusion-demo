import path from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { inspectAttr } from 'kimi-plugin-inspect-react'

export default defineConfig({
  base: '/robot-graph-fusion/',
  plugins: [
    inspectAttr(),
    react(),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/robot-graph-fusion': {
        target: 'http://localhost:8085',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', 'three/addons/controls/OrbitControls.js'],
        },
      },
    },
  },
})
