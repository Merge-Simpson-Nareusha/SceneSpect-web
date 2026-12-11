# SceneSpect (신스팩트)

<img src="./public/SceneSpectIcon.svg" width="47" height="59" alt="" />

SceneSpect는 공개 전 영상과 음성의 심의가 필요한 구간을 팀이 함께 검토하는 플랫폼입니다. 사용자가 정한 심의 기준에 따라 AI가 검토 후보를 제시하고, 담당자가 해당 장면을 재생해 확인하는 흐름을 목표로 합니다. 이 저장소는 SceneSpect의 웹 프런트엔드를 담고 있습니다.

[서비스 바로가기](https://sspect.live/) · [팀 소개](https://sspect.live/about/team)

## 주요 기능

- **팀과 프로젝트 관리** — 팀원을 이메일로 초대하고 팀별 영상 프로젝트를 생성·관리합니다.
- **영상 버전 관리** — 영상을 업로드하고 수정본을 새 버전으로 등록해 이전 버전을 확인합니다.
- **타임라인 검토** — 영상의 재생 시점에 이슈를 남기고, 이슈를 선택해 해당 장면으로 이동하거나 댓글로 의견을 주고받습니다.

검토 화면에서 편집 권한이 있는 사용자는 영상 버전의 AI 분석을 시작하고, 팀원은 저장된 검토 후보를 확인해 해당 장면으로 이동할 수 있습니다. 분석 실행에는 운영 Fusion 백엔드의 `analysis-jobs` API가 필요합니다.

## 기술 스택

### 웹 앱

![React Router](https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=20232A)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=axios&logoColor=white)

### 소개 페이지

![Lenis](https://raw.githubusercontent.com/injisung0818-spec/injisung0818-spec/01662475aef3ff1b4f1b88798e12b1ae0386c51e/assets/lenis-badge-v3.svg)
![GSAP](https://raw.githubusercontent.com/injisung0818-spec/injisung0818-spec/01662475aef3ff1b4f1b88798e12b1ae0386c51e/assets/gsap-badge-v4.svg)
![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)

### 배포

![Nginx](https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker_Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

## 로컬 실행

Node.js 22.22.0 이상인 22 버전 또는 Node.js 24 LTS와 npm을 사용합니다.

```bash
git clone https://github.com/Merge-Simpson-Nareusha/SceneSpect-web.git
cd SceneSpect-web
npm ci
cp .env.example .env.local
npm run dev
```

개발 서버는 기본적으로 [localhost:5173](http://localhost:5173/)에서 실행됩니다. 개발 중 `/api` 요청은 Vite가 `VITE_API_BASE_URL`에 설정한 백엔드로 전달합니다.

| 환경 변수             | 용도                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`   | 백엔드 주소의 프로토콜과 호스트입니다. 앱이 `/api`를 붙이며, 예제 값은 [`.env.example`](.env.example)에 있습니다. |
| `VITE_MEDIA_BASE_URL` | 미디어 서버 주소와 필요한 경로 접두사입니다. 생략하면 `VITE_API_BASE_URL`을 사용합니다.                           |

### 개발용 미리보기

- [컴포넌트 미리보기 목록](http://localhost:5173/components-preview.html?preview)에서 공통 UI, 팀·프로젝트 컴포넌트, 전체 화면을 찾을 수 있습니다. [프로젝트 업로드](http://localhost:5173/components-preview.html?preview=upload)에서 진행률과 취소·재시도 상태를 체험할 수 있습니다.
- [전체 화면 미리보기](http://localhost:5173/components-preview.html?preview=pages)에서 예제 데이터로 화면을 확인할 수 있습니다.
- [프로젝트 검토 컴포넌트](http://localhost:5173/components-preview.html?preview=work)와 [오류 화면](http://localhost:5173/components-preview.html?preview=errors)을 따로 확인할 수 있습니다.
- [좌표 이슈 미리보기](http://localhost:5173/components-preview.html?preview=pages#/projects/work?project=intro)에서 `오프닝 자막` 이슈를 선택하면 영상 위 마커를 확인할 수 있습니다. [로컬 영상 검토](http://localhost:5173/projects/work)에서는 직접 연 영상에 마커를 추가할 수 있습니다. 작성한 좌표 이슈는 현재 화면에서만 유지됩니다.
- 서버 프로젝트에서는 좌표 이슈를 영상 버전과 재생 시점에 연결해 저장합니다. 영상 버전별 이슈 API는 실제 영상 영역 기준의 0~1 상대 좌표를 `position`으로 받습니다.

### 개발 명령어

| 명령어                 | 설명                                                   |
| ---------------------- | ------------------------------------------------------ |
| `npm run lint`         | ESLint로 코드를 검사합니다.                            |
| `npm test`             | API 오류 처리와 영상 좌표 테스트를 실행합니다.          |
| `npm run format:check` | Prettier 포맷을 검사합니다.                            |
| `npm run build`        | TypeScript 검사 후 배포용 파일을 `dist/`에 생성합니다. |
| `npm run preview`      | 프로덕션 빌드를 로컬에서 확인합니다.                   |

## 파일 구조

```text
SceneSpect-web/
├── src/
│   ├── assets/               # 로고, 아이콘, 이미지, 소개 영상
│   ├── components/           # 공통 UI와 기능별 컴포넌트
│   │   ├── auth/             # 로그인, 회원가입 UI
│   │   ├── common/           # 버튼, 링크 등 공통 UI
│   │   ├── feedback/         # 오류 메시지와 로딩 UI
│   │   ├── intro/            # 서비스 소개 화면 컴포넌트
│   │   ├── layout/           # 헤더와 테마 설정
│   │   ├── media/            # 공통 영상 재생 컨트롤
│   │   ├── project/          # 프로젝트 카드와 생성 UI
│   │   ├── project-settings/ # 프로젝트 설정 UI
│   │   ├── project-work/     # 영상 플레이어, 이슈, 댓글, 버전 UI
│   │   ├── settings/         # 프로필 편집과 개인 설정 UI
│   │   └── team/             # 팀 관리와 초대 UI
│   ├── dev/                  # 개발용 미리보기와 예제 데이터
│   ├── hooks/                # 내비게이션의 인증 상태 처리
│   ├── pages/                # 소개, 인증, 팀·프로젝트 관리, 영상 검토 화면
│   ├── services/             # 인증·팀·프로젝트·미디어 API 연동
│   ├── App.tsx               # 페이지 라우팅
│   ├── index.css             # 전역 스타일
│   └── main.tsx              # React 진입점
├── public/                   # 폰트, 튜토리얼 영상, 3D 모델 등 정적 파일
├── tests/                    # API 오류 처리 테스트
├── docs/                     # 컴포넌트 규칙과 오류 상태 문서
├── deploy/                   # Nginx 배포 설정
├── .github/
│   └── workflows/            # GitHub Actions 검사 및 배포 작업
├── .env.example              # 환경 변수 예시
├── components-preview.html   # 개발용 컴포넌트 미리보기 진입점
├── compose.yaml              # Docker Compose 설정
├── Dockerfile                # 컨테이너 이미지 빌드 설정
├── index.html                # 웹 앱 HTML 진입점
├── package.json              # 의존성 및 npm 명령어
└── vite.config.ts            # Vite 및 개발 API 프록시 설정
```

## 개발 및 배포 문서

- [컴포넌트 작성 규칙](docs/component-conventions.md)
- [오류 화면과 예외 상태](docs/error-states.md)
- [환경 변수와 GitHub Actions 배포 안내](DEPLOYMENT.md)
