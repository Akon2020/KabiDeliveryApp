import { CircleAlert, FileText, RefreshCw, Store } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  IconTile,
  KeyValue,
  List,
  Row,
  Screen,
  Section,
  styles,
  T,
  Timeline,
} from '@/components/ui';
import {
  ACTIVITIES,
  KYC_DOCUMENT_LABELS,
  KYC_DOCUMENT_STATUS,
  PARTNER_STATUS,
  type KycDocumentType,
} from '@/domain';
import { go, openSpace, useAction, useData } from '@/lib/app';
import { takePhoto } from '@/lib/device';
import { exactDate } from '@/lib/helpers';

export default function PartnerFileScreen() {
  const query = useData(['partner-file'], (s) => s.partnerSpace.getMyFile());
  const replace = useAction(async (s, type: KycDocumentType) => {
    const photo = await takePhoto();
    if (photo) await s.partnerSpace.replaceDocument(type, photo.name, photo.uri);
  });
  return (
    <Screen
      title="Mon dossier"
      footer={
        query.data?.partner.status === 'approved' ? (
          <Button title="Ouvrir mon espace" icon={Store} onPress={() => openSpace('/requests')} />
        ) : undefined
      }
    >
      <Async query={query}>
        {({ partner, documents, vehicles, acceptances }) => (
          <>
            <Card style={{ gap: 8 }}>
              <T v="heading">{partner.displayName}</T>
              <T v="small" color="secondary">
                {partner.activities.map((a) => ACTIVITIES[a.type].label).join(', ')}
              </T>
              <Badge {...PARTNER_STATUS[partner.status]} />
            </Card>
            <Card>
              <Timeline
                steps={partner.statusHistory.map((h, i) => ({
                  title: PARTNER_STATUS[h.status].label,
                  detail: [exactDate(h.at), h.note].filter(Boolean).join(' · '),
                  state: i === partner.statusHistory.length - 1 ? 'current' : 'done',
                }))}
              />
            </Card>
            <Section title="Justificatifs">
              {documents.map((d) => (
                <Card key={d.id} style={[styles.row, { gap: 12 }]}>
                  <IconTile
                    icon={d.status === 'rejected' ? CircleAlert : FileText}
                    tone={KYC_DOCUMENT_STATUS[d.status].tone}
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T v="medium">{KYC_DOCUMENT_LABELS[d.type]}</T>
                    {d.rejectionReason ? (
                      <T v="small" color="danger">
                        {d.rejectionReason}
                      </T>
                    ) : null}
                    <Badge {...KYC_DOCUMENT_STATUS[d.status]} />
                  </View>
                  {['rejected', 'expired'].includes(d.status) ? (
                    <Button
                      small
                      icon={RefreshCw}
                      title="Remplacer"
                      loading={replace.isPending}
                      onPress={() => replace.mutate(d.type)}
                    />
                  ) : null}
                </Card>
              ))}
            </Section>
            {vehicles.length ? (
              <Section title="Véhicules">
                {vehicles.map((v) => (
                  <Card key={v.id}>
                    <KeyValue label={`${v.make} ${v.model}`} value={v.plate} strong />
                    <KeyValue label="Couleur, places" value={`${v.color}, ${v.seats}`} />
                  </Card>
                ))}
              </Section>
            ) : null}
            <Section title="Conditions acceptées">
              <List>
                {acceptances.map((a) => (
                  <Row
                    key={a.id}
                    icon={FileText}
                    title={ACTIVITIES[a.activityType].label}
                    subtitle={`Acceptées le ${exactDate(a.acceptedAt)}`}
                    onPress={() => go(`/terms?activity=${a.activityType}`)}
                  />
                ))}
              </List>
            </Section>
          </>
        )}
      </Async>
    </Screen>
  );
}
