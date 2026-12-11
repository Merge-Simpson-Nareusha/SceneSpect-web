import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import '../components/layout/displayTheme.css'
import PreviewWorkspace from './PreviewWorkspace'
import { previewEntries } from './previewCatalog'

// Production uses index.html; this entry is served by the development server.
if (import.meta.env.DEV) {
  const params = new URLSearchParams(window.location.search)
  const entry = previewEntries.find(({ id }) => id === params.get('preview'))
  const dark = params.get('theme') === 'dark'
  document.documentElement.dataset.colorScheme = dark ? 'dark' : 'light'
  document.title = `SceneSpect · ${entry ? `${entry.title} 미리보기` : '컴포넌트 미리보기'}`
  const Preview = entry ? (await entry.load()).default : null

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <PreviewWorkspace entry={entry} dark={dark}>
        {Preview && <Preview />}
      </PreviewWorkspace>
    </StrictMode>,
  )
}
