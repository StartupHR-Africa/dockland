import { CATEGORIES } from '@/types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Document ids are Postgres uuids. Passing a non-uuid string straight to a
 * query throws `invalid input syntax for type uuid` (a 500), so every entry
 * point that accepts an id from outside checks it here first.
 */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export type ParsedFields =
  | { ok: false; error: string }
  | {
      ok: true;
      title: string;
      description: string;
      category: string;
      type: 'single' | 'bundle';
      price: number;
    };

export function parseDocumentFields(formData: FormData): ParsedFields {
  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const category = String(formData.get('category') ?? '');
  const type = String(formData.get('type') ?? 'single');
  const rawPrice = formData.get('price');
  const price = rawPrice === null || String(rawPrice).trim() === '' ? NaN : Number(rawPrice);

  if (!title || !description) return { ok: false, error: 'Title and description are required.' };
  if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number]))
    return { ok: false, error: 'Pick a valid category.' };
  if (type !== 'single' && type !== 'bundle')
    return { ok: false, error: 'Invalid document type.' };
  if (!Number.isFinite(price) || price < 5 || price > 200)
    return { ok: false, error: 'Price must be between $5 and $200.' };

  // Money must never carry sub-cent precision into Stripe's unit_amount.
  return { ok: true, title, description, category, type, price: Math.round(price * 100) / 100 };
}
