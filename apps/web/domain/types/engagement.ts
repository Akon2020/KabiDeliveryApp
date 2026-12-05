import type { Id, IsoDateTime } from './common';
import type { PartnerActivityType } from './partner';

export interface TermsVersion {
  id: Id;
  /** "common" pour les conditions communes, sinon le type d'activité. */
  scope: 'common' | PartnerActivityType;
  /** Champ "Version [...]" du document : laissé tel quel tant qu'il n'est pas complété. */
  versionLabel: string;
  publishedAt: IsoDateTime;
  /** Texte juridique, reproduit sans modification. */
  body: string;
  isCurrent: boolean;
}

export interface TermsAcceptance {
  id: Id;
  partnerId: Id;
  activityType: PartnerActivityType;
  termsVersionIds: Id[];
  acceptedAt: IsoDateTime;
  channel: 'mobile' | 'web';
}

export interface Review {
  id: Id;
  authorId: Id;
  authorName: string;
  target: { kind: 'partner' | 'driver' | 'courier'; id: Id };
  /** Transaction terminée qui autorise l'avis (TASK-303). */
  transaction: { kind: 'order' | 'ride' | 'booking'; id: Id };
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string;
  tags?: string[];
  reply?: string;
  /** Masqué par la modération. */
  isHidden?: boolean;
  createdAt: IsoDateTime;
}

export interface Conversation {
  id: Id;
  kind: 'client_merchant' | 'client_courier' | 'client_driver' | 'support';
  participantIds: Id[];
  title: string;
  subtitle?: string;
  context?: { kind: 'order' | 'ride' | 'booking'; id: Id };
  lastMessageAt?: IsoDateTime;
}

export interface Message {
  id: Id;
  conversationId: Id;
  senderId: Id;
  body: string;
  sentAt: IsoDateTime;
  readAt?: IsoDateTime;
}

export type NotificationKind =
  'order' | 'ride' | 'booking' | 'partner_account' | 'payment' | 'message' | 'system';

export interface AppNotification {
  id: Id;
  userId: Id;
  kind: NotificationKind;
  title: string;
  body: string;
  link?: string;
  readAt?: IsoDateTime;
  createdAt: IsoDateTime;
}

export type ComplaintStatus = 'open' | 'in_progress' | 'resolved' | 'rejected';

export interface Complaint {
  id: Id;
  authorId: Id;
  subject: string;
  description: string;
  related?: { kind: 'order' | 'ride' | 'booking' | 'partner'; id: Id };
  status: ComplaintStatus;
  assignedToId?: Id;
  createdAt: IsoDateTime;
  resolvedAt?: IsoDateTime;
  authorName: string;
  resolution?: string;
}

export interface AuditLog {
  id: Id;
  actorId: Id;
  actorName: string;
  action: string;
  target: { kind: string; id: Id };
  details?: Record<string, string | number | boolean>;
  createdAt: IsoDateTime;
}
