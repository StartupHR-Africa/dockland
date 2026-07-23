'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import type { ActionState } from '../../actions';

interface Props {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}

export default function AddStaffForm({ action }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const succeeded = state !== null && 'ok' in state;

  useEffect(() => {
    // Clear the form only on a real success — the initial state is also null,
    // so `state === null` would wrongly reset on first mount.
    if (succeeded) formRef.current?.reset();
  }, [state, succeeded]);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 mb-1">Add Staff Member</h2>
      <p className="text-xs text-gray-400 mb-5">
        They&apos;ll sign in at /admin/login with the password you set — share it securely
        and have them change it.
      </p>

      {state && 'error' in state && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          {state.error}
        </div>
      )}
      {succeeded && (
        <div className="mb-4 px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm">
          Staff member added. They can sign in now.
        </div>
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        <div>
          <label htmlFor="staff-name" className="block text-sm font-medium text-gray-700 mb-1.5">Full name</label>
          <input
            id="staff-name"
            name="name"
            required
            placeholder="e.g. Amaka Obi"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm"
          />
        </div>
        <div>
          <label htmlFor="staff-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
          <input
            id="staff-email"
            name="email"
            type="email"
            required
            placeholder="them@startuphr.africa"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm"
          />
        </div>
        <div>
          <label htmlFor="staff-password" className="block text-sm font-medium text-gray-700 mb-1.5">
            Temporary password
          </label>
          <input
            id="staff-password"
            name="password"
            type="text"
            required
            minLength={8}
            placeholder="min. 8 characters"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="w-full py-3 bg-brand hover:bg-brand-dark text-white font-semibold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
        >
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
          {pending ? 'Adding…' : 'Add Staff Member'}
        </button>
      </form>
    </div>
  );
}
