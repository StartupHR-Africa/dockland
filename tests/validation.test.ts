import { describe, it, expect } from 'vitest';
import { isUuid, parseDocumentFields } from '@/lib/validation';

const VALID_UUID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

const VALID = {
  title: 'Employee Handbook',
  description: 'A handbook.',
  category: 'Handbook',
  type: 'single',
  price: '29.99',
};

describe('isUuid', () => {
  it('accepts a canonical uuid, case-insensitively', () => {
    expect(isUuid(VALID_UUID)).toBe(true);
    expect(isUuid(VALID_UUID.toUpperCase())).toBe(true);
  });

  it.each([
    ['legacy mock id', '1'],
    ['empty string', ''],
    ['uuid with trailing junk', `${VALID_UUID}x`],
    ['uuid with whitespace', ` ${VALID_UUID} `],
    ['sql injection attempt', `' OR 1=1 --`],
    ['path traversal', '../../etc/passwd'],
  ])('rejects %s', (_label, value) => {
    expect(isUuid(value)).toBe(false);
  });

  it('rejects non-strings without throwing', () => {
    expect(isUuid(null)).toBe(false);
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid(42)).toBe(false);
    expect(isUuid({})).toBe(false);
  });
});

describe('parseDocumentFields', () => {
  it('accepts a valid document', () => {
    const result = parseDocumentFields(form(VALID));
    expect(result).toEqual({
      ok: true,
      title: 'Employee Handbook',
      description: 'A handbook.',
      category: 'Handbook',
      type: 'single',
      price: 29.99,
    });
  });

  it('trims whitespace from title and description', () => {
    const result = parseDocumentFields(form({ ...VALID, title: '  Spaced  ' }));
    expect(result).toMatchObject({ ok: true, title: 'Spaced' });
  });

  it('rejects a whitespace-only title', () => {
    expect(parseDocumentFields(form({ ...VALID, title: '   ' }))).toEqual({
      ok: false,
      error: 'Title and description are required.',
    });
  });

  it('rejects a category not in the allowed list', () => {
    expect(parseDocumentFields(form({ ...VALID, category: 'Malware' }))).toEqual({
      ok: false,
      error: 'Pick a valid category.',
    });
  });

  it('rejects a forged document type', () => {
    expect(parseDocumentFields(form({ ...VALID, type: 'free' }))).toEqual({
      ok: false,
      error: 'Invalid document type.',
    });
  });

  it.each([
    ['below the floor', '4.99'],
    ['above the ceiling', '200.01'],
    ['zero', '0'],
    ['negative', '-10'],
    ['not a number', 'abc'],
    ['empty', ''],
    ['infinity', 'Infinity'],
  ])('rejects price %s', (_label, price) => {
    expect(parseDocumentFields(form({ ...VALID, price }))).toEqual({
      ok: false,
      error: 'Price must be between $5 and $200.',
    });
  });

  it.each([['5'], ['200'], ['5.00'], ['200.00']])('accepts boundary price %s', (price) => {
    expect(parseDocumentFields(form({ ...VALID, price }))).toMatchObject({ ok: true });
  });

  it('rounds sub-cent precision so Stripe never sees fractional cents', () => {
    const result = parseDocumentFields(form({ ...VALID, price: '29.999' }));
    expect(result).toMatchObject({ ok: true, price: 30 });
    // the value that would reach Stripe's unit_amount
    expect(Math.round((result as { price: number }).price * 100)).toBe(3000);
  });

  it('defaults a missing type to single rather than failing', () => {
    const fd = form(VALID);
    fd.delete('type');
    expect(parseDocumentFields(fd)).toMatchObject({ ok: true, type: 'single' });
  });
});
