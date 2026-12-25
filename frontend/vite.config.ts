import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const proxy = (target:string) => ({ '/api': {target, ws:true} })
export default defineConfig({
  plugins: [react()],
  server: { proxy: proxy('http://127.0.0.1:8080') },
  preview: { proxy: proxy('http://backend:8080') },
})
