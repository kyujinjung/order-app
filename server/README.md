# 커피 주문 앱 백엔드 서버

Express.js를 사용한 커피 주문 앱의 백엔드 서버입니다.

## 기술 스택

- **Node.js**: JavaScript 런타임
- **Express.js**: 웹 프레임워크
- **PostgreSQL**: 데이터베이스 (추후 구현)

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.example` 파일을 참고하여 `.env` 파일을 생성하고 필요한 환경 변수를 설정하세요.

```bash
cp .env.example .env
```

### 3. 개발 서버 실행

```bash
npm run dev
```

개발 모드에서는 `nodemon`이 사용되어 파일 변경 시 자동으로 서버가 재시작됩니다.

### 4. 프로덕션 서버 실행

```bash
npm start
```

## 프로젝트 구조

```
server/
├── server.js          # 메인 서버 파일
├── package.json        # 프로젝트 설정 및 의존성
├── .env.example        # 환경 변수 예시 파일
├── .gitignore         # Git 무시 파일 목록
└── README.md          # 프로젝트 설명서
```

## API 엔드포인트

API 엔드포인트는 추후 구현 예정입니다.

- `GET /api/menus` - 메뉴 목록 조회
- `POST /api/orders` - 주문 생성
- `GET /api/orders` - 주문 목록 조회
- `GET /api/orders/:orderId` - 주문 상세 조회
- `PATCH /api/orders/:orderId/status` - 주문 상태 변경
- `GET /api/menus/stock` - 재고 조회
- `PATCH /api/menus/:menuId/stock` - 재고 조정
- `GET /api/orders/statistics` - 주문 통계 조회

## 개발 가이드

자세한 API 설계 및 데이터 모델은 `docs/PRD.md` 파일을 참고하세요.

