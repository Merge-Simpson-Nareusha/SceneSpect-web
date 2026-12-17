import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { getPageMetadata } from './src/pageMetadata.ts'

function renderPageMetadata(html: string, { title, robots }: ReturnType<typeof getPageMetadata>) {
  if (!robots) return html

  return html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${title}</title>\n    <meta name="robots" content="${robots}" />`,
  )
}

function pageMetadataHtml(): Plugin {
  return {
    name: 'page-metadata-html',
    transformIndexHtml(html, { originalUrl }) {
      if (!originalUrl) return html

      const { pathname } = new URL(originalUrl, 'http://localhost')
      return renderPageMetadata(html, getPageMetadata(pathname))
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html']
        if (index?.type !== 'asset' || typeof index.source !== 'string') {
          this.error('Could not find the built index.html for page metadata.')
        }

        for (const path of ['/login', '/signup']) {
          const metadata = getPageMetadata(path)
          this.emitFile({
            type: 'asset',
            fileName: metadata.htmlFile,
            source: renderPageMetadata(index.source, metadata),
          })
        }
      },
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url && (request.method === 'GET' || request.method === 'HEAD')) {
          const url = new URL(request.url, 'http://localhost')
          const { robots, htmlFile } = getPageMetadata(url.pathname)
          if (robots) request.url = `/${htmlFile}${url.search}`
        }
        next()
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    plugins: [react(), tailwindcss(), pageMetadataHtml()],
    server: {
      port: 5174,
      proxy: env.VITE_API_BASE_URL
        ? {
            '/api': {
              target: env.VITE_API_BASE_URL,
              changeOrigin: true,
            },
          }
        : undefined,
    },
  }
})
