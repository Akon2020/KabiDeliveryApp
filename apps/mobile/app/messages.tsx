import { MessageSquare } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { Async, Avatar, Badge, Card, Hero, Screen, styles, T } from '@/components/ui';
import { go, useData } from '@/lib/app';
import { relativeDay } from '@/lib/helpers';

export default function MessagesScreen() {
  const query = useData(['conversations'], (s) => s.engagement.listConversations());
  return (
    <Screen title="Messages">
      <Async query={query}>
        {(list) =>
          list.length === 0 ? (
            <Hero
              icon={MessageSquare}
              title="Aucun message"
              text="Vos échanges avec les commerces, coursiers et conducteurs arrivent ici."
            />
          ) : (
            list.map((c) => (
              <Card
                key={c.id}
                onPress={() => go(`/chat/${c.id}`)}
                label={c.title}
                style={[styles.row, { gap: 12, padding: 12 }]}
              >
                <Avatar name={c.title} />
                <View style={{ flex: 1 }}>
                  <T v="strong" numberOfLines={1}>
                    {c.title}
                  </T>
                  <T v="small" color="secondary" numberOfLines={1}>
                    {c.lastMessage?.body ?? c.subtitle}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <T v="tiny" color="secondary">
                    {c.lastMessageAt ? relativeDay(c.lastMessageAt) : ''}
                  </T>
                  {c.unread ? <Badge label={String(c.unread)} tone="brand" /> : null}
                </View>
              </Card>
            ))
          )
        }
      </Async>
    </Screen>
  );
}
