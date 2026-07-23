/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ActionState } from '@/app/admin/actions';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/admin',
}));

const { default: AddStaffForm } = await import('@/app/admin/(panel)/staff/AddStaffForm');
const { default: DocumentForm } = await import('@/app/admin/(panel)/documents/DocumentForm');
const { default: DeleteButton } = await import('@/app/admin/(panel)/documents/DeleteButton');

beforeEach(() => vi.clearAllMocks());

describe('AddStaffForm', () => {
  it('does not show a success banner before the form is ever submitted', () => {
    const action = vi.fn(async (): Promise<ActionState> => ({ ok: true }));
    render(<AddStaffForm action={action} />);
    expect(screen.queryByText(/Staff member added/)).not.toBeInTheDocument();
  });

  it('surfaces the error returned by the server action', async () => {
    const action = vi.fn(async (): Promise<ActionState> => ({ error: 'Enter a valid email address.' }));
    const user = userEvent.setup();
    render(<AddStaffForm action={action} />);

    await user.type(screen.getByLabelText('Full name'), 'Amaka');
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Temporary password'), 'longenough');
    await user.click(screen.getByRole('button', { name: /Add Staff Member/ }));

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.queryByText(/Staff member added/)).not.toBeInTheDocument();
  });

  it('shows a success banner and clears the form after a successful add', async () => {
    const action = vi.fn(async (): Promise<ActionState> => ({ ok: true }));
    const user = userEvent.setup();
    render(<AddStaffForm action={action} />);

    const name = screen.getByLabelText('Full name') as HTMLInputElement;
    await user.type(name, 'Amaka');
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.type(screen.getByLabelText('Temporary password'), 'longenough');
    await user.click(screen.getByRole('button', { name: /Add Staff Member/ }));

    expect(await screen.findByText(/Staff member added/)).toBeInTheDocument();
    await waitFor(() => expect(name.value).toBe(''));
  });

  it('requires a password of at least 8 characters client-side', () => {
    const action = vi.fn(async (): Promise<ActionState> => null);
    render(<AddStaffForm action={action} />);
    expect(screen.getByLabelText('Temporary password')).toHaveAttribute('minlength', '8');
  });
});

describe('DocumentForm', () => {
  const noop = vi.fn(async (): Promise<ActionState> => null);

  it('renders empty for a new document', () => {
    render(
      <DocumentForm action={noop} heading="Upload" subheading="sub" submitLabel="Publish Document" />
    );
    expect((screen.getByLabelText(/Document Title/) as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('button', { name: /Publish Document/ })).toBeInTheDocument();
  });

  it('prefills every field when editing an existing document', () => {
    render(
      <DocumentForm
        action={noop}
        initial={{
          id: 'acd622fd-7757-42f8-8698-d60c4cf9cfce',
          title: 'Handbook',
          description: 'Desc',
          category: 'Handbook',
          type: 'bundle',
          price: 29.99,
          fileName: 'Handbook.pdf',
        }}
        heading="Edit"
        subheading="sub"
        submitLabel="Save Changes"
      />
    );
    expect((screen.getByLabelText(/Document Title/) as HTMLInputElement).value).toBe('Handbook');
    expect((screen.getByLabelText(/Price/) as HTMLInputElement).value).toBe('29.99');
    expect((screen.getByLabelText(/Category/) as HTMLSelectElement).value).toBe('Handbook');
    expect(screen.getByText(/Current file: Handbook.pdf/)).toBeInTheDocument();
  });

  it('carries the document id through as a hidden field when editing', () => {
    const { container } = render(
      <DocumentForm
        action={noop}
        initial={{ id: 'abc-123', title: 'T', description: 'D', price: 10 }}
        heading="Edit"
        subheading="sub"
        submitLabel="Save"
      />
    );
    const hidden = container.querySelector('input[name="id"]') as HTMLInputElement;
    expect(hidden.value).toBe('abc-123');
  });

  it('submits the selected document type, defaulting to single', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <DocumentForm action={noop} heading="Upload" subheading="sub" submitLabel="Publish" />
    );
    const typeInput = () => container.querySelector('input[name="type"]') as HTMLInputElement;
    expect(typeInput().value).toBe('single');

    await user.click(screen.getByRole('button', { name: 'Bundle' }));
    expect(typeInput().value).toBe('bundle');
  });

  it('renders the server action error', async () => {
    const failing = vi.fn(async (): Promise<ActionState> => ({ error: 'Attach a document file.' }));
    const user = userEvent.setup();
    render(
      <DocumentForm action={failing} heading="Upload" subheading="sub" submitLabel="Publish" />
    );
    await user.type(screen.getByLabelText(/Document Title/), 'T');
    await user.type(screen.getByLabelText(/Description/), 'D');
    await user.selectOptions(screen.getByLabelText(/Category/), 'Handbook');
    await user.type(screen.getByLabelText(/Price/), '10');
    await user.click(screen.getByRole('button', { name: /Publish/ }));

    expect(await screen.findByText('Attach a document file.')).toBeInTheDocument();
  });

  it('constrains price to the $5–$200 range in the markup', () => {
    render(<DocumentForm action={noop} heading="U" subheading="s" submitLabel="P" />);
    const price = screen.getByLabelText(/Price/);
    expect(price).toHaveAttribute('min', '5');
    expect(price).toHaveAttribute('max', '200');
  });

  it('only accepts the whitelisted file extensions', () => {
    const { container } = render(
      <DocumentForm action={noop} heading="U" subheading="s" submitLabel="P" />
    );
    const file = container.querySelector('input[type="file"]')!;
    expect(file.getAttribute('accept')).toBe('.docx,.pdf,.xlsx,.xls');
  });
});

describe('DeleteButton', () => {
  it('submits when the user confirms', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const action = vi.fn(async () => {});
    const user = userEvent.setup();
    render(<DeleteButton id="d1" title="Handbook" sales={0} action={action} />);

    await user.click(screen.getByRole('button'));
    await waitFor(() => expect(action).toHaveBeenCalled());
  });

  it('does not submit when the user cancels', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const action = vi.fn(async () => {});
    const user = userEvent.setup();
    render(<DeleteButton id="d1" title="Handbook" sales={0} action={action} />);

    await user.click(screen.getByRole('button'));
    expect(action).not.toHaveBeenCalled();
  });

  it('warns that buyers lose their downloads when the document has sales', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const user = userEvent.setup();
    render(<DeleteButton id="d1" title="Handbook" sales={3} action={vi.fn(async () => {})} />);

    await user.click(screen.getByRole('button'));
    expect(confirmSpy.mock.calls[0][0]).toMatch(/3 sales/);
    expect(confirmSpy.mock.calls[0][0]).toMatch(/buyers lose their download link/);
  });
});
