import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

// PostgreSQL 연결 설정
// Render.com은 DATABASE_URL 환경 변수를 제공할 수 있음
let poolConfig;

if (process.env.DATABASE_URL) {
  // DATABASE_URL이 있으면 사용 (Render.com 등)
  poolConfig = {
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  };
} else {
  // 개별 환경 변수 사용 (로컬 개발 등)
  poolConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'order_app',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  };
}

// 연결 풀 설정 추가
poolConfig = {
  ...poolConfig,
  max: 20, // 최대 연결 수
  idleTimeoutMillis: 30000, // 유휴 연결 타임아웃 (30초)
  connectionTimeoutMillis: 2000, // 연결 타임아웃 (2초)
};

// PostgreSQL 연결 풀 생성
const pool = new Pool(poolConfig);

// 연결 풀 이벤트 리스너
pool.on('connect', () => {
  console.log('데이터베이스에 연결되었습니다.');
});

pool.on('error', (err) => {
  console.error('예상치 못한 데이터베이스 오류:', err);
  process.exit(-1);
});

// 데이터베이스 연결 테스트 함수
export const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('데이터베이스 연결 테스트 성공:', result.rows[0].now);
    client.release();
    return true;
  } catch (error) {
    console.error('데이터베이스 연결 테스트 실패:', error.message);
    return false;
  }
};

// 연결 풀 종료 함수
export const closePool = async () => {
  try {
    await pool.end();
    console.log('데이터베이스 연결 풀이 종료되었습니다.');
  } catch (error) {
    console.error('데이터베이스 연결 풀 종료 중 오류:', error);
  }
};

// 쿼리 실행 헬퍼 함수
export const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('쿼리 실행:', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('쿼리 실행 오류:', error);
    throw error;
  }
};

// 트랜잭션 헬퍼 함수
export const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export default pool;

