/**
 * Reset an admin console password from the terminal (for a forgotten or lost
 * temporary password). Run it yourself, on the machine that holds the database:
 *
 *   npm run admin:reset-password
 *
 * It lists the admin accounts, asks which one to reset (Enter = the Owner), and
 * asks for the new password twice with typing hidden. The password never goes on
 * the command line or into a file. If there is no Owner account yet, it creates
 * one. The account is re-activated and won't be asked to change password again.
 */
const readline = require('readline');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const DEFAULT_OWNER_EMAIL = (process.env.SEED_ADMIN_EMAIL || 'dhigaafashions@gmail.com').toLowerCase();

// Same rules as src/lib/passwordPolicy.ts.
function passwordProblem(value) {
  if (!value) return 'Password is required';
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (Buffer.byteLength(value, 'utf8') > 72) return 'Password is too long (max 72 characters)';
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return 'Password must include at least one letter and one number';
  return null;
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = [];
const waiters = [];
rl.on('line', (line) => (waiters.length ? waiters.shift()(line) : lines.push(line)));
rl.on('close', () => waiters.splice(0).forEach((w) => w(null)));
let muted = false;
if (process.stdin.isTTY) {
  const write = rl._writeToOutput.bind(rl);
  rl._writeToOutput = (text) => (muted && !/[\r\n]/.test(text) ? write('*') : write(text));
}

function ask(question, hidden = false) {
  process.stdout.write(question);
  muted = hidden;
  return new Promise((resolve) => {
    const done = (line) => {
      muted = false;
      if (hidden && process.stdin.isTTY) process.stdout.write('\n');
      if (line === null) {
        console.error('\nNo input; nothing changed.');
        process.exit(1);
      }
      resolve(line.trim());
    };
    lines.length ? done(lines.shift()) : waiters.push(done);
  });
}

async function main() {
  const admins = await prisma.adminUser.findMany({ orderBy: [{ role: 'asc' }, { createdAt: 'asc' }] });
  const owner = admins.find((a) => a.role === 'OWNER');

  if (admins.length) {
    console.log('\nAdmin accounts:');
    admins.forEach((a) => console.log(`  - ${a.email}  (${a.role === 'OWNER' ? 'Owner' : 'Staff'}${a.isActive ? '' : ', disabled'})`));
  } else {
    console.log('\nThere are no admin accounts yet. This will create the Owner account.');
  }

  const fallback = owner ? owner.email : DEFAULT_OWNER_EMAIL;
  const email = ((await ask(`\nEmail to reset [${fallback}]: `)) || fallback).toLowerCase();
  const target = admins.find((a) => a.email === email);
  if (!target && owner) {
    console.error(`No admin account with email ${email}. Nothing changed.`);
    process.exit(1);
  }

  let password;
  for (;;) {
    password = await ask('New password (min 8 characters, a letter and a number): ', true);
    const problem = passwordProblem(password);
    if (problem) { console.log(`  ${problem}. Try again.`); continue; }
    const again = await ask('Type it again: ', true);
    if (again !== password) { console.log('  The two passwords did not match. Try again.'); continue; }
    break;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  if (target) {
    await prisma.adminUser.update({
      where: { id: target.id },
      data: { passwordHash, isActive: true, mustChangePassword: false },
    });
    console.log(`\nDone. Password reset for ${target.email}.`);
  } else {
    await prisma.adminUser.create({
      data: { email, name: 'Store Owner', passwordHash, role: 'OWNER', isActive: true, mustChangePassword: false },
    });
    console.log(`\nDone. Owner account created for ${email}.`);
  }
  console.log('Sign in at http://localhost:8003/admin/login');
}

main()
  .catch((error) => {
    console.error('Could not reset the password:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
