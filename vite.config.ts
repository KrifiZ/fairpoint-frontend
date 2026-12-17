import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

const api = 'http://localhost:5067'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Object form keeps the Host header (localhost:5173), so the API builds the Google callback URL on this origin.
      '/api': { target: api },
      '/hubs': { target: api, ws: true },
    },
  },
})
