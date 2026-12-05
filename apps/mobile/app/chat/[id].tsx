import { useLocalSearchParams } from 'expo-router';
import { Send } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Async, Chip, Field, IconButton, Screen, styles, T } from '@/components/ui';
import { useAction, useData, useUser } from '@/lib/app';
import { timeOf } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

const QUICK = ['Je suis là', "J'arrive", 'Appelez-moi', 'Merci'];

export default function ChatScreen() {
  const theme = useTheme();
  const user = useUser();
  const scroll = useRef<ScrollView>(null);
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const [text, setText] = useState('');
  const conversation = useData(['conversations'], (s) => s.engagement.listConversations());
  const messages = useData(['messages', id], (s) => s.engagement.listMessages(id));
  const send = useAction((s, body: string) => s.engagement.sendMessage(id, body), {
    onSuccess: () => setText(''),
  });
  const submit = (body: string) => {
    if (body.trim() && !send.isPending) send.mutate(body.trim());
  };
  return (
    <Screen
      scroll={false}
      title={conversation.data?.find((c) => c.id === id)?.title ?? 'Discussion'}
      footer={
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {QUICK.map((q) => (
                <Chip key={q} outline label={q} onPress={() => submit(q)} />
              ))}
            </View>
          </ScrollView>
          <View style={[styles.row, { gap: 10 }]}>
            <Field
              style={{ flex: 1 }}
              placeholder="Votre message"
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => submit(text)}
              maxLength={500}
            />
            <IconButton icon={Send} kind="primary" label="Envoyer" onPress={() => submit(text)} />
          </View>
        </>
      }
    >
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{ gap: 8, paddingVertical: 10 }}
      >
        <Async query={messages}>
          {(list) =>
            list.map((m) => {
              const mine = m.senderId === user.id;
              return (
                <View
                  key={m.id}
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    maxWidth: '82%',
                    backgroundColor: mine ? theme.primary : theme.surface,
                    borderRadius: 20,
                    borderBottomRightRadius: mine ? 6 : 20,
                    borderBottomLeftRadius: mine ? 20 : 6,
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                  }}
                >
                  <T style={mine ? { color: theme.onPrimary } : undefined}>{m.body}</T>
                  <T v="tiny" style={{ color: mine ? theme.onPrimary : theme.textSecondary }}>
                    {timeOf(m.sentAt)}
                  </T>
                </View>
              );
            })
          }
        </Async>
      </ScrollView>
    </Screen>
  );
}
