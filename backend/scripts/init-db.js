import 'dotenv/config';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  };
  let conn;
  try {
    conn = await mysql.createConnection(config);
    const dbName = process.env.DB_NAME || 'macite_db';
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.query(`USE \`${dbName}\``);
    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    const statements = sql.split(';').filter((s) => s.trim());
    for (const st of statements) {
      if (st.trim()) await conn.query(st);
    }
    console.log('Base de données initialisée avec succès.');
  } catch (err) {
    console.error('Erreur init DB:', err.message);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

main();
