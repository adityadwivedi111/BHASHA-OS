import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'firebase', test: /node_modules.*firebase/ }, { name: 'vendor', test: /node_modules/ }] } },
    },
  },
  server: { proxy: { '/api': 'http://localhost:8000' } },
})
