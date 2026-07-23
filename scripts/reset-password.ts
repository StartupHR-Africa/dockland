/**
 * Resets the password for an admin account.
 * Usage:
 *   npm run reset:password -- --email=you@example.com --password=NewPassword123
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=NewPassword123 npm run reset:password
 */
import { existsSync } from 'fs';
import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { account, user } from '@/lib/db/schema';

if (existsSync('.env.local')) config({ path: '.env.local' });
else if (existsSync('.env')) config({ path: '.env' });

// Parse --email= and --password= CLI args
function getArg(name: string): string | undefined {
  const flag = process.argv.find((a) => a.startsWith(`--${name}=`));
  return flag ? flag.split('=').slice(1).join('=') : undefined;
}

async function main() {
  const email = getArg('email') ?? process.env.ADMIN_EMAIL;
  const newPassword = getArg('password') ?? process.env.ADMIN_PASSWORD;

  if (!email || !newPassword) {
    console.error('Usage: npm run reset:password -- --email=EMAIL --password=NEWPASSWORD');
    process.exit(1);
  }

  // Find the user
  const [adminUser] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (!adminUser) {
    console.error(`No user found with email: ${email}`);
    process.exit(1);
  }

  // Hash using better-auth's own hasher so the format matches what it expects
  const { hashPassword } = await import('better-auth/crypto');
  const hashed = await hashPassword(newPassword);

  // Update the password in the account table (credential provider row)
  const result = await db
    .update(account)
    .set({ password: hashed, updatedAt: new Date() })
    .where(eq(account.userId, adminUser.id))
    .returning({ id: account.id });

  if (result.length === 0) {
    console.error('Account row not found — user may not have a password credential.');
    process.exit(1);
  }

  console.log(`Password updated for ${email}`);
  process.exit(0);
}

main().catch((e) => {
  console.error('Failed:', e);
  process.exit(1);
});
