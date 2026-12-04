import { defineConfig } from 'vite'
import { visionMiddleware } from './server/circuitVision.mjs'

export default defineConfig({
  plugins: [{
    name: 'elcircuit-vision',
    configureServer(server) {
      server.middlewares.use(visionMiddleware({ key: process.env.OPENAI_API_KEY, model: process.env.ELCIRCUIT_VISION_MODEL }))
    },
    configurePreviewServer(server) {
      server.middlewares.use(visionMiddleware({ key: process.env.OPENAI_API_KEY, model: process.env.ELCIRCUIT_VISION_MODEL }))
    },
  }],
})
