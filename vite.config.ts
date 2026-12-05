import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const page = (file: string) => new URL(file, import.meta.url).pathname

// base is '/' by default, which is correct for a <user>.github.io repo
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      input: { main: page('./index.html'), ragDemo: page('./rag-demo.html') },
    },
  },
})
