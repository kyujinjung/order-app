import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { query } from '../db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// SQL 파일 읽기
const readSQLFile = (filename) => {
  const filePath = join(__dirname, filename);
  return readFileSync(filePath, 'utf8');
};

// 데이터베이스 초기화
const initDatabase = async () => {
  try {
    console.log('데이터베이스 초기화를 시작합니다...');

    // 스키마 생성
    console.log('스키마를 생성하는 중...');
    const schemaSQL = readSQLFile('schema.sql');
    await query(schemaSQL);
    console.log('✓ 스키마 생성 완료');

    // 시드 데이터 삽입
    console.log('시드 데이터를 삽입하는 중...');
    const seedSQL = readSQLFile('seed.sql');
    await query(seedSQL);
    console.log('✓ 시드 데이터 삽입 완료');

    console.log('데이터베이스 초기화가 완료되었습니다!');
    process.exit(0);
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    process.exit(1);
  }
};

initDatabase();

