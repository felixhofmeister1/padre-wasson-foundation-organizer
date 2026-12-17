import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { APP_BACKGROUND, APP_DESCRIPTION, APP_NAME } from './src/config.ts'

/** Replaces %APP_NAME% etc. in index.html with the values from src/config.ts. */
function appConfigInHtml(): Plugin {
  return {
    name: 'app-config-in-html',
    transformIndexHtml: (html) =>
      html
        .replaceAll('%APP_NAME%', APP_NAME)
        .replaceAll('%APP_DESCRIPTION%', APP_DESCRIPTION)
        .replaceAll('%APP_BACKGROUND%', APP_BACKGROUND),
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), appConfigInHtml()],
})
