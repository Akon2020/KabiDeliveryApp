'use client';

import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Button, cx, EmptyState } from './index';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  /** Valeur de tri. Sans elle, la colonne n'est pas triable. */
  sort?: (row: T) => string | number;
  className?: string;
}

export interface Filter<T> {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  match: (row: T, value: string) => boolean;
}

/**
 * Tableau dense : recherche, filtres, tri et pagination (guide du projet, section F.6).
 * Le tri et la pagination se font côté navigateur tant que les données viennent du mock.
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  search,
  searchPlaceholder = 'Rechercher',
  filters = [],
  pageSize = 10,
  onRowClick,
  empty = 'Aucun résultat',
  toolbar,
  label,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  search?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: Filter<T>[];
  pageSize?: number;
  onRowClick?: (row: T) => void;
  empty?: string;
  toolbar?: React.ReactNode;
  label: string;
}) {
  const [text, setText] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; asc: boolean } | null>(null);
  const [page, setPage] = useState(0);

  const shown = useMemo(() => {
    const needle = text.trim().toLowerCase();
    let list = rows.filter(
      (r) =>
        (!needle || !search || search(r).toLowerCase().includes(needle)) &&
        filters.every((f) => !values[f.key] || f.match(r, values[f.key])),
    );
    const column = sort ? columns.find((c) => c.key === sort.key) : undefined;
    if (sort && column?.sort) {
      const by = column.sort;
      list = [...list].sort((a, b) => {
        const x = by(a);
        const y = by(b);
        const order =
          typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), 'fr');
        return sort.asc ? order : -order;
      });
    }
    return list;
  }, [rows, text, values, sort, columns, filters, search]);

  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, pages - 1);
  const slice = shown.slice(current * pageSize, current * pageSize + pageSize);

  return (
    <div className="rounded-2xl border border-border bg-surface">
      {search || filters.length || toolbar ? (
        <div className="flex flex-col gap-3 border-b border-border p-4 xl:flex-row xl:items-center">
          {search ? (
            <label className="relative min-w-56 flex-1">
              <span className="sr-only">{searchPlaceholder}</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
                aria-hidden
              />
              <input
                type="search"
                value={text}
                placeholder={searchPlaceholder}
                onChange={(e) => {
                  setText(e.target.value);
                  setPage(0);
                }}
                className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm focus:border-teal focus:outline-none"
              />
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <label key={f.key}>
                <span className="sr-only">{f.label}</span>
                <select
                  value={values[f.key] ?? ''}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, [f.key]: e.target.value }));
                    setPage(0);
                  }}
                  className="h-10 rounded-xl border border-border bg-surface px-3 text-sm"
                >
                  <option value="">{f.label}</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {toolbar}
          </div>
        </div>
      ) : null}
      {slice.length === 0 ? (
        <EmptyState
          title={empty}
          text={
            text || Object.values(values).some(Boolean)
              ? 'Modifiez la recherche ou les filtres.'
              : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm" aria-label={label}>
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-text-secondary">
                {columns.map((c) => (
                  <th key={c.key} scope="col" className={cx('px-4 py-3 font-medium', c.className)}>
                    {c.sort ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 uppercase hover:text-text"
                        onClick={() =>
                          setSort((s) => ({ key: c.key, asc: s?.key === c.key ? !s.asc : true }))
                        }
                      >
                        {c.header}
                        {sort?.key === c.key ? (
                          sort.asc ? (
                            <ArrowUp className="size-3" aria-label="croissant" />
                          ) : (
                            <ArrowDown className="size-3" aria-label="décroissant" />
                          )
                        ) : null}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slice.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={cx(
                    'border-b border-border last:border-0',
                    onRowClick &&
                      'cursor-pointer hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy',
                  )}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cx('px-4 py-3 align-middle', c.className)}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-text-secondary">
        <span>
          {shown.length} résultat{shown.length > 1 ? 's' : ''}
          {pages > 1 ? `, page ${current + 1} sur ${pages}` : ''}
        </span>
        <div className="flex gap-2">
          <Button
            kind="secondary"
            size="sm"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            Précédent
          </Button>
          <Button
            kind="secondary"
            size="sm"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Suivant
          </Button>
        </div>
      </div>
    </div>
  );
}
