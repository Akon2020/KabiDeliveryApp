'use client';

import { FileWarning } from 'lucide-react';
import { useState } from 'react';
import { TermsText } from '@/components/TermsText';
import { Button, Checkbox, Modal } from '@/components/ui';
import {
  acceptanceTextFor,
  ACTIVITIES,
  TERMS_COMMON,
  termsNeedAcceptance,
  termsSectionFor,
} from '@/domain';
import { usePartner } from '@/lib/partner';
import { useAction, useData } from '@/lib/providers';

/** Bandeau de ré-acceptation après la publication d'une nouvelle version (guide du projet, section B.6). */
export function TermsBanner() {
  const { file, activity, approved } = usePartner();
  const terms = useData(
    ['terms', activity],
    (s) => s.partnerSpace.listTerms(activity!),
    !!activity,
  );
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const accept = useAction((s) => s.partnerSpace.acceptTerms('web'), {
    success: 'Conditions acceptées',
    onSuccess: () => setOpen(false),
  });
  if (
    !approved ||
    !file ||
    !terms.data ||
    !activity ||
    !termsNeedAcceptance(file.acceptances, terms.data)
  )
    return null;
  const section = termsSectionFor(activity);
  return (
    <>
      <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-warning-50 p-4 text-warning sm:flex-row sm:items-center">
        <FileWarning className="size-5 shrink-0" aria-hidden />
        <p className="flex-1 text-sm font-medium">
          Une nouvelle version des conditions a été publiée. Relisez-la et acceptez-la.
        </p>
        <Button size="sm" onClick={() => setOpen(true)}>
          Relire et accepter
        </Button>
      </div>
      <Modal
        wide
        open={open}
        onClose={() => setOpen(false)}
        title="Nouvelle version des conditions"
        footer={
          <Button
            disabled={!checked}
            loading={accept.isPending}
            onClick={() => accept.mutate(undefined)}
          >
            Accepter les conditions
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <TermsText paragraphs={TERMS_COMMON} />
          {section ? <TermsText paragraphs={section.paragraphs} /> : null}
          <Checkbox checked={checked} onChange={setChecked}>
            {acceptanceTextFor(ACTIVITIES[activity].label)}
          </Checkbox>
        </div>
      </Modal>
    </>
  );
}
