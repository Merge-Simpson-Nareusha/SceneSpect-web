import { useEffect, useId, useRef, useState } from 'react'
import { commonStyles } from '../common/styles'
import { projectStatusLabels, projectStatuses, type ProjectStatus } from './projectStatuses'
import chevron from '../../assets/icons/team/sort-chevron.svg'

type ProjectStatusFilterProps = {
  value: ProjectStatus[]
  onChange: (value: ProjectStatus[]) => void
}

export default function ProjectStatusFilter({ value, onChange }: ProjectStatusFilterProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLFieldSetElement>(null)
  const panelId = useId()
  const selectedLabel =
    value.length === projectStatuses.length
      ? '전체'
      : value.length === 1
        ? projectStatusLabels[value[0]]
        : value.map((status) => projectStatusLabels[status]).join(', ')

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus()
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      className="relative w-max shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        className={`flex h-[44px] cursor-pointer items-center gap-[8px] rounded-[8px] border border-[#e3e6eb] bg-white px-[14px] text-[15px] font-medium text-[#16181d] hover:border-[#d5d9e0] hover:bg-[#f6f7f9] ${commonStyles.focus}`}
      >
        상태: {selectedLabel}
        <img
          src={chevron}
          alt=""
          className={`h-[12px] w-[14px] shrink-0 ${open ? '-scale-y-100' : ''}`}
        />
      </button>
      {open && (
        <fieldset
          ref={panelRef}
          id={panelId}
          className="absolute top-[calc(100%+8px)] right-0 z-30 w-[180px] rounded-[12px] border border-[#e2e6ec] bg-white p-[6px] shadow-[0_8px_24px_rgb(22_24_29/10%)]"
        >
          <legend className="sr-only">표시할 프로젝트 상태</legend>
          {projectStatuses.map((status) => (
            <label
              key={status}
              className="flex min-h-[40px] cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] text-[15px] text-[#16181d] hover:bg-[#f3f7ff] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:bg-[#f3f7ff]"
            >
              <input
                type="checkbox"
                checked={value.includes(status)}
                disabled={value.length === 1 && value.includes(status)}
                onChange={(event) => {
                  onChange(
                    event.target.checked
                      ? projectStatuses.filter((item) => item === status || value.includes(item))
                      : value.filter((item) => item !== status),
                  )
                }}
                className="size-[16px] accent-[#2563eb]"
              />
              {projectStatusLabels[status]}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
