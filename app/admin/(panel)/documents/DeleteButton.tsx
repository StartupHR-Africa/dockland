'use client';

import { Trash2 } from 'lucide-react';

interface Props {
  id: string;
  title: string;
  sales: number;
  action: (formData: FormData) => Promise<void>;
}

export default function DeleteButton({ id, title, sales, action }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        const warning =
          sales > 0
            ? `"${title}" has ${sales} sale${sales !== 1 ? 's' : ''}. Deleting it also removes its purchase records and buyers lose their download link. Delete anyway?`
            : `Delete "${title}"? This can't be undone.`;
        if (!confirm(warning)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        title="Delete"
        className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </form>
  );
}
