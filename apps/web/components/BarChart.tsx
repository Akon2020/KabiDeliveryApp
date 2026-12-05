import { cx } from '@/components/ui';

/** Histogramme simple : la dernière barre (aujourd'hui) est mise en avant. */
export function BarChart({
  points,
  format,
  label,
}: {
  points: { label: string; value: number }[];
  format: (value: number) => string;
  label: string;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  // Au-delà de 12 barres, les valeurs restent dans l'infobulle et un libellé sur n est affiché.
  const dense = points.length > 12;
  const step = dense ? Math.ceil(points.length / 8) : 1;
  return (
    <figure aria-label={label}>
      <div className={cx('flex h-48 items-end', dense ? 'gap-0.5' : 'gap-2')}>
        {points.map((p, i) => (
          <div
            key={`${p.label}-${i}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
          >
            <span className="text-[11px] text-text-secondary">
              {p.value && !dense ? format(p.value) : ''}
            </span>
            <div
              className={cx(
                'w-full max-w-12 rounded-t-lg',
                i === points.length - 1
                  ? 'bg-navy dark:bg-primary'
                  : 'bg-navy-100 dark:bg-navy-700',
              )}
              style={{ height: `${Math.max(2, (p.value / max) * 100)}%` }}
              title={`${p.label} : ${format(p.value)}`}
            />
            <span className="h-4 text-xs text-text-secondary">
              {(points.length - 1 - i) % step === 0 ? p.label : ''}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        {points.map((p) => `${p.label} ${format(p.value)}`).join(', ')}
      </figcaption>
    </figure>
  );
}

const WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });

export const dayLabel = (date: string) =>
  WEEKDAY.format(new Date(`${date}T12:00:00`)).replace('.', '');

export const compactFc = (value: number) =>
  value >= 1_000_000
    ? `${(value / 1_000_000).toFixed(1).replace('.', ',')} M`
    : value >= 1000
      ? `${Math.round(value / 1000)} k`
      : String(value);
