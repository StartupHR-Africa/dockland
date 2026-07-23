import { describe, it, expect, vi, beforeEach } from 'vitest';

const requireStaff = vi.fn();
const createUser = vi.fn();
const removeUser = vi.fn();
const signOutApi = vi.fn();
const revalidatePath = vi.fn();
const redirect = vi.fn((p: string) => {
  throw new Error(`NEXT_REDIRECT:${p}`);
});

const insertReturning = vi.fn();
const selectWhere = vi.fn();
const updateWhere = vi.fn();
const deleteWhere = vi.fn();

const saveDocumentFile = vi.fn();
const deleteDocumentFile = vi.fn();

vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('next/navigation', () => ({ redirect }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/lib/admin', () => ({ requireStaff, getStaffSession: vi.fn() }));
vi.mock('@/lib/auth', () => ({
  auth: { api: { createUser, removeUser, signOut: signOutApi } },
}));
vi.mock('@/lib/db', () => ({
  db: {
    insert: () => ({ values: () => ({ returning: () => insertReturning() }) }),
    select: () => ({ from: () => ({ where: () => selectWhere() }) }),
    update: () => ({ set: () => ({ where: () => updateWhere() }) }),
    delete: () => ({ where: () => deleteWhere() }),
  },
}));
vi.mock('@/lib/storage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/storage')>();
  return { ...actual, saveDocumentFile, deleteDocumentFile };
});

const actions = await import('@/app/admin/actions');

const DOC_ID = 'acd622fd-7757-42f8-8698-d60c4cf9cfce';
const STAFF = { session: {}, user: { id: 'staff-1', role: 'admin' } };

function pdf(name = 'doc.pdf', bytes = 4) {
  return new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });
}

function docForm(over: Record<string, string | File> = {}) {
  const fd = new FormData();
  fd.set('title', 'Handbook');
  fd.set('description', 'Desc');
  fd.set('category', 'Handbook');
  fd.set('type', 'single');
  fd.set('price', '29.99');
  fd.set('file', pdf());
  for (const [k, v] of Object.entries(over)) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  requireStaff.mockResolvedValue(STAFF);
  insertReturning.mockResolvedValue([{ id: DOC_ID }]);
  selectWhere.mockResolvedValue([{ id: DOC_ID, fileUrl: `${DOC_ID}.pdf`, fileName: 'old.pdf' }]);
  saveDocumentFile.mockResolvedValue(`${DOC_ID}.pdf`);
  updateWhere.mockResolvedValue(undefined);
  deleteWhere.mockResolvedValue(undefined);
});

describe('createDocument', () => {
  it('enforces the staff guard before doing anything', async () => {
    requireStaff.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));
    await expect(actions.createDocument(null, docForm())).rejects.toThrow('NEXT_REDIRECT');
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it('inserts the document, stores the file, and redirects on success', async () => {
    await expect(actions.createDocument(null, docForm())).rejects.toThrow(
      'NEXT_REDIRECT:/admin/documents?created=1'
    );
    expect(saveDocumentFile).toHaveBeenCalledOnce();
    expect(revalidatePath).toHaveBeenCalledWith('/browse');
  });

  it('rejects a missing file before touching the database', async () => {
    const fd = docForm();
    fd.delete('file');
    expect(await actions.createDocument(null, fd)).toEqual({ error: 'Attach a document file.' });
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it('rejects an empty file', async () => {
    const fd = docForm({ file: new File([], 'empty.pdf') });
    expect(await actions.createDocument(null, fd)).toEqual({ error: 'Attach a document file.' });
  });

  it('rejects a disallowed file type', async () => {
    const fd = docForm({ file: pdf('malware.exe') });
    expect(await actions.createDocument(null, fd)).toMatchObject({ error: expect.stringMatching(/not allowed/) });
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it('rejects invalid fields before touching the database', async () => {
    expect(await actions.createDocument(null, docForm({ price: '1' }))).toEqual({
      error: 'Price must be between $5 and $200.',
    });
    expect(insertReturning).not.toHaveBeenCalled();
  });

  it('rolls back the row when the file write fails, leaving no orphan listing', async () => {
    saveDocumentFile.mockRejectedValue(new Error('ENOSPC: disk full'));
    const result = await actions.createDocument(null, docForm());
    expect(result).toEqual({ error: 'Could not save the file. Please try again.' });
    expect(deleteWhere).toHaveBeenCalledOnce(); // the orphan row was removed
  });

  it('attributes the upload to the signed-in staff member', async () => {
    await expect(actions.createDocument(null, docForm())).rejects.toThrow('NEXT_REDIRECT');
    expect(requireStaff).toHaveBeenCalledOnce();
  });
});

describe('updateDocument', () => {
  it('enforces the staff guard', async () => {
    requireStaff.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));
    await expect(actions.updateDocument(null, docForm({ id: DOC_ID }))).rejects.toThrow('NEXT_REDIRECT');
    expect(updateWhere).not.toHaveBeenCalled();
  });

  it.each([['1'], ['not-a-uuid'], ['']])(
    'rejects the non-uuid id %s without querying the database',
    async (id) => {
      const fd = docForm({ id });
      expect(await actions.updateDocument(null, fd)).toEqual({ error: 'Document not found.' });
      expect(selectWhere).not.toHaveBeenCalled();
    }
  );

  it('404s a valid uuid that does not exist', async () => {
    selectWhere.mockResolvedValue([]);
    expect(await actions.updateDocument(null, docForm({ id: DOC_ID }))).toEqual({
      error: 'Document not found.',
    });
  });

  it('keeps the existing file when no new file is supplied', async () => {
    const fd = docForm({ id: DOC_ID });
    fd.set('file', new File([], ''));
    await expect(actions.updateDocument(null, fd)).rejects.toThrow('NEXT_REDIRECT');
    expect(saveDocumentFile).not.toHaveBeenCalled();
    expect(deleteDocumentFile).not.toHaveBeenCalled();
  });

  it('writes the replacement file BEFORE deleting the old one', async () => {
    const order: string[] = [];
    saveDocumentFile.mockImplementation(async () => {
      order.push('save');
      return 'new-key.pdf';
    });
    deleteDocumentFile.mockImplementation(async () => {
      order.push('delete');
    });

    await expect(actions.updateDocument(null, docForm({ id: DOC_ID }))).rejects.toThrow('NEXT_REDIRECT');
    expect(order).toEqual(['save', 'delete']);
  });

  it('does not delete the old file when the replacement reuses the same key', async () => {
    saveDocumentFile.mockResolvedValue(`${DOC_ID}.pdf`); // same extension -> same key
    await expect(actions.updateDocument(null, docForm({ id: DOC_ID }))).rejects.toThrow('NEXT_REDIRECT');
    expect(deleteDocumentFile).not.toHaveBeenCalled();
  });

  it('rejects a disallowed replacement file without deleting the old one', async () => {
    const fd = docForm({ id: DOC_ID, file: pdf('x.exe') });
    expect(await actions.updateDocument(null, fd)).toMatchObject({
      error: expect.stringMatching(/not allowed/),
    });
    expect(deleteDocumentFile).not.toHaveBeenCalled();
  });

  it('revalidates the public document page so buyers see the edit', async () => {
    await expect(actions.updateDocument(null, docForm({ id: DOC_ID }))).rejects.toThrow('NEXT_REDIRECT');
    expect(revalidatePath).toHaveBeenCalledWith(`/documents/${DOC_ID}`);
  });
});

describe('deleteDocument', () => {
  it('enforces the staff guard', async () => {
    requireStaff.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));
    const fd = new FormData();
    fd.set('id', DOC_ID);
    await expect(actions.deleteDocument(fd)).rejects.toThrow('NEXT_REDIRECT');
    expect(deleteWhere).not.toHaveBeenCalled();
  });

  it('deletes the row and its file', async () => {
    const fd = new FormData();
    fd.set('id', DOC_ID);
    await actions.deleteDocument(fd);
    expect(deleteDocumentFile).toHaveBeenCalledWith(`${DOC_ID}.pdf`);
    expect(deleteWhere).toHaveBeenCalledOnce();
  });

  it.each([['1'], ['../../etc/passwd'], ['']])(
    'ignores the non-uuid id %s instead of throwing a database error',
    async (id) => {
      const fd = new FormData();
      fd.set('id', id);
      await expect(actions.deleteDocument(fd)).resolves.toBeUndefined();
      expect(deleteWhere).not.toHaveBeenCalled();
    }
  );

  it('still deletes the row when the document has no file', async () => {
    selectWhere.mockResolvedValue([{ fileUrl: null }]);
    const fd = new FormData();
    fd.set('id', DOC_ID);
    await actions.deleteDocument(fd);
    expect(deleteDocumentFile).not.toHaveBeenCalled();
    expect(deleteWhere).toHaveBeenCalledOnce();
  });
});

describe('addStaff', () => {
  function staffForm(over: Record<string, string> = {}) {
    const fd = new FormData();
    fd.set('name', 'Amaka Obi');
    fd.set('email', 'amaka@startuphr.africa');
    fd.set('password', 'TempPass-1234');
    for (const [k, v] of Object.entries(over)) fd.set(k, v);
    return fd;
  }

  it('enforces the staff guard — only staff can mint staff', async () => {
    requireStaff.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));
    await expect(actions.addStaff(null, staffForm())).rejects.toThrow('NEXT_REDIRECT');
    expect(createUser).not.toHaveBeenCalled();
  });

  it('creates the user with the admin role and forwards the caller session', async () => {
    createUser.mockResolvedValue({ user: { id: 'new' } });
    expect(await actions.addStaff(null, staffForm())).toEqual({ ok: true });
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ role: 'admin', email: 'amaka@startuphr.africa' }),
      })
    );
  });

  it('normalises the email to lowercase so duplicates cannot slip in by case', async () => {
    createUser.mockResolvedValue({ user: { id: 'new' } });
    await actions.addStaff(null, staffForm({ email: '  Amaka@StartupHR.Africa  ' }));
    expect(createUser.mock.calls[0][0].body.email).toBe('amaka@startuphr.africa');
  });

  it.each([
    ['no @', 'nope'],
    ['no domain dot', 'a@b'],
    ['spaces', 'a b@c.co'],
    ['empty', ''],
  ])('rejects an invalid email (%s)', async (_label, email) => {
    const result = await actions.addStaff(null, staffForm({ email }));
    expect(result).toMatchObject({ error: expect.stringMatching(/valid email|required/) });
    expect(createUser).not.toHaveBeenCalled();
  });

  it('rejects a password shorter than 8 characters', async () => {
    expect(await actions.addStaff(null, staffForm({ password: 'short' }))).toEqual({
      error: 'Password must be at least 8 characters.',
    });
    expect(createUser).not.toHaveBeenCalled();
  });

  it('rejects a blank name', async () => {
    expect(await actions.addStaff(null, staffForm({ name: '   ' }))).toEqual({
      error: 'Name and email are required.',
    });
  });

  it('surfaces a duplicate-email failure from better-auth as a form error, not a crash', async () => {
    createUser.mockRejectedValue(new Error('User already exists'));
    expect(await actions.addStaff(null, staffForm())).toEqual({ error: 'User already exists' });
  });

  it('returns a generic message when the thrown value is not an Error', async () => {
    createUser.mockRejectedValue('boom');
    expect(await actions.addStaff(null, staffForm())).toEqual({
      error: 'Could not create the account.',
    });
  });
});

describe('removeStaff', () => {
  it('enforces the staff guard', async () => {
    requireStaff.mockRejectedValue(new Error('NEXT_REDIRECT:/admin/login'));
    const fd = new FormData();
    fd.set('userId', 'other');
    await expect(actions.removeStaff(fd)).rejects.toThrow('NEXT_REDIRECT');
    expect(removeUser).not.toHaveBeenCalled();
  });

  it('removes another staff member', async () => {
    removeUser.mockResolvedValue({ success: true });
    const fd = new FormData();
    fd.set('userId', 'other-user');
    await actions.removeStaff(fd);
    expect(removeUser).toHaveBeenCalledWith(
      expect.objectContaining({ body: { userId: 'other-user' } })
    );
  });

  it('refuses to remove yourself, even by direct POST', async () => {
    const fd = new FormData();
    fd.set('userId', 'staff-1'); // === session.user.id
    await actions.removeStaff(fd);
    expect(removeUser).not.toHaveBeenCalled();
  });

  it('ignores an empty userId', async () => {
    const fd = new FormData();
    fd.set('userId', '');
    await actions.removeStaff(fd);
    expect(removeUser).not.toHaveBeenCalled();
  });
});

describe('signOut', () => {
  it('ends the session and redirects to the staff login', async () => {
    signOutApi.mockResolvedValue(undefined);
    await expect(actions.signOut()).rejects.toThrow('NEXT_REDIRECT:/admin/login');
    expect(signOutApi).toHaveBeenCalledOnce();
  });
});
