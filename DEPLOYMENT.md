# 배포 안내

## 배포 흐름

- `pull_request`로 `main`에 보내는 PR은 GitHub-hosted runner에서 `npm ci`, `npm run lint`, `npm run build`를 실행합니다.
- `main`에 변경 사항이 push되면 `self-hosted, linux, x64` runner가 Docker Compose로 이미지를 빌드하고 컨테이너를 갱신합니다.
- GitHub Actions의 `workflow_dispatch`로 `main`을 선택해 수동 배포할 수 있습니다.
- PR 코드는 홈 서버의 self-hosted runner에서 실행되지 않도록 배포 작업을 `main` push와 `main` 대상 수동 실행에만 제한했습니다.

## GitHub 저장소 변수 설정

GitHub 저장소의 **Settings → Secrets and variables → Actions → Variables**에서 아래 변수를 추가하세요.

| 변수 | 필수 | 값 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | 필수 | 백엔드의 브라우저 접근 가능 origin. 예: `https://api.example.com` |
| `VITE_MEDIA_BASE_URL` | 필수 | 미디어 origin과 기존 경로 접두사. 예: `https://media.example.com/<path-prefix>` |
| `SCENESPECT_WEB_PORT` | 선택 | 홈 서버에서 웹 컨테이너에 연결할 포트. 생략하면 `8081` |

`FUSION_UPLOAD_TIMEOUT_SECONDS`는 AI 분석 시작 요청의 대기 시간입니다. 기본값은 7200초(2시간)입니다. GitHub Actions 저장소 변수나 로컬 Compose의 `.env`에 백엔드와 같은 초 단위 정수(1~2147483)를 설정하세요. 브라우저 제한과 Tailscale nginx의 분석 시작 경로에 함께 적용하려면 웹 이미지를 다시 빌드하고 배포해야 합니다. 별도 외부 프록시의 제한은 독립적입니다.

`VITE_API_BASE_URL`에는 프로토콜과 호스트만 입력하고 끝의 `/api` 또는 `/swagger-ui`는 넣지 마세요. 프론트 코드가 주소 뒤에 `/api`를 붙입니다. 이 값은 빌드된 JavaScript에 포함되어 브라우저에 공개되므로 비밀값을 넣지 마세요. API 주소가 `https://sspect.jylabs.dev`라면 그 origin을 변수 값으로 사용하세요.

`VITE_MEDIA_BASE_URL`에는 브라우저에서 접근할 미디어 서버의 origin과 필요한 경로 접두사를 입력하세요. 끝에 `/media`는 넣지 않습니다. 업로드·프로젝트 API가 `/media/...` 경로나 접두사 없는 미디어 URL을 반환해도 프론트가 이 기본 주소 아래로 결합하며, 서명 쿼리 문자열은 보존합니다. 이 값도 빌드된 JavaScript에 포함되어 브라우저에 공개됩니다.

## 홈 서버 준비

1. 저장소의 GitHub Actions self-hosted runner를 홈 서버에서 온라인 상태로 유지합니다. 기본 runner labels인 `self-hosted`, `linux`, `x64`가 필요합니다.
2. runner가 실행되는 Linux 계정에서 Docker 데몬을 사용할 수 있고 Docker Compose v2가 설치되어 있어야 합니다.
3. `VITE_API_BASE_URL` 저장소 변수를 등록한 후 `main`에 배포를 실행합니다.

## 역방향 프록시

Nginx Proxy Manager 등에서 웹 도메인의 upstream을 홈 서버 LAN 주소와 `SCENESPECT_WEB_PORT`(기본 `8081`)로 지정하세요. 외부에서는 프록시를 통해 HTTPS로 접속하고, 컨테이너 포트는 인터넷에 직접 공개하지 않는 구성을 권장합니다.

프론트와 API가 서로 다른 origin을 사용하면 백엔드 CORS에서 프론트 도메인을 허용해야 합니다. 이 앱은 쿠키를 포함해 요청하므로 credentials 허용과 정확한 프론트 origin 설정이 필요합니다. 프론트 도메인과 같은 origin으로 API를 제공하려면 프록시에서 `/api` 요청을 백엔드로 전달해야 합니다.

## 수동 배포와 상태 확인

홈 서버에서 직접 배포할 때 저장소 디렉터리에서 실행합니다.

```bash
export VITE_API_BASE_URL="https://api.example.com"
export VITE_MEDIA_BASE_URL="https://media.example.com/<path-prefix>"
export SCENESPECT_WEB_PORT="8081"
docker compose -f compose.yaml up -d --build --wait
```

상태와 로그를 확인합니다.

```bash
docker compose -f compose.yaml ps
docker compose -f compose.yaml logs -f web
```

헬스 확인 주소는 `http://<홈 서버 LAN 주소>:8081/health`입니다. 포트를 변경했다면 주소의 `8081`도 변경하세요.
