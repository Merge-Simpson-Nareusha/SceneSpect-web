import type { ReactNode } from 'react'
import { commonStyles } from '../components/common/styles'
import { previewGroups, type PreviewEntry } from './previewCatalog'
import styles from './PreviewWorkspace.module.css'

function previewHref(id: string, dark: boolean) {
  const search = id ? `?preview=${id}` : '?preview'
  return dark ? `${search}&theme=dark` : search
}

function themeHref(dark: boolean) {
  const { search, hash } = window.location
  const params = new URLSearchParams(search)
  if (dark) params.delete('theme')
  else params.set('theme', 'dark')
  return `?${params}${hash}`
}

function PreviewPicker({ active, dark }: { active: string; dark: boolean }) {
  return (
    <label className={styles.picker}>
      <span className="sr-only">미리보기 화면 선택</span>
      <select
        value={active}
        onChange={(event) => window.location.assign(previewHref(event.currentTarget.value, dark))}
        className={`${styles.select} ${commonStyles.focus}`}
      >
        <option value="">미리보기 목록</option>
        {previewGroups.map((group) => (
          <optgroup key={group.title} label={group.title}>
            {group.entries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

function Catalog({ dark }: { dark: boolean }) {
  return (
    <main className={styles.catalog}>
      <h1>컴포넌트 미리보기</h1>
      {previewGroups.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          <div className={styles.catalogGrid}>
            {group.entries.map((entry) => (
              <a
                key={entry.id}
                href={previewHref(entry.id, dark)}
                className={`${styles.entry} ${commonStyles.focus}`}
              >
                <span className={styles.entryTitle}>
                  {entry.title}
                  <span aria-hidden="true">→</span>
                </span>
                <span className={styles.description}>{entry.description}</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}

export default function PreviewWorkspace({
  entry,
  dark,
  children,
}: {
  entry?: PreviewEntry
  dark: boolean
  children?: ReactNode
}) {
  const active = entry?.id ?? ''
  return (
    <div className={`${styles.workspace} ${entry?.wide ? styles.wide : ''}`}>
      <header className={styles.toolbar}>
        <a href={previewHref('', dark)} className={`${styles.brand} ${commonStyles.focus}`}>
          <img src="/SceneSpectIcon.svg" width={18} height={23} alt="" />
          SceneSpect
        </a>
        <PreviewPicker active={active} dark={dark} />
        <a className={`${styles.theme} ${commonStyles.focus}`} href={themeHref(dark)}>
          {dark ? '라이트 모드' : '다크 모드'}
        </a>
      </header>
      <div className={styles.body}>
        {!entry?.wide && (
          <nav aria-label="미리보기 탐색" className={styles.sidebar}>
            <a
              href={previewHref('', dark)}
              className={`${styles.navLink} ${commonStyles.focus}`}
              aria-current={active === '' ? 'page' : undefined}
            >
              미리보기 목록
            </a>
            {previewGroups.map((group) => (
              <div key={group.title} className={styles.navGroup}>
                <p>{group.title}</p>
                {group.entries.map((item) => (
                  <a
                    key={item.id}
                    href={previewHref(item.id, dark)}
                    className={`${styles.navLink} ${commonStyles.focus}`}
                    aria-current={active === item.id ? 'page' : undefined}
                  >
                    {item.title}
                  </a>
                ))}
              </div>
            ))}
          </nav>
        )}
        <div id="site-page-content" className={styles.content}>
          {entry ? children : <Catalog dark={dark} />}
        </div>
      </div>
    </div>
  )
}
