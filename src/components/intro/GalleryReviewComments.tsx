import type { CSSProperties, Ref } from 'react'
import AIReviewCard from '../project-work/AIReviewCard'
import ReviewTutorialPlayer, { type ReviewTutorialStage } from './ReviewTutorialPlayer'
import './GalleryReviewComments.css'

const REVIEW_DIALOGUE = [
  '이 장면은 조금 과하지 않아?',
  '이 부분만 짧게 편집하면 괜찮을 것 같아.',
  '그럼 여기서 컷을 전환하자.',
]

const WORKSPACE_COMMENTS = [
  { seconds: 2, text: '이 장면의 표현 수위를 다시 확인해 주세요.' },
  { seconds: 4, text: '반복 동작이 나오는 부분만 짧게 편집하면 좋겠어요.' },
  { seconds: 5, text: '이 시점에서 다음 장면으로 컷을 전환해 주세요.' },
]

const WORKSPACE_DURATION = 6
const TIMELINE_PREVIEW_SECONDS = WORKSPACE_COMMENTS[0].seconds
const AI_REVIEW_SECONDS = 3
const timelinePosition = (seconds: number) => `${seconds / WORKSPACE_DURATION * 100}%`

export default function GalleryReviewComments({
  ref,
  tutorialStage,
  sceneMediaRequested,
}: {
  ref: Ref<HTMLDivElement>
  tutorialStage: ReviewTutorialStage
  sceneMediaRequested: boolean
}) {
  return (
    <div ref={ref} className="intro-review">
      <div className="intro-review__layout">
        <ol className="intro-review__list" aria-label="팀원 대화 예시">
          {REVIEW_DIALOGUE.map((text) => (
            <li
              key={text}
              className={`intro-review__comment${text === REVIEW_DIALOGUE[0] ? ' intro-review__comment--left' : ' intro-review__comment--right'}`}
              data-review-comment
            >
              {text}
            </li>
          ))}
        </ol>
      </div>
      <div className="intro-review__emphasis" data-review-emphasis>
        <div className="intro-review__comment intro-review__comment--right intro-review__emphasis-bubble">
          근데 이거 나중에 어떻게 기억해?
        </div>
        <div className="intro-review__comment intro-review__comment--right intro-review__emphasis-bubble">
          영상 다시 열면 이 장면이 몇 초였는지 또 찾아야 하잖아.
        </div>
      </div>
      <h2 className="intro-review__tagline" data-review-tagline>
        <span data-review-tagline-line>말로 끝나던 의견,</span>
        <span data-review-tagline-line>장면 위에 남다.</span>
      </h2>
      <div className="intro-review__workspace" data-review-workspace>
        <div className="intro-review__workspace-backdrop" data-timeline-backdrop aria-hidden="true" />
        <div className="intro-review__workspace-layout">
          <div className="intro-review__workspace-player">
            <div className="intro-review__workspace-preview" data-workspace-player-preview>
              <div className="intro-review__workspace-studio" data-workspace-studio>
                <ReviewTutorialPlayer stage={tutorialStage} loadPreview={sceneMediaRequested} />
              </div>
            </div>
            <div
              className="intro-review__workspace-timeline"
              data-workspace-player-timeline
              style={{ '--intro-timeline-preview-position': timelinePosition(TIMELINE_PREVIEW_SECONDS) } as CSSProperties}
            >
              {WORKSPACE_COMMENTS.map(({ seconds }) => (
                <span
                  key={seconds}
                  className="intro-review__timeline-marker"
                  style={{ insetInlineStart: timelinePosition(seconds) }}
                  data-timeline-preview-marker={seconds === TIMELINE_PREVIEW_SECONDS ? '' : undefined}
                  aria-hidden="true"
                />
              ))}
              <span
                className="intro-review__timeline-marker intro-review__timeline-marker--ai"
                style={{ insetInlineStart: timelinePosition(AI_REVIEW_SECONDS) }}
                data-ai-timeline-marker
                aria-hidden="true"
              />
              <div className="intro-review__timeline-preview" data-timeline-preview>
                <p className="intro-review__timeline-preview-content">
                  정확한 시간에 맞는 이슈를 작성하세요
                </p>
              </div>
              <svg className="intro-review__timeline-cursor" data-timeline-cursor viewBox="0 0 24 32" aria-hidden="true">
                <path d="M2 2 21 20l-8 1 4.5 9-4.5 1.5-4.5-9L2 29Z" />
              </svg>
            </div>
          </div>
          <section className="intro-review__workspace-panel" data-workspace-panel aria-labelledby="intro-review-workspace-title">
            <h2 id="intro-review-workspace-title">검토할 구간</h2>
            <div className="intro-review__workspace-ai" data-workspace-ai>
              <div>
                <AIReviewCard
                  timecode={`00:0${AI_REVIEW_SECONDS}`}
                  message="설정한 심의 기준에 따라 AI가 영상을 분석하고, 검토가 필요한 구간을 타임라인에 표시합니다."
                />
              </div>
            </div>
            <ol className="intro-review__workspace-comments" aria-label="장면별 댓글">
              {WORKSPACE_COMMENTS.map(({ seconds, text }) => (
                <li key={seconds} data-workspace-comment>
                  <time dateTime={`PT${seconds}S`}>00:0{seconds}</time>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}
