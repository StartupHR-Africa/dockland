import { getAllDocuments } from '@/lib/documents';
import BrowseClient from './BrowseClient';

export const dynamic = 'force-dynamic';

export default async function BrowsePage() {
  const documents = await getAllDocuments();
  return <BrowseClient documents={documents} />;
}
