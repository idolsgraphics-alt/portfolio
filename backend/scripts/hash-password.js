import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';

async function main() {
  let password = process.argv[2];

  if (!password) {
    const rl = readline.createInterface({ input, output });
    try {
      password = await rl.question('Enter new admin password: ');
    } finally {
      rl.close();
    }
  }

  if (!password || password.trim().length < 8) {
    console.error('Password must be at least 8 characters long.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  console.log('\nAdd this line to backend/.env:\n');
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
}

main().catch((err) => {
  console.error('Failed to hash password:', err.message);
  process.exit(1);
});
