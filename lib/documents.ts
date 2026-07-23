import { desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import type { DocumentCategory, HRDocument } from '@/types';
import { isUuid } from '@/lib/validation';

type DocumentRow = typeof documents.$inferSelect;

// Adapts a DB row to the HRDocument display shape the existing UI renders.
export function toHRDocument(row: DocumentRow): HRDocument {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as DocumentCategory,
    type: row.type as 'single' | 'bundle',
    price: Number(row.price),
    file_url: row.fileUrl,
    preview_url: row.previewUrl,
    seller_id: row.uploadedBy ?? '',
    seller_name: 'StartupHR Africa',
    downloads: row.downloads,
    created_at: row.createdAt?.toISOString() ?? new Date(0).toISOString(),
  };
}

export async function getAllDocuments(): Promise<HRDocument[]> {
  const rows = await db.select().from(documents).orderBy(desc(documents.createdAt));
  return rows.map(toHRDocument);
}

export async function getDocumentById(id: string): Promise<HRDocument | null> {
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(documents).where(eq(documents.id, id));
  return row ? toHRDocument(row) : null;
}
