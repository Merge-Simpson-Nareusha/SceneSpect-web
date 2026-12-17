# SceneSpect 웹 프런트엔드

<img src="./public/SceneSpectIcon.svg" width="47" height="59" alt="SceneSpect 로고" />

SceneSpect는 공개 전 영상과 음성의 심의가 필요한 구간을 팀이 함께 검토하는 플랫폼입니다. AI가 제시한 검토 후보를 재생하고 이슈와 댓글로 의견을 나눌 수 있습니다. 이 저장소는 웹 프런트엔드를 담고 있습니다.

[서비스 바로가기](https://sspect.live/) · [팀 소개](https://sspect.live/about/team)

## 주요 기능

- **계정과 팀** — 이메일 및 소셜 로그인, 프로필과 화면 설정, 팀 생성과 이메일 초대를 지원합니다.
- **프로젝트** — 팀별 프로젝트를 만들고 관리합니다. 대용량 영상은 분할 업로드하며 진행 상태를 확인하고 취소하거나 재시도할 수 있습니다.
- **영상 검토** — 프로젝트에서 영상 버전을 바꾸면 해당 영상과 이슈, 댓글을 볼 수 있습니다. 타임라인과 영상 위 좌표에 이슈를 남기고 댓글로 의견을 나눕니다.
- **AI 분석** — 편집 권한이 있는 사용자가 영상 버전의 분석을 시작합니다. 저장된 검토 후보와 이유를 확인하고 해당 장면으로 이동할 수 있습니다.
- **사용자 안내** — 신규 사용자는 예제 프로젝트로 검토 흐름을 익히고 설정에서 튜토리얼을 다시 열 수 있습니다.

## 기술 스택

### 웹 앱

<img src="./docs/tech-icons/react.svg" width="28" height="28" alt="" /> React 19 &nbsp; <img src="./docs/tech-icons/typescript.svg" width="28" height="28" alt="" /> TypeScript &nbsp; <img src="./docs/tech-icons/reactrouter.svg" width="28" height="28" alt="" /> React Router &nbsp; <img src="./docs/tech-icons/vite.svg" width="28" height="28" alt="" /> Vite &nbsp; <img src="./docs/tech-icons/tailwindcss.svg" width="28" height="28" alt="" /> Tailwind CSS &nbsp; <img src="./docs/tech-icons/axios.svg" width="28" height="28" alt="" /> Axios

### 소개 페이지

<img src="./docs/tech-icons/gsap.svg" width="28" height="28" alt="" /> GSAP &nbsp; <img src="./docs/tech-icons/lenis.svg" width="28" height="28" alt="" /> Lenis &nbsp; <img src="./docs/tech-icons/react.svg" width="28" height="28" alt="" /> React Three Fiber &nbsp; <img src="./docs/tech-icons/threejs.svg" width="28" height="28" alt="" /> Three.js

### 배포

<img src="./docs/tech-icons/nginx.svg" width="28" height="28" alt="" /> Nginx &nbsp; <img src="./docs/tech-icons/docker.svg" width="28" height="28" alt="" /> Docker Compose &nbsp; <img src="./docs/tech-icons/githubactions.svg" width="28" height="28" alt="" /> GitHub Actions

## 로컬 실행

Node.js 22.22 이상인 22 버전 또는 Node.js 24 LTS와 npm을 사용합니다.

```bash
git clone https://github.com/Merge-Simpson-Nareusha/SceneSpect-web.git
cd SceneSpect-web
npm ci
cp .env.example .env.local
npm run dev
```

[localhost:5173](http://localhost:5173/)에서 앱을 엽니다. `.env.local`의 `VITE_API_BASE_URL`을 사용할 백엔드 주소로 설정하세요. Vite는 개발 중 `/api` 요청을 이 주소로 전달합니다. 실제 계정과 프로젝트 기능에는 연결 가능한 백엔드가 필요합니다.

| 환경 변수 | 용도 |
| --- | --- |
| `VITE_API_BASE_URL` | 백엔드의 프로토콜과 호스트입니다. 끝에 `/api`를 붙이지 않습니다. |
| `VITE_MEDIA_BASE_URL` | 미디어 서버 주소와 필요한 경로 접두사입니다. 생략하면 API 주소를 사용합니다. |
| `FUSION_UPLOAD_TIMEOUT_SECONDS` | Docker 빌드 시 AI 분석 시작 요청의 대기 시간입니다. 기본값은 7200초입니다. |

운영 환경에서 Tailscale 주소로 접속하면 웹 Nginx가 같은 출처의 `/api`와 `/media` 요청을 전달합니다. 환경 변수와 프록시 설정은 [배포 안내](DEPLOYMENT.md)를 참고하세요.

## 개발용 미리보기

개발 서버에서 [미리보기 목록](http://localhost:5173/components-preview.html?preview)을 열면 예제 데이터로 화면을 살펴볼 수 있습니다.

- [업로드](http://localhost:5173/components-preview.html?preview=upload)에서 진행률과 재시도 상태를 확인합니다.
- [프로젝트 검토](http://localhost:5173/components-preview.html?preview=work)에서 이슈와 버전 UI를 확인합니다.
- [전체 화면](http://localhost:5173/components-preview.html?preview=pages)과 [오류 화면](http://localhost:5173/components-preview.html?preview=errors)을 살펴봅니다.

## 개발 명령어

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버를 실행합니다. |
| `npm run lint` | ESLint로 코드를 검사합니다. |
| `npm test` | 인증, API 오류, 영상 좌표, 프로젝트 생성 등 관련 테스트를 실행합니다. |
| `npm run format:check` | Prettier 포맷을 검사합니다. |
| `npm run build` | TypeScript를 검사하고 `dist/`에 빌드합니다. |
| `npm run preview` | 빌드 결과를 로컬에서 확인합니다. |

## 파일 구조

```text
src/
├── assets/             # 이미지와 아이콘
├── components/         # 인증, 소개, 팀, 프로젝트, 검토, 튜토리얼 UI
├── dev/                # 개발용 미리보기와 예제 데이터
├── hooks/              # 인증 상태와 AI 분석 등 화면 로직
├── pages/              # 라우트별 화면
├── services/           # API 요청, 업로드, 세션 처리
├── App.tsx             # 라우팅과 앱 구성
└── main.tsx            # React 진입점
public/                 # 정적 파일
tests/                  # 기능별 테스트
docs/                   # 컴포넌트 규칙과 오류 상태 문서
deploy/                 # Nginx 설정
.github/workflows/      # 검사와 배포 워크플로
```

## 개발 및 배포 문서

- [컴포넌트 작성 규칙](docs/component-conventions.md)
- [공통 컴포넌트](docs/common-components.md) · [팀 컴포넌트](docs/team-components.md)
- [오류 화면과 예외 상태](docs/error-states.md)
- [환경 변수와 GitHub Actions 배포 안내](DEPLOYMENT.md)
