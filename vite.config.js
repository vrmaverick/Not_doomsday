import glsl from 'vite-plugin-glsl'
import { cpSync, existsSync, mkdirSync } from 'fs'
import { dirname, resolve } from 'path'

// JSON the globe and dashboard fetch at runtime. These stay outside public/
// because the Python pipeline rewrites them in place, so copy a snapshot into
// dist at build time. Without this the static deploy 404s on every map layer.
const DATA_SNAPSHOTS = [
  ['Data/map_fire.json', 'Data/map_fire.json'],
  ['Data/earthquake_coordinates.json', 'Data/earthquake_coordinates.json'],
  ['Data/flood_coordinates.json', 'Data/flood_coordinates.json'],
  ['Volcano/volcano_data/volcanoes_enriched.json', 'volcano_data/volcanoes_enriched.json'],
]

function copyDataSnapshots() {
  return {
    name: 'copy-data-snapshots',
    apply: 'build',
    closeBundle() {
      for (const [from, to] of DATA_SNAPSHOTS) {
        const src = resolve(__dirname, from)
        if (!existsSync(src)) {
          console.warn(`[copy-data-snapshots] ${from} not found, skipped`)
          continue
        }
        const dest = resolve(__dirname, 'dist', to)
        mkdirSync(dirname(dest), { recursive: true })
        cpSync(src, dest)
      }
    },
  }
}

export default {
  publicDir: 'public',
  server: {
    host: true,
    open: true,
    proxy: {
      // Forward API calls to the FastAPI backend (uvicorn Backend:app --port 8000)
      '/health': 'http://127.0.0.1:8000',
      '/run_pipeline': 'http://127.0.0.1:8000',
      '/mitigate': 'http://127.0.0.1:8000',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        globe: resolve(__dirname, 'globe.html'),
        dashboard: resolve(__dirname, 'dashboard.html'),
        mitigation: resolve(__dirname, 'mitigation.html'),
      },
    },
  },
  plugins: [glsl(), copyDataSnapshots()],
}
