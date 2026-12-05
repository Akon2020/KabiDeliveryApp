/**
 * Conditions de partenariat Kabi Delivery.
 *
 * Texte juridique fourni par le porteur du projet, reproduit sans modification de sens.
 * Seules la mise en forme (paragraphes, puces) et les apostrophes ont été normalisées.
 * Les champs entre crochets sont à compléter par le conseiller juridique : ils sont
 * affichés tels quels dans les interfaces avec la mention "À compléter".
 *
 * Fichier généré depuis le PDF "KABI conditions and terms of utilization for partners".
 */
import type { PartnerActivityType, TermsAcceptance, TermsVersion } from './types';

export const TERMS_DOCUMENT = {
  title: 'Conditions de partenariat en ligne',
  country: 'République démocratique du Congo',
  version: '[...]',
  effectiveDate: '[....]',
} as const;

export const TERMS_INTRO: string[] = [
  'Kabi Delivery est exploité par [.... après avoir obtenue ou légaliser...], établi à [République démocratique du Congo, Bukavu], identifié sous [références applicables]. Pour toute question concernant votre partenariat, contactez [adresse e-mail et numéro de téléphone].',
  "Lorsque vous vous inscrivez, vous choisissez le service que vous proposez. Les conditions communes et les conditions du service sélectionné s'appliquent à votre partenariat. Si vous proposez plusieurs services, vous acceptez les conditions de chacun.",
];

export const TERMS_COMMON_TITLE = 'Conditions communes';

export const TERMS_COMMON: string[] = [
  "Inscription et activation. Vous confirmez que les informations fournies sont exactes et que vous êtes habilité à engager l'activité inscrite. Vous maintenez vos coordonnées, justificatifs et autorisations à jour. Kabi Delivery vérifie votre dossier avant d'activer votre compte et de publier vos offres.",
  "Visibilité de votre activité. Kabi Delivery présente votre profil et vos offres approuvées sur son site et dans son application, auprès des clients des zones desservies. Kabi Delivery peut également mettre vos offres en avant sur ses canaux de communication selon les modalités convenues. La visibilité dépend de votre disponibilité, de votre zone de service et de l'état de votre compte.",
  'Gestion du stock et du catalogue. Vous utilisez le bouton Ajouter du site uniquement pour publier un produit que vous avez effectivement en stock et que vous pouvez remettre au client ou au coursier. La quantité affichée correspond au stock réellement disponible à la vente, après prise en compte des commandes déjà acceptées et des ventes effectuées en dehors de Kabi Delivery.',
  "Dès qu'un produit est épuisé ou devient impropre à la vente, vous utilisez le bouton Retirer pour le rendre indisponible aux nouvelles commandes. Vous remettez le produit en ligne uniquement après avoir vérifié que le stock est de nouveau disponible et conforme. Si une rupture touche une commande déjà acceptée, vous en informez immédiatement Kabi Delivery afin qu'elle puisse prévenir le client. Toute substitution nécessite l'accord préalable du client.",
  "Pour un plat ou un article préparé sur commande, vous indiquez clairement ce mode de préparation. Vous publiez l'offre uniquement si vous disposez des ingrédients ou des matériaux nécessaires et pouvez respecter le délai annoncé. Si ces conditions cessent d'être réunies, vous utilisez le bouton Retirer.",
  "Demandes et disponibilité. Vous recevez des demandes pendant les créneaux où vous vous déclarez disponible. Vous acceptez ou refusez chaque demande dans le délai prévu pour votre service. Le délai de réponse court à compter de la réception de la demande. Le délai de préparation ou de prise en charge court à compter de son acceptation, sauf si un créneau précis a été confirmé. Si vous ne pouvez plus assurer une demande acceptée, vous avertissez immédiatement Kabi Delivery afin que le client soit informé et qu'une solution puisse lui être proposée.",
  "Prix et règlements. Avant votre acceptation, un récapitulatif précise les commissions, leur base de calcul, les frais, le mode d'encaissement, le calendrier de versement et les règles d'annulation et de remboursement. Kabi Delivery vous fournit un relevé des opérations. Les modifications financières soumises à votre acceptation s'appliquent aux opérations futures.",
  "Responsabilités et réclamations. Vous répondez des produits, services et courses que vous fournissez ainsi que des informations que vous publiez. Kabi Delivery répond de ses propres prestations et traite les réclamations liées aux opérations qu'elle gère. Lorsqu'un incident vous est imputable, vous coopérez au retrait, au remplacement ou au remboursement applicable et assumez les coûts qui vous reviennent. Les droits du client prévus par la loi restent applicables.",
  "Données des clients. Vous utilisez les informations des clients pour exécuter le service et traiter les incidents. Vous limitez leur accès aux personnes habilitées et signalez toute perte ou divulgation à [contact confidentialité]. La notice de confidentialité est accessible depuis le formulaire d'inscription.",
  "Suspension et fin du partenariat. Kabi Delivery peut suspendre immédiatement l'offre ou le service concerné en cas de risque pour un client, de rappel de produit, d'expiration d'un justificatif essentiel ou de suspicion de fraude. En cas de retards répétés ou de manquement pouvant être corrigé, Kabi Delivery vous indique les faits et les corrections attendues. Chaque partie peut mettre fin au partenariat avec un préavis de [X jours]. Les opérations déjà acceptées et les paiements dus restent à régler.",
  'Droit applicable et contact. Le partenariat est régi par le droit de la République démocratique du Congo. Vous pouvez adresser vos réclamations à [contact du support partenaires].',
];

export interface TermsServiceSection {
  number: string;
  title: string;
  /** Paragraphes. Une ligne commençant par "- " est un élément de liste. */
  paragraphs: string[];
}

export const TERMS_SERVICE_SECTIONS: Record<string, TermsServiceSection> = {
  '2.1': {
    number: '2.1',
    title: 'Boutiques et magasins',
    paragraphs: [
      '- Vous ajoutez vos marchandises au catalogue avec une description exacte, des photos fidèles, le prix et les variantes. Vous vérifiez la disponibilité de chaque variante et retirez immédiatement tout article indisponible, périmé, endommagé ou rappelé.',
      "- Pendant vos heures d'ouverture, vous acceptez ou refusez une commande dans les [X minutes] suivant sa réception. Après acceptation, vous préparez et emballez les articles dans les [Y minutes] ou pour le créneau confirmé au client.",
      "- Avant la remise au coursier, vous vérifiez la référence, la quantité et l'état des articles. Toute substitution ou modification de prix nécessite l'accord préalable du client via Kabi Delivery. Vous traitez les erreurs de préparation et les défauts qui vous sont imputables.",
    ],
  },
  '2.2': {
    number: '2.2',
    title: 'Petits commerces sans boutique ouverte au public',
    paragraphs: [
      "- Vous renseignez un lieu d'activité vérifiable, un point de collecte, des horaires de remise et une personne joignable. Vous signalez tout changement avant d'accepter de nouvelles commandes.",
      '- Vous distinguez les articles disponibles de ceux fabriqués ou préparés sur commande. Chaque offre indique le délai réel et le prochain créneau disponible.',
      "- Pendant vos créneaux actifs, vous acceptez ou refusez une demande dans les [X minutes]. Après acceptation, vous rendez la commande disponible au point de collecte et à l'heure confirmés.",
    ],
  },
  '2.3': {
    number: '2.3',
    title: 'Restaurants et traiteurs',
    paragraphs: [
      "- Vous tenez votre menu à jour et indiquez les portions, les options et les allergènes connus. Vous retirez les plats indisponibles du menu commandable. Vous respectez les exigences d'hygiène, de conservation et d'emballage applicables.",
      "- Vous acceptez ou refusez une commande dans les [X minutes]. En l'acceptant, vous confirmez l'heure à laquelle elle sera prête pour le retrait. Si votre cuisine est saturée, vous mettez les nouvelles demandes en pause ou actualisez le délai annoncé.",
      "- Vous vérifiez le contenu et fermez l'emballage avant la remise au coursier. Vous avertissez immédiatement Kabi Delivery en cas d'erreur, de problème de conservation ou de risque pour le client.",
    ],
  },
  '2.4': {
    number: '2.4',
    title: "Restaurants d'hôtels",
    paragraphs: [
      "Le partenariat porte sur la commande et la livraison des plats et boissons proposés par le restaurant de l'hôtel.",
      "- Vous indiquez le nom de l'hôtel et celui du restaurant, les horaires de commande, le point de retrait accessible au coursier et les coordonnées de la personne chargée de la remise.",
      '- Vous publiez le menu disponible à la livraison avec les prix, les portions, les options et les allergènes connus. Vous actualisez les disponibilités si la cuisine suspend les commandes ou si un article est épuisé.',
      "- Pendant les horaires annoncés, vous acceptez ou refusez chaque commande dans les [X minutes] suivant sa réception. Si vous l'acceptez, vous confirmez l'heure de retrait et préparez la commande pour cette heure. Vous signalez immédiatement tout retard à Kabi Delivery.",
      "- Vous vérifiez le contenu, respectez les exigences d'hygiène et de conservation applicables et emballez la commande pour le transport. Vous la remettez au coursier identifié au point de retrait convenu. Vous avertissez immédiatement Kabi Delivery en cas d'erreur, de problème de conservation ou de risque pour le client.",
    ],
  },
  '2.5': {
    number: '2.5',
    title: 'Pharmacies',
    paragraphs: [
      "- L'exploitant fournit l'autorisation de l'officine et les justificatifs professionnels du pharmacien responsable. Il publie uniquement les catégories approuvées pour la vente et la remise par l'intermédiaire de Kabi Delivery.",
      "- L'exploitant répond de la provenance, du stockage, de la conformité et des dates de péremption des produits qu'il met en vente et remet. Il vérifie les dates avant la remise et les lots lorsque la traçabilité l'exige.",
      "- L'exploitant retire immédiatement tout produit périmé, altéré ou rappelé. Il avertit Kabi Delivery si un produit concerné a déjà été remis et coopère au rappel, au remplacement ou au remboursement lorsque le défaut lui est imputable.",
      "- Pendant ses heures déclarées, l'officine accepte ou refuse une demande dans les [X minutes]. En cas de doute sur la conformité du produit ou les conditions de remise, elle suspend la commande et informe Kabi Delivery.",
      "- La commande et la livraison de médicaments sont activées après validation du cadre applicable et acceptation de conditions spécifiques. Celles-ci couvrent la délivrance sous responsabilité pharmaceutique, les ordonnances lorsqu'elles sont requises, la confidentialité et les conditions de transport.",
    ],
  },
  '2.6': {
    number: '2.6',
    title: 'Chauffeurs de taxi',
    paragraphs: [
      '- Vous renseignez vos nom, postnom, prénom et coordonnées ainsi que le numéro, la catégorie et la validité de votre permis de conduire.',
      "- Pour chaque véhicule, vous renseignez la marque, le modèle, l'année, la couleur, la plaque, le numéro de châssis et le nombre de places autorisées. Vous joignez les photos demandées, le justificatif d'immatriculation, le contrôle technique, les titres d'exploitation applicables et l'assurance correspondant à l'usage déclaré. Si le véhicule appartient à un tiers, vous joignez son autorisation d'usage.",
      '- Lorsque vous activez le statut Disponible, vous êtes joignable et prêt à prendre en charge un client dans votre zone. Vous acceptez ou refusez la demande dans les [X secondes] suivant sa réception.',
      "- Après acceptation, vous vous rendez au point de prise en charge sans retard injustifié. Vous actualisez l'heure d'arrivée si elle change. Si vous ne pouvez plus assurer la course, vous le signalez immédiatement pour permettre sa réattribution.",
      "- Vous utilisez le véhicule approuvé, respectez la capacité autorisée et appliquez le tarif annoncé. Vous ne demandez aucun supplément non prévu. En cas d'accident, vous prenez les mesures nécessaires à la sécurité des passagers et informez les secours, les autorités, Kabi Delivery et l'assureur selon les circonstances.",
    ],
  },
  '2.7': {
    number: '2.7',
    title: 'Exploitants de bus et minibus',
    paragraphs: [
      '- Vous déclarez chaque conducteur et chaque véhicule. Vous renseignez la capacité autorisée, les zones ou itinéraires couverts et les justificatifs applicables. Vous précisez si le client réserve le véhicule entier ou une place.',
      '- La réservation à la place et les dessertes régulières sont activées après vérification des autorisations applicables au service et à la zone.',
      "- Pour la réservation du véhicule entier, vous confirmez dans les [X minutes] le véhicule, la capacité, l'heure et le lieu de prise en charge. Pour la réservation à la place, vous tenez à jour les horaires, les points d'embarquement et les places restantes.",
      "- Vous respectez la capacité et les horaires confirmés. En cas de retard important, de panne ou d'annulation, vous informez Kabi Delivery immédiatement et indiquez si un véhicule de remplacement approuvé est disponible.",
    ],
  },
};

export const TERMS_ACCEPTANCE = {
  title: "Acceptation lors de l'inscription",
  beforeSending:
    "Avant l'envoi, vous pouvez relire et corriger les informations du dossier et consulter les conditions du service sélectionné ainsi que les modalités financières applicables.",
  /** "[activité sélectionnée]" est remplacé par le libellé de l'activité choisie. */
  checkbox:
    "J'ai lu et j'accepte les Conditions communes aux partenaires Kabi Delivery, les Conditions du service [activité sélectionnée] et les modalités financières affichées dans le récapitulatif. Je confirme que les informations soumises sont exactes et que je suis habilité à inscrire cette activité.",
  button: 'Accepter et envoyer ma demande',
  afterSending:
    "Après l'envoi, Kabi Delivery vous adresse une confirmation et met à votre disposition la version des conditions que vous avez acceptée.",
} as const;

export function acceptanceTextFor(activityLabel: string): string {
  return TERMS_ACCEPTANCE.checkbox.replace('[activité sélectionnée]', activityLabel);
}

/** Repère les champs non complétés du texte, pour les signaler dans l'interface. */
export const TERMS_PLACEHOLDER_PATTERN = /\[[^\]]*\]/g;

export function termsSectionFor(activity: PartnerActivityType): TermsServiceSection | null {
  const map: Partial<Record<PartnerActivityType, string>> = {
    shop: '2.1',
    small_business: '2.2',
    restaurant: '2.3',
    hotel_restaurant: '2.4',
    pharmacy: '2.5',
    taxi: '2.6',
    moto: '2.6',
    tricycle: '2.6',
    bus_operator: '2.7',
  };
  const key = map[activity];
  return key ? (TERMS_SERVICE_SECTIONS[key] ?? null) : null;
}

/**
 * Vrai si une version des conditions a été publiée après la dernière acceptation du partenaire :
 * un bandeau lui demande alors de relire et d'accepter la nouvelle version (guide du projet, section B.6).
 */
export function termsNeedAcceptance(
  acceptances: readonly TermsAcceptance[],
  versions: readonly TermsVersion[],
): boolean {
  const last = acceptances
    .map((a) => a.acceptedAt)
    .sort()
    .pop();
  if (!last) return versions.length > 0;
  return versions.some((v) => v.publishedAt > last);
}
