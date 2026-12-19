import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { getDb } from '../db/adapter.js';
import { runMigrations, seedInitialData } from '../db/init.js';
import { hashPassword } from '../utils/crypto.js';
import { cleanText } from '../utils/sanitize.js';

async function main() {
  const db = getDb();
  await runMigrations(db);
  await seedInitialData(db);

  const rl = readline.createInterface({ input, output });
  try {
    console.log('\n=== NEURAL NEXUS ADMINISTRATOR SETUP / RECOVERY ===\n');
    const usernameInput = await rl.question('Admin Username (default: manoj_admin): ');
    const username = cleanText(usernameInput || 'manoj_admin', 60);

    const emailInput = await rl.question('Admin Email (default: manocr39@gmail.com): ');
    const email = cleanText(emailInput || 'manocr39@gmail.com', 255).toLowerCase();

    const password = await rl.question('Admin Password (min 8 characters): ');
    if (password.length < 8) {
      console.error('Error: Password must be at least 8 characters.');
      process.exitCode = 1;
      return;
    }

    const passwordHash = await hashPassword(password);
    const existing = await db.queryOne<{ id: number }>(
      'SELECT id FROM users WHERE LOWER(username) = $1 OR LOWER(email) = $2',
      [username.toLowerCase(), email]
    );

    if (existing) {
      await db.execute(
        'UPDATE users SET username=$1, email=$2, password_hash=$3, updated_at=$4 WHERE id=$5',
        [username, email, passwordHash, new Date().toISOString(), existing.id]
      );
      console.log(`\nUpdated existing administrator account "${username}" (${email}).`);
    } else {
      await db.execute(
        "INSERT INTO users (username, email, password_hash, role) VALUES ($1,$2,$3,'admin')",
        [username, email, passwordHash]
      );
      console.log(`\nCreated administrator account "${username}" (${email}).`);
    }
  } finally {
    rl.close();
    await db.close();
  }
}

main().catch((err) => {
  console.error('Admin setup failed:', err);
  process.exit(1);
});
