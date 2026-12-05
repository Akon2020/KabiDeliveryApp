// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable } from './DataTable';

interface Row {
  id: string;
  name: string;
  city: string;
  amount: number;
}

const ROWS: Row[] = Array.from({ length: 12 }, (_, i) => ({
  id: `r${i}`,
  name: `Commerce ${String(i + 1).padStart(2, '0')}`,
  city: i % 2 ? 'goma' : 'kinshasa',
  amount: (i + 1) * 100,
}));

function setup() {
  render(
    <DataTable
      label="Commerces"
      rows={ROWS}
      rowKey={(r) => r.id}
      pageSize={5}
      search={(r) => r.name}
      searchPlaceholder="Nom du commerce"
      filters={[
        {
          key: 'city',
          label: 'Toutes les villes',
          options: [
            { value: 'kinshasa', label: 'Kinshasa' },
            { value: 'goma', label: 'Goma' },
          ],
          match: (r, v) => r.city === v,
        },
      ]}
      columns={[
        { key: 'name', header: 'Nom', render: (r) => r.name, sort: (r) => r.name },
        { key: 'amount', header: 'Montant', render: (r) => r.amount, sort: (r) => r.amount },
      ]}
    />,
  );
  const table = screen.getByRole('table', { name: 'Commerces' });
  const names = () =>
    within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
  return { names };
}

describe('DataTable', () => {
  it('pagine les résultats', async () => {
    const { names } = setup();
    expect(names()).toHaveLength(5);
    expect(screen.getByText('12 résultats, page 1 sur 3')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    expect(names()[0]).toBe('Commerce 06');
  });

  it('filtre par recherche et par ville', async () => {
    const { names } = setup();
    await userEvent.type(screen.getByPlaceholderText('Nom du commerce'), 'Commerce 1');
    expect(names()).toEqual(['Commerce 10', 'Commerce 11', 'Commerce 12']);
    await userEvent.selectOptions(screen.getByLabelText('Toutes les villes'), 'goma');
    expect(names()).toEqual(['Commerce 10', 'Commerce 12']);
  });

  it('trie une colonne dans les deux sens', async () => {
    const { names } = setup();
    const header = screen.getByRole('button', { name: /Montant/ });
    await userEvent.click(header);
    expect(names()[0]).toBe('Commerce 01');
    await userEvent.click(header);
    expect(names()[0]).toBe('Commerce 12');
  });
});
