import { useState } from 'react'
import TermDetailsDialog from './TermDetailsDialog'
import radioCheckedIcon from '../../assets/icons/form/radio-checked.svg'
import radioUncheckedIcon from '../../assets/icons/form/radio-unchecked.svg'
import type { SignupTerm } from '../../services/auth'

// 전체 동의 또는 개별 약관 동의 행을 표시하는 재사용 컴포넌트입니다.
// - variant="all": 전체 동의 체크 행을 표시합니다.
// - variant="default": 서버에서 받은 약관과 상세 보기 버튼을 표시합니다.
// - checked/onChange: 동의 여부를 부모 컴포넌트에서 관리합니다.
type TermsAgreementProps =
  | {
      variant: 'all'
      checked: boolean
      onChange: (checked: boolean) => void
    }
  | {
      variant: 'default'
      term: SignupTerm
      checked: boolean
      onChange: (checked: boolean) => void
    }

function TermsAgreement(props: TermsAgreementProps) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const checkbox = (
    <input
      type="checkbox"
      checked={props.checked}
      onChange={(event) => props.onChange(event.currentTarget.checked)}
      className="peer sr-only"
    />
  )
  const checkboxIcon = (
    <img
      src={props.checked ? radioCheckedIcon : radioUncheckedIcon}
      alt=""
      aria-hidden="true"
      className="h-[1.1875rem] w-[1.1875rem] shrink-0 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--theme-focus,#2563eb)]"
    />
  )

  if (props.variant === 'all') {
    return (
      <label className="flex h-[3.25rem] w-full cursor-pointer items-center gap-[clamp(0.75rem,1.67cqw,1.5rem)] rounded-[0.5rem] bg-[var(--theme-raised,#ECECEC)] px-[clamp(0.75rem,1.39cqw,1.25rem)]">
        {checkbox}
        {checkboxIcon}
        <span className="text-[1rem] font-normal text-[var(--theme-text,#16181D)]">
          전체동의하기
        </span>
      </label>
    )
  }

  const { term } = props
  const isRequired = term.required

  return (
    <>
      <div className="flex h-[2.5rem] w-full items-center gap-[clamp(0.625rem,1.39cqw,1.25rem)] px-[clamp(0.75rem,1.39cqw,1.25rem)]">
        <label className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[clamp(0.75rem,1.67cqw,1.5rem)]">
          {checkbox}
          {checkboxIcon}
          <span className="truncate text-[1rem] font-normal tracking-[-0.04em] text-[var(--theme-text,#16181D)]">
            {term.title.trimEnd().endsWith('동의') ? term.title : `${term.title} 동의`}
          </span>
        </label>
        <span
          className={`flex h-[1.1875rem] shrink-0 items-center rounded-[0.25rem] px-[0.5rem] text-[0.875rem] leading-none ${isRequired ? 'bg-[var(--theme-selected,#DBEAFE)] text-[var(--theme-link,#2563EB)]' : 'bg-[var(--theme-disabled,#D1D1D1)] text-[var(--theme-text,#16181D)]'}`}
        >
          {isRequired ? '필수' : '선택'}
        </span>
        <button
          type="button"
          aria-label={`${term.title} 자세히 보기`}
          onClick={() => setIsDetailsOpen(true)}
          className="flex h-[1.1875rem] w-[1.1875rem] shrink-0 cursor-pointer items-center justify-center text-[var(--theme-muted,#B0B0B0)]"
        >
          <svg viewBox="0 0 16 24" className="h-[1.1875rem] w-[0.8125rem]" fill="none" aria-hidden="true">
            <path
              d="m4 2 8 10-8 10"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {isDetailsOpen && <TermDetailsDialog term={term} onClose={() => setIsDetailsOpen(false)} />}
    </>
  )
}

export default TermsAgreement
