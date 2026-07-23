import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { purchases, documents } from '@/lib/db/schema';
import { readDocumentFile, contentTypeFor, safeDownloadName } from '@/lib/storage';
import { getStaffSession } from '@/lib/admin';
import { isUuid } from '@/lib/validation';

/**
 * Two entitlement paths:
 *  - ?session_id=<stripe checkout session> — buyer who paid (verified against purchases)
 *  - ?document_id=<uuid> with a staff session — admin preview
 */
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session_id');
  const documentId = req.nextUrl.searchParams.get('document_id');

  let doc: { fileUrl: string | null; fileName: string | null; title: string } | undefined;

  if (sessionId) {
    const [row] = await db
      .select({ fileUrl: documents.fileUrl, fileName: documents.fileName, title: documents.title })
      .from(purchases)
      .innerJoin(documents, eq(purchases.documentId, documents.id))
      .where(eq(purchases.stripeSessionId, sessionId));
    doc = row;
    if (!doc) {
      return NextResponse.json(
        { error: 'No completed purchase found for this session' },
        { status: 403 }
      );
    }
  } else if (documentId) {
    // Auth first: an unauthenticated caller must not learn whether an id exists.
    const staff = await getStaffSession();
    if (!staff) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isUuid(documentId)) {
      return NextResponse.json({ error: 'Invalid document id' }, { status: 400 });
    }
    const [row] = await db
      .select({ fileUrl: documents.fileUrl, fileName: documents.fileName, title: documents.title })
      .from(documents)
      .where(eq(documents.id, documentId));
    doc = row;
    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
  } else {
    return NextResponse.json({ error: 'Missing session_id or document_id' }, { status: 400 });
  }

  if (!doc.fileUrl) {
    return NextResponse.json({ error: 'No file attached to this document' }, { status: 404 });
  }

  let file: Buffer;
  try {
    file = await readDocumentFile(doc.fileUrl);
  } catch {
    return NextResponse.json({ error: 'File missing from storage' }, { status: 404 });
  }

  return new Response(new Uint8Array(file), {
    headers: {
      'Content-Type': contentTypeFor(doc.fileUrl),
      'Content-Disposition': `attachment; filename="${safeDownloadName(doc.fileName ?? doc.fileUrl)}"`,
      'Content-Length': String(file.byteLength),
    },
  });
}
