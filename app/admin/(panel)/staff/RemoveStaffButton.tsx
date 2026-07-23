'use client';

import { Trash2 } from 'lucide-react';

interface Props {
  userId: string;
  name: string;
  action: (formData: FormData) => Promise<void>;
}

export default function RemoveStaffButton({ userId, name, action }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Remove ${name}'s admin access? Their account will be deleted.`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="userId" value={userId} />
      <button
        type="submit"
        title="Remove"
        className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </form>
  );
}
