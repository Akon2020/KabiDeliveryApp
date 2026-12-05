'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Can } from '@/components/admin/Can';
import { Async, Badge, Button, Checkbox, Field, Modal, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import {
  ADMIN_ROLE_LABELS,
  ADMIN_ROLE_PERMISSIONS,
  emailSchema,
  type AdminRole,
  type User,
} from '@/domain';
import { useAction, useData } from '@/lib/providers';

const ROLES = Object.keys(ADMIN_ROLE_LABELS) as AdminRole[];

function MemberModal({ member, onClose }: { member: User | null; onClose: () => void }) {
  const [firstName, setFirst] = useState(member?.firstName ?? '');
  const [lastName, setLast] = useState(member?.lastName ?? '');
  const [email, setEmail] = useState(member?.email ?? '');
  const [roles, setRoles] = useState<AdminRole[]>(member?.adminRoles ?? ['support']);
  const [error, setError] = useState<string>();
  const save = useAction(
    (s) =>
      s.admin.saveTeamMember({
        id: member?.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        roles,
      }),
    {
      success: 'Membre enregistré',
      onSuccess: onClose,
    },
  );
  return (
    <Modal
      open
      onClose={onClose}
      title={member ? 'Modifier un membre' : 'Ajouter un membre'}
      footer={
        <Button
          disabled={!firstName.trim() || !lastName.trim() || roles.length === 0}
          loading={save.isPending}
          onClick={() => {
            const parsed = emailSchema.safeParse(email);
            if (!parsed.success) setError(parsed.error.issues[0]?.message);
            else save.mutate(undefined);
          }}
        >
          Enregistrer
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Prénom" value={firstName} onChange={(e) => setFirst(e.target.value)} />
        <Field label="Nom" value={lastName} onChange={(e) => setLast(e.target.value)} />
        <Field
          className="sm:col-span-2"
          label="Adresse e-mail"
          type="email"
          value={email}
          error={error}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(undefined);
          }}
        />
        <fieldset className="flex flex-col gap-2 sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">Rôles</legend>
          {ROLES.map((r) => (
            <Checkbox
              key={r}
              checked={roles.includes(r)}
              onChange={(on) => setRoles((x) => (on ? [...x, r] : x.filter((y) => y !== r)))}
            >
              {ADMIN_ROLE_LABELS[r]}{' '}
              <span className="text-text-secondary">
                ({ADMIN_ROLE_PERMISSIONS[r].length} permissions)
              </span>
            </Checkbox>
          ))}
        </fieldset>
      </div>
    </Modal>
  );
}

export default function TeamPage() {
  const query = useData(['admin-team'], (s) => s.admin.listTeam());
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  return (
    <Can permission="admin.users.manage">
      <PageHeader
        title="Équipe et rôles"
        subtitle="Comptes de l'équipe interne et rôles attribués."
        actions={
          <Button icon={Plus} onClick={() => setEditing('new')}>
            Ajouter
          </Button>
        }
      />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Équipe"
            rows={list}
            rowKey={(u) => u.id}
            onRowClick={setEditing}
            search={(u) => `${u.firstName} ${u.lastName} ${u.email ?? ''}`}
            columns={[
              {
                key: 'name',
                header: 'Nom',
                render: (u) => (
                  <span className="font-medium">{`${u.firstName} ${u.lastName}`}</span>
                ),
              },
              { key: 'email', header: 'E-mail', render: (u) => u.email },
              {
                key: 'roles',
                header: 'Rôles',
                render: (u) => (
                  <span className="flex flex-wrap gap-1">
                    {(u.adminRoles ?? []).map((r) => (
                      <Badge key={r} tone="brand">
                        {ADMIN_ROLE_LABELS[r]}
                      </Badge>
                    ))}
                  </span>
                ),
              },
            ]}
          />
        )}
      </Async>
      {editing ? (
        <MemberModal member={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </Can>
  );
}
