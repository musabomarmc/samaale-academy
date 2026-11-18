import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

// Lesson videos stay in public/ and are streamed by the back-end in production (see back-end/server.js),
// so the build does not copy gigabytes of video into dist every time.
const VIDEO_FOLDERS = ['videos', 'reactjs']

const copyPublicWithoutVideos = () => {
    let pub, dist
    return {
    name: 'copy-public-without-videos',
    apply: 'build',
    // the project's own folders, whatever folder the build is started from
    configResolved(config) {
        pub = config.publicDir || path.resolve(config.root, 'public')
        dist = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
        for (const entry of fs.readdirSync(pub)) {
            if (VIDEO_FOLDERS.includes(entry)) continue
            fs.cpSync(path.join(pub, entry), path.join(dist, entry), { recursive: true })
        }
    }
    }
}

// https://vite.dev/config/
export default defineConfig({
    plugins: [react(), tailwindcss(), copyPublicWithoutVideos()],
    build: { copyPublicDir: false },
    server: {
        proxy: {
            "/uploads": "http://localhost:4000",
            // live classes: signalling WebSocket
            "/ws": { target: "http://localhost:4000", ws: true },
            "/api": {
                target: 'http://localhost:4000',
                secure: false,
            }
        }
    },
})
