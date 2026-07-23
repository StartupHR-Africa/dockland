import { createDocument } from '../../../actions';
import DocumentForm from '../DocumentForm';

export default function NewDocumentPage() {
  return (
    <DocumentForm
      action={createDocument}
      heading="Upload a Document"
      subheading="Publish a new HR document to the Doculand store."
      submitLabel="Publish Document"
    />
  );
}
