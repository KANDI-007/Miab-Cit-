import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

async function main() {
  const email = process.argv[2] || 'admin@ucao.uut';
  const password = process.argv[3] || 'AdminMacite2026!';
  const firstName = process.argv[4] || 'Admin';
  const lastName = process.argv[5] || 'UCAO';

  const hash = await bcrypt.hash(password, 10);
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'macite_db',
  });
  await conn.execute(
    'INSERT INTO users (email, password_hash, role, first_name, last_name) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)',
    [email, hash, 'super_admin', firstName, lastName]
  );
  console.log('Admin créé ou mis à jour:', email);
  await conn.end();
}

main().catch((err) => { console.error(err); process.exit(1); });
