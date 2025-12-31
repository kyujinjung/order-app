# Render.com 배포 가이드

이 문서는 커피 주문 앱을 Render.com에 배포하는 방법을 설명합니다.

## 빠른 배포 (Blueprint 사용)

Render.com Blueprint을 사용하면 자동으로 모든 서비스를 생성할 수 있습니다.

1. GitHub에 코드 푸시
2. Render.com 대시보드에서 **New +** → **Blueprint** 선택
3. 저장소 연결 및 `render.yaml` 파일 선택
4. **Apply** 클릭하여 모든 서비스 자동 생성

> **주의**: Blueprint 사용 후 프런트엔드의 `VITE_API_BASE_URL` 환경 변수를 백엔드 실제 URL로 업데이트해야 합니다.

## 수동 배포 순서

### 1단계: PostgreSQL 데이터베이스 생성

1. Render.com 대시보드에 로그인
2. **New +** 버튼 클릭 → **PostgreSQL** 선택
3. 데이터베이스 설정:
   - **Name**: `order-app-db` (원하는 이름)
   - **Database**: `order_app` (또는 원하는 이름)
   - **User**: 자동 생성됨
   - **Region**: 가장 가까운 리전 선택
   - **PostgreSQL Version**: 최신 버전 선택
   - **Plan**: Free tier 선택 (또는 유료 플랜)
4. **Create Database** 클릭
5. 데이터베이스가 생성되면 **Connections** 탭에서 다음 정보 확인:
   - **Hostname**
   - **Port**
   - **Database**
   - **Username**
   - **Password** (Internal Database URL에 포함됨)

### 2단계: 백엔드 서버 배포

1. Render.com 대시보드에서 **New +** 버튼 클릭 → **Web Service** 선택
2. GitHub 저장소 연결:
   - 저장소를 GitHub에 푸시했는지 확인
   - Render.com에서 GitHub 계정 연결
   - 저장소 선택
3. 서비스 설정:
   - **Name**: `order-app-server` (원하는 이름)
   - **Region**: 데이터베이스와 같은 리전 선택
   - **Branch**: `main` (또는 배포할 브랜치)
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. 환경 변수 설정 (Environment Variables):
   **방법 1: DATABASE_URL 사용 (권장)**
   ```
   NODE_ENV=production
   PORT=10000
   DATABASE_URL=<Internal Database URL>
   ```
   > **참고**: Render.com의 Internal Database URL을 사용하면 자동으로 연결 정보가 설정됩니다. 데이터베이스의 **Connections** 탭에서 확인할 수 있습니다.

   **방법 2: 개별 환경 변수 사용**
   ```
   NODE_ENV=production
   PORT=10000
   DB_HOST=<데이터베이스 호스트명>
   DB_PORT=5432
   DB_NAME=<데이터베이스 이름>
   DB_USER=<데이터베이스 사용자명>
   DB_PASSWORD=<데이터베이스 비밀번호>
   ```
5. **Create Web Service** 클릭
6. 배포가 완료되면 서비스 URL 확인 (예: `https://order-app-server.onrender.com`)

### 3단계: 데이터베이스 초기화

백엔드 서버가 배포된 후, 데이터베이스를 초기화해야 합니다.

**방법 1: Render.com Shell 사용 (권장)**

1. 백엔드 서비스의 **Shell** 탭으로 이동
2. 다음 명령어 실행:
   ```bash
   cd server
   npm run init-db
   ```

**방법 2: 로컬에서 실행**

1. 로컬에서 `.env` 파일 생성:
   ```env
   DB_HOST=<Render 데이터베이스 호스트명>
   DB_PORT=5432
   DB_NAME=<데이터베이스 이름>
   DB_USER=<데이터베이스 사용자명>
   DB_PASSWORD=<데이터베이스 비밀번호>
   ```
2. 다음 명령어 실행:
   ```bash
   cd server
   npm run init-db
   ```

### 4단계: 프런트엔드 배포

1. Render.com 대시보드에서 **New +** 버튼 클릭 → **Static Site** 선택
2. GitHub 저장소 연결:
   - 같은 저장소 선택
3. 사이트 설정:
   - **Name**: `order-app-ui` (원하는 이름)
   - **Branch**: `main` (또는 배포할 브랜치)
   - **Root Directory**: `ui`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. 환경 변수 설정 (Environment Variables):
   ```
   VITE_API_BASE_URL=https://order-app-server.onrender.com/api
   ```
   > **중요**: 백엔드 서비스 URL을 정확히 입력하세요. `https://`로 시작해야 합니다.
5. **Create Static Site** 클릭
6. 배포가 완료되면 사이트 URL 확인 (예: `https://order-app-ui.onrender.com`)

## 배포 후 확인 사항

1. **백엔드 서버 확인**:
   - 브라우저에서 `https://order-app-server.onrender.com` 접속
   - JSON 응답이 표시되어야 함

2. **프런트엔드 확인**:
   - 브라우저에서 프런트엔드 URL 접속
   - 메뉴 목록이 표시되는지 확인
   - 주문 기능이 정상 작동하는지 확인

3. **데이터베이스 확인**:
   - 백엔드 로그에서 데이터베이스 연결 성공 메시지 확인
   - API 엔드포인트 테스트 (`/api/menus`, `/api/orders`)

## 문제 해결

### 백엔드 서버가 시작되지 않는 경우

- 환경 변수가 올바르게 설정되었는지 확인
- 로그에서 에러 메시지 확인
- 데이터베이스 연결 정보 확인

### 프런트엔드에서 API 호출 실패

- `VITE_API_BASE_URL` 환경 변수가 올바르게 설정되었는지 확인
- 백엔드 서버 URL이 정확한지 확인 (https:// 포함)
- CORS 설정 확인 (백엔드에서 이미 설정되어 있음)

### 데이터베이스 연결 실패

- 데이터베이스가 같은 리전에 있는지 확인
- Internal Database URL 사용 권장
- 방화벽 설정 확인 (Render.com은 자동으로 처리)

## 참고 사항

- Render.com의 Free tier는 서비스가 15분간 비활성 상태일 때 자동으로 sleep 모드로 전환됩니다.
- 첫 요청 시 깨어나는 데 약 30초 정도 걸릴 수 있습니다.
- 프로덕션 환경에서는 유료 플랜 사용을 권장합니다.

