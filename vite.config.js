import {fileURLToPath} from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  worker:{format:"es"},
  resolve:{alias:{'legion-runtime':fileURLToPath(new URL('./node_modules/@huggingface/transformers/dist/transformers.min.js',import.meta.url))+'?raw'}},
})
