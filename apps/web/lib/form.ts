'use client';

import { useState } from 'react';
import type { z } from 'zod';

/** Formulaire : valeurs, erreurs par champ, validation par les schémas zod du domaine. */
export function useForm<S extends z.ZodType, V extends Record<string, unknown>>(
  schema: S,
  initial: V,
) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof V>(key: K, value: V[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key as string]: '' }));
  };
  const submit = (onValid: (data: z.output<S>) => void, extra: Record<string, unknown> = {}) => {
    const parsed = schema.safeParse({ ...values, ...extra });
    if (parsed.success) {
      setErrors({});
      onValid(parsed.data);
      return;
    }
    const next: Record<string, string> = {};
    for (const issue of parsed.error.issues) next[issue.path.join('.')] ??= issue.message;
    setErrors(next);
  };
  const bind = (key: keyof V & string) => ({
    name: key,
    value: String(values[key] ?? ''),
    onChange: (event: { target: { value: string } }) =>
      set(key, event.target.value as V[typeof key]),
    error: errors[key] || undefined,
  });
  return { values, errors, set, setErrors, submit, bind };
}
