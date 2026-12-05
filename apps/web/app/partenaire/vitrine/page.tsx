'use client';

import { Copy, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { RequireApproved } from '@/components/partner/Locked';
import { Button, Card, Field, LoadingRows, PageHeader, TextArea, Toggle } from '@/components/ui';
import { usePartner } from '@/lib/partner';
import { useAction, useApp } from '@/lib/providers';
import type { Storefront } from '@/domain';

function Editor({ storefront }: { storefront: Storefront }) {
  const { showToast } = useApp();
  const [name, setName] = useState(storefront.name);
  const [tagline, setTagline] = useState(storefront.tagline ?? '');
  const [description, setDescription] = useState(storefront.description ?? '');
  const [published, setPublished] = useState(storefront.isPublished);
  const save = useAction(
    (s) =>
      s.partnerSpace.updateStorefront({
        name: name.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        isPublished: published,
      }),
    { success: 'Vitrine enregistrée' },
  );
  const url = typeof window === 'undefined' ? '' : `${window.location.origin}/p/${storefront.slug}`;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      <Card title="Présentation">
        <div className="flex flex-col gap-4">
          <Field label="Nom affiché" value={name} onChange={(e) => setName(e.target.value)} />
          <Field
            label="Accroche"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            hint="Une phrase courte sous le nom."
          />
          <TextArea
            label="Description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Toggle
            label="Vitrine publiée"
            description="Visible sur le site et dans l'application."
            checked={published}
            onChange={setPublished}
          />
          <Button
            className="self-start"
            loading={save.isPending}
            disabled={name.trim().length < 2}
            onClick={() => save.mutate(undefined)}
          >
            Enregistrer
          </Button>
        </div>
      </Card>
      <Card title="Partager">
        <p className="break-all rounded-xl bg-surface-muted p-3 text-sm">{url}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            kind="secondary"
            icon={Copy}
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              showToast('Lien copié');
            }}
          >
            Copier le lien
          </Button>
          <Button
            size="sm"
            kind="secondary"
            icon={ExternalLink}
            href={`/p/${storefront.slug}`}
            disabled={!storefront.isPublished}
          >
            Voir la vitrine
          </Button>
        </div>
        <p className="mt-3 text-xs text-text-secondary">
          Partagez ce lien sur vos réseaux sociaux : vos clients commandent directement.
        </p>
      </Card>
    </div>
  );
}

export default function StorefrontPage() {
  const { file } = usePartner();
  return (
    <>
      <PageHeader title="Vitrine en ligne" subtitle="Votre page publique, partageable par lien." />
      <RequireApproved>
        {file?.storefront ? <Editor storefront={file.storefront} /> : <LoadingRows />}
      </RequireApproved>
    </>
  );
}
