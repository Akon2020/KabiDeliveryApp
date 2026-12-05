// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { ConfirmDialog } from './index';

describe('ConfirmDialog', () => {
  it('exige un motif quand il est prévu', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={() => {}}
        onConfirm={onConfirm}
        title="Refuser le dossier"
        reasonLabel="Motif du refus"
        confirmLabel="Confirmer"
        danger
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('Indiquez un motif.')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Motif du refus'), '  Pièce illisible  ');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).toHaveBeenCalledWith('Pièce illisible');
  });

  it('confirme directement sans motif prévu', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={() => {}}
        onConfirm={onConfirm}
        title="Approuver"
        confirmLabel="Confirmer"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).toHaveBeenCalledWith('');
  });
});
