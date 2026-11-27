import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run dev:phone` serves over HTTPS on the local network with a throwaway
// self-signed certificate, because phone browsers only allow the camera and
// motion sensors on secure pages.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'phone' ? [basicSsl()] : [])],
}))
