import type { Conversation, Review } from '@/domain';
import type { EngagementService } from '../../contracts';
import { AppError, conflict, forbidden, notFound } from '../../errors';
import type { MockDb } from '../db';
import { notify, partnerUserId } from '../order-actions';
import { newId, nowIso, requireSessionUser, simulateNetwork, type MockRuntime } from '../runtime';

/** Cible de l'avis, si la transaction est terminée et appartient au client (TASK-303). */
function reviewTarget(
  db: Readonly<MockDb>,
  userId: string,
  transaction: Review['transaction'],
): Review['target'] {
  if (transaction.kind === 'order') {
    const order = db.orders.find((o) => o.id === transaction.id && o.clientId === userId);
    if (order?.status === 'delivered') {
      const shop = order.partnerOrders.find((po) => po.status === 'picked_up');
      const courier = order.delivery?.courierPartnerId;
      if (shop) return { kind: 'partner', id: shop.partnerId };
      if (courier) return { kind: 'courier', id: courier };
    }
  } else if (transaction.kind === 'ride') {
    const ride = db.rides.find((r) => r.id === transaction.id && r.clientId === userId);
    if (ride?.status === 'completed' && ride.driverPartnerId) {
      return { kind: 'driver', id: ride.driverPartnerId };
    }
  } else {
    const booking = db.bookings.find((b) => b.id === transaction.id && b.clientId === userId);
    if (booking?.status === 'completed') return { kind: 'partner', id: booking.partnerId };
  }
  throw forbidden('Seuls les clients ayant terminé la transaction peuvent noter.');
}

/** Interlocuteur d'une conversation, vu par l'utilisateur connecté. */
function counterpart(
  db: Readonly<MockDb>,
  userId: string,
  kind: Conversation['kind'],
  context: Conversation['context'],
): { userId: string; title: string; subtitle: string } {
  if (kind === 'support' || !context) {
    return { userId: 'usr_admin_support', title: 'Support Kabi', subtitle: 'Assistance' };
  }
  let partnerId: string | undefined;
  let client = { id: '', name: '' };
  let reference = '';
  if (context.kind === 'order') {
    const order = db.orders.find((o) => o.id === context.id);
    if (!order) throw notFound('Commande');
    partnerId =
      kind === 'client_courier'
        ? order.delivery?.courierPartnerId
        : order.partnerOrders[0]?.partnerId;
    client = { id: order.clientId, name: order.clientName };
    reference = `commande ${order.reference}`;
  } else if (context.kind === 'ride') {
    const ride = db.rides.find((r) => r.id === context.id);
    if (!ride) throw notFound('Course');
    partnerId = ride.driverPartnerId;
    client = { id: ride.clientId, name: ride.clientName };
    reference = `course ${ride.reference}`;
  } else {
    const booking = db.bookings.find((b) => b.id === context.id);
    if (!booking) throw notFound('Réservation');
    partnerId = booking.partnerId;
    client = { id: booking.clientId, name: booking.clientName };
    reference = booking.serviceName;
  }
  if (userId !== client.id) {
    return { userId: client.id, title: client.name, subtitle: `Client, ${reference}` };
  }
  const partner = db.partners.find((p) => p.id === partnerId);
  if (!partner) throw conflict("Aucun interlocuteur n'est encore affecté.");
  const role = {
    client_courier: 'Coursier',
    client_driver: 'Conducteur',
    client_merchant: 'Commerce',
  };
  return {
    userId: partner.userId,
    title: partner.displayName,
    subtitle: `${role[kind]}, ${reference}`,
  };
}

export function createMockEngagementService(rt: MockRuntime): EngagementService {
  const me = () => requireSessionUser(rt.store.read());
  const conversationOf = (db: Readonly<MockDb>, id: string, userId: string) => {
    const conversation = db.conversations.find((c) => c.id === id);
    if (!conversation) throw notFound('Conversation');
    if (!conversation.participantIds.includes(userId)) throw forbidden();
    return conversation;
  };

  return {
    async createReview(input) {
      await simulateNetwork(rt);
      const user = me();
      const db = rt.store.read();
      const target = reviewTarget(db, user.id, input.transaction);
      if (db.reviews.some((r) => r.transaction.id === input.transaction.id)) {
        throw conflict('Vous avez déjà noté cette opération.');
      }
      const review: Review = {
        ...input,
        id: newId('rev', rt),
        authorId: user.id,
        authorName: `${user.firstName} ${user.lastName}`,
        target,
        comment: input.comment?.trim() || undefined,
        createdAt: nowIso(rt),
      };
      return rt.store.mutate((draft) => {
        draft.reviews.unshift(review);
        const partner = draft.partners.find((p) => p.id === target.id);
        if (partner) {
          const total = (partner.ratingAverage ?? 0) * partner.ratingCount + review.rating;
          partner.ratingCount += 1;
          partner.ratingAverage = Math.round((total / partner.ratingCount) * 10) / 10;
          notify(draft, rt, partner.userId, {
            kind: 'system',
            title: 'Nouvel avis',
            body: `${review.rating} sur 5, ${review.authorName}`,
          });
        }
        return review;
      });
    },

    async listReviews(partnerId) {
      await simulateNetwork(rt);
      return rt.store.read().reviews.filter((r) => r.target.id === partnerId && !r.isHidden);
    },

    async replyToReview(id, reply) {
      await simulateNetwork(rt);
      const user = me();
      return rt.store.mutate((db) => {
        const review = db.reviews.find((r) => r.id === id && r.target.id === user.partnerId);
        if (!review) throw notFound('Avis');
        review.reply = reply.trim();
        return review;
      });
    },

    async listConversations() {
      await simulateNetwork(rt);
      const user = me();
      const db = rt.store.read();
      return db.conversations
        .filter((c) => c.participantIds.includes(user.id))
        .map((c) => {
          const messages = db.messages.filter((m) => m.conversationId === c.id);
          const other = c.participantIds.find((p) => p !== user.id);
          const otherUser = db.users.find((u) => u.id === other);
          const isOwner = c.participantIds[0] === user.id;
          return {
            ...c,
            title: isOwner || !otherUser ? c.title : `${otherUser.firstName} ${otherUser.lastName}`,
            lastMessage: messages[messages.length - 1],
            unread: messages.filter((m) => m.senderId !== user.id && !m.readAt).length,
          };
        })
        .sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''));
    },

    async openConversation({ kind, context }) {
      await simulateNetwork(rt);
      const user = me();
      const db = rt.store.read();
      const other = counterpart(db, user.id, kind, context);
      const existing = db.conversations.find(
        (c) =>
          c.kind === kind &&
          c.context?.id === context?.id &&
          c.participantIds.includes(user.id) &&
          c.participantIds.includes(other.userId),
      );
      if (existing) return existing;
      const conversation: Conversation = {
        id: newId('cnv', rt),
        kind,
        context,
        participantIds: [user.id, other.userId],
        title: other.title,
        subtitle: other.subtitle,
        lastMessageAt: nowIso(rt),
      };
      return rt.store.mutate((draft) => {
        draft.conversations.unshift(conversation);
        return conversation;
      });
    },

    async listMessages(conversationId) {
      await simulateNetwork(rt);
      const user = me();
      conversationOf(rt.store.read(), conversationId, user.id);
      const mine = (db: Readonly<MockDb>) =>
        db.messages.filter((m) => m.conversationId === conversationId);
      if (mine(rt.store.read()).some((m) => m.senderId !== user.id && !m.readAt)) {
        await rt.store.mutate((db) => {
          for (const m of mine(db)) if (m.senderId !== user.id) m.readAt ??= nowIso(rt);
        });
      }
      return mine(rt.store.read());
    },

    async sendMessage(conversationId, body) {
      await simulateNetwork(rt);
      const user = me();
      if (!body.trim()) throw new AppError('validation_error', 'Écrivez un message.');
      return rt.store.mutate((db) => {
        const conversation = conversationOf(db, conversationId, user.id);
        const message = {
          id: newId('msg', rt),
          conversationId,
          senderId: user.id,
          body: body.trim(),
          sentAt: nowIso(rt),
        };
        db.messages.push(message);
        conversation.lastMessageAt = message.sentAt;
        return message;
      });
    },

    async createComplaint(input) {
      await simulateNetwork(rt);
      const user = me();
      if (input.description.trim().length < 5) {
        throw new AppError('validation_error', 'Décrivez le problème en quelques mots.');
      }
      return rt.store.mutate((db) => {
        const complaint = {
          ...input,
          id: newId('cmp', rt),
          authorId: user.id,
          authorName: `${user.firstName} ${user.lastName}`,
          status: 'open' as const,
          createdAt: nowIso(rt),
        };
        db.complaints.unshift(complaint);
        const order = db.orders.find((o) => o.id === input.related?.id);
        notify(db, rt, partnerUserId(db, order?.partnerOrders[0]?.partnerId), {
          kind: 'system',
          title: 'Réclamation client',
          body: `${order?.reference ?? ''} : ${input.subject}`,
        });
        return complaint;
      });
    },

    async listMyComplaints() {
      await simulateNetwork(rt);
      const { id } = me();
      return rt.store.read().complaints.filter((c) => c.authorId === id);
    },
  };
}
