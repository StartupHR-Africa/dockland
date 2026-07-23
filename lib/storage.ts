import { mkdir, writeFile, readFile, unlink } from 'fs/promises';
import path from 'path';

// Local-disk storage. Files are only ever served through entitlement-checked
// route handlers — this directory must never be publicly reachable.
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

export const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.xls'] as const;
export const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

const CONTENT_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
};

export function fileExtension(name: string): string {
  return path.extname(name).toLowerCase();
}

export function isAllowedFile(name: string, size: number): string | null {
  const ext = fileExtension(name);
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return `File type ${ext || '(none)'} not allowed. Use: ${ALLOWED_EXTENSIONS.join(', ')}`;
  }
  if (size > MAX_FILE_BYTES) {
    return 'File is larger than 20 MB.';
  }
  return null;
}

/** Stores the file as <documentId><ext> and returns the storage key. */
export async function saveDocumentFile(documentId: string, file: File): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });
  const key = `${documentId}${fileExtension(file.name)}`;
  await writeFile(path.join(UPLOADS_DIR, key), Buffer.from(await file.arrayBuffer()));
  return key;
}

export async function readDocumentFile(key: string): Promise<Buffer> {
  // path.basename guards against traversal in case a tampered key reaches us
  return readFile(path.join(UPLOADS_DIR, path.basename(key)));
}

export async function deleteDocumentFile(key: string): Promise<void> {
  await unlink(path.join(UPLOADS_DIR, path.basename(key))).catch(() => {});
}

export function contentTypeFor(key: string): string {
  return CONTENT_TYPES[fileExtension(key)] ?? 'application/octet-stream';
}

/**
 * Filenames are attacker-supplied at upload time. Strip control characters
 * (including CR/LF), quotes and backslashes so a name can't break out of the
 * Content-Disposition header value.
 */
export function safeDownloadName(name: string): string {
  const cleaned = name.replace(/[\x00-\x1f\x7f"\\]/g, '').trim();
  return cleaned || 'document';
}
