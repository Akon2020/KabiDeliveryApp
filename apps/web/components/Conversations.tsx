'use client';

import { MessageSquare, Send } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Async, Card, cx, EmptyState, IconButton } from '@/components/ui';
import { relativeDay, timeOf } from '@/lib/format';
import { useAction, useData, useUser } from '@/lib/providers';

/** Messagerie simulée, commune aux espaces client et partenaire (TASK-401, TASK-402). */
export function Conversations({ basePath }: { basePath: string }) {
  const user = useUser();
  const router = useRouter();
  const selected = useSearchParams().get('c');
  const list = useData(['conversations'], (s) => s.engagement.listConversations());
  const messages = useData(
    ['messages', selected],
    (s) => s.engagement.listMessages(selected!),
    !!selected,
  );
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const send = useAction((s) => s.engagement.sendMessage(selected!, text.trim()), {
    silent: false,
    onSuccess: () => setText(''),
  });
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [messages.data?.length]);

  return (
    <Async query={list}>
      {(conversations) =>
        conversations.length === 0 ? (
          <Card>
            <EmptyState
              icon={MessageSquare}
              title="Aucune conversation"
              text="Les échanges avec les commerces, coursiers, conducteurs et le support apparaissent ici."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 min-h-[520px] overflow-hidden rounded-2xl border border-border bg-surface md:grid-cols-[300px_1fr]">
            <ul
              className={cx(
                'divide-y divide-border border-border md:border-r',
                selected && 'hidden md:block',
              )}
            >
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => router.replace(`${basePath}?c=${c.id}`)}
                    className={cx(
                      'flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-surface-muted',
                      c.id === selected && 'bg-surface-muted',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{c.title}</span>
                      {c.unread ? (
                        <span className="rounded-full bg-teal-700 px-2 text-xs font-semibold text-white">
                          {c.unread}
                        </span>
                      ) : null}
                    </span>
                    {c.subtitle ? (
                      <span className="truncate text-xs text-text-secondary">{c.subtitle}</span>
                    ) : null}
                    <span className="truncate text-sm text-text-secondary">
                      {c.lastMessage?.body ?? 'Nouvelle conversation'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className={cx('flex flex-col', !selected && 'hidden md:flex')}>
              {selected ? (
                <>
                  <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                    <button
                      type="button"
                      className="text-sm text-link md:hidden"
                      onClick={() => router.replace(basePath)}
                    >
                      Retour
                    </button>
                    <p className="font-semibold">
                      {conversations.find((c) => c.id === selected)?.title}
                    </p>
                  </div>
                  <div
                    className="flex max-h-[440px] flex-1 flex-col gap-2 overflow-y-auto p-4"
                    aria-live="polite"
                  >
                    <Async query={messages} rows={2}>
                      {(items) => (
                        <>
                          {items.map((m) => {
                            const mine = m.senderId === user.id;
                            return (
                              <div
                                key={m.id}
                                className={cx(
                                  'max-w-[80%] rounded-2xl px-3 py-2 text-sm',
                                  mine
                                    ? 'self-end bg-navy text-white'
                                    : 'self-start bg-surface-muted',
                                )}
                              >
                                <p>{m.body}</p>
                                <p
                                  className={cx(
                                    'mt-0.5 text-[11px]',
                                    mine ? 'text-white/70' : 'text-text-secondary',
                                  )}
                                >
                                  {relativeDay(m.sentAt)}, {timeOf(m.sentAt)}
                                </p>
                              </div>
                            );
                          })}
                          <div ref={end} />
                        </>
                      )}
                    </Async>
                  </div>
                  <form
                    className="flex items-center gap-2 border-t border-border p-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (text.trim()) send.mutate(undefined);
                    }}
                  >
                    <label className="flex-1">
                      <span className="sr-only">Votre message</span>
                      <input
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Votre message"
                        className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm focus:border-teal focus:outline-none"
                      />
                    </label>
                    <IconButton
                      icon={Send}
                      label="Envoyer"
                      type="submit"
                      disabled={!text.trim() || send.isPending}
                      className="bg-navy text-white hover:bg-navy-700 hover:text-white"
                    />
                  </form>
                </>
              ) : (
                <EmptyState icon={MessageSquare} title="Choisissez une conversation" />
              )}
            </div>
          </div>
        )
      }
    </Async>
  );
}
