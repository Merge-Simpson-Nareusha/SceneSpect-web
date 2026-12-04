import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    plugins: [react(), tailwindcss()],
    css: {
      postcss: {
        plugins: [{
          postcssPlugin: 'scenespect-desktop-layout',
          OnceExit(root) {
            root.walkDecls((declaration) => {
              if (declaration.prop === '--site-pixel' || declaration.prop === 'initial-value') return

              // Scale fixed layout lengths, including Tailwind utilities, without changing
              // viewport units, breakpoints, quoted content, or embedded assets.
              declaration.value = declaration.value.replace(
                /url\([^)]*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?<![\w.#\\])(-?(?:\d*\.)?\d+)px\b/g,
                (match, length: string | undefined) =>
                  length && Number(length) !== 0 ? `calc(${length} * var(--site-pixel, 1px))` : match,
              )
            })
          },
        }],
      },
    },
    server: {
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
