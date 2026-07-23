'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { requireStaff } from '@/lib/admin';
import { saveDocumentFile, deleteDocumentFile, isAllowedFile } from '@/lib/storage';
import { isUuid, parseDocumentFields } from '@/lib/validation';

export type ActionState = { error: string } | { ok: true } | null;

export async function createDocument(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireStaff();

  const fields = parseDocumentFields(formData);
  if (!fields.ok) return { error: fields.error };

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Attach a document file.' };
  const fileError = isAllowedFile(file.name, file.size);
  if (fileError) return { error: fileError };

  const [row] = await db
    .insert(documents)
    .values({
      title: fields.title,
      description: fields.description,
      category: fields.category,
      type: fields.type,
      price: String(fields.price),
      uploadedBy: session.user.id,
    })
    .returning({ id: documents.id });

  // The row needs its id to name the file, so it exists before the write. If
  // the write fails, roll it back — otherwise the catalog shows a listing
  // nobody can download or buy.
  try {
    const key = await saveDocumentFile(row.id, file);
    await db
      .update(documents)
      .set({ fileUrl: key, fileName: file.name })
      .where(eq(documents.id, row.id));
  } catch {
    await db.delete(documents).where(eq(documents.id, row.id));
    return { error: 'Could not save the file. Please try again.' };
  }

  revalidatePath('/admin/documents');
  revalidatePath('/browse');
  redirect('/admin/documents?created=1');
}

export async function updateDocument(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();

  const id = formData.get('id');
  if (!isUuid(id)) return { error: 'Document not found.' };

  const [existing] = await db.select().from(documents).where(eq(documents.id, id));
  if (!existing) return { error: 'Document not found.' };

  const fields = parseDocumentFields(formData);
  if (!fields.ok) return { error: fields.error };

  let fileUrl = existing.fileUrl;
  let fileName = existing.fileName;
  const file = formData.get('file');
  if (file instanceof File && file.size > 0) {
    const fileError = isAllowedFile(file.name, file.size);
    if (fileError) return { error: fileError };
    // Write the replacement before dropping the old file, so a failed write
    // can't leave the document with no file at all.
    const newKey = await saveDocumentFile(id, file);
    if (existing.fileUrl && existing.fileUrl !== newKey) {
      await deleteDocumentFile(existing.fileUrl);
    }
    fileUrl = newKey;
    fileName = file.name;
  }

  await db
    .update(documents)
    .set({
      title: fields.title,
      description: fields.description,
      category: fields.category,
      type: fields.type,
      price: String(fields.price),
      fileUrl,
      fileName,
    })
    .where(eq(documents.id, id));

  revalidatePath('/admin/documents');
  revalidatePath('/browse');
  revalidatePath(`/documents/${id}`);
  redirect('/admin/documents?updated=1');
}

export async function deleteDocument(formData: FormData): Promise<void> {
  await requireStaff();

  const id = formData.get('id');
  if (!isUuid(id)) return;

  const [existing] = await db
    .select({ fileUrl: documents.fileUrl })
    .from(documents)
    .where(eq(documents.id, id));
  if (existing?.fileUrl) await deleteDocumentFile(existing.fileUrl);
  await db.delete(documents).where(eq(documents.id, id));

  revalidatePath('/admin/documents');
  revalidatePath('/browse');
}

export async function addStaff(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();

  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');

  if (!name || !email) return { error: 'Name and email are required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' };
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' };

  try {
    await auth.api.createUser({
      body: { email, password, name, role: 'admin' },
      headers: await headers(),
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not create the account.' };
  }

  revalidatePath('/admin/staff');
  return { ok: true };
}

export async function removeStaff(formData: FormData): Promise<void> {
  const session = await requireStaff();

  const userId = String(formData.get('userId') ?? '');
  if (!userId || userId === session.user.id) return; // never remove yourself

  await auth.api.removeUser({
    body: { userId },
    headers: await headers(),
  });

  revalidatePath('/admin/staff');
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect('/admin/login');
}
