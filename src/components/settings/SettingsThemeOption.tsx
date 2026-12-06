export type SettingsTheme = 'light' | 'dark' | 'system'

export type SettingsThemeOptionProps = {
  theme: SettingsTheme
  selected: boolean
  name: string
  onSelect: (theme: SettingsTheme) => void
  disabled?: boolean
  className?: string
}

const themes = {
  light: {
    label: '라이트',
    preview: 'bg-[#f8f9fb]',
    header: 'bg-white',
    surface: 'bg-[#f8f9fb]',
    panel: 'bg-white',
  },
  dark: {
    label: '다크',
    preview: 'bg-[#262b35]',
    header: 'bg-[#353b46]',
    surface: 'bg-[#262b35]',
    panel: 'bg-[#353b46]',
  },
  system: {
    label: '시스템 설정',
    preview: 'bg-[#eef1f5]',
    header: 'bg-white',
    surface: 'bg-[#e5eaf0]',
    panel: 'bg-white',
  },
} as const

export default function SettingsThemeOption({
  theme,
  selected,
  name,
  onSelect,
  disabled = false,
  className = 'max-w-[246px]',
}: SettingsThemeOptionProps) {
  const colors = themes[theme]

  return (
    <label
      className={`relative block h-[200px] w-full shrink-0 cursor-pointer rounded-[12px] border bg-[var(--theme-surface,#fff)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[var(--theme-focus,#2962ff)] ${selected ? 'border-[2px] border-[var(--theme-focus,#2864e9)] p-[14px]' : 'border-[var(--theme-border,#e8ebf0)] p-[15px] hover:border-[var(--theme-border,#c9d0dc)]'} ${className}`}
    >
      <input
        type="radio"
        name={name}
        value={theme}
        checked={selected}
        disabled={disabled}
        onChange={() => onSelect(theme)}
        className="sr-only"
      />
      <div
        aria-hidden="true"
        data-theme-preview
        className={`h-[131px] w-full overflow-hidden rounded-[8px] ${colors.preview}`}
      >
        <div className={`flex h-[23px] items-center gap-[5px] pl-[9px] ${colors.header}`}>
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-[5px] rounded-[3px] bg-[#e2e6ed]" />
          ))}
        </div>
        <div className={`flex h-[108px] gap-[10px] px-[12px] pt-[12px] ${colors.surface}`}>
          <div
            className={`flex h-[79px] w-1/4 shrink-0 flex-col gap-[8px] rounded-[5px] px-[7px] pt-[10px] ${colors.panel}`}
          >
            <span className="h-[5px] w-full max-w-[29px] rounded-[3px] bg-[#2864e9]" />
            <span className="h-[5px] w-full max-w-[29px] rounded-[3px] bg-[#d7dbe4]" />
            <span className="h-[5px] w-full max-w-[29px] rounded-[3px] bg-[#d7dbe4]" />
          </div>
          <div
            className={`flex h-[80px] min-w-0 flex-1 flex-col gap-[9px] rounded-[5px] px-[10px] pt-[9px] ${colors.panel}`}
          >
            <span className="h-[7px] w-4/5 max-w-[86px] rounded-[4px] bg-[#bec8d8]" />
            <span className="h-[5px] w-full max-w-[105px] rounded-[3px] bg-[#e2e6ed]" />
            <span className="h-[30px] w-full max-w-[105px] rounded-[5px] bg-[#e3ebff]" />
          </div>
        </div>
      </div>
      <div className="mt-[12px] flex h-[38px] items-center justify-between">
        <span className="text-[15px] font-semibold text-[var(--theme-text,#171a21)]">{colors.label}</span>
        <span
          aria-hidden="true"
          className={`size-[19px] rounded-full border-solid bg-[var(--theme-surface,#fff)] ${selected ? 'border-[5px] border-[var(--theme-focus,#2864e9)]' : 'border-[2px] border-[var(--theme-border,#c9d0dc)]'}`}
        />
      </div>
    </label>
  )
}
