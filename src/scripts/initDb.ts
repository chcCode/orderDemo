import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function main(): Promise<void> {
  const sqlPath = path.join(__dirname, '..', '..', 'sql', 'init.sql');
  if (!fs.existsSync(sqlPath)) {
    throw new Error(`找不到 SQL 文件：${sqlPath}`);
  }
  const sql = fs.readFileSync(sqlPath, 'utf-8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  console.log('[initDb] 连接成功，开始执行 init.sql ...');
  await connection.query(sql);
  console.log('[initDb] 数据库初始化完成');
  await connection.end();
}

main().catch((err) => {
  console.error('[initDb] 失败：', err);
  process.exit(1);
});
