import { Skeleton } from '../feedback'
import playerStyles from './ReviewPlayer.module.css'

export function ReviewListSkeleton({
  label,
  variant = 'issue',
}: {
  label?: string
  variant?: 'issue' | 'version'
}) {
  return (
    <div className="space-y-2">
      {label && (
        <span role="status" className="sr-only">
          {label}
        </span>
      )}
      {[1, 2].map((row) =>
        variant === 'version' ? (
          <div
            key={row}
            aria-hidden="true"
            className="flex h-[94px] items-center gap-[13px] rounded-[9px] border border-[var(--theme-border,#e3e6eb)] px-4"
          >
            <Skeleton className="size-[46px] shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-4/5" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0" />
          </div>
        ) : (
          <div
            key={row}
            aria-hidden="true"
            className="flex h-[91px] flex-col justify-between rounded-[10px] border border-[var(--theme-border,#e3e6eb)] p-3"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-3/5" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton circle className="size-6" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        ),
      )}
    </div>
  )
}

export default function ProjectWorkSkeleton({ gridClassName }: { gridClassName: string }) {
  return (
    <>
      <span role="status" className="sr-only">
        프로젝트를 불러오는 중입니다.
      </span>
      <div aria-hidden="true">
        <div className="mb-[16px] flex flex-wrap items-center justify-between gap-4">
          <div className="flex h-[66px] w-56 max-w-full flex-col justify-center gap-2 lg:h-[72px]">
            <Skeleton className="h-7 w-full lg:h-8" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-[43px] w-[119px]" />
            <Skeleton className="h-[43px] w-[96px]" />
            <Skeleton className="h-[43px] w-[107px]" />
          </div>
        </div>
        <div className={gridClassName}>
          <div className="min-w-0">
            <div className="overflow-hidden rounded-[10px] bg-[var(--theme-raised,#f1f5f9)]">
              <Skeleton className={`${playerStyles.viewport} aspect-video w-full rounded-none!`} />
              <div className="px-5 pt-6 pb-3">
                <Skeleton className="h-2 w-full" />
                <div className="mt-4 flex h-10 items-center gap-2 sm:gap-3">
                  <Skeleton circle className="size-6" />
                  <Skeleton circle className="size-6" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="ml-auto h-6 w-10" />
                  <Skeleton circle className="size-6" />
                </div>
              </div>
            </div>
            <Skeleton className="mt-3 h-[18px] w-32" />
          </div>
          <div className="min-w-0 min-[1100px]:col-start-2 min-[1100px]:row-span-2 min-[1100px]:row-start-1">
            <div className="grid h-[54px] grid-cols-2 place-items-center rounded-[8px] border border-[var(--theme-border,#e3e6eb)]">
              <Skeleton className="h-4 w-9" />
              <Skeleton className="h-4 w-9" />
            </div>
            <div className="pt-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-2 h-3.5 w-4/5" />
              <div className="mt-5 space-y-3 rounded-[10px] bg-[var(--theme-raised,#f1f5f9)] p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
              <Skeleton className="mt-5 mb-4 h-[45px] w-full" />
              <ReviewListSkeleton />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
