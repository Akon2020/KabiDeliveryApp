import React from 'react';
import { TERMS_PLACEHOLDER_PATTERN } from '@/domain';

/** Texte juridique tel quel. Les champs entre crochets sont signalés comme non complétés. */
export function TermsText({ paragraphs }: { paragraphs: readonly string[] }) {
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed">
      {paragraphs.map((p) => {
        const missing = p.match(TERMS_PLACEHOLDER_PATTERN) ?? [];
        const bullet = p.startsWith('- ');
        const text = bullet ? p.slice(2) : p;
        const body = text.split(TERMS_PLACEHOLDER_PATTERN).map((part, i) => (
          <React.Fragment key={i}>
            {part}
            {missing[i] ? (
              <mark className="rounded bg-warning-50 px-1 text-warning">
                {missing[i]} (À compléter)
              </mark>
            ) : null}
          </React.Fragment>
        ));
        return bullet ? (
          <p key={p} className="relative pl-5">
            <span
              aria-hidden
              className="absolute left-1 top-2 size-1.5 rounded-full bg-text-secondary"
            />
            {body}
          </p>
        ) : (
          <p key={p}>{body}</p>
        );
      })}
    </div>
  );
}
