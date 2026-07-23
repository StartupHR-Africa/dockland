/**
 * First-run setup script — safe to run multiple times.
 * Pushes the DB schema, seeds the admin account, and seeds sample documents.
 * Automatically skips steps that have already been completed.
 *
 * Runs automatically on `npm run build` via the prebuild script.
 * Can also be run manually: npm run setup
 */
import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { randomBytes } from 'crypto';
import { config } from 'dotenv';

// Load .env.local if present (local dev). In production, env vars are injected directly.
if (existsSync('.env.local')) config({ path: '.env.local' });
else if (existsSync('.env')) config({ path: '.env' });
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { documents, user } from '@/lib/db/schema';
import { MOCK_DOCUMENTS } from '@/lib/mock-data';

function log(msg: string) {
  console.log(`[setup] ${msg}`);
}

// ── 1. Push DB schema ────────────────────────────────────────────────────────
function pushSchema() {
  log('Pushing database schema…');
  execSync('npx drizzle-kit push', { stdio: 'inherit' });
}

// ── 2. Seed admin ────────────────────────────────────────────────────────────
async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL ?? 'olakunle.adebayo77@gmail.com';
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing) {
    log(`Admin ${email} already exists — skipping.`);
    return;
  }

  const password = process.env.ADMIN_PASSWORD ?? `Doculand-${randomBytes(6).toString('hex')}`;
  await auth.api.createUser({
    body: { email, password, name: 'StartupHR Africa', role: 'admin' },
  });

  log('Admin created:');
  log(`  email:    ${email}`);
  log(`  password: ${password}`);
}

// ── 3. Seed documents ────────────────────────────────────────────────────────
function placeholderPdf(title: string): Buffer {
  const text = `${title} (placeholder document)`;
  const stream = `BT /F1 14 Tf 50 750 Td (${text.replace(/[()\\]/g, '')}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => {
    body += `${String(o).padStart(10, '0')} 00000 n \n`;
  });
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(body);
}

async function seedDocuments() {
  const [admin] = await db.select({ id: user.id }).from(user).limit(1);
  if (!admin) throw new Error('No admin found — seedAdmin must run first.');

  const existing = await db.select({ title: documents.title }).from(documents);
  const existingTitles = new Set(existing.map((d) => d.title));
  const uploadsDir = path.join(process.cwd(), 'uploads');
  await mkdir(uploadsDir, { recursive: true });

  let created = 0;
  for (const doc of MOCK_DOCUMENTS) {
    if (existingTitles.has(doc.title)) continue;
    const [row] = await db
      .insert(documents)
      .values({
        title: doc.title,
        description: doc.description,
        category: doc.category,
        type: doc.type,
        price: String(doc.price),
        uploadedBy: admin.id,
        downloads: doc.downloads,
      })
      .returning({ id: documents.id });

    const key = `${row.id}.pdf`;
    await writeFile(path.join(uploadsDir, key), placeholderPdf(doc.title));
    const fileName = `${doc.title.replace(/[^a-zA-Z0-9 -]/g, '').replace(/ +/g, '-')}.pdf`;
    await db.update(documents).set({ fileUrl: key, fileName }).where(eq(documents.id, row.id));
    created++;
  }

  log(`Documents: ${created} created, ${existingTitles.size} already existed.`);
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  pushSchema();
  await seedAdmin();
  await seedDocuments();
  log('Setup complete.');
  process.exit(0);
}

main().catch((e) => {
  console.error('[setup] Failed:', e);
  process.exit(1);
});
