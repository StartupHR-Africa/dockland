import { describe, it, expect, afterAll } from 'vitest';
import { readFile, rm, mkdir, writeFile } from 'fs/promises';
import path from 'path';
import {
  fileExtension,
  isAllowedFile,
  contentTypeFor,
  safeDownloadName,
  saveDocumentFile,
  readDocumentFile,
  deleteDocumentFile,
  MAX_FILE_BYTES,
} from '@/lib/storage';

const UPLOADS = path.join(process.cwd(), 'uploads');
const TEST_ID = '00000000-0000-4000-8000-00000000test'.slice(0, 36);
const written: string[] = [];

afterAll(async () => {
  for (const key of written) await rm(path.join(UPLOADS, key), { force: true });
});

describe('fileExtension', () => {
  it('lowercases the extension', () => {
    expect(fileExtension('Handbook.PDF')).toBe('.pdf');
  });

  it('returns empty string when there is no extension', () => {
    expect(fileExtension('README')).toBe('');
  });

  it('takes only the final extension', () => {
    expect(fileExtension('policy.docx.pdf')).toBe('.pdf');
  });
});

describe('isAllowedFile', () => {
  it.each([['a.pdf'], ['a.docx'], ['a.xlsx'], ['a.xls'], ['a.PDF']])('allows %s', (name) => {
    expect(isAllowedFile(name, 1000)).toBeNull();
  });

  it.each([
    ['shell script', 'evil.sh'],
    ['executable', 'evil.exe'],
    ['no extension', 'evil'],
    ['double extension where last is bad', 'report.pdf.exe'],
  ])('rejects %s', (_label, name) => {
    expect(isAllowedFile(name, 1000)).toMatch(/not allowed/);
  });

  it('rejects a file over the size cap', () => {
    expect(isAllowedFile('big.pdf', MAX_FILE_BYTES + 1)).toMatch(/larger than 20 MB/);
  });

  it('accepts a file exactly at the size cap', () => {
    expect(isAllowedFile('big.pdf', MAX_FILE_BYTES)).toBeNull();
  });
});

describe('contentTypeFor', () => {
  it('maps known extensions', () => {
    expect(contentTypeFor('a.pdf')).toBe('application/pdf');
    expect(contentTypeFor('a.xlsx')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
  });

  it('falls back to octet-stream for unknown extensions', () => {
    expect(contentTypeFor('a.bin')).toBe('application/octet-stream');
  });
});

describe('safeDownloadName', () => {
  it('passes a normal filename through', () => {
    expect(safeDownloadName('Employee Handbook.pdf')).toBe('Employee Handbook.pdf');
  });

  it('strips CRLF so headers cannot be injected', () => {
    const injected = 'a.pdf"\r\nX-Evil: 1';
    const result = safeDownloadName(injected);
    expect(result).not.toContain('\r');
    expect(result).not.toContain('\n');
    expect(result).not.toContain('"');
  });

  it('strips backslashes and quotes', () => {
    expect(safeDownloadName('a\\"b.pdf')).toBe('ab.pdf');
  });

  it('falls back to "document" when nothing survives sanitising', () => {
    expect(safeDownloadName('"""')).toBe('document');
    expect(safeDownloadName('   ')).toBe('document');
  });
});

describe('document file storage', () => {
  it('round-trips a saved file and names it by document id', async () => {
    const file = new File([new Uint8Array([1, 2, 3, 4])], 'My Doc.pdf', {
      type: 'application/pdf',
    });
    const key = await saveDocumentFile(TEST_ID, file);
    written.push(key);

    expect(key).toBe(`${TEST_ID}.pdf`);
    const buf = await readDocumentFile(key);
    expect([...buf]).toEqual([1, 2, 3, 4]);
  });

  it('ignores the uploaded filename when naming storage (no traversal via file.name)', async () => {
    const file = new File([new Uint8Array([9])], '../../etc/passwd.pdf', {
      type: 'application/pdf',
    });
    const key = await saveDocumentFile(TEST_ID, file);
    written.push(key);

    expect(key).not.toContain('..');
    expect(key).not.toContain('/');
    expect(key).toBe(`${TEST_ID}.pdf`);
  });

  it('refuses to read outside the uploads directory even if a key is tampered with', async () => {
    await mkdir(UPLOADS, { recursive: true });
    const secretPath = path.join(process.cwd(), 'traversal-secret.txt');
    await writeFile(secretPath, 'top secret');
    try {
      await expect(readDocumentFile('../traversal-secret.txt')).rejects.toThrow();
      // and the real file is still readable directly, proving the test target existed
      expect(await readFile(secretPath, 'utf8')).toBe('top secret');
    } finally {
      await rm(secretPath, { force: true });
    }
  });

  it('deleting a missing file is a no-op rather than a throw', async () => {
    await expect(deleteDocumentFile('does-not-exist.pdf')).resolves.toBeUndefined();
  });

  it('deletes a file that exists', async () => {
    const file = new File([new Uint8Array([7])], 'gone.pdf', { type: 'application/pdf' });
    const key = await saveDocumentFile(TEST_ID, file);
    await deleteDocumentFile(key);
    await expect(readDocumentFile(key)).rejects.toThrow();
  });
});
