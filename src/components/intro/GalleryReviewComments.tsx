import type { Ref } from 'react'
import './GalleryReviewComments.css'

const REVIEW_COMMENTS = [
  { name: '김서윤', avatar: '서', seconds: 2.4, text: '신체 접촉이 시작됩니다.' },
  { name: '이도현', avatar: '도', seconds: 3.8, text: '반복 동작을 확인해 주세요.' },
  { name: '박지민', avatar: '지', seconds: 5.3, text: '이 프레임까지 검토해요.' },
]

export default function GalleryReviewComments({
  duration,
  ref,
}: {
  duration: number
  ref: Ref<HTMLDivElement>
}) {
  return (
    <div ref={ref} className="intro-review">
      <div className="intro-review__rail" data-review-rail aria-hidden="true">
        {REVIEW_COMMENTS.map(({ seconds }, index) => (
          <span
            key={seconds}
            className="intro-review__marker intro-review__tag"
            style={{ insetInlineStart: `${seconds / duration * 100}%` }}
            data-review-marker
          >
            {index + 1}
          </span>
        ))}
      </div>
      <ol className="intro-review__list" aria-label="팀원 코멘트 예시">
        {REVIEW_COMMENTS.map(({ name, avatar, seconds, text }, index) => (
          <li key={seconds} className="intro-review__comment" data-review-comment>
            <div className="intro-review__author">
              <span className="intro-review__avatar" aria-hidden="true">{avatar}</span>
              <strong>{name}</strong>
              <time dateTime={`PT${seconds}S`}>00:{seconds.toFixed(1).padStart(4, '0')}</time>
              <span className="intro-review__tag" aria-label={`마커 ${index + 1}`}>{index + 1}</span>
            </div>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
