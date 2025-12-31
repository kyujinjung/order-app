# Render.com 배포 요약

## 배포 순서 (3단계)

### 1️⃣ 데이터베이스 생성
- Render.com → **New +** → **PostgreSQL**
- 데이터베이스 정보 확인 (Connections 탭)

### 2️⃣ 백엔드 배포
- Render.com → **New +** → **Web Service**
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- 환경 변수:
  - `NODE_ENV=production`
  - `PORT=10000`
  - `DATABASE_URL=<Internal Database URL>` (권장)
- 배포 후 Shell에서 데이터베이스 초기화: `npm run init-db`

### 3️⃣ 프런트엔드 배포
- Render.com → **New +** → **Static Site**
- Root Directory: `ui`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- 환경 변수:
  - `VITE_API_BASE_URL=https://<백엔드-서비스-URL>/api`

## 자동 배포 (Blueprint)

프로젝트 루트의 `render.yaml` 파일을 사용하면 한 번에 모든 서비스를 생성할 수 있습니다.

1. GitHub에 코드 푸시
2. Render.com → **New +** → **Blueprint**
3. 저장소 선택 및 적용

> **중요**: Blueprint 사용 후 프런트엔드 환경 변수를 백엔드 실제 URL로 업데이트해야 합니다.

## 상세 가이드

자세한 내용은 [DEPLOYMENT.md](./DEPLOYMENT.md)를 참고하세요.

