import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { PartnerStatement } from '@/data';
import {
  formatMoney,
  formatRdcPhone,
  PAYMENT_METHOD_LABELS,
  VEHICLE_KIND_LABELS,
  type ActivityEntry,
  type Order,
  type Payment,
  type Ride,
} from '@/domain';
import { exactDate, placeOf } from './helpers';

/** Champs légaux non fournis : affichés tels quels, jamais inventés. */
export const TO_COMPLETE = '[À compléter]';
export const LEGAL_LINE = `Kabi Delivery · Siège : ${TO_COMPLETE} · RCCM : ${TO_COMPLETE} · Id. nat. : ${TO_COMPLETE}`;

export interface DocumentModel {
  title: string;
  reference: string;
  fields: [label: string, value: string][];
  lines: [label: string, value: string][];
  totals: [label: string, value: string][];
  badge?: string;
}

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

const numberOf = (reference: string) => reference.replace(/\D/g, '').padStart(6, '0');

export function orderReceipt(order: Order, payment?: Payment): DocumentModel {
  return {
    title: 'Reçu de paiement',
    reference: `REC-${order.createdAt.slice(0, 4)}-${numberOf(order.reference)}`,
    fields: [
      ['Date exacte', exactDate(payment?.completedAt ?? order.updatedAt)],
      ['Commande', order.reference],
      ['Client', order.clientName],
      ['Vendu par', order.partnerOrders.map((p) => p.partnerName).join(', ') || 'Kabi Delivery'],
    ],
    lines: [
      ...order.items.map((i): [string, string] => [
        `${i.quantity} × ${i.name}`,
        formatMoney(i.unitPrice.amount * i.quantity),
      ]),
      ['Livraison', formatMoney(order.deliveryFee)],
    ],
    totals: [
      ['Total payé', formatMoney(order.total)],
      [
        'Moyen',
        payment?.phoneNumber
          ? `${PAYMENT_METHOD_LABELS[order.paymentMethod]}, numéro finissant par ${payment.phoneNumber.slice(-4)}`
          : PAYMENT_METHOD_LABELS[order.paymentMethod],
      ],
      ...(payment?.transactionRef
        ? ([['Référence opérateur', payment.transactionRef]] as [string, string][])
        : []),
    ],
    badge: order.paymentStatus === 'success' ? 'Payé' : undefined,
  };
}

export function orderInvoice(order: Order, payment?: Payment): DocumentModel {
  const receipt = orderReceipt(order, payment);
  return {
    title: 'Facture',
    reference: `FAC-${order.createdAt.slice(0, 4)}-${numberOf(order.reference)}`,
    fields: [
      ['Vendeur', order.partnerOrders.map((p) => p.partnerName).join(', ') || 'Kabi Delivery'],
      ['Facturé à', order.clientName],
      ['RCCM du vendeur', TO_COMPLETE],
      ['Adresse', `${order.deliveryAddress.line}, ${placeOf(order.deliveryAddress)}`],
      ['Émise le', exactDate(order.createdAt)],
      ['Commande', order.reference],
    ],
    lines: receipt.lines,
    totals: [
      ['Taxes', TO_COMPLETE],
      ['Total', formatMoney(order.total)],
      ['Réglée par', `${PAYMENT_METHOD_LABELS[order.paymentMethod]}, ${receipt.reference}`],
    ],
  };
}

export function rideReceipt(ride: Ride): DocumentModel {
  return {
    title: 'Reçu de course',
    reference: `REC-${ride.createdAt.slice(0, 4)}-${numberOf(ride.reference)}`,
    fields: [
      ['Date exacte', exactDate(ride.createdAt)],
      ['Course', ride.reference],
      ['Client', `${ride.clientName}, ${formatRdcPhone(ride.clientPhone)}`],
      ['Conducteur', ride.driverName ?? ''],
    ],
    lines: [
      ['Départ', ride.pickup.line],
      ['Arrivée', ride.destination.line],
      ['Véhicule', VEHICLE_KIND_LABELS[ride.vehicleKind].label],
    ],
    totals: [
      ['Total payé', formatMoney(ride.fare)],
      ['Moyen', PAYMENT_METHOD_LABELS[ride.paymentMethod]],
    ],
    badge: 'Payé',
  };
}

export function statementDocument(s: PartnerStatement): DocumentModel {
  const [year, month] = s.month.split('-').map(Number);
  const last = new Date(Date.UTC(year ?? 2026, month ?? 1, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return {
    title: 'Relevé et facture de service',
    reference: s.reference,
    fields: [
      ['Partenaire', s.partnerName],
      ['Période', `du 01/${mm}/${year} 00:00 au ${last}/${mm}/${year} 23:59`],
    ],
    lines: [
      [`Ventes encaissées, ${s.orders.length + s.rides.length} opérations`, formatMoney(s.sales)],
      ['Commission Kabi', TO_COMPLETE],
      ['Frais', TO_COMPLETE],
    ],
    totals: [
      ['Net à verser', TO_COMPLETE],
      ['Versement prévu', TO_COMPLETE],
    ],
  };
}

export function activityDocument(
  entries: ActivityEntry[],
  from: string,
  to: string,
): DocumentModel {
  return {
    title: "Journal d'activité",
    reference: `Du ${from} au ${to}`,
    fields: [['Opérations', String(entries.length)]],
    lines: entries.map((e) => [
      `${exactDate(e.at)} · ${e.title}${e.detail ? ` (${e.detail})` : ''}`,
      e.amount ? formatMoney(e.amount) : '',
    ]),
    totals: [],
  };
}

function documentHtml(d: DocumentModel): string {
  const rows = (items: [string, string][], tag = 'td') =>
    items
      .map(
        ([a, b]) => `<tr><${tag}>${escape(a)}</${tag}><${tag} class="r">${escape(b)}</${tag}></tr>`,
      )
      .join('');
  return `<section><header><b class="logo">Kabi Delivery</b><div class="r"><h1>${escape(d.title)}</h1><small>${escape(d.reference)}</small></div></header>
<table class="f">${rows(d.fields)}</table><hr/><table>${rows(d.lines)}</table><hr/>
<table class="t">${rows(d.totals)}</table>${d.badge ? `<p class="badge">${escape(d.badge)}</p>` : ''}
<footer>${escape(LEGAL_LINE)}<br/>Document de démonstration, sans valeur comptable.</footer></section>`;
}

const STYLE = `<style>*{box-sizing:border-box}body{font-family:Helvetica,Arial,sans-serif;color:#0B1B3F;font-size:12px;margin:0}
section{padding:36px;page-break-after:always}header{display:flex;justify-content:space-between;margin-bottom:20px}
.logo{color:#00247F;font-size:20px}h1{font-size:18px;color:#00247F;margin:0}small{color:#5B6B85}.r{text-align:right}
table{width:100%;border-collapse:collapse}td{padding:6px 0;vertical-align:top}.f td:first-child{color:#5B6B85}
.t td{font-weight:bold}hr{border:0;border-top:1px dashed #C5CDD8}footer{color:#5B6B85;font-size:10px;margin-top:28px}
.badge{display:inline-block;background:#DCFCE7;color:#166534;padding:4px 12px;border-radius:12px;font-weight:bold}</style>`;

export const buildHtml = (documents: DocumentModel[]) =>
  `<!doctype html><html lang="fr"><head><meta charset="utf-8"/>${STYLE}</head><body>${documents
    .map(documentHtml)
    .join('')}</body></html>`;

/** Génère le PDF sur l'appareil puis ouvre le partage (impression du navigateur sur le web). */
export async function sharePdf(documents: DocumentModel[]): Promise<void> {
  const html = buildHtml(documents);
  if (Platform.OS === 'web') {
    const frame = window.open('', '_blank');
    if (!frame) throw new Error('Autorisez les fenêtres pour ouvrir le PDF.');
    frame.document.write(html);
    frame.document.close();
    frame.print();
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  } else {
    await Print.printAsync({ uri });
  }
}

export async function previewPdf(documents: DocumentModel[]): Promise<void> {
  if (Platform.OS === 'web') return sharePdf(documents);
  await Print.printAsync({ html: buildHtml(documents) });
}
