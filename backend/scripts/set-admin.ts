import "dotenv/config";
import { Pool } from "pg";
import { hash } from "bcryptjs";
import { assertAdminPassword } from "../src/config/secrets";

async function main() {
  const login = process.env.ADMIN_LOGIN?.trim(),
    password = process.env.ADMIN_PASSWORD;
  if (!login || !password)
    throw new Error("Set ADMIN_LOGIN and ADMIN_PASSWORD");
  assertAdminPassword(password);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(
      "INSERT INTO admins(login,password_hash) VALUES($1,$2) ON CONFLICT(login) DO UPDATE SET password_hash=EXCLUDED.password_hash",
      [login, await hash(password, 12)],
    );
    console.log("Administrator saved");
  } finally {
    await pool.end();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
