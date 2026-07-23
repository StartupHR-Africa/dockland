import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { updateDocument } from '../../../../actions';
import DocumentForm from '../../DocumentForm';
import { isUuid } from '@/lib/validation';

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [doc] = await db.select().from(documents).where(eq(documents.id, id));
  if (!doc) notFound();

  return (
    <DocumentForm
      action={updateDocument}
      initial={{
        id: doc.id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        type: doc.type as 'single' | 'bundle',
        price: Number(doc.price),
        fileName: doc.fileName,
      }}
      heading="Edit Document"
      subheading="Update details or replace the file — changes go live immediately."
      submitLabel="Save Changes"
    />
  );
}
