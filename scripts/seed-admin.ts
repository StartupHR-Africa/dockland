/**
 * Creates the StartupHR Africa owner account.
 * Usage: npm run seed:admin   (ADMIN_EMAIL / ADMIN_PASSWORD env vars override defaults)
 *
 * Calling auth.api.createUser WITHOUT headers is the documented bootstrap path:
 * the admin plugin skips the caller-permission check for pure server calls.
 */
import { randomBytes } from 'crypto';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
  const email = process.env.ADMIN_EMAIL ?? 'olakunle.adebayo77@gmail.com';
  const password = process.env.ADMIN_PASSWORD ?? `Doculand-${randomBytes(6).toString('hex')}`;

  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing) {
    console.log(`Admin ${email} already exists — nothing to do.`);
    process.exit(0);
  }

  await auth.api.createUser({
    body: { email, password, name: 'StartupHR Africa', role: 'admin' },
  });

  console.log('StartupHR admin created. Sign in at /admin/login with:');
  console.log(`  email:    ${email}`);
  console.log(`  password: ${password}`);
  process.exit(0);
}

main().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
