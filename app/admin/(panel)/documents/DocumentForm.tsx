'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Upload, FileText, Loader2 } from 'lucide-react';
import { CATEGORIES } from '@/types';
import type { ActionState } from '../../actions';

interface Initial {
  id?: string;
  title?: string;
  description?: string;
  category?: string;
  type?: 'single' | 'bundle';
  price?: number;
  fileName?: string | null;
}

interface Props {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: Initial;
  heading: string;
  subheading: string;
  submitLabel: string;
}

export default function DocumentForm({ action, initial, heading, subheading, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const [docType, setDocType] = useState<'single' | 'bundle'>(initial?.type ?? 'single');
  const [file, setFile] = useState<File | null>(null);

  return (
    <div>
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-3xl px-8 py-6">
          <Link
            href="/admin/documents"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Documents
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{heading}</h1>
          <p className="text-gray-500 text-sm mt-1">{subheading}</p>
        </div>
      </div>

      <div className="max-w-3xl px-8 py-10">
        <form action={formAction} className="space-y-6">
          {initial?.id && <input type="hidden" name="id" value={initial.id} />}
          <input type="hidden" name="type" value={docType} />

          {state && 'error' in state && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
              {state.error}
            </div>
          )}

          {/* Document type toggle */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Document Type</h2>
            <div className="grid grid-cols-2 gap-3">
              {(['single', 'bundle'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDocType(t)}
                  className={`py-3 rounded-xl text-sm font-medium border transition-colors ${
                    docType === t
                      ? 'bg-brand text-white border-brand'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-brand/40'
                  }`}
                >
                  {t === 'single' ? 'Single Document' : 'Bundle'}
                </button>
              ))}
            </div>
            {docType === 'bundle' && (
              <p className="text-xs text-gray-400 mt-3">
                A bundle groups multiple related documents sold together as one purchase.
              </p>
            )}
          </div>

          {/* Details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
            <h2 className="font-semibold text-gray-900">Document Details</h2>

            <div>
              <label htmlFor="doc-title" className="block text-sm font-medium text-gray-700 mb-1.5">
                Document Title <span className="text-red-500">*</span>
              </label>
              <input
                id="doc-title"
                name="title"
                defaultValue={initial?.title}
                required
                placeholder="e.g. Employee Handbook Template"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm"
              />
            </div>

            <div>
              <label htmlFor="doc-description" className="block text-sm font-medium text-gray-700 mb-1.5">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="doc-description"
                name="description"
                defaultValue={initial?.description}
                required
                rows={4}
                placeholder="Describe what this document covers, who it's for, and what makes it useful…"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="doc-category" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  id="doc-category"
                  name="category"
                  defaultValue={initial?.category ?? ''}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm bg-white"
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="doc-price" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Price (USD) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                    $
                  </span>
                  <input
                    id="doc-price"
                    name="price"
                    type="number"
                    min="5"
                    max="200"
                    step="0.01"
                    defaultValue={initial?.price}
                    required
                    placeholder="29.99"
                    className="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-sm"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Between $5 and $200</p>
              </div>
            </div>
          </div>

          {/* File upload */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Document File</h2>

            <label className="block cursor-pointer">
              <div
                className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
                  file
                    ? 'border-brand bg-brand/5'
                    : 'border-gray-200 hover:border-brand/40 hover:bg-gray-50'
                }`}
              >
                {file ? (
                  <>
                    <FileText className="w-10 h-10 text-brand mx-auto mb-3" />
                    <p className="font-medium text-gray-900">{file.name}</p>
                    <p className="text-sm text-gray-400 mt-1">
                      {(file.size / 1024).toFixed(0)} KB · Click to change
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="font-medium text-gray-700">
                      {initial?.fileName
                        ? `Current file: ${initial.fileName}`
                        : 'Drop your file here or click to browse'}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      {initial?.fileName
                        ? 'Choose a new file to replace it, or leave empty to keep it'
                        : '.docx, .pdf, .xlsx — max 20 MB'}
                    </p>
                  </>
                )}
              </div>
              <input
                type="file"
                name="file"
                accept=".docx,.pdf,.xlsx,.xls"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={pending}
            className="w-full py-4 bg-brand hover:bg-brand-dark text-white font-semibold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base"
          >
            {pending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                {submitLabel}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
